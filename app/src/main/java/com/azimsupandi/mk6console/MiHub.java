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
import java.util.UUID;

/**
 * Build 309: Bluetooth connection to a Xiaomi Mi Robot Builder controller (see {@link MiProtocol}).
 *
 * Two ports: A (left wheel) and B (right wheel). The robot wants its drive message repeated, so the app sends it every
 * 100 ms while linked, 128/128 (stop) when nothing is pressed. Like the other links it has a 500 ms safety watchdog:
 * no frame from the page for that long and it sends stop. The drive reading (throttle + turn, or left + right wheel) is
 * picked by the user in Settings, Hubs; a short test (A forward for one second) shows which one the robot follows.
 */
@SuppressLint("MissingPermission")
final class MiHub implements DirectHub {
    private static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    private static final UUID SERVICE = UUID.fromString(MiProtocol.SERVICE);
    private static final UUID RX = UUID.fromString(MiProtocol.RX);
    private static final UUID TX = UUID.fromString(MiProtocol.TX);
    static final long WATCHDOG_MS = 500L;
    static final long SEND_MS = 100L;
    /** The reading test: X only, this far from the middle, for this long. */
    static final int TEST_OFFSET = 40;
    static final long TEST_MS = 1000L;

    final String address;
    private final Context context;
    private final DirectHub.Listener listener;
    private final Handler main = new Handler(Looper.getMainLooper());

    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic rx, tx;
    private BluetoothDevice device;
    private boolean closed, linked, ready, writing, lowPower, liveNonZero;
    private int firstRetries;
    private long lastFrameAt, statSent;
    /** Build 324: a Mi Builder C1 (four outputs A-D and a servo on channel E) rather than a Mi robot 01 / 03. */
    final boolean c1;
    private final float[] values = new float[5];
    private final ArrayDeque<byte[]> once = new ArrayDeque<>();
    private int reading = MiProtocol.READ_THROTTLE_TURN;
    private long testUntil;
    private int mv = -1;
    private long chargerAt;
    private long beatAt;
    private int lastX = MiProtocol.CENTRE, lastY = MiProtocol.CENTRE;

