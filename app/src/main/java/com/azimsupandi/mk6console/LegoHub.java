package com.azimsupandi.mk6console;

import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.BluetoothStatusCodes;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import java.util.ArrayDeque;
import java.util.Iterator;
import java.util.UUID;

/**
 * Build 273: Bluetooth connection to one LEGO Powered Up / Control+ hub (Technic Hub 88012, City Hub 88009,
 * Move Hub, Technic Small Hub), with the LEGO Wireless Protocol 3 (see {@link LegoProtocol}).
 *
 * Steps: connect GATT, discover the LEGO service, switch on notifications; the hub then reports what is plugged
 * into each port. Each port is driven with a power -100..100 when its value changes. Motors that know their
 * position (M, L, XL Control+ motors and others) report it, which gives servo mode (go to an angle and hold),
 * Zero here and end stops in the app (LEGO hubs have no end stops of their own). Like the other links it has a
 * 500 ms safety watchdog. The hub's light shows the hub's place in the model (Hub 1 blue, 2 green, 3 yellow).
 */
@SuppressLint("MissingPermission")
final class LegoHub implements DirectHub {
    private static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private static final UUID SERVICE = UUID.fromString(LegoProtocol.SERVICE);
    private static final UUID CHAR = UUID.fromString(LegoProtocol.CHARACTERISTIC);
    static final long WATCHDOG_MS = 500L;
    private static final long MIN_GAP_MS = 30L;
    private static final int DEFAULT_LED_PORT = 50;

    final String address;
    final int ports;
    private final int slot;
    private final Context context;
    private final DirectHub.Listener listener;
    private final Handler main = new Handler(Looper.getMainLooper());

    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic ch;
    private BluetoothDevice device;
    private boolean closed, linked, ready, writing, lowPower, liveNonZero;
    private int firstRetries;
    private long lastFrameAt, lastSendAt, statSent;

    /** Messages waiting: {key, bytes}. A newer message with the same key replaces one not sent yet. */
    private final ArrayDeque<Object[]> queue = new ArrayDeque<>();

    private final int[] types = new int[256];
    private int ledPort = -1;
    private final float[] values;
    private final int[] sentPower;
    private final Integer[] pos;
    private final boolean[] posWanted;
    private final double[][] servo = new double[6][];
    private final int[][] ends = new int[6][];
    private final boolean[] servoSeen = new boolean[6];
    private final Integer[] targets = new Integer[6];
    private final Integer[] sentTargets = new Integer[6];

    // build 280: what the hub tells about itself, and the new safety options
    private int battery = -1;
    private Integer rssi;
    private boolean button;
    private int tiltPort = -1;
    /** build 287: which tilt sensor tiltPort is (59 Technic hub, 40 Move Hub): they report in different shapes */
    private int tiltType;
    /** build 287: the last reading of a sensor on each port: {colour, distance mm}, null when no sensor */
    private final int[][] sensor = new int[6][];
    /** build 347: tells a sensor that stopped answering from one whose reading simply stays the same */
    private final LegoProtocol.SensorLife[] life = new LegoProtocol.SensorLife[6];
    /** build 350: turns by degrees, port by port */
    private final LegoProtocol.Turn[] turn = new LegoProtocol.Turn[6];
    { for (int i = 0; i < 6; i++) { life[i] = new LegoProtocol.SensorLife(); turn[i] = new LegoProtocol.Turn(); } }
    private int[] tilt;
    private int tipLimit;
    private boolean tipped;
    /** build 282: "level here" from the tilt meter: the reading the user set as level (side, front, degrees) */
    private int zeroX, zeroY;
    private boolean guard = true;
    private final boolean[] speedMode = new boolean[6];
    private final boolean[] stalled;
    private final long[] powerSince;
    private final long[] lastMoveAt;
    private final Integer[] moveAnchor;
    private final int[] degPerSec;
    private final Integer[] spdDeg;
    private final long[] spdAt;
    private final long[] posAt;
    // build 292: hub warnings, voltage / current / temperature, hub ramp, end state, the motor's own zero, drive straight, find ends
    private final boolean[] alerts = new boolean[5];
    private int voltPort = -1, currPort = -1, tempPort = -1, mv = -1, ma = -1;
    private Integer temp;
    private boolean technic;
    private final int[] accMs = new int[6], decMs = new int[6], endState = new int[6];
    private final long[] endAt = new long[6];
    private final boolean[] absWanted = new boolean[6], absWait = new boolean[6], absOn = new boolean[6];
    private final long[] absAskedAt = new long[6];
    private boolean quick;
    private Integer heading, dsStart;
    private int dsLeft = -1, dsRight = -1, dsLs = 1, dsRs = 1, dsGain = 2, dsErr, dsSide;
    private boolean dsOn, dsHolding;
    /** find ends: port (-1 none), stage 1 turning to the - end, 2 to the + end, 3 done, 4 failed */
    private int feP = -1, feStage, feLo, feHi, feLastPos;
    private long feAt, feMoveAt;
    static final int FE_POWER = 30;
    static final long FE_STILL_MS = 500L, FE_STAGE_MS = 15000L;

    /** Stall guard: a running motor that turns less than this in STALL_MS is stuck. */
    static final int STALL_DEG = 4;
    static final long STALL_MS = 900L;
    /** build 295: the guard's wait, picked in the app (Gentle 1.5 s, Normal 1.0 s, Quick 0.6 s). */
    private long stallMs = STALL_MS;
    /** Below this power a motor may stand still on purpose (holding, creeping). */
    static final int STALL_MIN_POWER = 25;

    LegoHub(Context context, String address, int ports, int slot, DirectHub.Listener listener) {
        this.context = context;
        this.address = address;
        this.ports = ports;
        this.slot = slot;
        this.listener = listener;
        this.values = new float[ports];
        this.sentPower = new int[ports];
        this.pos = new Integer[ports];
        this.posWanted = new boolean[ports];
        this.stalled = new boolean[ports];
        this.powerSince = new long[ports];
        this.lastMoveAt = new long[ports];
        this.moveAnchor = new Integer[ports];
        this.degPerSec = new int[ports];
        this.spdDeg = new Integer[ports];
        this.spdAt = new long[ports];
        this.posAt = new long[ports];
    }

    // ---------- build 280: hub information, options and name ----------

