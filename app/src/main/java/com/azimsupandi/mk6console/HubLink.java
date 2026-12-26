package com.azimsupandi.mk6console;

import android.bluetooth.BluetoothAdapter;
import android.content.Context;
import android.os.SystemClock;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The link to all hubs of a model: the Bluetooth advertising hubs (6.0 and 4.0 modules, see
 * {@link Mk6Advertiser}) and the hubs with a Bluetooth connection (H4.0 / H6.0, see {@link HallHub}).
 * All calls and callbacks are on the main thread.
 *
 * States reported to the listener: connecting, ready, stopped, off, denied, unsupported, error and
 * watchdog (one of the safety watchdogs stopped the outputs).
 */
final class HubLink {
    interface Listener {
        void onState(String state);
    }

    /** Build 268: a smart motor's position (h = position of the hub in the hub list, port 0..). */
    interface PosListener {
        void onPosition(int h, int port, long ticks);
    }

    /** Build 280: a hub's own news (h = position of the hub in the hub list): button, tip, tipok, stall. */
    interface EventListener {
        void onEvent(int h, String kind, int port);
    }

    private EventListener eventListener;

    void setEventListener(EventListener l) { eventListener = l; }

    /** Build 280: what each hub reports about itself, in hub-list order (null for the advertising 6.0 / 4.0 hubs). */
    String info() {
        JSONArray a = new JSONArray();
        int n = spec != null ? spec.hubs.size() : 0;
        for (int i = 0; i < n; i++) {
            int hi = i < hallOf.length ? hallOf[i] : -1;
            if (hi < 0 || hi >= halls.size() || !halls.get(hi).isLinked()) { a.put(JSONObject.NULL); continue; }
            try {
                a.put(new JSONObject(halls.get(hi).info()));
            } catch (JSONException e) {
                a.put(JSONObject.NULL);
            }
        }
        return a.toString();
    }

    /** Build 280: store a new name in a LEGO hub (h = position in the hub list). */
    boolean rename(int h, String name) {
        int hi = h >= 0 && h < hallOf.length ? hallOf[h] : -1;
        if (hi < 0 || hi >= halls.size() || !halls.get(hi).isLinked()) return false;
        return halls.get(hi).rename(name);
    }

    private PosListener posListener;
    /** hall index for each hub of the list (-1 for a 6.0 / 4.0 hub) */
    private int[] hallOf = new int[0];

    void setPosListener(PosListener l) { posListener = l; }

    private final Context context;
    private final BluetoothAdapter adapter;
    private final Listener listener;

    private HubSpec spec;
    private Mk6Advertiser adv;
    private final List<DirectHub> halls = new ArrayList<>();
    private boolean[][] smart;
    private boolean running;
    private boolean stopping;
    private boolean silent;
    private boolean advReady;
    private boolean advDone;
    private int hallReady;
    private int hallDone;
    private long statFrames;
    private long statStartedAt;
    private long lastFrameAt;
    private String hallCfg = "{}";

    HubLink(Context context, BluetoothAdapter adapter, Listener listener) {
        this.context = context;
        this.adapter = adapter;
        this.listener = listener;
    }

    boolean isActive() {
        return running || (adv != null && adv.isActive());
    }

    void start(HubSpec s) {
        if (running) {
            ConnLog.add("Start ignored: link already running");
            return;
        }
        spec = s;
        running = true;
        stopping = false;
        silent = false;
        advReady = false;
        advDone = false;
        hallReady = 0;
        hallDone = 0;
        statFrames = 0;
        statStartedAt = SystemClock.uptimeMillis();
        lastFrameAt = 0;
        smart = new boolean[s.hubs.size()][];
        hallOf = new int[s.hubs.size()];
        java.util.Arrays.fill(hallOf, -1);
        halls.clear();
        adv = null;

        StringBuilder d = new StringBuilder();
        for (HubSpec.Hub h : s.hubs) {
            if (d.length() > 0) d.append(", ");
            d.append(h.isMi() ? (h.ports == 5 ? "Mi Builder C1 " : "Mi robot ") + h.addr : h.isLego() ? "LEGO " + h.ports + "-port " + h.addr : h.isHall() ? "H" + h.ports + " " + h.addr : (Mk6Advertiser.isMk5Mod(h.adv) ? "5.0 tank" : Mk6Advertiser.isOnOffMod(h.adv) ? "4.0 on/off M" + (h.adv - 19) : h.adv >= Mk6Advertiser.MK4 ? "4.0 M" + (h.adv - 9) : "6.0 M" + (h.adv + 1)));
        }
        ConnLog.add("Link start: " + d);
        listener.onState("connecting");

        for (int i = 0; i < s.hubs.size(); i++) {
            HubSpec.Hub h = s.hubs.get(i);
            if (!h.isHall()) continue;
            final int pos = i;
            DirectHub.Listener dl = new DirectHub.Listener() {
                @Override
                public void onState(DirectHub hub, int state, String msg) {
                    hallState(hub, pos, state, msg);
                }

                @Override
                public void onSmartPorts(DirectHub hub, boolean[] sm) {
                    smart[pos] = sm;
                }

                @Override
                public void onPosition(DirectHub hub, int port, long ticks) {
                    if (posListener != null) posListener.onPosition(pos, port, ticks);
                }

                @Override
                public void onEvent(DirectHub hub, String kind, int port) {
                    if (eventListener != null) eventListener.onEvent(pos, kind, port);
                }
            };
            // build 273: a LEGO hub's light shows its place in the model (Hub 1 blue, 2 green, 3 yellow)
            DirectHub hh = h.isMi() ? new MiHub(context, h.addr, dl, h.ports == 5) : h.isLego() ? new LegoHub(context, h.addr, h.ports, i, dl) : new HallHub(context, h.addr, h.ports, dl);
            hallOf[i] = halls.size();
            halls.add(hh);
        }
        int[] am = s.advMods();
        if (am.length > 0) {
            adv = new Mk6Advertiser(adapter, this::advState);
            adv.start(am);
        } else {
            advDone = true;
        }
        if (silent) return;
        applyConfig();
        for (DirectHub hh : new ArrayList<>(halls)) hh.connect();
        if (am.length == 0 && halls.isEmpty()) problem("error");
    }

