package nl.mikem.murkviz;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Игра и маленький веб-сервер в одном классе. Без зависимостей от Android,
 * поэтому его можно запускать и проверять на обычном компьютере.
 */
public class GameServer {

    /** Откуда брать файлы (assets на телевизоре, папка при проверке). */
    public interface Assets { InputStream open(String path) throws IOException; }

    static final int MAX_PLAYERS = 6;
    static final long INTRO_MS = 5000, REVEAL_MS = 12000, ROUND_END_MS = 15000;

    static class Question { int id; String text, fact, theme, topic, media, unit = ""; String[] answers;
        boolean num() { return media.equals("num"); } }
    static class Round { String name; boolean on = true; List<Question> all = new ArrayList<>(); }
    static class Player {
        String id, name; int score, gained, answer = -1, right, wins; long num, answeredAt, lastSeen; int polls;
        boolean online(long now) { return polls > 0 || now - lastSeen < 6000; }
    }

    private final Assets assets;
    private final File usedFile, topicsFile;
    private final Random rnd = new Random();
    private final List<Round> rounds = new ArrayList<>();
    private final Set<Integer> used = new HashSet<>();
    private final Map<String, Player> players = new LinkedHashMap<>();
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private ServerSocket socket;
    private volatile boolean running;
    private int port;

    private long questionMs = 20000;
    private static final int PER_ROUND = 23;
    private boolean single = true;    // один раунд со всеми темами или три по темам
    private String phase = "lobby";
    private int round, index, step, correct;
    private List<List<Question>> game = new ArrayList<>();
    private String[] shown = new String[4];
    private List<String> names = new ArrayList<>();  // раунды текущей игры
    private long deadline;            // 0 — ждём без ограничения
    private long pausedLeft = -1;     // >= 0 — пауза
    private long version = 1;
    private String onlineKey = "";

    // морской бой
    static final long SUNK_MS = 4500;
    private long shotMs = 1000;       // карандаш обводит клетку, потом видно, попал или нет
    private boolean seaMode;          // что выбрано на первом экране
    private SeaBattle sea;
    private Player lastLoser;         // проигравший начинает следующую партию

    public GameServer(Assets assets, File dir) throws IOException {
        this.assets = assets;
        this.usedFile = new File(dir, "used.txt");
        this.topicsFile = new File(dir, "topics.txt");
        load();
    }

    public void setQuestionMs(long ms) { questionMs = ms; }
    public void setShotMs(long ms) { shotMs = ms; }
    public int port() { return port; }

    // ---------- запуск ----------

    public void start(int wanted) throws IOException {
        IOException last = null;
        for (int p = wanted; p < wanted + 10 && socket == null; p++) {
            try { socket = new ServerSocket(p); port = p; } catch (IOException e) { last = e; }
        }
        if (socket == null) throw last;
        running = true;
        pool.execute(new Runnable() { public void run() { acceptLoop(); } });
        pool.execute(new Runnable() { public void run() { tickLoop(); } });
    }

    public void stop() {
        running = false;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
        synchronized (this) { notifyAll(); }
        pool.shutdownNow();
    }

    private void acceptLoop() {
        while (running) {
            try {
                final Socket s = socket.accept();
                pool.execute(new Runnable() { public void run() { serve(s); } });
            } catch (Exception e) {
                if (!running) return;
            }
        }
    }

    private void tickLoop() {
        while (running) {
            try { Thread.sleep(100); } catch (InterruptedException e) { return; }
            synchronized (this) {
                long now = now();
                if (phase.equals("lobby")) {
                    for (java.util.Iterator<Player> it = players.values().iterator(); it.hasNext(); ) {
                        Player p = it.next();
                        if (!p.online(now) && now - p.lastSeen > 60000) { it.remove(); changed(); }
                    }
                }
                StringBuilder k = new StringBuilder();
                for (Player p : players.values()) k.append(p.online(now) ? '1' : '0');
                if (!k.toString().equals(onlineKey)) { onlineKey = k.toString(); changed(); }
                if (pausedLeft >= 0) continue;
                if (phase.equals("question") && allAnswered(now)) reveal();
                else if (deadline > 0 && now >= deadline) advance();
            }
        }
    }