    @Override
    public String info() {
        try {
            org.json.JSONObject o = new org.json.JSONObject();
            o.put("lego", 1);
            o.put("bat", battery);
            o.put("rssi", rssi == null ? org.json.JSONObject.NULL : rssi);
            org.json.JSONArray dev = new org.json.JSONArray(), spd = new org.json.JSONArray(), ps = new org.json.JSONArray(), st = new org.json.JSONArray();
            long now = SystemClock.uptimeMillis();
            for (int i = 0; i < ports; i++) {
                dev.put(types[i]);
                spd.put(now - posAt[i] > 400L ? 0 : degPerSec[i]);
                ps.put(pos[i] == null ? org.json.JSONObject.NULL : pos[i]);
                st.put(stalled[i] ? 1 : 0);
            }
            o.put("dev", dev).put("spd", spd).put("pos", ps).put("stall", st);
            // build 295: the power last sent to each port (-100 to 100, null when none), for the stuck motor and constant speed graphs
            org.json.JSONArray pw = new org.json.JSONArray();
            for (int i = 0; i < ports; i++) { int v = sentPower[i]; pw.put(v == Integer.MIN_VALUE || v == LegoProtocol.BRAKE ? org.json.JSONObject.NULL : v); }
            o.put("pw", pw);
            // build 287: sensor readings, port by port ([colour, mm] or null)
            org.json.JSONArray sn = new org.json.JSONArray();
            for (int i = 0; i < ports; i++) sn.put(i < sensor.length && sensor[i] != null ? new org.json.JSONArray().put(sensor[i][0]).put(sensor[i][1]) : org.json.JSONObject.NULL);
            o.put("sen", sn);
            // build 347: how old each reading is (ms), -1 when the hub cannot tell
            org.json.JSONArray sa = new org.json.JSONArray();
            for (int i = 0; i < ports; i++) sa.put(i < 6 && sensor[i] != null ? life[i].age(now) : -1);
            o.put("sa", sa);
            org.json.JSONArray tn = new org.json.JSONArray();
            for (int i = 0; i < ports; i++) tn.put(i < 6 ? turn[i].state() : 0);
            o.put("tn", tn);
            o.put("btn", button ? 1 : 0);
            o.put("tilt", tilt == null ? org.json.JSONObject.NULL : new org.json.JSONArray().put(tilt[0]).put(tilt[1]));
            o.put("tip", tipped ? 1 : 0);
            // build 292: hub warnings (low voltage, high current, weak signal, over power), readings, drive straight, find ends
            o.put("al", new org.json.JSONArray().put(alerts[1] ? 1 : 0).put(alerts[2] ? 1 : 0).put(alerts[3] ? 1 : 0).put(alerts[4] ? 1 : 0));
            o.put("mv", mv);
            o.put("ma", ma);
            o.put("tc", temp == null ? org.json.JSONObject.NULL : temp);
            org.json.JSONArray ab = new org.json.JSONArray();
            for (int i = 0; i < ports; i++) ab.put(i < absOn.length && absOn[i] ? 1 : 0);
            o.put("abs", ab);
            o.put("hd", heading == null ? org.json.JSONObject.NULL : heading);
            o.put("ds", dsOn ? new org.json.JSONArray().put(dsHolding ? 1 : 0).put(dsErr).put(dsSide) : org.json.JSONObject.NULL);
            o.put("fe", feP < 0 ? org.json.JSONObject.NULL : new org.json.JSONArray().put(feP).put(feStage).put(feLo).put(feHi));
            return o.toString();
        } catch (org.json.JSONException e) {
            return "{}";
        }
    }

    @Override
    public void options(org.json.JSONObject o, int hubIndex) {
        boolean[] sm = new boolean[6];
        org.json.JSONArray sp = o.optJSONArray("speed");
        for (int k = 0; sp != null && k < sp.length(); k++) {
            org.json.JSONObject q = sp.optJSONObject(k);
            if (q == null || q.optInt("h", -1) != hubIndex) continue;
            int p = q.optInt("p", -1);
            if (p >= 0 && p < 6) sm[p] = true;
        }
        // build 292: hub ramp (ms), end state (0 coast, 1 brake, 2 hold) and the motor's own zero, port by port
        int[] ra = new int[6], rd = new int[6], es = new int[6];
        boolean[] ab = new boolean[6];
        org.json.JSONArray rl = o.optJSONArray("ramp");
        for (int k = 0; rl != null && k < rl.length(); k++) {
            org.json.JSONObject q = rl.optJSONObject(k);
            int p = q == null || q.optInt("h", -1) != hubIndex ? -1 : q.optInt("p", -1);
            if (p < 0 || p >= 6) continue;
            ra[p] = Math.max(0, Math.min(LegoProtocol.RAMP_MAX, q.optInt("a", 0)));
            rd[p] = Math.max(0, Math.min(LegoProtocol.RAMP_MAX, q.optInt("d", 0)));
        }
        org.json.JSONArray el = o.optJSONArray("end");
        for (int k = 0; el != null && k < el.length(); k++) {
            org.json.JSONObject q = el.optJSONObject(k);
            int p = q == null || q.optInt("h", -1) != hubIndex ? -1 : q.optInt("p", -1);
            if (p >= 0 && p < 6) es[p] = Math.max(0, Math.min(2, q.optInt("e", 0)));
        }
        org.json.JSONArray al = o.optJSONArray("abs");
        for (int k = 0; al != null && k < al.length(); k++) {
            org.json.JSONObject q = al.optJSONObject(k);
            int p = q == null || q.optInt("h", -1) != hubIndex ? -1 : q.optInt("p", -1);
            if (p >= 0 && p < 6) ab[p] = true;
        }
        org.json.JSONObject ds = o.optJSONObject("ds");
        boolean dOn = ds != null && ds.optInt("h", -1) == hubIndex && ds.optInt("l", -1) >= 0 && ds.optInt("r", -1) >= 0 && ds.optInt("l") != ds.optInt("r");
        int dl = dOn ? ds.optInt("l") : -1, dr = dOn ? ds.optInt("r") : -1, dls = dOn && ds.optInt("ls", 1) < 0 ? -1 : 1, drs = dOn && ds.optInt("rs", 1) < 0 ? -1 : 1;
        int dk = dOn ? Math.max(1, Math.min(3, ds.optInt("k", 2))) : 2;
        boolean q0 = o.optBoolean("es", false);
        boolean g = o.optBoolean("guard", true);
        long gms = Math.max(400L, Math.min(2000L, o.optLong("gms", 1000L) - 100L));
        int tl = Math.max(0, Math.min(85, o.optInt("tip", 0)));
        int zx = Math.max(-45, Math.min(45, o.optInt("zx", 0))), zy = Math.max(-45, Math.min(45, o.optInt("zy", 0)));
        main.post(() -> {
            quick = q0;
            if (q0 && feP >= 0 && feStage <= 2) feFinish(4, "E-Stop");
            dsOn = dOn && dl < ports && dr < ports;
            dsLeft = dl; dsRight = dr; dsLs = dls; dsRs = drs; dsGain = dk;
            if (!dsOn) { dsHolding = false; dsStart = null; }
            for (int p = 0; p < 6; p++) {
                boolean rampChanged = ra[p] != accMs[p] || rd[p] != decMs[p];
                accMs[p] = ra[p];
                decMs[p] = rd[p];
                endState[p] = es[p];
                if (rampChanged && p < ports && linked && LegoProtocol.isTacho(types[p])) sendRamp(p);
                boolean wasAbs = absWanted[p];
                absWanted[p] = ab[p];
                if (ab[p] && !wasAbs && p < ports && linked && LegoProtocol.hasAbsolute(types[p])) askAbsolute(p);
                if (!ab[p]) absOn[p] = false;
            }
            zeroX = zx;
            zeroY = zy;
            System.arraycopy(sm, 0, speedMode, 0, 6);
            guard = g;
            stallMs = gms;
            if (!g) java.util.Arrays.fill(stalled, false);
            tipLimit = tl;
            if (tl == 0) tipped = false;
            java.util.Arrays.fill(sentPower, Integer.MIN_VALUE);
            flush(false);
        });
    }