    /** Build 310: port test: motor id (1-4), stage (0 off, 1 switching to single-motor mode, 2 turning), the id the robot said is done. */
    private int portId, portStage, portDone = -1;
    /**
     * Build 313: how a port test moves its motor. 1 drive message (the one that moved A and B in build 309): A alone or
     * B alone, half speed, for 1.5 s, in the user's drive reading. 2 a short program, the way the official app moves a
     * motor (C and D, which no drive message reaches). 3 turn by an angle (55 02 02 04, builds 310 to 312).
     */
    private int portKind;
    /** Build 313: the port test way picked in Settings: 0 auto (A, B drive; C, D program), 1 program for every port, 2 turn by angle. */
    private int portWay;
    private int portX = MiProtocol.CENTRE, portY = MiProtocol.CENTRE;
    private byte[][] prog;
    private int progAt;
    static final double PORT_DRIVE = 0.5;
    static final long PORT_DRIVE_MS = 1500L, PORT_PROG_END_MS = 5500L;
    /** Build 313: program speed on the app's 1..16 scale, and how long the motor runs (tenths of a second). */
    static final int PORT_PROG_SPEED = 8, PORT_PROG_TENTHS = 20;
    /** Build 313: after a typed message the drive message pauses this long, so it does not cancel what was typed. */
    static final long RAW_QUIET_MS = 3000L;
    private long rawUntil;
    private long portUntil;
    /** Build 312: 50 % (byte 51, as GitMarkLab's web tool sends it) for one whole turn, so a turning motor is easy to see. */
    static final int PORT_SPEED = 50;
    static final int PORT_DEG = 360;
    static final long PORT_MODE_WAIT_MS = 1200L, PORT_END_MS = 6000L;
    /**
     * Build 312: "arm" the motors (mode 1) as soon as the link is up and keep them armed, like GitMarkLab's web tool:
     * its note says the motors react to driving and to single-motor commands only after mode 1. Builds 309-311 never
     * armed for driving and switched back to mode 0 after each port test.
     * Build 313: off by default again. Azim drove motors A and B with the joystick in build 309, which never armed and
     * wrote without response; with 312 (armed, with response) nothing moved.
     */
    private boolean arm = false;
    private long armedAt;
    /** Build 310: the last messages from the robot other than its heartbeat, newest last, as hex. */
    private final ArrayDeque<String> rxLog = new ArrayDeque<>();
    /** Build 311: notifications that come in pieces are joined back into whole messages. */
    private final MiProtocol.Joiner joiner = new MiProtocol.Joiner();
    /**
     * Build 311: write mode. Azim's hub did nothing with build 310, which wrote "without response"; the two projects
     * that drove a real robot (GitMarkLab's mitu.py, dzyga) write "with response". 0 = with response (default),
     * 1 = without response. Build 313: without response is the default again, as in build 309, the build whose
     * joystick moved Azim's motors.
     */
    private int writeMode = 1;
    /**
     * Build 314: Rover (no balancing). Azim's Rover (JMJQR03IQI) did not move with build 309's joystick. The two projects
     * that drive Rover builds (mi-robot-web-controller, ZiBrick) set the balancing gains to 0 when they connect and
     * send left wheel + right wheel. On by default; off for a robot that balances on two wheels.
     */
    private boolean rover = true;
    private long writesOk, writesFailed;
    private int lastLogX = -1, lastLogY = -1;
    /**
     * Build 317: one servo on port C or D (hubs 01 and 03), driven by channel C the way the official Super controller
     * drives it: its number, its Rotation interval and Automatic correction (back to the middle when let go). Off when
     * servoNo is -1. servoSeen: the number in the last hub report that looked like a part report, or -1.
     */
    private int servoNo = -1, servoLo = -100, servoHi = 100, servoSeen = -1, servoAngle = 0, lastLogA = Integer.MIN_VALUE;
    private boolean servoCentre = true;

    MiHub(Context context, String address, DirectHub.Listener listener) {
        this(context, address, listener, false);
    }

    MiHub(Context context, String address, DirectHub.Listener listener, boolean c1) {
        this.c1 = c1;
        if (c1) rover = false;
        this.context = context;
        this.address = address;
        this.listener = listener;
    }

    // ---------- information and options ----------

    @Override
    public String info() {
        try {
            org.json.JSONObject o = new org.json.JSONObject();
            o.put("mi", 1);
            o.put("c1", c1 ? 1 : 0);
            o.put("mv", mv);
            o.put("bat", MiProtocol.batteryPercent(mv));
            long now = SystemClock.uptimeMillis();
            o.put("chg", chargerAt > 0 && now - chargerAt < 10000L ? 1 : 0);
            o.put("beat", beatAt > 0 && now - beatAt < 1500L ? 1 : 0);
            o.put("rd", reading);
            o.put("test", testUntil > now ? 1 : 0);
            o.put("xy", new org.json.JSONArray().put(lastX).put(lastY));
            // build 310: port test and what the robot sent back
            o.put("pt", new org.json.JSONArray().put(portId).put(portStage).put(portDone).put(portKind));
            o.put("pw", portWay);
            o.put("rv", rover ? 1 : 0);
            org.json.JSONArray rx = new org.json.JSONArray();
            for (String r : rxLog) rx.put(r);
            o.put("rx", rx);
            o.put("wm", writeMode);
            o.put("arm", arm ? 1 : 0);
            o.put("wr", new org.json.JSONArray().put(writesOk).put(writesFailed));
            o.put("sv", new org.json.JSONArray().put(servoNo).put(servoAngle).put(servoSeen));
            return o.toString();
        } catch (org.json.JSONException e) {
            return "{}";
        }
    }