    // ---------- ход игры ----------

    private static long now() { return System.nanoTime() / 1000000L; }

    private void changed() { version++; notifyAll(); }

    private void phase(String name, long ms) {
        phase = name;
        step++;
        deadline = ms > 0 ? now() + ms : 0;
        changed();
    }

    private boolean allAnswered(long now) {
        boolean any = false;
        for (Player p : players.values()) {
            if (p.answer >= 0) any = true;
            else if (p.online(now)) return false;
        }
        return any;
    }

    private void newGame() {
        game = new ArrayList<>();
        names = new ArrayList<>();
        List<Round> order = chosen();
        Collections.shuffle(order, rnd);
        if (single) {
            // поровну из каждой выбранной темы
            int k = Math.min(order.size(), PER_ROUND);
            List<Question> all = new ArrayList<>();
            for (int i = 0; i < k; i++) all.addAll(draw(order.get(i), PER_ROUND / k + (i < PER_ROUND % k ? 1 : 0)));
            game.add(arrange(all));
            names.add(k == 1 ? order.get(0).name : k == rounds.size() ? "Все темы" : "Темы вперемешку");
        } else {
            for (Round r : order.subList(0, Math.min(3, order.size()))) {
                game.add(arrange(draw(r, PER_ROUND)));
                names.add(r.name);
            }
        }
        for (Player p : players.values()) { p.score = 0; p.right = 0; p.gained = 0; p.answer = -1; }
        round = 0; index = 0;
        phase("intro", INTRO_MS);
    }

    private List<Round> chosen() {
        List<Round> l = new ArrayList<>();
        for (Round r : rounds) if (r.on) l.add(r);
        return l;
    }

    /** Случайные вопросы раздела, которых ещё не было. */
    private List<Question> draw(Round r, int n) {
        List<Question> fresh = new ArrayList<>();
        for (Question q : r.all) if (!used.contains(q.id)) fresh.add(q);
        Collections.shuffle(fresh, rnd);
        if (fresh.size() < n) {
            // новые закончились: берём остаток и начинаем раздел заново
            List<Question> old = new ArrayList<>(r.all);
            old.removeAll(fresh);
            Collections.shuffle(old, rnd);
            for (Question q : r.all) used.remove(q.id);
            fresh.addAll(old);
        }
        // одна и та же картина не должна попасться дважды за раунд
        List<Question> out = new ArrayList<>(), later = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (Question q : fresh) {
            boolean img = q.media.startsWith("img:");
            if (!img || seen.add(q.media.substring(q.media.lastIndexOf(':')))) out.add(q); else later.add(q);
        }
        out.addAll(later);
        return new ArrayList<>(out.subList(0, n));
    }

    private String key(Question q) {
        if (single && chosen().size() > 2) return q.topic;
        return q.theme.isEmpty() ? q.text + q.media : q.theme;
    }

    /** Порядок вопросов: одинаковые темы не идут подряд. */
    private List<Question> arrange(List<Question> in) {
        List<Question> rest = new ArrayList<>(in), out = new ArrayList<>();
        Collections.shuffle(rest, rnd);
        String last = "";
        while (!rest.isEmpty()) {
            Map<String, Integer> count = new HashMap<>();
            for (Question q : rest) count.put(key(q), count.getOrDefault(key(q), 0) + 1);
            Question best = null, any = null;
            for (Question q : rest) {
                if (key(q).equals(last)) continue;
                if (any == null) any = q;
                // тему, которой осталось больше половины, пора ставить сейчас
                if (best == null && count.get(key(q)) * 2 > rest.size()) best = q;
            }
            Question next = best != null ? best : any != null ? any : rest.get(0);
            rest.remove(next);
            out.add(next);
            last = key(next);
        }
        return out;
    }