    private int need() {
        return (spec.advMods().length > 0 ? 1 : 0) + halls.size();
    }

    private void checkReady() {
        if (!running || stopping || silent) return;
        int got = (advReady ? 1 : 0) + hallReady;
        if (got == need()) {
            ConnLog.add("All hubs ready");
            listener.onState("ready");
        }
    }

    private void advState(String st) {
        switch (st) {
            case "connecting":
                break;
            case "ready":
                advReady = true;
                checkReady();
                break;
            case "watchdog":
                listener.onState("watchdog");
                break;
            case "stopped":
                advDone = true;
                checkStopped();
                break;
            default:
                // off, denied, unsupported, error: the advertising link is gone
                advDone = true;
                problem(st);
        }
    }

    // Build 335 (Azim's photo: "Bluetooth error" with three Mi hubs, but which one?): the page is told which hub of the
    // list failed ("error:2" = the third hub), so it can name it. Every hub is still stopped, as before.
    private void hallState(DirectHub hub, int pos, int state, String msg) {
        if (state == DirectHub.ACTIVE) {
            hallReady++;
            checkReady();
        } else if (state == DirectHub.CLOSED) {
            hallDone++;
            if (msg != null && !stopping) {
                if (!silent) ConnLog.add("Hub " + (pos + 1) + " of the list failed: " + msg);
                problem(errorOf(pos));
            }
            else checkStopped();
        }
    }

    /** Build 335: the state for a failed hub, "error:" and its place in the hub list (0 = first). */
    static String errorOf(int pos) {
        return pos >= 0 ? "error:" + pos : "error";
    }

    /** A hub failed: tell the page once, then take everything down without a "stopped" event. */
    private void problem(String state) {
        if (silent || stopping) return;
        silent = true;
        listener.onState(state);
        teardown();
    }

    // Build 328 (Azim's crash, ConcurrentModificationException on main): closing or connecting a hub can call back at once
    // (a hub that is not connected yet hangs up straight away), and the last call back clears the list while the loop is
    // still walking it. Every loop that calls into the hubs walks a copy of the list.
    private void teardown() {
        if (adv != null && adv.isActive()) adv.stop();
        for (DirectHub hh : new ArrayList<>(halls)) hh.close();
        if ((adv == null || !adv.isActive()) && hallDone >= halls.size()) finish();
    }

    private void finish() {
        running = false;
        stopping = false;
        adv = null;
        halls.clear();
    }

    void stop() {
        if (!running || stopping) return;
        stopping = true;
        ConnLog.add("Link stop requested");
        if (adv != null && adv.isActive()) adv.stop();
        else advDone = true;
        for (DirectHub hh : new ArrayList<>(halls)) hh.close();
        checkStopped();
    }

    private void checkStopped() {
        if (!stopping && !silent) return;
        if (!advDone || hallDone < halls.size()) return;
        boolean tell = stopping && !silent;
        finish();
        if (tell) {
            ConnLog.add("Link stopped");
            listener.onState("stopped");
        }
    }

    /**
     * The app is dying (see {@link CrashGuard}): neutral to every hub straight away, on the calling
     * thread. Best effort, a few hundred ms at most; never throws.
     */
    void panic(java.util.function.LongConsumer sleep) {
        try {
            for (DirectHub hh : new ArrayList<>(halls)) hh.panic(sleep);
        } catch (RuntimeException ignored) {
        }
        try {
            Mk6Advertiser a = adv;
            if (a != null) a.panic(sleep);
        } catch (RuntimeException ignored) {
        }
    }

