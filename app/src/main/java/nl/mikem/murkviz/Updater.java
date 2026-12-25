package nl.mikem.murkviz;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Обновление с GitHub: проверка, загрузка со сверкой SHA-256, установка с подтверждением на экране. */
class Updater {
    private static final String BASE = "https://github.com/Murmuridis/murkviz/releases/download/latest/";
    static final String INSTALL = "nl.mikem.murkviz.INSTALL";

    private final Activity app;
    private int code;
    private String version = "";
    // idle, checking, latest, available, loading, perm, installing, error
    private volatile String state = "idle", message = "", next = "", notes = "", sha = "";
    private volatile int percent;
    private volatile boolean auto;   // продолжаем после выдачи разрешения: экран обновления нужно открыть
    private volatile boolean busy;

    Updater(Activity a) {
        app = a;
        try {
            PackageInfo p = a.getPackageManager().getPackageInfo(a.getPackageName(), 0);
            code = p.versionCode;
            version = p.versionName;
        } catch (PackageManager.NameNotFoundException ignored) { }
    }

    String json() {
        return "{\"state\":" + GameServer.str(state) + ",\"version\":" + GameServer.str(version) + ",\"next\":" + GameServer.str(next)
                + ",\"notes\":" + GameServer.str(notes) + ",\"message\":" + GameServer.str(message) + ",\"percent\":" + percent + ",\"auto\":" + auto + "}";
    }

    private void run(final boolean install) {
        synchronized (this) { if (busy) return; busy = true; }
        new Thread(new Runnable() {
            public void run() {
                try {
                    if (install) download(); else check();
                } catch (Exception e) {
                    fail(install ? "Не удалось скачать обновление. Проверьте интернет и попробуйте ещё раз."
                                 : "Не удалось проверить обновление. Проверьте интернет на телевизоре.");
                } finally { busy = false; }
            }
        }).start();
    }

    void check() throws Exception {
        state = "checking"; message = "";
        JSONObject j = new JSONObject(new String(read(open(BASE + "version.json")), "UTF-8"));
        next = j.getString("name");
        notes = j.optString("notes");
        sha = j.optString("sha256");
        state = j.getInt("code") > code ? "available" : "latest";
    }

    void startCheck() { run(false); }

    void startInstall() {
        if (!allowed()) {
            state = "perm";
            waiting(System.currentTimeMillis());
            try {
                app.startActivity(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + app.getPackageName())));
            } catch (RuntimeException e) {
                message = "Откройте настройки телевизора: Приложения → Безопасность и ограничения → Неизвестные источники, и включите МурКвиз.";
            }
            return;
        }
        run(true);
    }

    /** Вернулись из настроек: если установку разрешили, продолжаем сами. */
    void resumed() {
        long asked = app.getPreferences(0).getLong("asked", 0);
        if (asked == 0 || !allowed()) return;
        waiting(0);
        if (Math.abs(System.currentTimeMillis() - asked) < 10 * 60000L) { state = "checking"; auto = true; run(true); }
    }

    // Время запоминаем на диске: выдав разрешение, Android может перезапустить приложение
    private void waiting(long time) { app.getPreferences(0).edit().putLong("asked", time).commit(); }

    private boolean allowed() {
        try {   // метод появился в Android 8, а собираем мы по более старой библиотеке
            return (Boolean) PackageManager.class.getMethod("canRequestPackageInstalls").invoke(app.getPackageManager());
        } catch (Exception e) { return true; }
    }

    private void download() throws Exception {
        check();
        if (!state.equals("available")) return;
        percent = 0;
        state = "loading";
        File f = new File(app.getCacheDir(), "update.apk");
        HttpURLConnection c = open(BASE + "murkviz.apk");
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        long total = c.getContentLength(), done = 0;
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
            byte[] b = new byte[65536];
            int n;
            while ((n = in.read(b)) > 0) {
                out.write(b, 0, n);
                md.update(b, 0, n);
                done += n;
                if (total > 0) percent = (int) (done * 100 / total);
            }
        }
        StringBuilder h = new StringBuilder();
        for (byte x : md.digest()) h.append(String.format("%02x", x));
        if (!h.toString().equals(sha)) {
            f.delete();
            fail("Файл скачался не полностью или прямо сейчас выходит новая версия. Попробуйте через пару минут.");
            return;
        }
        state = "installing";
        try { install(f); }
        catch (Exception e) { fail("Телевизор не принял файл обновления: " + e.getMessage()); }
    }

    private void install(File f) throws IOException {
        PackageInstaller pi = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(app.getPackageName());
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("murkviz", 0, f.length())) {
                byte[] b = new byte[65536];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                s.fsync(out);
            }
            // Ответ установщика приходит в открытый экран: оттуда можно показать окно подтверждения.
            // 0x02000000 — FLAG_MUTABLE: с Android 12 без него система не сможет дописать итог
            Intent i = new Intent(app, MainActivity.class).setAction(INSTALL);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 31 ? 0x02000000 : 0);
            s.commit(PendingIntent.getActivity(app, 1, i, flags).getIntentSender());
        }
        f.delete();
    }

    void answer(Intent i) {
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        String text = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
            try {
                app.startActivity(ask);
                return;
            } catch (RuntimeException e) { status = PackageInstaller.STATUS_FAILURE; text = "не открылось окно установки"; }
        }
        if (status == PackageInstaller.STATUS_FAILURE_ABORTED) { state = "available"; message = "Установка отменена."; }
        else if (status != PackageInstaller.STATUS_SUCCESS) fail("Обновление не установилось" + (text == null ? "." : ": " + text));
    }

    private void fail(String m) { message = m; state = "error"; }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c;
    }

    private static byte[] read(HttpURLConnection c) throws IOException {
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        }
    }
}