    private void ask() {
        Question q = game.get(round).get(index);
        List<Integer> order = new ArrayList<>();
        shown = new String[q.num() ? 0 : q.answers.length];
        if (q.num()) correct = 0;
        for (int i = 0; i < shown.length; i++) order.add(i);
        // «Правда» всегда слева, остальные ответы перемешиваем
        if (q.answers[0].equals("Выдумка")) Collections.reverse(order);
        else if (!q.answers[0].equals("Правда")) Collections.shuffle(order, rnd);
        for (int i = 0; i < shown.length; i++) {
            shown[i] = q.answers[order.get(i)];
            if (order.get(i) == 0) correct = i;
        }
        for (Player p : players.values()) { p.answer = -1; p.gained = 0; }
        used.add(q.id);
        saveUsed();
        phase("question", time());
    }

    private Question current() { return game.get(round).get(index); }

    /** Число набирать дольше, чем нажать на ответ. */
    private long time() { return !game.isEmpty() && current().num() ? questionMs * 3 / 2 : questionMs; }

    /**
     * «Кто ближе»: ближайший получает 10, точный ответ — 15, почти попавшие — 5.
     * Дальше answer = 0 у победителя и 1 у остальных ответивших.
     */
    private void closest() {
        long value = Long.parseLong(current().answers[0]), best = Long.MAX_VALUE;
        boolean year = current().unit.equals("год");
        for (Player p : players.values()) if (p.answer >= 0) best = Math.min(best, Math.abs(p.num - value));
        for (Player p : players.values()) {
            p.gained = 0;
            if (p.answer < 0) continue;
            long d = Math.abs(p.num - value);
            // одному игроку не с кем соревноваться: нужно просто попасть рядом
            boolean win = d == best && (players.size() > 1 || (year ? d <= 10 : d * 100 <= value * 15));
            boolean near = year ? d <= 5 : d * 100 <= value * 5;
            p.answer = win ? 0 : 1;
            int points = d == 0 ? 15 : win ? 10 : near ? 5 : 0;
            p.gained = doubled() ? points * 2 : points;
            p.score += p.gained;
            if (win) p.right++;
        }
        phase("reveal", REVEAL_MS);
    }

    private void reveal() {
        if (current().num()) { closest(); return; }
        for (Player p : players.values()) {
            p.gained = 0;
            if (p.answer == correct) {
                long left = Math.max(0, deadline - p.answeredAt);
                int points = 10 + (int) Math.round(5.0 * left / questionMs);
                p.gained = doubled() ? points * 2 : points;
                p.score += p.gained;
                p.right++;
            }
        }
        phase("reveal", REVEAL_MS);
    }

    private boolean doubled() { return game.size() > 1 && lastRound(); }

    private boolean lastRound() { return round == game.size() - 1; }

    /** Следующий шаг: по таймеру, кнопке OK или кнопке на телефоне. */
    private void advance() {
        switch (phase) {
            case "lobby": if (seaMode) newBattle(); else if (!players.isEmpty() && !chosen().isEmpty()) newGame(); break;
            case "intro": ask(); break;
            case "question": reveal(); break;
            case "reveal":
                if (index + 1 < game.get(round).size()) { index++; ask(); }
                else if (lastRound()) phase("final", 0);
                else phase("roundEnd", ROUND_END_MS);
                break;
            case "roundEnd": round++; index = 0; phase("intro", INTRO_MS); break;
            case "final": toLobby(); break;
            case "seaShot":
                if (sea.resolve() == SeaBattle.SUNK) phase("seaSunk", SUNK_MS); else phase("seaFire", 0);
                break;
            case "seaSunk":
                if (sea.over()) {
                    sea.sides[sea.turn].p.wins++;
                    lastLoser = sea.sides[1 - sea.turn].p;
                    phase("seaWin", 0);
                } else phase("seaFire", 0);
                break;
            case "seaWin": if (!newBattle()) toLobby(); break;
            default: break;
        }
    }

    /** Морской бой начинают первые двое, кто на связи. */
    private boolean newBattle() {
        List<Player> two = new ArrayList<>();
        // реванш играют те же двое, даже если подключился кто-то ещё
        if (phase.equals("seaWin")) for (SeaBattle.Side d : sea.sides) if (d.p.online(now())) two.add(d.p);
        for (Player p : players.values()) if (two.size() < 2 && p.online(now()) && !two.contains(p)) two.add(p);
        if (two.size() < 2) return false;
        int first = two.contains(lastLoser) ? two.indexOf(lastLoser) : rnd.nextInt(2);
        sea = new SeaBattle(two.get(0), two.get(1), first);
        phase("seaPlace", 0);
        return true;
    }