    /** Options from the page: "mi": [{h: hub index, rd: 0 throttle + turn / 1 left + right}]. */
    @Override
    public void options(org.json.JSONObject o, int hubIndex) {
        org.json.JSONArray a = o.optJSONArray("mi");
        for (int k = 0; a != null && k < a.length(); k++) {
            org.json.JSONObject q = a.optJSONObject(k);
            if (q == null || q.optInt("h", -1) != hubIndex) continue;
            int rd = q.optInt("rd", MiProtocol.READ_THROTTLE_TURN) == MiProtocol.READ_LEFT_RIGHT
                    ? MiProtocol.READ_LEFT_RIGHT : MiProtocol.READ_THROTTLE_TURN;
            if (rd != reading) ConnLog.add("Mi robot " + address + ": drive reading " + (rd == 1 ? "left + right wheel" : "throttle + turn"));
            reading = rd;
            boolean ar = q.optInt("arm", 0) != 0;
            if (ar != arm) {
                ConnLog.add("Mi robot " + address + ": motors " + (ar ? "armed" : "not armed"));
                arm = ar;
                if (linked && !closed) {
                    once.addLast(MiProtocol.mode(ar ? 1 : 0));
                    if (ar) armedAt = SystemClock.uptimeMillis();
                    pump();
                }
            }
            boolean rv = !c1 && q.optInt("rv", 1) != 0;
            if (rv != rover) {
                ConnLog.add("Mi robot " + address + ": " + (rv ? "Rover, no balancing" : "balancing robot"));
                rover = rv;
                if (rv && linked && !closed) {
                    once.addLast(MiProtocol.pidAngle(0, 0));
                    once.addLast(MiProtocol.pidSpeed(0, 0));
                    pump();
                }
            }
            int pw = q.optInt("pw", 0);
            portWay = pw == 1 || pw == 2 ? pw : 0;
            // build 317: the servo (number -1 = off), its turn range and whether it goes back to the middle when let go
            int sn = q.optInt("sn", -1);
            sn = sn >= 0 && sn <= 255 ? sn : -1;
            if (sn != servoNo) ConnLog.add("Mi robot " + address + ": servo " + (sn < 0 ? "off" : String.format(java.util.Locale.US, "%02x", sn)));
            servoNo = sn;
            int lo = Math.max(-100, Math.min(100, q.optInt("slo", -100))), hi = Math.max(-100, Math.min(100, q.optInt("shi", 100)));
            if (lo >= hi) { lo = -100; hi = 100; }
            if (lo != servoLo || hi != servoHi) servoAngle = MiProtocol.servoAngle(0f, lo, hi);
            servoLo = lo;
            servoHi = hi;
            servoCentre = q.optInt("sac", 1) != 0;
            int wm = q.optInt("wm", 1) == 0 ? 0 : 1;
            if (wm != writeMode) ConnLog.add("Mi robot " + address + ": write " + (wm == 1 ? "without response" : "with response"));
            writeMode = wm;
        }
    }

    /**
     * The reading test: X goes a little forward, Y stays in the middle, for one second, then stop. Throttle + turn: the
     * robot rolls forward. Left + right: only the left wheel (A) turns. Only while every control is let go.
     */
    @Override
    public boolean test() {
        if (!linked || closed || liveNonZero || portUntil > 0) return false;
        testUntil = SystemClock.uptimeMillis() + TEST_MS;
        ConnLog.add("Mi robot " + address + ": reading test (X " + (MiProtocol.CENTRE + TEST_OFFSET) + ", Y 128 for " + TEST_MS + " ms)");
        tick();
        return true;
    }

