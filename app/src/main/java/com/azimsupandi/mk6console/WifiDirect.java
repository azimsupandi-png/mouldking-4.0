package com.azimsupandi.mk6console;

import android.content.Context;
import android.net.wifi.WifiManager;
import android.net.wifi.p2p.WifiP2pConfig;
import android.net.wifi.p2p.WifiP2pGroup;
import android.net.wifi.p2p.WifiP2pManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONObject;

import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Build 294: Settings › Connection › Wifi direct.
 *
 * This phone makes its own WiFi network (a WiFi Direct group, this phone is the group owner at 192.168.49.1)
 * so an old phone running MK6 IP Camera can join it where there is no WiFi router. The old phone joins it
 * once like any WiFi network (name + password) and remembers it. The camera app needs no change: it still
 * serves its video on port 8080, and {@link #find(int)} looks for it on 192.168.49.2 to .254.
 *
 * Everything reports back to the page through the listener as JSON:
 *   {"type":"state","state":"on","name":"DIRECT-MK-Camera","pass":"..."}
 *   {"type":"state","state":"off"} / {"type":"state","state":"error","why":"wifi|perm|unsupported|busy|old"}
 *   {"type":"cam","addr":"192.168.49.23:8080"} or {"type":"cam","addr":""} when nothing answered
 */
final class WifiDirect {

    interface Listener { void send(String json); }

    private final Context ctx;
    private final Listener out;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WifiP2pManager p2p;
    private WifiP2pManager.Channel ch;
    private volatile boolean on;
    private volatile boolean finding;

    WifiDirect(Context ctx, Listener out) {
        this.ctx = ctx.getApplicationContext();
        this.out = out;
    }

    private void state(String st, String why, String name, String pass) {
        try {
            JSONObject o = new JSONObject();
            o.put("type", "state");
            o.put("state", st);
            if (why != null) o.put("why", why);
            if (name != null) o.put("name", name);
            if (pass != null) o.put("pass", pass);
            out.send(o.toString());
        } catch (Exception ignored) {
        }
    }

    private boolean ready() {
        if (p2p == null) {
            p2p = (WifiP2pManager) ctx.getSystemService(Context.WIFI_P2P_SERVICE);
            if (p2p == null) return false;
            ch = p2p.initialize(ctx, Looper.getMainLooper(), () -> {
                ch = null;
                if (on) { on = false; state("off", "lost", null, null); }
            });
        }
        return ch != null;
    }

    /** Must be called with the permission already granted (the activity checks it first). */
    @SuppressWarnings("MissingPermission")
    void start(String name, String pass) {
        main.post(() -> {
            try {
                if (!ctx.getPackageManager().hasSystemFeature("android.hardware.wifi.direct") || !ready()) {
                    state("error", "unsupported", null, null);
                    return;
                }
                WifiManager wm = (WifiManager) ctx.getSystemService(Context.WIFI_SERVICE);
                if (wm != null && !wm.isWifiEnabled()) {
                    state("error", "wifi", null, null);
                    return;
                }
                // Start clean: an old group from this app (or a stale one) would keep the old password.
                p2p.removeGroup(ch, new WifiP2pManager.ActionListener() {
                    @Override public void onSuccess() { make(name, pass); }
                    @Override public void onFailure(int r) { make(name, pass); }
                });
            } catch (SecurityException e) {
                state("error", "perm", null, null);
            } catch (RuntimeException e) {
                state("error", "unsupported", null, null);
            }
        });
    }

    @SuppressWarnings("MissingPermission")
    private void make(String name, String pass) {
        WifiP2pManager.ActionListener al = new WifiP2pManager.ActionListener() {
            @Override public void onSuccess() { main.postDelayed(() -> report(0), 600); }
            @Override public void onFailure(int r) {
                state("error", r == WifiP2pManager.BUSY ? "busy" : r == WifiP2pManager.P2P_UNSUPPORTED ? "unsupported" : "busy", null, null);
            }
        };
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                WifiP2pConfig cfg = new WifiP2pConfig.Builder()
                        .setNetworkName(name)
                        .setPassphrase(pass)
                        .enablePersistentMode(false)
                        .build();
                p2p.createGroup(ch, cfg, al);
            } else {
                // Android 8 and 9 choose the name and password themselves; report() reads them back.
                p2p.createGroup(ch, al);
            }
        } catch (SecurityException e) {
            state("error", "perm", null, null);
        } catch (RuntimeException e) {
            state("error", "unsupported", null, null);
        }
    }

    @SuppressWarnings("MissingPermission")
    private void report(int tries) {
        try {
            p2p.requestGroupInfo(ch, g -> {
                if (g == null || !g.isGroupOwner()) {
                    if (tries < 6) main.postDelayed(() -> report(tries + 1), 700);
                    else state("error", "busy", null, null);
                    return;
                }
                on = true;
                state("on", null, g.getNetworkName(), g.getPassphrase());
            });
        } catch (SecurityException e) {
            state("error", "perm", null, null);
        } catch (RuntimeException e) {
            state("error", "busy", null, null);
        }
    }

    void stop() {
        main.post(() -> {
            try {
                if (p2p != null && ch != null) p2p.removeGroup(ch, null);
            } catch (RuntimeException ignored) {
            }
            on = false;
            state("off", null, null, null);
        });
    }

    /** Quiet stop when the app closes (no message back: the page is going away). */
    void close() {
        try {
            if (on && p2p != null && ch != null) p2p.removeGroup(ch, null);
        } catch (RuntimeException ignored) {
        }
        on = false;
    }

    /** Looks for the camera: the first address on 192.168.49.2..254 that takes a connection on the port. */
    void find(int port) {
        if (finding || port < 1 || port > 65535) return;
        finding = true;
        new Thread(() -> {
            AtomicReference<String> hit = new AtomicReference<>("");
            ExecutorService pool = Executors.newFixedThreadPool(24);
            for (int i = 2; i <= 254; i++) {
                final String ip = "192.168.49." + i;
                pool.execute(() -> {
                    if (!hit.get().isEmpty()) return;
                    try (Socket s = new Socket()) {
                        s.connect(new InetSocketAddress(ip, port), 350);
                        hit.compareAndSet("", ip + ":" + port);
                    } catch (Exception ignored) {
                    }
                });
            }
            pool.shutdown();
            try {
                pool.awaitTermination(12, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {
            }
            finding = false;
            try {
                JSONObject o = new JSONObject();
                o.put("type", "cam");
                o.put("addr", hit.get());
                out.send(o.toString());
            } catch (Exception ignored) {
            }
        }).start();
    }
}