    private void toLobby() {
        pausedLeft = -1;
        sea = null;
        for (Player p : players.values()) { p.score = 0; p.answer = -1; p.gained = 0; }
        phase("lobby", 0);
    }

    public synchronized void pause(boolean on) {
        if (on && pausedLeft < 0 && !phase.equals("lobby") && !phase.equals("final") && !phase.equals("seaWin")) {
            pausedLeft = deadline > 0 ? Math.max(0, deadline - now()) : 0;
            changed();
        } else if (!on && pausedLeft >= 0) {
            long shift = deadline > 0 ? now() + pausedLeft - deadline : 0;
            if (deadline > 0) deadline += shift;
            // ответы, данные до паузы, сохраняют своё время
            for (Player p : players.values()) p.answeredAt += shift;
            pausedLeft = -1;
            changed();
        }
    }

    // ---------- запросы ----------

    private synchronized String command(String path, Map<String, String> q, boolean local) {
        Player me = players.get(q.getOrDefault("id", ""));
        if (me != null) me.lastSeen = now();
        switch (path) {
            case "/api/join": {
                String id = q.getOrDefault("id", "");
                String name = q.getOrDefault("name", "").trim().replaceAll("\\s+", " ");
                if (!id.matches("[a-z0-9]{8,40}") || name.isEmpty()) return "{\"error\":\"Введите имя\"}";
                if (name.codePointCount(0, name.length()) > 14) name = name.substring(0, name.offsetByCodePoints(0, 14));
                for (Player p : players.values())
                    if (!p.id.equals(id) && p.name.equalsIgnoreCase(name)) {
                        if (p.online(now())) return "{\"error\":\"Это имя уже занято\"}";
                        // тот же игрок вернулся с другого браузера
                        players.remove(p.id);
                        p.id = id; me = p;
                        players.put(id, p);
                        break;
                    }
                if (me == null) {
                    if (players.size() >= MAX_PLAYERS) return "{\"error\":\"Все места заняты\"}";
                    me = new Player(); me.id = id;
                    players.put(id, me);
                }
                me.name = name; me.lastSeen = now();
                changed();
                return "{\"ok\":true}";
            }
            case "/api/answer":
                if (me != null && pausedLeft < 0 && phase.equals("question") && me.answer < 0
                        && String.valueOf(step).equals(q.get("step"))) {
                    String a = q.getOrDefault("a", ""), n = q.getOrDefault("n", "");
                    if (current().num()) {
                        if (n.matches("\\d{1,9}")) { me.num = Long.parseLong(n); me.answer = 0; me.answeredAt = now(); changed(); }
                        return "{\"ok\":true}";
                    }
                    if (a.matches("[0-3]") && a.charAt(0) - '0' < shown.length) { me.answer = a.charAt(0) - '0'; me.answeredAt = now(); changed(); }
                }
                return "{\"ok\":true}";
            case "/api/leave":
                if (me != null && (sea == null || sea.sideOf(me) < 0)) { players.remove(me.id); changed(); }
                return "{\"ok\":true}";
            case "/api/next":
                // step защищает от двойного нажатия; вопрос с телефона не пропустить
                if ((local || me != null) && pausedLeft < 0 && String.valueOf(step).equals(q.get("step"))
                        && !(phase.equals("question")) && (local || !phase.equals("intro"))
                        && !phase.equals("seaPlace") && !phase.equals("seaFire") && !phase.equals("seaShot")
                        && (local || !phase.equals("seaSunk"))) advance();
                return "{\"ok\":true}";
            case "/api/mode":
                if ((local || me != null) && phase.equals("lobby")) { seaMode = "sea".equals(q.get("m")); changed(); }
                return "{\"ok\":true}";
            case "/api/fleet": {
                int i = sea == null ? -1 : sea.sideOf(me);
                if (i < 0 || pausedLeft >= 0 || !phase.equals("seaPlace") || !String.valueOf(step).equals(q.get("step"))) return "{\"ok\":false}";
                if (!sea.place(i, q.getOrDefault("f", ""), "1".equals(q.get("ready")))) return "{\"ok\":false}";
                if (sea.allReady()) phase("seaFire", 0); else changed();
                return "{\"ok\":true}";
            }
            case "/api/fire": {
                int i = sea == null ? -1 : sea.sideOf(me);
                String c = q.getOrDefault("c", "");
                if (i < 0 || pausedLeft >= 0 || !phase.equals("seaFire") || !String.valueOf(step).equals(q.get("step"))
                        || !c.matches("\\d{1,2}") || !sea.canFire(i, Integer.parseInt(c))) return "{\"ok\":false}";
                sea.aim = Integer.parseInt(c);
                phase("seaShot", shotMs);
                return "{\"ok\":true}";
            }
            case "/api/enough":
                if (me != null && phase.equals("seaWin")) toLobby();
                return "{\"ok\":true}";
            case "/api/length":
                if (local && phase.equals("lobby")) { single = !"3".equals(q.get("n")); changed(); }
                return "{\"ok\":true}";
            case "/api/topic":
                if (local && phase.equals("lobby")) {
                    String t = q.getOrDefault("i", "");
                    boolean all = chosen().size() < rounds.size();
                    if (t.equals("all")) for (Round r : rounds) r.on = all;
                    else if (t.matches("\\d{1,2}") && Integer.parseInt(t) < rounds.size()) {
                        Round r = rounds.get(Integer.parseInt(t));
                        r.on = !r.on;
                    }
                    saveTopics();
                    changed();
                }
                return "{\"ok\":true}";
            case "/api/pause": if (local) pause("1".equals(q.get("on"))); return "{\"ok\":true}";
            case "/api/stop": if (local) toLobby(); return "{\"ok\":true}";
            default: return null;
        }
    }