    /**
     * Build 310: port test. dir 1 or -1: single-motor mode, wait a second, then turn motor id (1 A, 2 B, 3 C?, 4 D?) a
     * quarter turn at a slow speed; after 4.5 s back to the normal mode. dir 0: stop now. Only while every control is
     * let go.
     */
    @Override
    public boolean motorTest(int id, int dir) {
        if (!linked || closed) return false;
        if (dir == 0) {
            endPort("stopped");
            return true;
        }
        if (id < 1 || id > 4 || liveNonZero || testUntil > SystemClock.uptimeMillis()) return false;
        main.removeCallbacks(portTurn);
        main.removeCallbacks(portEnd);
        main.removeCallbacks(progStep);
        portId = id;
        portDone = -1;
        portDir = dir > 0 ? 1 : -1;
        portKind = portWay == 2 ? 3 : portWay == 1 || id > 2 ? 2 : 1;
        long now = SystemClock.uptimeMillis();
        if (portKind == 1) {
            // build 313: the drive message alone, A or B at half speed, as the joystick sends it
            int[] b = MiProtocol.driveBytes(id == 1 ? portDir * PORT_DRIVE : 0, id == 2 ? portDir * PORT_DRIVE : 0,
                    rover ? MiProtocol.READ_LEFT_RIGHT : reading);
            portX = b[0];
            portY = b[1];
            portStage = 2;
            portUntil = now + PORT_DRIVE_MS;
            ConnLog.add("Mi robot " + address + ": port test, port " + id + " by drive message X " + portX + " Y " + portY);
            main.postDelayed(portEnd, PORT_DRIVE_MS);
            tick();
            return true;
        }
        if (portKind == 2) {
            // build 313: a short program, sent a message at a time with the official app's pauses
            prog = MiProtocol.motorProgram(id, PORT_PROG_SPEED, portDir > 0, PORT_PROG_TENTHS);
            progAt = 0;
            portStage = 1;
            portUntil = now + PORT_PROG_END_MS + 500L;
            ConnLog.add("Mi robot " + address + ": port test, motor " + id + " by program" + (portDir > 0 ? " forward" : " back"));
            once.clear();
            drive = null;
            main.post(progStep);
            main.postDelayed(portEnd, PORT_PROG_END_MS);
            return true;
        }
        portStage = 1;
        portUntil = now + PORT_END_MS + 500L;
        ConnLog.add("Mi robot " + address + ": port test, motor " + id + (portDir > 0 ? " forward" : " back"));
        // already armed for over a second: turn at once; else arm and wait, as the web tool does
        long wait = arm && armedAt > 0 && now - armedAt > PORT_MODE_WAIT_MS ? 50L : PORT_MODE_WAIT_MS;
        if (wait > 50L) once.addLast(MiProtocol.mode(1));
        pump();
        main.postDelayed(portTurn, wait);
        main.postDelayed(portEnd, PORT_END_MS);
        return true;
    }

    /** Build 313: sends the program's next message, then waits the official app's pause before the one after. */
    private final Runnable progStep = new Runnable() {
        @Override
        public void run() {
            if (closed || portKind != 2 || prog == null || progAt >= prog.length) return;
            once.addLast(prog[progAt]);
            pump();
            long gap = MiProtocol.PROGRAM_GAPS[Math.min(progAt, MiProtocol.PROGRAM_GAPS.length - 1)];
            progAt++;
            if (progAt >= prog.length) portStage = 2;
            else main.postDelayed(this, gap);
        }
    };

    private int portDir = 1;

    private final Runnable portTurn = new Runnable() {
        @Override
        public void run() {
            if (closed || portStage != 1) return;
            portStage = 2;
            byte[] m = MiProtocol.rotate(portId, MiProtocol.rotateSpeed(portDir * PORT_SPEED), PORT_DEG);
            ConnLog.add("Mi robot " + address + ": sent " + MiProtocol.hex(m));
            once.addLast(m);
            pump();
        }
    };

    private final Runnable portEnd = () -> endPort("done");

    private void endPort(String why) {
        main.removeCallbacks(portTurn);
        main.removeCallbacks(portEnd);
        main.removeCallbacks(progStep);
        boolean was = portStage != 0 || portUntil > 0;
        int kind = portKind;
        portStage = 0;
        portUntil = 0;
        prog = null;
        if (closed || (!was && !"stopped".equals(why))) return;
        once.clear();
        if (c1) {
            once.addLast(MiProtocol.stopC1());
        } else {
            once.addLast(MiProtocol.stopAll());
            once.addLast(MiProtocol.stop());
        }
        // build 312: armed stays armed (mode 1); only a turn-by-angle test without arming goes back to mode 0
        // (build 313: the drive and program ways never leave mode 0)
        if (!arm && kind == 3) once.addLast(MiProtocol.mode(0));
        ConnLog.add("Mi robot " + address + ": port test " + why);
        pump();
    }

