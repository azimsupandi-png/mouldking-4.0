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
        liveNonZero = nz;
        if (nz && lowPower) setIdle(false);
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
            if (servo[i] != null) {
                Integer t = targets[i];
                if (t != null && (force || !t.equals(sentTargets[i]))) {
                    sentTargets[i] = t;
                    enqueue("A" + i, LegoProtocol.gotoAngle(i, t, (int) servo[i][2]));
                    any = true;
                }
                continue;
            }
            int want = LegoProtocol.limit(LegoProtocol.powerOf(values[i]), pos[i], ends[i]);
            if (want != 0 && want != LegoProtocol.BRAKE) allZero = false;
            if (force || want != sentPower[i]) {
                sentPower[i] = want;
                enqueue("P" + i, LegoProtocol.power(i, want));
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
        enqueue("L", LegoProtocol.ledColour(port, LegoProtocol.colourForSlot(slot)));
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
                    onPosition(m.port, m.value);
                    break;
                case LegoProtocol.HUB_PROPERTY:
                    ConnLog.add("LEGO hub " + address + ": battery " + m.value + "%");
                    break;
                case LegoProtocol.ERROR:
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
        if (m.port < ports) {
            pos[m.port] = null;
            if (m.event != 0 && LegoProtocol.isTacho(m.value)) {
                // position reports every 2 degrees: for servo, Zero here and the app's end stops
                enqueue("F" + m.port, LegoProtocol.inputFormat(m.port, LegoProtocol.MODE_POSITION, 2, true));
            }
            boolean[] smart = new boolean[ports];
            for (int i = 0; i < ports; i++) smart[i] = LegoProtocol.isTacho(types[i]);
            listener.onSmartPorts(this, smart);
        }
    }

    private void onPosition(int port, int deg) {
        if (port < 0 || port >= ports) return;
        pos[port] = deg;
        if (posWanted[port]) {
            posWanted[port] = false;
            listener.onPosition(this, port, deg);
        }
        // app end stops: brake at once when a running motor reaches an end
        if (ends[port] != null && servo[port] == null) {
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