    @Override
    public boolean rename(String name) {
        byte[] m = LegoProtocol.rename(name);
        if (m == null) return false;
        main.post(() -> {
            if (!linked || closed) return;
            enqueue("N", m);
            ConnLog.add("LEGO hub " + address + ": new name '" + LegoProtocol.cleanName(name) + "' saved in the hub");
        });
        return true;
    }

    /** build 292: the hub ramp times of one port (sent when set, and when the motor is plugged in). */
    private void sendRamp(int p) {
        enqueue("RA" + p, LegoProtocol.accTime(p, accMs[p]));
        enqueue("RD" + p, LegoProtocol.decTime(p, decMs[p]));
    }

    /** build 292: read the motor's angle from its own zero (mode 3), then count from there; see onAbsolute. */
    private void askAbsolute(int p) {
        absWait[p] = true;
        absAskedAt[p] = SystemClock.uptimeMillis();
        enqueue("F" + p, LegoProtocol.inputFormat(p, LegoProtocol.MODE_ABSOLUTE, 1, true));
        ConnLog.add("LEGO hub " + address + ": reading the motor's own zero on port " + (char) ('A' + p));
    }

    /** build 292: the first mode 3 reading: make the position count from the motor's own zero, then go back to position reports. */
    private void onAbsolute(int p, byte[] raw) {
        Integer a = LegoProtocol.absOf(raw);
        absWait[p] = false;
        if (a != null) {
            enqueue("Z" + p, LegoProtocol.presetAt(p, a));
            pos[p] = a;
            absOn[p] = true;
            sentTargets[p] = null;
            ConnLog.add("LEGO hub " + address + ": port " + (char) ('A' + p) + " counts from the motor's own zero (now " + a + " deg)");
        }
        enqueue("F" + p, LegoProtocol.inputFormat(p, LegoProtocol.MODE_POSITION, 2, true));
    }

    /** build 292: Find ends: turn slowly to the - end until the motor stops, then to the + end. port -1 stops it. */
    @Override
    public void findEnds(int port) {
        main.post(() -> {
            if (port < 0) { if (feP >= 0 && feStage <= 2) feFinish(4, "stopped"); return; }
            if (!linked || closed || port >= ports || !LegoProtocol.isTacho(types[port])) return;
            if (feP >= 0 && feStage <= 2) enqueue("P" + feP, LegoProtocol.power(feP, 0));
            feP = port;
            feStage = 1;
            feLo = feHi = 0;
            feStart(-FE_POWER);
            ConnLog.add("LEGO hub " + address + ": finding the ends on port " + (char) ('A' + port));
        });
    }

    /** Build 350: "turn by degrees" of a program: armed here, started by the next push after a 0 (see LegoProtocol.Turn). */
    @Override
    public void turnBy(int port, int degrees) {
        if (port < 0 || port >= ports || port >= 6) return;
        main.post(() -> {
            if (!linked || closed) return;
            turn[port].arm(degrees, LegoProtocol.isTacho(types[port]) && servo[port] == null && pos[port] != null && !(port == feP && feStage <= 2));
            // the next value is sent again, whatever the motor had before
            sentPower[port] = Integer.MIN_VALUE;
            if (degrees != 0) ConnLog.add("LEGO hub " + address + ": turn port " + (char) ('A' + port) + " by " + degrees + " deg" + (turn[port].state() == LegoProtocol.Turn.CANNOT ? " not possible" : " from " + pos[port]));
        });
    }

    private void feStart(int power) {
        long now = SystemClock.uptimeMillis();
        feAt = now;
        feMoveAt = now;
        feLastPos = pos[feP] == null ? 0 : pos[feP];
        enqueue("P" + feP, LegoProtocol.power(feP, power));
    }

    private void feTick(long now) {
        if (feP < 0 || feStage < 1 || feStage > 2) return;
        if (now - lastFrameAt > 1500L) { feFinish(4, "the app stopped sending"); return; }
        Integer p = pos[feP];
        if (p == null) { if (now - feAt > 2000L) feFinish(4, "no position from the motor"); return; }
        if (Math.abs(p - feLastPos) >= 3) { feLastPos = p; feMoveAt = now; }
        if (now - feAt > FE_STAGE_MS) { feFinish(4, "no end within 15 s"); return; }
        if (now - feAt < FE_STILL_MS || now - feMoveAt < FE_STILL_MS) return;
        if (feStage == 1) {
            feLo = p;
            feStage = 2;
            feStart(FE_POWER);
        } else {
            feHi = p;
            feFinish(3, null);
        }
    }