    void destroy() {
        if (adv != null) adv.destroy();
        for (DirectHub hh : new ArrayList<>(halls)) hh.close();
        running = false;
        stopping = false;
    }

    /**
     * Options for the H-hubs from the page, as JSON:
     * {"stalls":["off","on","keep"],"servo":[{"h":0,"p":2,"lo":-90,"hi":90,"c":0,"sp":50,"u":395000}],"ends":[{"h":0,"p":1,"a":0,"b":720,"u":395000}]}
     * h = position of the hub in the hub list, p = port 0.., angles in degrees, u = ticks per turn.
     */
    void configure(String json) {
        hallCfg = json == null ? "{}" : json;
        applyConfig();
    }

    /** "on", "off" or "keep" (build 268); an older page's single "stall" true / false counts for every hub. */
    private static int stallOf(JSONObject o, int i) {
        JSONArray a = o.optJSONArray("stalls");
        String v = a != null ? a.optString(i, "") : "";
        if (v.isEmpty()) return o.has("stall") ? (o.optBoolean("stall", false) ? HallHub.STALL_ON : HallHub.STALL_OFF) : HallHub.STALL_OFF;
        return "on".equals(v) ? HallHub.STALL_ON : "keep".equals(v) ? HallHub.STALL_KEEP : HallHub.STALL_OFF;
    }

    /** Build 268: zero a smart motor here (h = position of the hub in the hub list). */
    void zero(int h, int port) {
        DirectHub hh = hallAt(h);
        if (hh != null) hh.zero(port);
    }

    /** Build 292: find the ends of a LEGO motor (h = position of the hub in the hub list; port -1 stops it). */
    void findEnds(int h, int port) {
        DirectHub hh = hallAt(h);
        if (hh != null) hh.findEnds(port);
    }

    /** Build 350: a turn by degrees on a LEGO motor (h = position of the hub in the hub list; 0 degrees forgets it). */
    void turnBy(int h, int port, int degrees) {
        DirectHub hh = hallAt(h);
        if (hh != null) hh.turnBy(port, degrees);
    }

    /** Build 360: the light of a LEGO hub (h = position of the hub in the hub list; -1 = its own colour in the app). */
    void light(int h, int colour) {
        DirectHub hh = hallAt(h);
        if (hh != null) hh.light(colour);
    }

    /** Build 309: the Mi Robot Builder drive test (h = position of the hub in the hub list). False when it can't run now. */
    boolean test(int h) {
        DirectHub hh = hallAt(h);
        return hh != null && hh.test();
    }

    /** Build 310: Mi Robot Builder port test (h = position of the hub in the hub list). */
    boolean motorTest(int h, int id, int dir) {
        DirectHub hh = hallAt(h);
        return hh != null && hh.motorTest(id, dir);
    }

    /** Build 312: Mi Robot Builder: a message the user typed (h = position of the hub in the hub list). */
    boolean sendRaw(int h, String hex) {
        DirectHub hh = hallAt(h);
        return hh != null && hh.sendRaw(hex);
    }

    /** Build 268: ask where a smart motor is; the answer goes to the PosListener. */
    void requestPosition(int h, int port) {
        DirectHub hh = hallAt(h);
        if (hh != null) hh.requestPosition(port);
    }

    private DirectHub hallAt(int h) {
        if (h < 0 || h >= hallOf.length) return null;
        int k = hallOf[h];
        return k >= 0 && k < halls.size() ? halls.get(k) : null;
    }

    private void applyConfig() {
        if (spec == null || halls.isEmpty()) return;
        try {
            JSONObject o = new JSONObject(hallCfg);
            JSONArray sv = o.optJSONArray("servo"), en = o.optJSONArray("ends");
            int hi = 0;
            for (int i = 0; i < spec.hubs.size(); i++) {
                if (!spec.hubs.get(i).isHall()) continue;
                double[][] sc = new double[6][];
                int[][] ec = new int[6][];
                for (int k = 0; sv != null && k < sv.length(); k++) {
                    JSONObject q = sv.optJSONObject(k);
                    int p = q == null ? -1 : q.optInt("p", -1);
                    if (q == null || q.optInt("h", -1) != i || p < 0 || p > 5) continue;
                    double u = q.optDouble("u", 395000) / 360.0;
                    double sLo = q.optDouble("lo", -90), sHi = q.optDouble("hi", 90);
                    sc[p] = new double[]{sLo * u, sHi * u, q.optDouble("sp", 50), q.optDouble("c", (sLo + sHi) / 2) * u};
                }
                for (int k = 0; en != null && k < en.length(); k++) {
                    JSONObject q = en.optJSONObject(k);
                    int p = q == null ? -1 : q.optInt("p", -1);
                    if (q == null || q.optInt("h", -1) != i || p < 0 || p > 5) continue;
                    double u = q.optDouble("u", 395000) / 360.0;
                    ec[p] = new int[]{(int) Math.round(Math.max(q.optDouble("a", 0), q.optDouble("b", 0)) * u),
                            (int) Math.round(Math.min(q.optDouble("a", 0), q.optDouble("b", 0)) * u)};
                }
                if (hi < halls.size()) {
                    halls.get(hi).setStallMode(stallOf(o, i));
                    halls.get(hi).configure(sc, ec);
                    halls.get(hi).options(o, i);
                }
                hi++;
            }
        } catch (JSONException e) {
            ConnLog.add("Bad hub options: " + e.getMessage());
        }
    }