    /** Build 312: send a message the user typed (hex after 0x55). Blocked groups and bad text are refused. */
    @Override
    public boolean sendRaw(String hex) {
        if (!linked || closed || liveNonZero) return false;
        byte[] m = MiProtocol.fromHex(hex);
        if (m == null) return false;
        ConnLog.add("Mi robot " + address + ": typed message " + MiProtocol.hex(m));
        // build 313: the drive message (sent every 100 ms) pauses for a moment, so it does not cancel what was typed
        rawUntil = SystemClock.uptimeMillis() + RAW_QUIET_MS;
        drive = null;
        once.addLast(m);
        pump();
        return true;
    }

    /**
     * Build 330: one of the hub's own sounds. Unlike a typed message it goes between the drive messages without pausing
     * them, as the official app puts its horn between the stick messages.
     */
    @Override
    public boolean sound(int n) {
        if (!linked || closed) return false;
        once.addLast(MiProtocol.sound(n));
        pump();
        return true;
    }

    /** Build 331: a tune sent as a short program: its messages, the next one, and until when the hub plays it. */
    private byte[][] tuneMsgs;
    private int tuneAt;
    private long tuneUntil;

    /**
     * Build 331: play a tune (drums or instrument notes) on the hub as a short program, a message at a time with build
     * 313's pauses. Only while the robot stands still; drive messages wait until the tune has played (or a control moves).
     */
    @Override
    public int tune(int[] steps, int tenths) {
        if (!linked || closed || steps == null || steps.length == 0) return -1;
        long now = SystemClock.uptimeMillis();
        if (liveNonZero || portUntil > 0 || testUntil > now) return -2;
        main.removeCallbacks(tuneStep);
        tuneMsgs = MiProtocol.tuneProgram(steps, tenths);
        tuneAt = 0;
        long up = 0;
        for (int i = 0; i < tuneMsgs.length; i++) up += MiProtocol.programGap(i, tuneMsgs.length);
        int n = Math.min(MiProtocol.TUNE_MAX, steps.length);
        long play = up + (long) n * Math.max(1, Math.min(50, tenths)) * 100L + 600L;
        tuneUntil = now + play;
        once.clear();
        drive = null;
        ConnLog.add("Mi robot " + address + ": tune of " + n + " step" + (n == 1 ? "" : "s") + " as a program");
        main.post(tuneStep);
        return (int) play;
    }

    private final Runnable tuneStep = new Runnable() {
        @Override
        public void run() {
            if (closed || tuneMsgs == null || tuneAt >= tuneMsgs.length) return;
            once.addLast(tuneMsgs[tuneAt]);
            pump();
            long gap = MiProtocol.programGap(tuneAt, tuneMsgs.length);
            tuneAt++;
            if (tuneAt < tuneMsgs.length) main.postDelayed(this, gap);
        }
    };

    private void endTune(String why) {
        if (tuneUntil == 0 && tuneMsgs == null) return;
        main.removeCallbacks(tuneStep);
        boolean mid = tuneMsgs != null && tuneAt < tuneMsgs.length;
        tuneMsgs = null;
        tuneUntil = 0;
        if (mid) once.clear();
        ConnLog.add("Mi robot " + address + ": tune " + why);
    }

    /** Build 330: speaker volume 0..15. */
    @Override
    public boolean volume(int v) {
        if (!linked || closed) return false;
        once.addLast(MiProtocol.volume(v));
        ConnLog.add("Mi robot " + address + ": speaker volume " + Math.max(0, Math.min(15, v)));
        pump();
        return true;
    }

    @Override public boolean isLinked() { return linked && !closed; }
    @Override public boolean isMoving() { return liveNonZero || testUntil > SystemClock.uptimeMillis() || portUntil > 0; }
    @Override public long sent() { return statSent; }
    @Override public void setStallMode(int mode) {}
    @Override public void zero(int port) {}
    @Override public void requestPosition(int port) {}
    @Override public void configure(double[][] servoCfg, int[][] endCfg) {}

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