    private void feFinish(int stage, String why) {
        int p = feP;
        feStage = stage;
        enqueue("P" + p, LegoProtocol.power(p, 0));
        sentPower[p] = 0;
        sentTargets[p] = null;
        ConnLog.add("LEGO hub " + address + ": find ends on port " + (char) ('A' + p) + (stage == 3 ? ": " + feLo + " to " + feHi + " deg" : " stopped (" + why + ")"));
        listener.onEvent(this, "fe", p);
    }

    /** build 292: drive straight with the Technic Hub's heading: changes the two track values while both are pushed the same way. */
    private void driveStraight() {
        if (!dsOn || dsLeft < 0 || dsRight < 0 || dsLeft >= ports || dsRight >= ports || heading == null
                || servo[dsLeft] != null || servo[dsRight] != null) { dsHolding = false; dsSide = 0; return; }
        float l = values[dsLeft] * dsLs, r = values[dsRight] * dsRs;
        if (!LegoProtocol.sameWay(l, r)) { dsHolding = false; dsStart = null; dsSide = 0; dsErr = 0; return; }
        if (dsStart == null) dsStart = heading;
        dsHolding = true;
        // the heading grows to the left (counter-clockwise from above), so turning right makes it smaller
        dsErr = LegoProtocol.angleDiff(dsStart, heading);
        float[] o = LegoProtocol.straight(l, r, dsErr, dsGain);
        dsSide = Math.abs(o[1]) > Math.abs(r) + 0.005f ? 1 : Math.abs(o[0]) > Math.abs(l) + 0.005f ? -1 : 0;
        values[dsLeft] = o[0] * dsLs;
        values[dsRight] = o[1] * dsRs;
    }

    /** build 292: what a LEGO motor does when its control goes back to 0: coast, brake or hold its place. */
    private byte[] endOf(int i) {
        int e = endState[i];
        if (e == 1) return LegoProtocol.power(i, LegoProtocol.BRAKE);
        if (e == 2) return pos[i] != null ? LegoProtocol.holdAt(i, pos[i]) : LegoProtocol.speed(i, 0, 100, 0);
        return LegoProtocol.power(i, 0);
    }

    /** How far the model leans from the level the user set (the larger of side and front, degrees). */
    private int lean(int[] t) {
        return Math.max(Math.abs(t[0] - zeroX), Math.abs(t[1] - zeroY));
    }

    /** Tilt sensor value: stop every motor when the model tips past the limit; start again once upright and let go. */
    private void onTilt(int[] t) {
        // build 291: Link diagnostics shows when the first tilt reading arrives
        if (tilt == null && t != null) ConnLog.add("LEGO hub " + address + ": tilt reading " + t[0] + ", " + t[1]);
        tilt = t;
        if (tipLimit <= 0 || t == null) return;
        int worst = lean(t);
        if (!tipped && worst >= tipLimit) {
            tipped = true;
            java.util.Arrays.fill(values, 0f);
            liveNonZero = false;
            flush(true);
            ConnLog.add("LEGO hub " + address + ": tipped over (" + worst + " deg), motors stopped");
            listener.onEvent(this, "tip", -1);
        }
    }

    /** Stall guard: a motor with power that has not turned for a while is stopped until its control is let go. */
    private void checkStall(long now) {
        if (!guard) return;
        for (int i = 0; i < ports; i++) {
            if (stalled[i] || turn[i].state() == LegoProtocol.Turn.DONE || servo[i] != null || i == feP && feStage <= 2 || !LegoProtocol.isTacho(types[i])) continue;
            int p = sentPower[i];
            boolean running = p != LegoProtocol.BRAKE && p != Integer.MIN_VALUE && Math.abs(p) >= STALL_MIN_POWER;
            if (!running) { powerSince[i] = 0; continue; }
            if (powerSince[i] == 0) { powerSince[i] = now; lastMoveAt[i] = now; moveAnchor[i] = pos[i]; continue; }
            if (now - powerSince[i] < stallMs || now - lastMoveAt[i] < stallMs) continue;
            stalled[i] = true;
            powerSince[i] = 0;
            values[i] = 0f;
            sentPower[i] = 0;
            enqueue("P" + i, LegoProtocol.power(i, 0));
            ConnLog.add("LEGO hub " + address + ": motor on port " + (char) ('A' + i) + " is stuck, stopped it");
            listener.onEvent(this, "stall", i);
        }
    }

    @Override public boolean isLinked() { return linked && !closed; }
    @Override public boolean isMoving() { return liveNonZero; }
    @Override public long sent() { return statSent; }
    /** LEGO hubs have no stall protection setting. */
    @Override public void setStallMode(int mode) {}

    @Override
    public void setIdle(boolean on) {
        if (on && liveNonZero) return;
        if (on == lowPower) return;
        lowPower = on;
        if (ready && !closed) applyPriority();
    }

    private void applyPriority() {
        BluetoothGatt g = gatt;
        if (g == null) return;
        try {
            g.requestConnectionPriority(lowPower ? BluetoothGatt.CONNECTION_PRIORITY_LOW_POWER : BluetoothGatt.CONNECTION_PRIORITY_HIGH);
        } catch (RuntimeException ignored) {
        }
    }

    @Override
    public void zero(int port) {
        if (port < 0 || port >= ports) return;
        main.post(() -> {
            if (!linked || closed) return;
            enqueue("Z" + port, LegoProtocol.presetZero(port));
            pos[port] = 0;
            sentTargets[port] = null;
            ConnLog.add("LEGO hub " + address + ": zero here, port " + (char) ('A' + port));
        });
    }

    @Override
    public void requestPosition(int port) {
        if (port < 0 || port >= ports) return;
        main.post(() -> {
            if (!linked || closed) return;
            if (pos[port] != null) {
                listener.onPosition(this, port, pos[port]);
            } else if (LegoProtocol.isTacho(types[port])) {
                posWanted[port] = true;
                // port information request: the hub answers with the port's value
                enqueue("Q" + port, LegoProtocol.msg(0x21, port, 0x00));
            }
        });
    }

    @Override
    public void configure(double[][] servoCfg, int[][] endCfg) {
        main.post(() -> {
            for (int i = 0; i < 6; i++) {
                double[] sv = i < servoCfg.length ? servoCfg[i] : null;
                int[] en = i < endCfg.length ? endCfg[i] : null;
                if (i >= ports) { sv = null; en = null; }
                if (sv == null) { servoSeen[i] = false; targets[i] = null; sentTargets[i] = null; }
                servo[i] = sv;
                ends[i] = en;
            }
            flush(false);
        });
    }