    /**
     * A gamepad is connecting: pause the 6.0 / 4.0 advertising for a moment so the pad can pair, but only
     * while every output of every hub is 0 (see Mk6Advertiser.quiet). The H-hubs keep their connection.
     */
    boolean quietForPad(long ms) {
        if (!running || stopping || silent || adv == null) return false;
        for (DirectHub hh : new ArrayList<>(halls)) if (hh.isMoving()) return false;
        return adv.quiet(ms);
    }

    /** Flat frame: hub i channel j at index i*6+j in the order of the hubs given to start(), -100..100. */
    void setIdle(boolean on) {
        if (adv != null) adv.setIdle(on);
        for (DirectHub hh : new ArrayList<>(halls)) hh.setIdle(on);
    }

    void setFrame(int[] frame) {
        if (!running || spec == null || stopping) return;
        statFrames++;
        lastFrameAt = SystemClock.uptimeMillis();
        int n = spec.hubs.size();
        if (frame.length < n * 6) return;
        int[] advFrame = new int[spec.advMods().length * 6];
        int ai = 0, hi = 0;
        for (int i = 0; i < n; i++) {
            HubSpec.Hub h = spec.hubs.get(i);
            if (h.isHall()) {
                float[] v = new float[h.ports];
                for (int p = 0; p < h.ports; p++) v[p] = frame[i * 6 + p] / 100f;
                if (hi < halls.size()) halls.get(hi).update(v);
                hi++;
            } else {
                System.arraycopy(frame, i * 6, advFrame, ai * 6, 6);
                ai++;
            }
        }
        if (adv != null && advFrame.length > 0) adv.setFrame(advFrame);
    }

    /** Link diagnostics as JSON text for the Hub screen. */
    String stats() {
        try {
            JSONObject o = adv != null ? new JSONObject(adv.stats()) : new JSONObject();
            long now = SystemClock.uptimeMillis();
            int n = spec != null ? spec.hubs.size() : 0;
            if (halls.size() > 0 || adv == null) {
                if (adv == null) {
                    o.put("mode", !running ? "off" : n == 1 ? "single" : "parallel");
                    o.put("ok", 0).put("fail", 0).put("watchdog", 0).put("tx", JSONObject.NULL).put("err", 0).put("errAgo", -1);
                }
                long ok = o.optLong("ok", 0);
                for (DirectHub hh : new ArrayList<>(halls)) ok += hh.sent();
                o.put("ok", ok);
                o.put("frames", statFrames);
                o.put("hubs", n);
                o.put("up", running ? now - statStartedAt : 0);
                o.put("lastFrameAgo", lastFrameAt > 0 ? now - lastFrameAt : -1);
                o.put("lat", 60);
                JSONArray advMods = o.optJSONArray("mods");
                JSONArray advAlive = o.optJSONArray("alive");
                JSONArray mods = new JSONArray(), alive = new JSONArray();
                int ai = 0, hi = 0;
                for (int i = 0; i < n; i++) {
                    HubSpec.Hub h = spec.hubs.get(i);
                    if (h.isHall()) {
                        mods.put(20 + i);
                        alive.put(hi < halls.size() && halls.get(hi).isLinked() ? 1 : 0);
                        hi++;
                    } else {
                        mods.put(advMods != null ? advMods.optInt(ai, h.adv) : h.adv);
                        alive.put(advAlive != null ? advAlive.optInt(ai, 0) : 0);
                        ai++;
                    }
                }
                o.put("mods", mods).put("alive", alive);
            }
            JSONArray sm = new JSONArray();
            if (smart != null) {
                for (boolean[] row : smart) {
                    JSONArray r = new JSONArray();
                    if (row != null) for (boolean b : row) r.put(b ? 1 : 0);
                    sm.put(r);
                }
            }
            o.put("smart", sm);
            o.put("info", new JSONArray(info()));
            return o.toString();
        } catch (JSONException e) {
            return "{}";
        }
    }
}
