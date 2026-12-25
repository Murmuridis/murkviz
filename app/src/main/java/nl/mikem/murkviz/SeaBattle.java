package nl.mikem.murkviz;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Морской бой: правила и счёт. Ничего не знает о сети и экранах. */
class SeaBattle {
    static final int MISS = 0, HIT = 1, SUNK = 2;

    static class Side {
        final GameServer.Player p;
        List<int[]> ships = new ArrayList<>();   // x, y, палубы, 1 — вертикально
        boolean ready;
        final char[] marks = new char[100];      // . пусто, o мимо, h рядом с потопленным, x попадание
        int shots, hits;
        Side(GameServer.Player p) { this.p = p; Arrays.fill(marks, '.'); }

        boolean sunk(int[] s) {
            for (int c : cells(s)) if (marks[c] != 'x') return false;
            return true;
        }
        int afloat() { int n = 0; for (int[] s : ships) if (!sunk(s)) n++; return n; }
    }

    final Side[] sides;
    int turn, aim = -1;
    int lastCell = -1, lastResult, lastBy, lastSize;

    SeaBattle(GameServer.Player a, GameServer.Player b, int first) {
        sides = new Side[]{new Side(a), new Side(b)};
        turn = first;
    }

    int sideOf(GameServer.Player p) { return p == null ? -1 : sides[0].p == p ? 0 : sides[1].p == p ? 1 : -1; }

    static int[] cells(int[] s) {
        int[] c = new int[s[2]];
        for (int i = 0; i < c.length; i++) c[i] = s[3] == 1 ? (s[1] + i) * 10 + s[0] : s[1] * 10 + s[0] + i;
        return c;
    }

    /** Корабли из строки «xyNv,xyNv»; null, если расстановка против правил. */
    static List<int[]> parse(String f) {
        List<int[]> out = new ArrayList<>();
        if (f.isEmpty()) return out;
        if (!f.matches("\\d\\d[1-4][01](,\\d\\d[1-4][01]){0,9}")) return null;
        int[] count = new int[5];
        boolean[] busy = new boolean[100];
        for (String t : f.split(",")) {
            int[] s = {t.charAt(0) - '0', t.charAt(1) - '0', t.charAt(2) - '0', t.charAt(3) - '0'};
            if (++count[s[2]] > 5 - s[2]) return null;
            if ((s[3] == 1 ? s[1] : s[0]) + s[2] > 10) return null;
            for (int c : cells(s)) if (near(busy, c)) return null;
            for (int c : cells(s)) busy[c] = true;
            out.add(s);
        }
        return out;
    }

    private static boolean near(boolean[] busy, int c) {
        for (int y = Math.max(0, c / 10 - 1); y <= Math.min(9, c / 10 + 1); y++)
            for (int x = Math.max(0, c % 10 - 1); x <= Math.min(9, c % 10 + 1); x++) if (busy[y * 10 + x]) return true;
        return false;
    }

    boolean place(int side, String f, boolean ready) {
        List<int[]> l = parse(f);
        if (l == null || ready && l.size() != 10) return false;
        sides[side].ships = l;
        sides[side].ready = ready;
        return true;
    }

    boolean allReady() { return sides[0].ready && sides[1].ready; }

    boolean canFire(int side, int c) { return side == turn && aim < 0 && c >= 0 && c < 100 && sides[1 - side].marks[c] == '.'; }

    /** Чем закончился выстрел по клетке aim. После промаха ход переходит. */
    int resolve() {
        Side me = sides[turn], foe = sides[1 - turn];
        int c = aim;
        aim = -1;
        me.shots++;
        lastCell = c; lastBy = turn; lastResult = MISS; lastSize = 0;
        for (int[] s : foe.ships) {
            boolean here = false;
            for (int k : cells(s)) if (k == c) here = true;
            if (!here) continue;
            foe.marks[c] = 'x';
            me.hits++;
            lastSize = s[2];
            lastResult = HIT;
            if (foe.sunk(s)) {
                lastResult = SUNK;
                for (int k : cells(s))
                    for (int y = Math.max(0, k / 10 - 1); y <= Math.min(9, k / 10 + 1); y++)
                        for (int x = Math.max(0, k % 10 - 1); x <= Math.min(9, k % 10 + 1); x++)
                            if (foe.marks[y * 10 + x] == '.') foe.marks[y * 10 + x] = 'h';
            }
            return lastResult;
        }
        foe.marks[c] = 'o';
        turn = 1 - turn;
        return MISS;
    }

    boolean over() { return sides[0].afloat() == 0 || sides[1].afloat() == 0; }

    /** Что видит игрок viewer (-1 — телевизор): чужие корабли только потопленные. */
    String json(int viewer, long now, boolean placing) {
        StringBuilder s = new StringBuilder("{\"me\":").append(viewer).append(",\"turn\":").append(turn).append(",\"aim\":").append(aim);
        if (lastCell >= 0)
            s.append(",\"last\":{\"c\":").append(lastCell).append(",\"r\":").append(lastResult).append(",\"by\":").append(lastBy)
             .append(",\"n\":").append(lastResult == SUNK || viewer == 1 - lastBy ? lastSize : 0).append('}');
        s.append(",\"sides\":[");
        for (int i = 0; i < 2; i++) {
            Side d = sides[i];
            int[] n = new int[5];
            for (int[] k : d.ships) n[k[2]]++;
            s.append(i > 0 ? "," : "").append("{\"name\":").append(GameServer.str(d.p.name)).append(",\"online\":").append(d.p.online(now))
             .append(",\"wins\":").append(d.p.wins).append(",\"ready\":").append(d.ready)
             .append(",\"placed\":[").append(n[1]).append(',').append(n[2]).append(',').append(n[3]).append(',').append(n[4]).append(']')
             .append(",\"afloat\":").append(placing ? 10 : d.afloat()).append(",\"shots\":").append(d.shots).append(",\"hits\":").append(d.hits)
             .append(",\"marks\":\"").append(d.marks).append("\",\"ships\":[");
            boolean first = true;
            for (int[] k : d.ships) {
                boolean dead = !placing && d.sunk(k);
                if (!dead && viewer != i) continue;
                s.append(first ? "" : ",").append('[').append(k[0]).append(',').append(k[1]).append(',').append(k[2]).append(',').append(k[3]).append(',').append(dead ? 1 : 0).append(']');
                first = false;
            }
            s.append("]}");
        }
        return s.append("]}").toString();
    }
}