    @Override
    public void connect() {
        BluetoothDevice dev = null;
        try {
            android.bluetooth.BluetoothManager bm = context.getSystemService(android.bluetooth.BluetoothManager.class);
            BluetoothAdapter ad = bm != null ? bm.getAdapter() : null;
            if (ad != null) dev = ad.getRemoteDevice(address);
        } catch (RuntimeException ignored) {
        }
        if (dev == null) {
            fail("Bad hub address " + address);
            return;
        }
        device = dev;
        listener.onState(this, CONNECTING, null);
        main.postDelayed(timeout, 20000L);
        openGatt();
    }

    private void openGatt() {
        if (closed || device == null) return;
        ConnLog.add("LEGO hub " + address + ": connecting GATT" + (firstRetries > 0 ? " (try " + (firstRetries + 1) + ")" : ""));
        try {
            gatt = Build.VERSION.SDK_INT >= 23 ? device.connectGatt(context, false, cb, BluetoothDevice.TRANSPORT_LE)
                    : device.connectGatt(context, false, cb);
        } catch (SecurityException e) {
            fail("Bluetooth permission denied");
        }
    }

    private void retryFirst(int status, long wait) {
        firstRetries++;
        ConnLog.add("LEGO hub " + address + ": could not connect (status " + status + "), trying again in " + wait + " ms");
        try {
            if (gatt != null) {
                gatt.disconnect();
                gatt.close();
            }
        } catch (RuntimeException ignored) {
        }
        gatt = null;
        ch = null;
        ready = false;
        writing = false;
        queue.clear();
        main.postDelayed(() -> {
            if (!closed && !linked && gatt == null) openGatt();
        }, wait);
    }

    @Override
    public void update(float[] v) {
        lastFrameAt = SystemClock.uptimeMillis();
        boolean nz = false;
        for (int i = 0; i < ports; i++) {
            values[i] = i < v.length ? v[i] : 0f;
            if (values[i] != 0f) nz = true;
        }
        // build 280: after a tip-over everything waits for the model to be upright and every control let go
        if (tipped) {
            int worst = tilt == null ? 0 : lean(tilt);
            if (!nz && worst < tipLimit - 10) {
                tipped = false;
                listener.onEvent(this, "tipok", -1);
            } else {
                java.util.Arrays.fill(values, 0f);
                nz = false;
            }
        }
        // a stuck motor stays off until its control goes back to 0
        for (int i = 0; i < ports; i++) {
            if (!stalled[i]) continue;
            if (values[i] == 0f) stalled[i] = false; else values[i] = 0f;
        }
        if (nz) { nz = false; for (int i = 0; i < ports; i++) if (values[i] != 0f) nz = true; }
        liveNonZero = nz;
        if (nz && lowPower) setIdle(false);
        driveStraight();
        for (int i = 0; i < ports; i++) {
            double[] sv = servo[i];
            if (sv == null) { targets[i] = null; continue; }
            float sval = values[i];
            values[i] = 0f;
            // the first value only sets the starting point, so the servo does not jump when the link comes up
            if (!servoSeen[i]) { servoSeen[i] = true; if (sval == 0f) continue; }
            targets[i] = HallProtocol.servoTarget(sv[0], sv[1], sv.length > 3 ? sv[3] : (sv[0] + sv[1]) / 2, sval);
        }
        flush(false);
    }

    @Override
    public void close() {
        if (closed) return;
        closed = true;
        main.removeCallbacks(timeout);
        main.removeCallbacks(watchdog);
        main.removeCallbacks(pendingFlush);
        if (ready && gatt != null && ch != null) {
            queue.clear();
            for (int i = 0; i < ports; i++) queue.addLast(new Object[]{"P" + i, LegoProtocol.power(i, 0)});
            queue.addLast(new Object[]{"D", LegoProtocol.disconnect()});
            ConnLog.add("LEGO hub " + address + ": stopping");
            writing = false;
            pumpNow();
            main.postDelayed(this::hangUp, 400L);
        } else {
            hangUp();
        }
    }

    @Override
    public void panic(java.util.function.LongConsumer sleep) {
        liveNonZero = false;
        if (closed || !linked || gatt == null) return;
        try {
            for (int i = 0; i < ports; i++) {
                boolean ok = false;
                for (int k = 0; k < 6 && !ok; k++) {
                    ok = write(LegoProtocol.power(i, 0));
                    if (!ok) sleep.accept(25L);
                }
                sleep.accept(20L);
            }
        } catch (RuntimeException ignored) {
        }
    }

    private void hangUp() {
        main.removeCallbacksAndMessages(null);
        try {
            if (gatt != null) {
                gatt.disconnect();
                gatt.close();
            }
        } catch (RuntimeException ignored) {
        }
        gatt = null;
        ready = false;
        linked = false;
        listener.onState(this, CLOSED, null);
    }

    private void fail(String why) {
        ConnLog.add("LEGO hub " + address + ": " + why);
        if (closed) return;
        closed = true;
        main.removeCallbacksAndMessages(null);
        try {
            if (gatt != null) {
                gatt.disconnect();
                gatt.close();
            }
        } catch (RuntimeException ignored) {
        }
        gatt = null;
        ready = false;
        linked = false;
        listener.onState(this, CLOSED, why);
    }

    private final Runnable timeout = () -> {
        if (!linked && !closed) fail("The LEGO hub did not answer. Press its button so the light blinks, close the LEGO app and try again.");
    };

    // ---------- sending ----------

