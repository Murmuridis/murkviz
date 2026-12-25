package nl.mikem.murkviz;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import java.io.IOException;
import java.io.InputStream;

/** Экран телевизора: запускает сервер игры и показывает его страницу. */
public class MainActivity extends Activity {
    private WebView web;
    private volatile GameServer server;
    private volatile boolean closed;
    private Updater updater;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            web = new WebView(this);
        } catch (RuntimeException e) {
            message("Обновите «Android System WebView» в Google Play: без него МурКвиз не запустится.");
            return;
        }
        updater = new Updater(this);
        web.setBackgroundColor(Color.rgb(12, 42, 39));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "TV");
        setContentView(web);
        fullscreen();
        new Thread(new Runnable() { public void run() { startServer(); } }).start();
    }

    private void startServer() {
        try {
            GameServer g = new GameServer(new GameServer.Assets() {
                public InputStream open(String path) throws IOException { return getAssets().open(path); }
            }, getFilesDir());
            g.start(8099);
            server = g;
            if (closed) { g.stop(); return; }
            final String url = "http://127.0.0.1:" + g.port() + "/tv";
            runOnUiThread(new Runnable() { public void run() { if (!closed) web.loadUrl(url); } });
        } catch (final IOException e) {
            runOnUiThread(new Runnable() { public void run() { message("Игра не запустилась: " + e.getMessage()); } });
        }
    }

    private void message(String text) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(24);
        t.setPadding(80, 80, 80, 80);
        setContentView(t);
    }

    private class Bridge {
        @JavascriptInterface
        public void exit() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }

        /** Состояние обновления в JSON, страница опрашивает его сама. */
        @JavascriptInterface
        public String update() { return updater.json(); }

        @JavascriptInterface
        public void checkUpdate() { updater.startCheck(); }

        @JavascriptInterface
        public void installUpdate() { runOnUiThread(new Runnable() { public void run() { updater.startInstall(); } }); }
    }

    /** Кольцо, OK и «Назад» на пульте. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        String k = null;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_NUMPAD_ENTER: k = "ok"; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: k = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: k = "right"; break;
            case KeyEvent.KEYCODE_DPAD_UP: k = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: k = "down"; break;
            case KeyEvent.KEYCODE_BACK: k = "back"; break;
            default: break;
        }
        if (k == null || web == null || server == null) return super.dispatchKeyEvent(e);
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0)
            web.evaluateJavascript("window.remote&&remote('" + k + "')", null);
        return true;
    }

    private void fullscreen() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullscreen();
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (server != null) server.pause(true);   // ушли на главный экран — игра ждёт
        if (web != null) web.onPause();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (web != null) web.onResume();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (Updater.INSTALL.equals(i.getAction()) && updater != null) updater.answer(i);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (updater != null) updater.resumed();
    }

    @Override
    protected void onDestroy() {
        closed = true;
        if (server != null) server.stop();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
