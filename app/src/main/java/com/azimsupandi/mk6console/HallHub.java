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

import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Locale;
import java.util.UUID;

/**
 * Bluetooth connection to one Mould King H4.0 / H6.0 hub (see {@link HallProtocol}).
 *
 * Steps: connect GATT, discover services, ask for a large MTU, switch on notifications, send the
 * connect message once a second until the hub answers (or four tries), then send speed messages
 * when values change and a heartbeat every second. Like the advertising link it has a safety
 * watchdog: if the page stops sending frames while something moves, every port is set to 0.
 */
@SuppressLint("MissingPermission")
final class HallHub implements DirectHub {

    /** Stall protection: KEEP sends nothing (the hub remembers its own setting). */
    static final int STALL_KEEP = -1, STALL_OFF = 0, STALL_ON = 1;

    private static final UUID CCCD = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");
    static final long WATCHDOG_MS = 500L;
    private static final long MIN_GAP_MS = 40L;

    final String address;
    final int ports;
    private final Context context;
    private final DirectHub.Listener listener;
    private final Handler main = new Handler(Looper.getMainLooper());

    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic writeCh;
    private BluetoothGattCharacteristic notifyCh;
    private int mtu = 23;
    private boolean closed;
    private boolean linked;
    private boolean ready;
    private int connectTries;
    /** Quiet retries of the first connection so far (see HallRetry). */
    private int firstRetries;
    private BluetoothDevice device;
    private boolean writing;
    /** Whole messages waiting (Stop first, out-of-date speeds dropped, see HallQueue). */
    private final HallQueue<byte[]> queue = new HallQueue<>(16);
    /** Chunks of the message being written now (one message is never split by another). */
    private final ArrayDeque<byte[]> parts = new ArrayDeque<>();
    /** Battery saver: while idle the link may use the slow, low-power connection interval. */
    private boolean lowPower;
    private final StringBuilder rx = new StringBuilder();

    private final float[] values;
    private String lastSpeedSent;
    private long lastSendAt;
    private long lastFrameAt;
    private boolean liveNonZero;
    private String lastHeartbeat;
    private long statSent;
    private int stallMode = STALL_OFF;
    /** Build 271: one position question open at a time, so each answer goes to the port it belongs to. */
    private final HallPosAsk posAsk;
    // per port: servo mode (position target in ticks from a -1..1 value) and end stops (hub stops the port itself)
    private final double[][] servo = new double[6][];      // {loTicks, hiTicks, speedPct, centreTicks}
    private final int[][] ends = new int[6][];             // {hiTicks, loTicks}
    private final int[][] sentEnds = new int[6][];
    private final boolean[] servoSeen = new boolean[6];
    private final Integer[] targets = new Integer[6];
    private final int[] servoSpeeds = new int[6];
    private String lastAngleSent;

    HallHub(Context context, String address, int ports, DirectHub.Listener listener) {
        this.context = context;
        this.address = address;
        this.ports = ports;
        this.posAsk = new HallPosAsk(ports);
        this.listener = listener;
        this.values = new float[ports];
    }

    public boolean isLinked() { return linked && !closed; }

    // build 280: signal strength, read every 2 s only while nothing waits to be sent (one Bluetooth job at a time)
    private Integer rssi;
    private int rssiTick;

    @Override
    public String info() {
        return "{\"rssi\":" + (rssi == null ? "null" : String.valueOf(rssi)) + "}";
    }

    private void readRssi() {
        BluetoothGatt g = gatt;
        if (g == null || writing || !ready || closed || !parts.isEmpty() || !queue.isEmpty()) return;
        try {
            writing = true;
            if (!g.readRemoteRssi()) writing = false;
            else {
                main.removeCallbacks(writeWatchdog);
                main.postDelayed(writeWatchdog, 300L);
            }
        } catch (RuntimeException e) {
            writing = false;
        }
    }
    /** True while the last frame had a port not at 0. */
    public boolean isMoving() { return liveNonZero; }
    public long sent() { return statSent; }