    private void flush(boolean force) {
        if (!linked || closed) return;
        long now = SystemClock.uptimeMillis();
        if (!force && now - lastSendAt < MIN_GAP_MS) {
            main.removeCallbacks(pendingFlush);
            main.postDelayed(pendingFlush, MIN_GAP_MS);
            return;
        }
        boolean any = false, allZero = true;
        for (int i = 0; i < ports; i++) {
            // build 292: Find ends drives this port by itself until it is done
            if (i == feP && feStage >= 1 && feStage <= 2) continue;
            if (servo[i] != null) {
                Integer t = targets[i];
                if (t != null && (force || !t.equals(sentTargets[i]))) {
                    sentTargets[i] = t;
                    enqueue("A" + i, LegoProtocol.gotoAngle(i, t, (int) servo[i][2]));
                    any = true;
                }
                continue;
            }
            // build 287: a sensor port gets no power (the sensor's own light is set by its mode)
            if (LegoProtocol.isSensor(types[i])) continue;
            int want = LegoProtocol.limit(LegoProtocol.powerOf(values[i]), pos[i], ends[i]);
            // build 350: a turn by degrees: the hub goes to one place by itself; any 0 (Stop, E-Stop, lost app) ends it below
            int tw = i < 6 ? turn[i].step(LegoProtocol.powerOf(values[i]), pos[i], ends[i], now) : 0;
            if (tw == 2) {
                want = LegoProtocol.powerOf(values[i]);
                allZero = false;
                if (force || want != sentPower[i]) {
                    sentPower[i] = want;
                    endAt[i] = 0;
                    enqueue("P" + i, LegoProtocol.gotoAngle(i, turn[i].target(), Math.abs(want)));
                    any = true;
                }
                continue;
            }
            if (tw == 1) want = 0;
            if (want != 0 && want != LegoProtocol.BRAKE) allZero = false;
            if (force || want != sentPower[i]) {
                int was = sentPower[i];
                sentPower[i] = want;
                boolean tacho = LegoProtocol.isTacho(types[i]);
                boolean ramp = tacho && (accMs[i] > 0 || decMs[i] > 0);
                boolean running = was != 0 && was != LegoProtocol.BRAKE && was != Integer.MIN_VALUE;
                endAt[i] = 0;
                if (want == 0 && tacho && running && (ramp || endState[i] != 0)) {
                    // build 292: let go: slow down over the hub ramp (not after E-Stop or a safety stop), then coast, brake or hold
                    if (decMs[i] > 0 && !force && !quick) {
                        enqueue("P" + i, LegoProtocol.speed(i, 0, 100, 2));
                        endAt[i] = now + decMs[i] + 50L;
                    } else enqueue("P" + i, endOf(i));
                } else {
                    // build 280: constant speed for a motor that knows its position (the hub keeps the speed under load);
                    // build 292: the hub ramp works only with the hub's speed control, so a ramp uses it too
                    boolean spd = (speedMode[i] || ramp) && tacho && want != 0 && want != LegoProtocol.BRAKE;
                    enqueue("P" + i, spd ? LegoProtocol.speed(i, want, 100, ramp ? LegoProtocol.profileOf(accMs[i], decMs[i]) : 0) : LegoProtocol.power(i, want));
                }
                any = true;
            }
        }
        if (any) {
            lastSendAt = now;
            statSent++;
            if (allZero) moveStopsFirst();
        }
    }

    /** All ports at 0: the stop messages go before anything else waiting. */
    private void moveStopsFirst() {
        ArrayDeque<Object[]> stops = new ArrayDeque<>();
        for (Iterator<Object[]> it = queue.iterator(); it.hasNext(); ) {
            Object[] e = it.next();
            if (((String) e[0]).startsWith("P")) { stops.addLast(e); it.remove(); }
        }
        while (!stops.isEmpty()) queue.addFirst(stops.pollLast());
    }

    private final Runnable pendingFlush = () -> flush(false);

    private final Runnable watchdog = new Runnable() {
        @Override
        public void run() {
            if (closed) return;
            if (linked && liveNonZero && SystemClock.uptimeMillis() - lastFrameAt > WATCHDOG_MS) {
                java.util.Arrays.fill(values, 0f);
                liveNonZero = false;
                flush(true);
                ConnLog.add("LEGO hub " + address + ": safety stop, no frame for " + WATCHDOG_MS + " ms");
            }
            if (linked) {
                long now = SystemClock.uptimeMillis();
                checkStall(now);
                feTick(now);
                for (int i = 0; i < ports && i < 6; i++) turn[i].look(pos[i], posAt[i], now);
                for (int i = 0; i < ports && i < 6; i++) {
                    // build 347: a quiet sensor is asked for its value
                    if (LegoProtocol.isSensor(types[i]) && life[i].ask(now)) enqueue("Q" + i, LegoProtocol.askValue(i));
                    // build 292: the hub ramp is over: coast, brake or hold
                    if (endAt[i] > 0 && now >= endAt[i]) { endAt[i] = 0; if (sentPower[i] == 0) enqueue("P" + i, endOf(i)); }
                    // no answer from mode 3: count from where it is, as before
                    if (absWait[i] && now - absAskedAt[i] > 1500L) {
                        absWait[i] = false;
                        enqueue("F" + i, LegoProtocol.inputFormat(i, LegoProtocol.MODE_POSITION, 2, true));
                        ConnLog.add("LEGO hub " + address + ": port " + (char) ('A' + i) + " gave no angle from its own zero");
                    }
                }
            }
            main.postDelayed(this, 100L);
        }
    };

    private void enqueue(String key, byte[] m) {
        for (Iterator<Object[]> it = queue.iterator(); it.hasNext(); ) {
            if (key.equals(it.next()[0])) it.remove();
        }
        queue.addLast(new Object[]{key, m});
        main.post(this::pump);
    }

    private final Runnable writeWatchdog = () -> {
        if (writing) {
            writing = false;
            pump();
        }
    };

    private void pump() {
        if (writing || !ready || closed) return;
        pumpNow();
    }

    private void pumpNow() {
        Object[] e = queue.pollFirst();
        if (e == null) return;
        writing = true;
        if (!write((byte[]) e[1])) writing = false;
        main.removeCallbacks(writeWatchdog);
        main.postDelayed(writeWatchdog, 300L);
    }

    @SuppressWarnings("deprecation")
    private boolean write(byte[] v) {
        BluetoothGatt g = gatt;
        BluetoothGattCharacteristic c = ch;
        if (g == null || c == null) return false;
        // LEGO hubs take "write without response", which keeps the stick fast
        int type = (c.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE) != 0
                ? BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE : BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT;
        try {
            if (Build.VERSION.SDK_INT >= 33) return g.writeCharacteristic(c, v, type) == BluetoothStatusCodes.SUCCESS;
            c.setWriteType(type);
            c.setValue(v);
            return g.writeCharacteristic(c);
        } catch (RuntimeException e) {
            return false;
        }
    }

    // ---------- receiving ----------