    private synchronized String state(String id, long seen) {
        Player me = players.get(id);
        long until = now() + 15000;
        if (me != null) { me.polls++; me.lastSeen = now(); }
        try {
            while (running && version == seen && now() < until) wait(Math.max(1, until - now()));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            if (me != null) { me.polls--; me.lastSeen = now(); }
        }
        return stateJson(id);
    }

    private String stateJson(String id) {
        long now = now();
        boolean open = phase.equals("reveal");
        boolean asking = phase.equals("question") || open;
        StringBuilder s = new StringBuilder("{");
        s.append("\"v\":").append(version).append(",\"phase\":").append(str(phase)).append(",\"step\":").append(step);
        s.append(",\"paused\":").append(pausedLeft >= 0);
        s.append(",\"left\":").append(pausedLeft >= 0 ? pausedLeft : deadline > 0 ? Math.max(0, deadline - now) : 0);
        s.append(",\"total\":").append(time()).append(",\"perRound\":").append(PER_ROUND);
        s.append(",\"round\":").append(round).append(",\"index\":").append(index);
        s.append(",\"last\":").append(!game.isEmpty() && doubled());
        s.append(",\"rounds\":[");
        for (int i = 0; i < names.size(); i++) s.append(i > 0 ? "," : "").append(str(names.get(i)));
        s.append(']');
        if (phase.equals("lobby")) {
            s.append(",\"single\":").append(single).append(",\"topics\":[");
            for (int i = 0; i < rounds.size(); i++)
                s.append(i > 0 ? "," : "").append("{\"name\":").append(str(rounds.get(i).name)).append(",\"on\":").append(rounds.get(i).on).append('}');
            s.append(']');
        }
        s.append(",\"seaMode\":").append(seaMode);
        if (sea != null) s.append(",\"sea\":").append(sea.json(sea.sideOf(players.get(id)), now, phase.equals("seaPlace")));
        String ip = address();
        s.append(",\"url\":").append(str(ip == null ? "" : "http://" + ip + ":" + port));
        if (asking) {
            Question q = game.get(round).get(index);
            s.append(",\"topic\":").append(str(q.topic)).append(",\"q\":").append(str(q.text)).append(",\"answers\":[");
            for (int i = 0; i < shown.length; i++) s.append(i > 0 ? "," : "").append(str(shown[i]));
            s.append(']');
            if (q.num()) s.append(",\"unit\":").append(str(q.unit));
            if (q.num() && open) s.append(",\"value\":").append(q.answers[0]);
            if (q.media.startsWith("mel:")) s.append(",\"mel\":").append(str(q.media.substring(4)));
            if (q.media.startsWith("img:")) s.append(",\"img\":").append(str("p-" + q.media.split(":")[open ? 2 : 1] + ".jpg"));
            if (open) s.append(",\"correct\":").append(correct).append(",\"fact\":").append(str(q.fact));
        }
        s.append(",\"players\":[");
        boolean first = true;
        for (Player p : players.values()) {
            if (!first) s.append(',');
            first = false;
            s.append("{\"name\":").append(str(p.name)).append(",\"score\":").append(p.score)
             .append(",\"right\":").append(p.right).append(",\"online\":").append(p.online(now))
             .append(",\"answered\":").append(p.answer >= 0);
            if (open) s.append(",\"answer\":").append(p.answer).append(",\"gained\":").append(p.gained);
            if (asking && p.answer >= 0 && (open || p.id.equals(id)) && current().num()) s.append(",\"num\":").append(p.num);
            if (p.id.equals(id)) s.append(",\"me\":true,\"mine\":").append(p.answer);
            s.append('}');
        }
        return s.append("]}").toString();
    }