    /** Battery saver idle (all outputs 0 for a while): a slower connection interval; any movement ends it. */
    public void setIdle(boolean on) {
        if (on && liveNonZero) return;
        if (on == lowPower) return;
        lowPower = on;
        if (ready && !closed) applyPriority();
    }

    /** Fast connection interval while driving (short wait for Stop), low power while idle in battery saver. */
    private void applyPriority() {
        BluetoothGatt g = gatt;
        if (g == null) return;
        try {
            boolean ok = g.requestConnectionPriority(lowPower ? BluetoothGatt.CONNECTION_PRIORITY_LOW_POWER
                    : BluetoothGatt.CONNECTION_PRIORITY_HIGH);
            ConnLog.add("H-hub " + address + ": connection priority " + (lowPower ? "low power" : "high") + (ok ? "" : " (refused)"));
        } catch (RuntimeException e) {
            ConnLog.add("H-hub " + address + ": connection priority not set (" + e.getClass().getSimpleName() + ")");
        }
    }

    /** Build 268: per hub, Off (recommended: it cut PF motors), On, or KEEP (send nothing). */
    public void setStallMode(int mode) {
        boolean changed = mode != stallMode;
        stallMode = mode;
        if (linked && !closed && changed) sendStall();
    }

    private void sendStall() {
        if (stallMode == STALL_KEEP) {
            ConnLog.add("H-hub " + address + ": stall protection not changed (nothing sent, the hub keeps its own setting)");
            return;
        }
        String m = HallProtocol.stallProtection(stallMode == STALL_ON);
        enqueue(m);
        ConnLog.add("H-hub " + address + ": " + m + " (stall protection " + (stallMode == STALL_ON ? "on" : "off") + ")");
    }

    /** Build 268: makes where the port's motor is now the hub's zero (command 8). */
    public void zero(int port) {
        if (port < 0 || port >= ports) return;
        main.post(() -> {
            if (!linked || closed) return;
            String m = HallProtocol.setZero(port);
            enqueue(m);
            ConnLog.add("H-hub " + address + ": " + m + " (zero here, port " + (char) ('A' + port) + ")");
        });
    }

    /** Build 268: asks where the port's motor is (command A); the answer comes through Listener.onPosition. */
    public void requestPosition(int port) {
        if (port < 0 || port >= ports) return;
        main.post(() -> {
            if (!linked || closed) return;
            askPosition(posAsk.want(port, SystemClock.uptimeMillis()));
        });
    }

    private void askPosition(int port) {
        if (port >= 0) enqueue(HallProtocol.readPosition(port));
    }