    private void becomeLinked() {
        if (linked || closed) return;
        linked = true;
        main.removeCallbacks(timeout);
        ConnLog.add("LEGO hub " + address + ": linked, " + ports + " ports");
        enqueue("B", LegoProtocol.batteryUpdates());
        enqueue("BT", LegoProtocol.propertyUpdates(LegoProtocol.PROP_BUTTON));
        enqueue("RS", LegoProtocol.propertyUpdates(LegoProtocol.PROP_RSSI));
        // build 292: the hub's own warnings
        for (int a = 1; a <= 4; a++) enqueue("AL" + a, LegoProtocol.alertUpdates(a));
        // the hub LED reports itself as a device; if it has not yet, use the usual port after a moment
        main.postDelayed(() -> { if (ledPort < 0) setLed(DEFAULT_LED_PORT); }, 800L);
        listener.onState(this, ACTIVE, null);
        java.util.Arrays.fill(sentPower, 0);
        lastFrameAt = SystemClock.uptimeMillis();
        flush(true);
        main.postDelayed(watchdog, 100L);
    }

    private void setLed(int port) {
        ledPort = port;
        // node-poweredup sets the LED's colour mode first
        enqueue("LF", LegoProtocol.inputFormat(port, 0x00, 1, false));
        enqueue("L", LegoProtocol.ledColour(port, ledNow()));
    }

    /** Build 360: the colour a program asked for, or this hub's own (-1). */
    private int ledWish = -1;

    private int ledNow() {
        return ledWish >= 0 ? ledWish : LegoProtocol.colourForSlot(slot);
    }

    @Override
    public void light(int colour) {
        main.post(() -> {
            if (closed) return;
            ledWish = colour;
            if (linked && ledPort >= 0) enqueue("L", LegoProtocol.ledColour(ledPort, ledNow()));
        });
    }

    private void received(byte[] v) {
        main.post(() -> {
            if (closed) return;
            LegoProtocol.In m = LegoProtocol.parse(v);
            if (m == null) return;
            switch (m.type) {
                case LegoProtocol.ATTACHED_IO:
                    onAttached(m);
                    break;
                case LegoProtocol.PORT_VALUE:
                    // build 292: voltage, current, temperature and the motor's own zero
                    if (m.port >= 0 && m.port == voltPort) { mv = LegoProtocol.voltageMv(technic, m.raw); break; }
                    if (m.port >= 0 && m.port == currPort) { ma = LegoProtocol.currentMa(technic, m.raw); break; }
                    if (m.port >= 0 && m.port == tempPort) { temp = LegoProtocol.tempTenths(m.raw); break; }
                    if (m.port >= 0 && m.port < ports && m.port < 6 && absWait[m.port]) { onAbsolute(m.port, m.raw); break; }
                    if (m.port == tiltPort && tiltType == LegoProtocol.DEV_TECHNIC_HUB_TILT) heading = LegoProtocol.headingOf(m.raw);
                    if (m.port == tiltPort) onTilt(tiltType == LegoProtocol.DEV_MOVE_HUB_TILT ? LegoProtocol.moveTiltOf(m.raw) : LegoProtocol.tiltOf(m.raw));
                    else if (m.port >= 0 && m.port < ports && m.port < sensor.length && LegoProtocol.isSensor(types[m.port])) {
                        // build 287: colour & distance sensor reading
                        int[] r = LegoProtocol.sensorOf(types[m.port], m.raw);
                        if (r != null) { sensor[m.port] = r; life[m.port].reading(SystemClock.uptimeMillis()); }
                    }
                    else if (m.port >= 0 && m.port < types.length && types[m.port] == LegoProtocol.DEV_REMOTE_BUTTON) {
                        // build 280: the LEGO remote's + / red / - buttons
                        String k = LegoProtocol.remoteKey(m.raw);
                        if (k != null) listener.onEvent(this, k, m.port);
                    } else onPosition(m.port, m.value);
                    break;
                case LegoProtocol.HUB_PROPERTY:
                    if (m.event == LegoProtocol.PROP_BATTERY) {
                        if (battery < 0 || Math.abs(battery - m.value) >= 5) ConnLog.add("LEGO hub " + address + ": battery " + m.value + "%");
                        battery = m.value;
                    } else if (m.event == LegoProtocol.PROP_RSSI) {
                        rssi = m.value;
                    } else if (m.event == LegoProtocol.PROP_BUTTON) {
                        boolean down = m.value != 0;
                        if (down && !button) {
                            ConnLog.add("LEGO hub " + address + ": button pressed");
                            listener.onEvent(this, "button", -1);
                        }
                        button = down;
                    }
                    break;
                case LegoProtocol.HUB_ALERT:
                    // build 292: the hub warns (or says it is fine again)
                    if (m.event >= 1 && m.event <= 4) {
                        boolean on = m.value != 0;
                        if (on != alerts[m.event]) {
                            alerts[m.event] = on;
                            ConnLog.add("LEGO hub " + address + ": " + (on ? "warning " : "fine again: ") + new String[]{"", "low voltage", "high current", "weak signal", "over power"}[m.event]);
                            if (on) listener.onEvent(this, "alert", m.event);
                        }
                    }
                    break;
                case LegoProtocol.ERROR:
                    if (m.event == LegoProtocol.PORT_INFO_REQUEST) for (LegoProtocol.SensorLife q : life) q.refuse();
                    ConnLog.add("LEGO hub " + address + ": hub error " + m.value + " for message " + Integer.toHexString(m.event));
                    break;
                default:
                    break;
            }
        });
    }