    // ---------- connection ----------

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
        ConnLog.add("Mi robot " + address + ": connecting GATT" + (firstRetries > 0 ? " (try " + (firstRetries + 1) + ")" : ""));
        try {
            gatt = Build.VERSION.SDK_INT >= 23 ? device.connectGatt(context, false, cb, BluetoothDevice.TRANSPORT_LE)
                    : device.connectGatt(context, false, cb);
        } catch (SecurityException e) {
            fail("Bluetooth permission denied");
        }
    }

    private void retryFirst(int status, long wait) {
        firstRetries++;
        ConnLog.add("Mi robot " + address + ": could not connect (status " + status + "), trying again in " + wait + " ms");
        try {
            if (gatt != null) {
                gatt.disconnect();
                gatt.close();
            }
        } catch (RuntimeException ignored) {
        }
        gatt = null;
        rx = null;
        tx = null;
        ready = false;
        writing = false;
        once.clear();
        main.postDelayed(() -> {
            if (!closed && !linked && gatt == null) openGatt();
        }, wait);
    }

    @Override
    public void update(float[] v) {
        lastFrameAt = SystemClock.uptimeMillis();
        boolean nz = false;
        int n = c1 ? 5 : 3;
        for (int i = 0; i < values.length; i++) {
            values[i] = v != null && i < v.length && i < n ? v[i] : 0f;
            if (values[i] != 0f) nz = true;
        }
        liveNonZero = nz;
        // a control moved: the reading test and the port test give way at once
        if (nz) testUntil = 0;
        if (nz && portUntil > 0) endPort("stopped by a control");
        if (nz && tuneUntil > 0) endTune("stopped by a control");
        if (nz && lowPower) setIdle(false);
    }

    @Override
    public void close() {
        if (closed) return;
        closed = true;
        main.removeCallbacks(timeout);
        main.removeCallbacks(loop);
        main.removeCallbacks(portTurn);
        main.removeCallbacks(portEnd);
        main.removeCallbacks(progStep);
        main.removeCallbacks(tuneStep);
        if (ready && gatt != null && rx != null) {
            once.clear();
            if (arm || (portKind == 3 && (portStage != 0 || portUntil > 0))) once.addLast(MiProtocol.mode(0));
            once.addLast(c1 ? MiProtocol.stopC1() : MiProtocol.stop());
            once.addLast(c1 ? MiProtocol.stopC1() : MiProtocol.stop());
            ConnLog.add("Mi robot " + address + ": stopping");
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
        testUntil = 0;
        java.util.Arrays.fill(values, 0f);
        boolean port = portKind == 3 && (portUntil > 0 || portStage != 0);
        main.removeCallbacks(portTurn);
        main.removeCallbacks(portEnd);
        main.removeCallbacks(progStep);
        main.removeCallbacks(tuneStep);
        tuneMsgs = null;
        tuneUntil = 0;
        portStage = 0;
        portUntil = 0;
        if (closed || !linked || gatt == null) return;
        try {
            if (port) {
                write(MiProtocol.mode(0));
                sleep.accept(25L);
            }
            for (int k = 0; k < 3; k++) {
                boolean ok = false;
                for (int t = 0; t < 6 && !ok; t++) {
                    ok = write(c1 ? MiProtocol.stopC1() : MiProtocol.stop());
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
        ConnLog.add("Mi robot " + address + ": " + why);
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
        if (!linked && !closed) fail("The Mi robot did not answer. Switch it on, close the Mi Robot Builder app and try again.");
    };

    // ---------- sending: the drive message every 100 ms ----------

    private final Runnable loop = new Runnable() {
        @Override
        public void run() {
            if (closed) return;
            tick();
            main.postDelayed(this, SEND_MS);
        }
    };

    private void tick() {
        if (!linked || closed) return;
        long now = SystemClock.uptimeMillis();
        if (liveNonZero && now - lastFrameAt > WATCHDOG_MS) {
            java.util.Arrays.fill(values, 0f);
            liveNonZero = false;
            ConnLog.add("Mi robot " + address + ": safety stop, no frame for " + WATCHDOG_MS + " ms");
        }
        // build 310: a port test owns the robot until it ends; no drive message in between
        // (build 313: except the drive-message way, which sends its own X and Y)
        if (portUntil > now) {
            if (portKind == 1 && portStage == 2) {
                lastX = portX;
                lastY = portY;
                drive = MiProtocol.drive(portX, portY);
                statSent++;
                pump();
            }
            return;
        }
        // build 313: a moment's quiet after a typed message
        if (rawUntil > now) return;
        // build 331: while a tune goes up and plays, no drive message in between
        if (tuneUntil > now) return;
        if (tuneUntil > 0) {
            tuneUntil = 0;
            tuneMsgs = null;
        }
        // build 312: give the robot a moment after arming before the first drive message
        if (arm && now - armedAt < PORT_MODE_WAIT_MS) return;
        if (c1) {
            // build 324: each output gets its own speed; the servo (channel E) as on the 01 / 03 hubs
            int a = MiProtocol.byteOf(values[0]), b = MiProtocol.byteOf(values[1]);
            if (servoNo >= 0) {
                float sv = values[4];
                if (sv != 0f || servoCentre) servoAngle = MiProtocol.servoAngle(sv, servoLo, servoHi);
            }
            lastX = a;
            lastY = b;
            drive = MiProtocol.driveC1(a, b, MiProtocol.byteOf(values[2]), MiProtocol.byteOf(values[3]), servoNo, servoAngle);
            statSent++;
            pump();
            return;
        }
        int x, y;
        if (testUntil > now) {
            x = MiProtocol.CENTRE + TEST_OFFSET;
            y = MiProtocol.CENTRE;
        } else {
            if (testUntil > 0) testUntil = 0;
            int[] b = MiProtocol.driveBytes(values[0], values[1], rover ? MiProtocol.READ_LEFT_RIGHT : reading);
            x = b[0];
            y = b[1];
        }
        lastX = x;
        lastY = y;
        if (servoNo >= 0) {
            // build 317: back to the middle when let go, or (Automatic correction off) stay where the control left it
            float sv = values[2];
            if (sv != 0f || servoCentre) servoAngle = MiProtocol.servoAngle(sv, servoLo, servoHi);
            drive = MiProtocol.driveServo(x, y, servoNo, servoAngle);
        } else {
            drive = MiProtocol.drive(x, y);
        }
        statSent++;
        pump();
    }

    /** The newest drive message; one-off messages go first. */
    private byte[] drive;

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
        byte[] m = once.pollFirst();
        if (m == null && !closed) {
            m = drive;
            drive = null;
        }
        if (m == null) return;
        logSent(m);
        writing = true;
        if (!write(m)) {
            writing = false;
            writesFailed++;
        }
        main.removeCallbacks(writeWatchdog);
        main.postDelayed(writeWatchdog, 300L);
    }

    /** Build 311: what the app sent, in the same list as the replies ("> " sent, "< " received); drive only when it changes. */
    private void logSent(byte[] m) {
        if (m.length == 20 && (m[1] & 0xFF) == 0x02 && (m[2] & 0xFF) == 0x02 && (m[3] & 0xFF) == 0x00) {
            int x = m[4] & 0xFF, y = m[6] & 0xFF, a = ((m[12] & 0xFF) << 16) | ((m[14] & 0xFF) << 8) | (m[15] & 0xFF);
            if (x == lastLogX && y == lastLogY && a == lastLogA) return;
            lastLogX = x;
            lastLogY = y;
            lastLogA = a;
        }
        addLog("> " + MiProtocol.hex(m));
    }

    private void addLog(String line) {
        rxLog.addLast(line);
        while (rxLog.size() > 12) rxLog.pollFirst();
    }

    @SuppressWarnings("deprecation")
    private boolean write(byte[] v) {
        BluetoothGatt g = gatt;
        BluetoothGattCharacteristic c = rx;
        if (g == null || c == null || v == null) return false;
        // build 311: "with response" unless the user picks "without" (or the robot takes only that)
        int props = c.getProperties();
        boolean canResp = (props & BluetoothGattCharacteristic.PROPERTY_WRITE) != 0;
        boolean canNoResp = (props & BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE) != 0;
        int type = (writeMode == 1 && canNoResp) || !canResp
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
        ConnLog.add("Mi robot " + address + ": linked");
        // build 315: a Rover connects exactly as ZiBrick does, the first app that moved a motor on Azim's Rover: no
        // 57 01 02 AA hello, the plain connect message, then balancing off (gains 0, not saved)
        // build 324: the C1 does not balance: the plain connect message only (no hello, no balancing gains)
        if (c1) {
            once.addLast(MiProtocol.connect());
        } else if (!rover) once.addLast(MiProtocol.hello());
        if (c1) {
            // nothing more
        } else if (rover) {
            once.addLast(MiProtocol.connect());
            once.addLast(MiProtocol.pidAngle(0, 0));
            once.addLast(MiProtocol.pidSpeed(0, 0));
        } else {
            once.addLast(MiProtocol.connect());
        }
        if (arm) {
            once.addLast(MiProtocol.mode(1));
            armedAt = SystemClock.uptimeMillis();
        }
        listener.onSmartPorts(this, new boolean[2]);
        listener.onState(this, ACTIVE, null);
        main.removeCallbacks(loop);
        main.postDelayed(loop, 300L);
        pump();
    }

    private void received(byte[] chunk) {
        if (chunk == null) return;
        main.post(() -> {
            if (closed) return;
            // build 311: join pieces back into whole messages first
            for (byte[] v : joiner.add(chunk)) onMessage(v);
        });
    }

    private void onMessage(byte[] v) {
        {
            if (MiProtocol.heartbeat(v)) { beatAt = SystemClock.uptimeMillis(); return; }
            // build 310: keep the last few messages, so a port test shows what the robot answered
            addLog("< " + MiProtocol.hex(v));
            int dn = MiProtocol.motorDone(v);
            if (dn > 0) {
                portDone = dn;
                ConnLog.add("Mi robot " + address + ": motor " + dn + " done");
                return;
            }
            int pn = MiProtocol.partNumber(v);
            if (pn >= 0) {
                if (pn != servoSeen) ConnLog.add("Mi robot " + address + ": hub reports a part, number " + String.format(java.util.Locale.US, "%02x", pn));
                servoSeen = pn;
                return;
            }
            int b = MiProtocol.batteryMv(v);
            if (b > 0) { mv = b; return; }
            int c = MiProtocol.chargerNotice(v);
            if (c == 1) {
                boolean first = chargerAt == 0 || SystemClock.uptimeMillis() - chargerAt > 10000L;
                chargerAt = SystemClock.uptimeMillis();
                if (first) {
                    ConnLog.add("Mi robot " + address + ": charger plugged in, motors locked");
                    listener.onEvent(this, "charger", -1);
                }
            } else if (c == 0) {
                chargerAt = 0;
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void enableNotify(BluetoothGatt g) {
        if (tx == null) {
            startLink();
            return;
        }
        g.setCharacteristicNotification(tx, true);
        BluetoothGattDescriptor d = tx.getDescriptor(CCCD);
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
                    ConnLog.add("Mi robot " + address + ": GATT connected");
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
                    fail(was ? "The Mi robot disconnected" : "Could not connect (status " + status + "). Move closer and try again.");
                }
            });
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            main.post(() -> {
                if (closed || g != gatt) return;
                BluetoothGattService s = g.getService(SERVICE);
                rx = s != null ? s.getCharacteristic(RX) : null;
                tx = s != null ? s.getCharacteristic(TX) : null;
                if (rx == null) {
                    fail("This is not a Mi Robot Builder controller (no Nordic UART service)");
                    return;
                }
                ConnLog.add("Mi robot " + address + ": found the UART service");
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
                if (status == BluetoothGatt.GATT_SUCCESS) writesOk++;
                else {
                    writesFailed++;
                    if (writesFailed <= 3) ConnLog.add("Mi robot " + address + ": write refused (status " + status + ")");
                }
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