    private void serve(Socket s) {
        try (Socket c = s) {
            c.setSoTimeout(10000);
            BufferedReader in = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.ISO_8859_1), 2048);
            String line = readLine(in);
            if (line == null) return;
            String[] parts = line.split(" ");
            if (parts.length < 2) return;
            for (int i = 0; i < 100; i++) { String h = readLine(in); if (h == null || h.isEmpty()) break; }
            String target = parts[1];
            int m = target.indexOf('?');
            String path = m < 0 ? target : target.substring(0, m);
            Map<String, String> q = query(m < 0 ? "" : target.substring(m + 1));
            boolean local = c.getInetAddress().isLoopbackAddress();
            boolean post = parts[0].equals("POST");

            if (path.equals("/api/state")) {
                long seen = 0;
                try { seen = Long.parseLong(q.getOrDefault("v", "0")); } catch (NumberFormatException ignored) { }
                send(c, 200, "application/json; charset=utf-8", state(q.getOrDefault("id", ""), seen).getBytes(StandardCharsets.UTF_8));
            } else if (path.startsWith("/api/")) {
                String r = post ? command(path, q, local) : null;
                send(c, r == null ? 404 : 200, "application/json; charset=utf-8", (r == null ? "{}" : r).getBytes(StandardCharsets.UTF_8));
            } else {
                String f = path.equals("/") ? "phone.html" : path.equals("/tv") ? "tv.html" : path.substring(1);
                if (!f.matches("[a-z0-9-]+\\.(html|js|css|woff2|png|jpg)")) { send(c, 404, "text/plain", new byte[0]); return; }
                byte[] body;
                try (InputStream a = assets.open("www/" + f)) { body = readAll(a); }
                catch (IOException e) { send(c, 404, "text/plain", new byte[0]); return; }
                String type = f.endsWith("html") ? "text/html; charset=utf-8" : f.endsWith("css") ? "text/css; charset=utf-8"
                        : f.endsWith("js") ? "text/javascript; charset=utf-8" : f.endsWith("jpg") ? "image/jpeg" : f.endsWith("png") ? "image/png" : "font/woff2";
                send(c, 200, type, body);
            }
        } catch (Exception ignored) {
            // телефон закрыл страницу — это нормально
        }
    }

    private static String readLine(BufferedReader in) throws IOException {
        StringBuilder b = new StringBuilder();
        int ch;
        while ((ch = in.read()) >= 0) {
            if (ch == '\n') return b.toString();
            if (ch != '\r') b.append((char) ch);
            if (b.length() > 8000) throw new IOException("слишком длинный запрос");
        }
        return b.length() == 0 ? null : b.toString();
    }

    private static void send(Socket c, int code, String type, byte[] body) throws IOException {
        OutputStream o = c.getOutputStream();
        o.write(("HTTP/1.1 " + code + (code == 200 ? " OK" : " Not Found") + "\r\nContent-Type: " + type
                + "\r\nContent-Length: " + body.length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n")
                .getBytes(StandardCharsets.ISO_8859_1));
        o.write(body);
        o.flush();
    }

    private static Map<String, String> query(String s) throws IOException {
        Map<String, String> r = new HashMap<>();
        for (String kv : s.split("&")) {
            int e = kv.indexOf('=');
            if (e > 0) {
                try { r.put(kv.substring(0, e), URLDecoder.decode(kv.substring(e + 1), "UTF-8")); }
                catch (IllegalArgumentException ignored) { }
            }
        }
        return r;
    }

    static String str(String v) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : v.toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 32) b.append(' ');
            else b.append(c);
        }
        return b.append('"').toString();
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
        return o.toByteArray();
    }

    private String cachedIp;
    private long ipAt = -100000;

    /** Адрес телевизора в домашней сети: сначала кабель и Wi-Fi, потом остальные. */
    private String address() {
        if (now() - ipAt < 3000) return cachedIp;
        ipAt = now();
        String best = null;
        int rank = 99;
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                String name = n.getName();
                int r = name.startsWith("eth") ? 0 : name.startsWith("wlan") ? 1 : name.startsWith("tun") || name.startsWith("p2p") ? 5 : 3;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && !a.isLinkLocalAddress()) {
                        int x = a.isSiteLocalAddress() ? r : r + 10;
                        if (x < rank) { best = a.getHostAddress(); rank = x; }
                    }
            }
        } catch (IOException ignored) { }
        cachedIp = best;
        return best;
    }

    // ---------- вопросы ----------

    private void load() throws IOException {
        String text;
        try (InputStream in = assets.open("questions.txt")) { text = new String(readAll(in), StandardCharsets.UTF_8); }
        Round r = null;
        String theme = "";
        for (String l : text.split("\n")) {
            l = l.trim();
            if (l.isEmpty() || l.startsWith("#")) continue;
            if (l.startsWith("[")) { r = new Round(); theme = ""; r.name = l.substring(1, l.length() - 1); rounds.add(r); continue; }
            if (l.startsWith("~")) { theme = l.substring(1).trim(); continue; }
            String[] p = l.split("\\|", -1);
            if (r == null || p.length != 7) throw new IOException("Ошибка в вопросе: " + l);
            Question q = new Question();
            q.media = p[6];
            q.id = (p[0] + '|' + p[1] + (p[6].isEmpty() ? "" : '|' + p[6])).hashCode();
            q.theme = theme;
            q.topic = r.name;
            q.text = p[0]; q.fact = p[5];
            if (q.num()) { q.unit = p[2]; Long.parseLong(p[1]); }
            q.answers = q.num() ? new String[]{p[1]} : p[3].isEmpty() ? new String[]{p[1], p[2]} : new String[]{p[1], p[2], p[3], p[4]};
            r.all.add(q);
        }
        if (topicsFile.exists()) {
            try (InputStream in = new FileInputStream(topicsFile)) {
                List<String> off = java.util.Arrays.asList(new String(readAll(in), StandardCharsets.UTF_8).split("\n"));
                for (Round x : rounds) x.on = !off.contains(x.name);
            } catch (IOException ignored) { }
        }
        if (usedFile.exists()) {
            try (InputStream in = new FileInputStream(usedFile)) {
                for (String s : new String(readAll(in), StandardCharsets.UTF_8).split("\n"))
                    if (!s.isEmpty()) used.add(Integer.parseInt(s.trim()));
            } catch (Exception e) { used.clear(); }
        }
    }

    private void saveTopics() {
        StringBuilder b = new StringBuilder();
        for (Round r : rounds) if (!r.on) b.append(r.name).append('\n');
        try (FileOutputStream o = new FileOutputStream(topicsFile)) { o.write(b.toString().getBytes(StandardCharsets.UTF_8)); }
        catch (IOException ignored) { }
    }

    private void saveUsed() {
        StringBuilder b = new StringBuilder();
        for (int i : used) b.append(i).append('\n');
        try (FileOutputStream o = new FileOutputStream(usedFile)) { o.write(b.toString().getBytes(StandardCharsets.UTF_8)); }
        catch (IOException ignored) { }
    }
}