    private void onAttached(LegoProtocol.In m) {
        if (m.port < 0 || m.port >= types.length) return;
        types[m.port] = m.event == 0 ? 0 : m.value;
        ConnLog.add("LEGO hub " + address + ": port " + m.port + (m.event == 0 ? " empty" : " " + LegoProtocol.deviceName(m.value)));
        if (m.event != 0 && m.value == LegoProtocol.DEV_HUB_LED) setLed(m.port);
        if (m.event != 0 && (m.value == LegoProtocol.DEV_TECHNIC_HUB_TILT || m.value == LegoProtocol.DEV_MOVE_HUB_TILT)) {
            tiltPort = m.port;
            tiltType = m.value;
            // build 280: tilt reports (mode 0) for the tip-over stop and the tilt widget
            enqueue("T", LegoProtocol.inputFormat(m.port, 0x00, 1, true));
        }
        // build 292: voltage, current and (Technic Hub) temperature readings
        if (m.event != 0 && (m.value == LegoProtocol.DEV_TECHNIC_HUB_TILT || m.value == LegoProtocol.DEV_TECHNIC_HUB_TEMP)) technic = true;
        if (m.event != 0 && m.value == LegoProtocol.DEV_VOLTAGE && voltPort < 0) { voltPort = m.port; enqueue("V", LegoProtocol.inputFormat(m.port, 0x00, 20, true)); }
        if (m.event != 0 && m.value == LegoProtocol.DEV_CURRENT && currPort < 0) { currPort = m.port; enqueue("I", LegoProtocol.inputFormat(m.port, 0x00, 20, true)); }
        if (m.event != 0 && m.value == LegoProtocol.DEV_TECHNIC_HUB_TEMP && tempPort < 0) { tempPort = m.port; enqueue("TC", LegoProtocol.inputFormat(m.port, 0x00, 5, true)); }
        if (m.event != 0 && m.value == LegoProtocol.DEV_REMOTE_BUTTON) {
            // build 280: button reports from the LEGO remote 88010 (mode 0: up, stop, down, released)
            enqueue("K" + m.port, LegoProtocol.inputFormat(m.port, 0x00, 1, true));
        }
        if (m.port < ports) {
            pos[m.port] = null;
            if (m.port < sensor.length) { sensor[m.port] = null; life[m.port].reset(); }
            if (m.event != 0 && LegoProtocol.isSensor(m.value)) {
                // build 287: readings from a colour / distance sensor as they change
                enqueue("S" + m.port, LegoProtocol.inputFormat(m.port, LegoProtocol.sensorMode(m.value), 1, true));
            }
            if (m.port < 6) { absWait[m.port] = false; absOn[m.port] = false; turn[m.port].clear(); }
            if (m.event != 0 && LegoProtocol.isTacho(m.value)) {
                // position reports every 2 degrees: for servo, Zero here and the app's end stops
                enqueue("F" + m.port, LegoProtocol.inputFormat(m.port, LegoProtocol.MODE_POSITION, 2, true));
                // build 292: the hub ramp, and counting from the motor's own zero
                if (m.port < 6 && (accMs[m.port] > 0 || decMs[m.port] > 0)) sendRamp(m.port);
                if (m.port < 6 && absWanted[m.port] && LegoProtocol.hasAbsolute(m.value)) askAbsolute(m.port);
            }
            boolean[] smart = new boolean[ports];
            for (int i = 0; i < ports; i++) smart[i] = LegoProtocol.isTacho(types[i]);
            listener.onSmartPorts(this, smart);
        }
    }

    private void onPosition(int port, int deg) {
        if (port < 0 || port >= ports) return;
        long now = SystemClock.uptimeMillis();
        // build 280: speed from the last positions (at least 150 ms apart), and when it last really moved
        if (spdDeg[port] == null || now - spdAt[port] > 1000L) { spdDeg[port] = deg; spdAt[port] = now; degPerSec[port] = 0; }
        else if (now - spdAt[port] >= 150L) {
            degPerSec[port] = LegoProtocol.degPerSec(spdDeg[port], deg, now - spdAt[port]);
            spdDeg[port] = deg;
            spdAt[port] = now;
        }
        posAt[port] = now;
        if (moveAnchor[port] == null || Math.abs(deg - moveAnchor[port]) >= STALL_DEG) { moveAnchor[port] = deg; lastMoveAt[port] = now; }
        pos[port] = deg;
        if (port < 6) turn[port].look(deg, now, now);
        if (posWanted[port]) {
            posWanted[port] = false;
            listener.onPosition(this, port, deg);
        }
        // app end stops: brake at once when a running motor reaches an end
        if (ends[port] != null && servo[port] == null && (port >= 6 || turn[port].state() < LegoProtocol.Turn.TURNING) && !(port == feP && feStage <= 2)) {
            int want = LegoProtocol.limit(LegoProtocol.powerOf(values[port]), deg, ends[port]);
            if (want != sentPower[port]) {
                sentPower[port] = want;
                enqueue("P" + port, LegoProtocol.power(port, want));
            }
        }
    }

    // ---------- GATT callbacks ----------

    @SuppressWarnings("deprecation")
    private void enableNotify(BluetoothGatt g) {
        g.setCharacteristicNotification(ch, true);
        BluetoothGattDescriptor d = ch.getDescriptor(CCCD);
        if (d == null) {
            startLink();
            return;
        }
        boolean ok;
        if (Build.VERSION.SDK_INT >= 33) {
            ok = g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) == BluetoothStatusCodes.SUCCESS;
        } else {
            d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
            ok = g.writeDescriptor(d);
        }
        if (!ok) startLink();
    }

    private void startLink() {
        if (ready || closed) return;
        ready = true;
        applyPriority();
        becomeLinked();
    }

    private final BluetoothGattCallback cb = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(BluetoothGatt g, int status, int newState) {
            main.post(() -> {
                if (closed || g != gatt) return;
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    ConnLog.add("LEGO hub " + address + ": GATT connected");
                    main.postDelayed(() -> {
                        if (!closed && g == gatt) g.discoverServices();
                    }, 400L);
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    boolean was = linked;
                    long wait = was ? -1 : HallRetry.delay(status, firstRetries);
                    if (wait >= 0) {
                        retryFirst(status, wait);
                        return;
                    }
                    fail(was ? "The LEGO hub disconnected" : "Could not connect (status " + status + "). Move closer and try again.");
                }
            });
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            main.post(() -> {
                if (closed || g != gatt) return;
                BluetoothGattService s = g.getService(SERVICE);
                ch = s != null ? s.getCharacteristic(CHAR) : null;
                if (ch == null) {
                    fail("This is not a LEGO Powered Up hub (no LEGO service)");
                    return;
                }
                ConnLog.add("LEGO hub " + address + ": found the LEGO service");
                enableNotify(g);
            });
        }

        @Override
        public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int status) {
            main.post(() -> {
                if (g == gatt) startLink();
            });
        }

        @Override
        public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            main.post(() -> {
                writing = false;
                main.removeCallbacks(writeWatchdog);
                if (closed) pumpNow(); else pump();
            });
        }

        @Override
        @SuppressWarnings("deprecation")
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            if (Build.VERSION.SDK_INT < 33 && c.getValue() != null) received(c.getValue().clone());
        }

        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] value) {
            received(value);
        }
    };
}