    /** Servo and end stop settings for the ports, from the page. Arrays have one entry per port, null = off. */
    public void configure(double[][] servoCfg, int[][] endCfg) {
        for (int i = 0; i < 6; i++) {
            double[] sv = i < servoCfg.length ? servoCfg[i] : null;
            int[] en = i < endCfg.length ? endCfg[i] : null;
            if (i >= ports) { sv = null; en = null; }
            if (sv == null) servoSeen[i] = false;
            servo[i] = sv;
            ends[i] = en;
        }
        flush(false);
    }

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
        // one time limit for the first try and its quiet retries together
        main.postDelayed(timeout, 20000L);
        openGatt();
    }

    private void openGatt() {
        if (closed || device == null) return;
        ConnLog.add("H-hub " + address + ": connecting GATT" + (firstRetries > 0 ? " (try " + (firstRetries + 1) + ")" : ""));
        try {
            gatt = Build.VERSION.SDK_INT >= 23 ? device.connectGatt(context, false, cb, BluetoothDevice.TRANSPORT_LE)
                    : device.connectGatt(context, false, cb);
        } catch (SecurityException e) {
            fail("Bluetooth permission denied");
        }
    }

    /** The first connection failed with a status worth another try: close it and try again after a moment. */
    private void retryFirst(int status, long wait) {
        firstRetries++;
        ConnLog.add("H-hub " + address + ": could not connect (status " + status + "), trying again in "
                + wait + " ms (" + firstRetries + " of " + HallRetry.MAX_RETRIES + ")");
        main.removeCallbacks(connectRetry);
        main.removeCallbacks(writeWatchdog);
        main.removeCallbacks(pendingFlush);
        try {
            if (gatt != null) {
                gatt.disconnect();
                gatt.close();
            }
        } catch (RuntimeException ignored) {
        }
        gatt = null;
        writeCh = null;
        notifyCh = null;
        mtu = 23;
        ready = false;
        writing = false;
        connectTries = 0;
        queue.clear();
        parts.clear();
        rx.setLength(0);
        main.postDelayed(reopen, wait);
    }

    private final Runnable reopen = new Runnable() {
        @Override
        public void run() {
            if (!closed && !linked && gatt == null) openGatt();
        }
    };

    /** New values for every port, -1..1. Called often; only changes go on air. */
    public void update(float[] v0) {
        float[] v = v0;
        lastFrameAt = SystemClock.uptimeMillis();
        boolean nz = false;
        for (int i = 0; i < ports; i++) {
            values[i] = i < v.length ? v[i] : 0f;
            if (values[i] != 0f) nz = true;
        }
        liveNonZero = nz;
        if (nz && lowPower) setIdle(false);
        for (int i = 0; i < ports; i++) {
            double[] sv = servo[i];
            if (sv == null) { targets[i] = null; continue; }
            float sval = i < v0.length ? v0[i] : 0f;
            // the first value only sets the starting point, so the servo does not jump when the link comes up
            if (!servoSeen[i]) { servoSeen[i] = true; if (sval == 0f) { values[i] = 0f; continue; } }
            targets[i] = HallProtocol.servoTarget(sv[0], sv[1], sv.length > 3 ? sv[3] : (sv[0] + sv[1]) / 2, sval);
            servoSpeeds[i] = HallProtocol.servoSpeed((int) sv[2]);
            values[i] = 0f;
        }
        flush(false);
    }

    public void close() {
        if (closed) return;
        closed = true;
        main.removeCallbacks(timeout);
        main.removeCallbacks(keepAlive);
        main.removeCallbacks(connectRetry);
        main.removeCallbacks(watchdog);
        if (ready && gatt != null) {
            // stop every motor and say goodbye before hanging up
            Arrays.fill(values, 0f);
            enqueue(HallProtocol.speed(values, null), HallQueue.STOP);
            enqueue(HallProtocol.disconnect());
            ConnLog.add("H-hub " + address + ": stopping");
            main.postDelayed(this::hangUp, 300L);
        } else {
            hangUp();
        }
    }

    /**
     * The app is dying (see {@link CrashGuard}): write the all-zero speed message straight to the hub,
     * without the queue or the main-thread handler (it may be dead). Best effort; never throws.
     */
    public void panic(java.util.function.LongConsumer sleep) {
        liveNonZero = false;
        if (closed || !linked || gatt == null) return;
        try {
            byte[] msg = HallProtocol.speed(new float[ports], null).getBytes(StandardCharsets.US_ASCII);
            int chunk = Math.max(20, mtu - 3);
            for (int i = 0; i < msg.length; i += chunk) {
                byte[] part = Arrays.copyOfRange(msg, i, Math.min(msg.length, i + chunk));
                boolean ok = false;
                // a write still in flight makes this one fail: try again a few times
                for (int k = 0; k < 6 && !ok; k++) {
                    ok = write(part);
                    if (!ok) sleep.accept(25L);
                }
                if (!ok) return;
                sleep.accept(30L);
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
        ConnLog.add("H-hub " + address + ": " + why);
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

    private final Runnable timeout = new Runnable() {
        @Override
        public void run() {
            if (!linked && !closed) fail("The hub did not answer. Switch it on, close the Mould King app and try again.");
        }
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
        // end points first, so the hub knows them before a limited port starts to move
        boolean[] limited = new boolean[ports];
        boolean endsSent = false;
        for (int i = 0; i < ports; i++) {
            int[] e = ends[i];
            limited[i] = e != null;
            if (e == null || java.util.Arrays.equals(e, sentEnds[i])) continue;
            String m = HallProtocol.endPoints(i, e[0], e[1]);
            enqueue(m);
            ConnLog.add("H-hub " + address + ": " + m + " (end stops, port " + (char) ('A' + i) + ")");
            sentEnds[i] = e.clone();
            endsSent = true;
        }
        String msg = HallProtocol.speed(values, limited);
        boolean hasServo = false;
        for (int i = 0; i < ports; i++) if (targets[i] != null) hasServo = true;
        String ang = hasServo ? HallProtocol.angle(java.util.Arrays.copyOf(targets, ports), java.util.Arrays.copyOf(servoSpeeds, ports)) : null;
        boolean speedChanged = !msg.equals(lastSpeedSent);
        boolean angleChanged = ang != null && !ang.equals(lastAngleSent);
        if (!force && !speedChanged && !angleChanged && !endsSent) return;
        lastSendAt = now;
        if (speedChanged || force) {
            lastSpeedSent = msg;
            boolean stop = true;
            for (int i = 0; i < ports; i++) if (values[i] != 0f) stop = false;
            // all ports 0 jumps the queue; a newer speed replaces one not sent yet
            enqueue(msg, stop ? HallQueue.STOP : HallQueue.SPEED);
        }
        // the position message only when a target moves: repeating it after every speed message stops the other ports
        if (angleChanged) {
            lastAngleSent = ang;
            enqueue(ang, HallQueue.ANGLE);
        }
        statSent++;
    }

    private final Runnable pendingFlush = new Runnable() {
        @Override
        public void run() {
            flush(false);
        }
    };

    /** Heartbeat every second keeps the link up and repeats the speeds of running motors. */
    private final Runnable keepAlive = new Runnable() {
        @Override
        public void run() {
            if (closed || !linked) return;
            enqueue(HallProtocol.heartbeat(), HallQueue.KEEPALIVE);
            if (liveNonZero) flush(true);
            main.postDelayed(this, 1000L);
        }
    };

    private final Runnable watchdog = new Runnable() {
        @Override
        public void run() {
            if (closed) return;
            if (linked && liveNonZero && SystemClock.uptimeMillis() - lastFrameAt > WATCHDOG_MS) {
                Arrays.fill(values, 0f);
                liveNonZero = false;
                flush(true);
                ConnLog.add("H-hub " + address + ": safety stop, no frame for " + WATCHDOG_MS + " ms");
            }
            if (linked && ++rssiTick >= 20) {
                rssiTick = 0;
                readRssi();
            }
            main.postDelayed(this, 100L);
        }
    };

    private void enqueue(String text) {
        enqueue(text, HallQueue.OTHER);
    }

    private void enqueue(String text, int kind) {
        queue.add(kind, text.getBytes(StandardCharsets.US_ASCII));
        main.post(this::pump);
    }

    private final Runnable writeWatchdog = new Runnable() {
        @Override
        public void run() {
            if (writing) {
                writing = false;
                pump();
            }
        }
    };

    private void pump() {
        if (writing || !ready || closed) return;
        if (parts.isEmpty()) {
            byte[] m = queue.poll();
            if (m == null) return;
            int chunk = Math.max(20, mtu - 3);
            for (int i = 0; i < m.length; i += chunk) parts.addLast(Arrays.copyOfRange(m, i, Math.min(m.length, i + chunk)));
        }
        byte[] v = parts.pollFirst();
        if (v == null) return;
        writing = true;
        if (!write(v)) writing = false;
        main.removeCallbacks(writeWatchdog);
        main.postDelayed(writeWatchdog, 300L);
    }

    @SuppressWarnings("deprecation")
    private boolean write(byte[] v) {
        BluetoothGatt g = gatt;
        BluetoothGattCharacteristic c = writeCh;
        if (g == null || c == null) return false;
        int type = (c.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE) != 0
                ? BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT : BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE;
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                return g.writeCharacteristic(c, v, type) == BluetoothStatusCodes.SUCCESS;
            }
            c.setWriteType(type);
            c.setValue(v);
            return g.writeCharacteristic(c);
        } catch (RuntimeException e) {
            return false;
        }
    }

    // ---------- handshake ----------

    private final Runnable connectRetry = new Runnable() {
        @Override
        public void run() {
            if (closed || linked) return;
            connectTries++;
            enqueue(HallProtocol.connect());
            ConnLog.add("H-hub " + address + ": sent " + HallProtocol.connect() + " (try " + connectTries + ")");
            if (connectTries >= 4) {
                // some firmware never answers the connect message: carry on after four tries
                becomeLinked("no reply to connect, carrying on");
            } else {
                main.postDelayed(this, 1000L);
            }
        }
    };

    private void becomeLinked(String why) {
        if (linked || closed) return;
        linked = true;
        main.removeCallbacks(timeout);
        ConnLog.add("H-hub " + address + ": linked (" + why + "), " + ports + " ports");
        enqueue(HallProtocol.heartbeat());
        sendStall();
        listener.onState(this, ACTIVE, null);
        lastSpeedSent = null;
        lastAngleSent = null;
        java.util.Arrays.fill(sentEnds, null);
        lastFrameAt = SystemClock.uptimeMillis();
        flush(true);
        main.postDelayed(keepAlive, 1000L);
        main.postDelayed(watchdog, 100L);
    }

    private void onReply(HallProtocol.Reply r) {
        // position answers come every 400 ms while a channel's motor box is open: not logged
        if ((r.cmd != 'C' || !r.data.equals(lastHeartbeat)) && r.cmd != 'A') {
            ConnLog.add("H-hub " + address + ": reply T" + r.cmd + r.data + "W");
        }
        if (r.cmd == 'C') {
            lastHeartbeat = r.data;
            boolean[] smart = HallProtocol.smartPorts(r.data, ports);
            if (smart != null) listener.onSmartPorts(this, smart);
        }
        if (r.cmd == 'A') {
            long[] pos = HallProtocol.parsePosition(r.data);
            if (pos != null) {
                // build 271: the answer must fit the one open question (port as index or as bit)
                int port = posAsk.answer((int) pos[0]);
                if (port >= 0) listener.onPosition(this, port, pos[1]);
                else ConnLog.add("H-hub " + address + ": position answer T" + r.cmd + r.data + "W ignored (it fits no open question)");
            }
            askPosition(posAsk.next(SystemClock.uptimeMillis()));
        }
        if (!linked) becomeLinked("hub replied");
    }

    private void received(byte[] v) {
        main.post(() -> {
            rx.append(new String(v, StandardCharsets.US_ASCII));
            for (HallProtocol.Reply r : HallProtocol.extract(rx)) onReply(r);
            if (rx.length() > 512) rx.setLength(0);
        });
    }

    // ---------- GATT callbacks ----------

    private void find(BluetoothGatt g) {
        BluetoothGattService svc = null;
        for (BluetoothGattService s : g.getServices()) {
            if (s.getUuid().toString().toLowerCase(Locale.US).contains(HallProtocol.SERVICE_TAG)) svc = s;
        }
        java.util.List<BluetoothGattCharacteristic> all = new java.util.ArrayList<>();
        if (svc != null) all.addAll(svc.getCharacteristics());
        else for (BluetoothGattService s : g.getServices()) all.addAll(s.getCharacteristics());
        for (BluetoothGattCharacteristic c : all) {
            String u = c.getUuid().toString().toLowerCase(Locale.US);
            if (writeCh == null && u.contains(HallProtocol.WRITE_TAG)) writeCh = c;
            if (notifyCh == null && u.contains(HallProtocol.NOTIFY_TAG)) notifyCh = c;
        }
    }

    @SuppressWarnings("deprecation")
    private void enableNotify(BluetoothGatt g) {
        BluetoothGattCharacteristic c = notifyCh;
        if (c == null) {
            startHandshake();
            return;
        }
        g.setCharacteristicNotification(c, true);
        BluetoothGattDescriptor d = c.getDescriptor(CCCD);
        if (d == null) {
            startHandshake();
            return;
        }
        boolean ok;
        if (Build.VERSION.SDK_INT >= 33) {
            ok = g.writeDescriptor(d, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE) == BluetoothStatusCodes.SUCCESS;
        } else {
            d.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
            ok = g.writeDescriptor(d);
        }
        if (!ok) startHandshake();
    }

    private void startHandshake() {
        if (ready || closed) return;
        ready = true;
        // GATT set-up is done: ask for the short connection interval (nordicsemi Android-BLE-Library does the same)
        applyPriority();
        main.post(connectRetry);
    }

    private final BluetoothGattCallback cb = new BluetoothGattCallback() {
        @Override
        public void onConnectionStateChange(BluetoothGatt g, int status, int newState) {
            main.post(() -> {
                if (closed || g != gatt) return; // closed, or an earlier try that was given up
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    ConnLog.add("H-hub " + address + ": GATT connected");
                    main.postDelayed(() -> {
                        if (!closed && g == gatt) g.discoverServices();
                    }, 400L);
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    boolean was = linked;
                    // first connection: a busy stack (133) or a timeout gets up to two quiet retries first
                    long wait = was ? -1 : HallRetry.delay(status, firstRetries);
                    if (wait >= 0) {
                        retryFirst(status, wait);
                        return;
                    }
                    fail(was ? "The hub disconnected" : "Could not connect (status " + status + "). Move closer and try again.");
                }
            });
        }

        @Override
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            main.post(() -> {
                if (closed || g != gatt) return;
                find(g);
                if (writeCh == null) {
                    StringBuilder sv = new StringBuilder();
                    for (BluetoothGattService s : g.getServices()) sv.append(s.getUuid().toString().substring(0, 8)).append(' ');
                    fail("This is not an H4.0/H6.0 hub (no write channel). Services: " + sv.toString().trim());
                    return;
                }
                ConnLog.add("H-hub " + address + ": found write channel" + (notifyCh != null ? " and notify channel" : ""));
                if (!g.requestMtu(512)) enableNotify(g);
            });
        }

        @Override
        public void onMtuChanged(BluetoothGatt g, int newMtu, int status) {
            main.post(() -> {
                if (closed || g != gatt) return;
                if (status == BluetoothGatt.GATT_SUCCESS) mtu = newMtu;
                ConnLog.add("H-hub " + address + ": MTU " + mtu);
                enableNotify(g);
            });
        }

        @Override
        public void onDescriptorWrite(BluetoothGatt g, BluetoothGattDescriptor d, int status) {
            main.post(() -> {
                if (g == gatt) startHandshake();
            });
        }

        @Override
        public void onCharacteristicWrite(BluetoothGatt g, BluetoothGattCharacteristic c, int status) {
            main.post(() -> {
                writing = false;
                main.removeCallbacks(writeWatchdog);
                pump();
            });
        }

        @Override
        public void onReadRemoteRssi(BluetoothGatt g, int value, int status) {
            main.post(() -> {
                if (g != gatt) return;
                if (status == BluetoothGatt.GATT_SUCCESS) rssi = value;
                writing = false;
                main.removeCallbacks(writeWatchdog);
                pump();
            });
        }

        @Override
        @SuppressWarnings("deprecation")
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            if (Build.VERSION.SDK_INT < 33 && c.getValue() != null) received(c.getValue());
        }

        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] value) {
            received(value);
        }
    };
}
