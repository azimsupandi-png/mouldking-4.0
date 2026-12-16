package com.azimsupandi.mk6console;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertisingSet;
import android.bluetooth.le.AdvertisingSetCallback;
import android.bluetooth.le.AdvertisingSetParameters;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import java.util.Arrays;

/**
 * Drives up to three Mould King hubs over BLE advertising: 6.0 hubs and 4.0 hubs, mixed if needed.
 *
 * Hub slots are given as module numbers: 0..2 for a 6.0 hub (module 1..3), 10..12 for a 4.0 hub,
 * 20..22 for an older 4.0 on/off box, 30 for the MK5.0 tank module (one device only, no module slots).
 * A 4.0 hub has 4 ports (A-D) with 7 speed steps each way, and all 4.0 modules share one
 * telegram (one nibble per port), so every 4.0 slot always sends the same combined telegram.
 * The older 4.0 on/off boxes work the same way with their own telegram: two bits per port
 * (forward, reverse), one byte per module, all three modules in one telegram.
 * The MK5.0 tank module uses the 4.0 connect telegram and the 4.0 command identifiers (7D ... 82) with its own
 * channel functions (J0EK3R/bluetooth-protocols MouldKing/MK5.0.md, MIT). Because the identifiers are the same,
 * an MK5.0 module can't be used together with 4.0 speed hubs. Not yet tested on a real MK5.0 module.
 * During the connect window the hub types in use take turns with their connect telegrams.
 *
 * Hub 0 uses the primary advertising set. Extra hubs either get their own
 * advertising set ("parallel" mode) or, if the phone cannot run several sets,
 * the primary set rotates through hubs every {@link #ROTATE_MS}.
 *
 * States reported to the listener: connecting, ready, stopped, off, denied,
 * unsupported, error, watchdog.
 *
 * Safety watchdog: while a hub is driven, the page sends a frame at least every
 * 150-250 ms whenever any output is non-zero. If no frame arrives for
 * {@link #WATCHDOG_MS} while the last frame was non-zero (page frozen or busy),
 * every channel is set to neutral and "watchdog" is reported once.
 */
final class Mk6Advertiser {

    interface Listener {
        void onState(String state);
    }

    private static final byte[] ADDR = {(byte) 0xC1, (byte) 0xC2, (byte) 0xC3, (byte) 0xC4, (byte) 0xC5};

    /*
     * Build 260 · Hub ID: the two fixed bytes after the header of every 6.0 and 4.0 telegram.
     * 7B A7 is the ID in J0EK3R/mkconnect-python (the default, used since the first build).
     * AE 18 is what the official MK+tech app sends in newer captures (jrichter24/moldqueen;
     * romanowski/esphome-mould-king offers it for hubs that never bind). With AE 18 the 4.0
     * connect telegram also ends in F3 52, not 4F 52. The older 4.0 on/off boxes and the MK5.0
     * tank module are not changed. Ported from Mouldking-6.0.1 PR #1.
     */
    static final int ID_7BA7 = 0, ID_AE18 = 1;
    private static final byte[][] ID_BYTES = {{0x7B, (byte) 0xA7}, {(byte) 0xAE, 0x18}};
    /** Byte 6 of the 4.0 connect telegram for each ID. */
    private static final byte[] CONNECT4_C6 = {0x4F, (byte) 0xF3};
    /** The ID in use (read by the telegram builders) and the one chosen for the next start. */
    static volatile int hubId = ID_7BA7;
    private static volatile int nextHubId = ID_7BA7;

    /** Chooses the hub ID ("7ba7" or "ae18", any case, spaces allowed); anything else means the default. Used from the next start. */
    static void setHubId(String id) {
        String k = id == null ? "" : id.replace(" ", "").toLowerCase(java.util.Locale.ROOT);
        int n = "ae18".equals(k) ? ID_AE18 : ID_7BA7;
        if (n == nextHubId) return;
        nextHubId = n;
        ConnLog.add("Hub ID for the next connect: " + hubIdName(n));
    }

    static String hubIdName(int n) {
        return n == ID_AE18 ? "AE 18" : "7B A7";
    }

    /** Takes the chosen hub ID into use (called when the hubs start). */
    static void applyHubId() {
        hubId = nextHubId;
    }

    /** Mould King 6.0 connect telegram: 6D, hub ID, 80 80 80 80 92. */
    static byte[] connect6() {
        byte[] id = ID_BYTES[hubId];
        return new byte[]{0x6D, id[0], id[1], (byte) 0x80, (byte) 0x80, (byte) 0x80, (byte) 0x80, (byte) 0x92};
    }

    /** Mould King 4.0 connect telegram: AD, hub ID, 80 80 80, then 4F (7B A7) or F3 (AE 18), 52. */
    static byte[] connect4() {
        byte[] id = ID_BYTES[hubId];
        return new byte[]{(byte) 0xAD, id[0], id[1], (byte) 0x80, (byte) 0x80, (byte) 0x80, CONNECT4_C6[hubId], 0x52};
    }
    /** Slot numbers from this value up are Mould King 4.0 modules (10 = module 1). */
    static final int MK4 = 10;
    /** Older Mould King 4.0 on/off boxes (as in OpenCrown / MK Plus "V40"). */
    private static final byte[] CONNECT_OO = {(byte) 0xAA, 0x00, 0x00, (byte) 0x80, (byte) 0x80, (byte) 0x80, 0x00, 0x55};
    /** Slot numbers from this value up are older 4.0 on/off boxes (20 = module 1). */
    static final int MK4OO = 20;
    /** Mould King MK5.0 tank module (one device only). */
    static final int MK5 = 30;
    /** An on/off port switches on beyond this much of full power (-100..100 scale). */
    static final int ONOFF_THRESHOLD = 20;

    /*
     * Reverse codes for the 4.0 hubs. The published references disagree; tests on real hubs
     * settled on 2 for 4.0 speed hubs and 0 for on/off boxes (the defaults). The others stay for the tests.
     * 4.0 speed: 0 = reverse step n -> n (BC2, OpenCrown), 1 = 8 - n (mirrors forward 8 + n),
     *            2 = sign bit: forward n, reverse 8 + n (MouldKingino).
     * 4.0 on/off: 0 = reverse bit only (OpenCrown), 1 = reverse and forward bits together.
     */
    // found on real hubs: 4.0 speed hubs use the sign bit (2), on/off boxes the reverse bit (0)
    static volatile int mk4Rev = 2, ooRev = 0;
    private static volatile boolean codesChanged;

    static void setReverseCodes(int speed, int onOff) {
        int a = speed >= 0 && speed <= 2 ? speed : 2, b = onOff == 1 ? 1 : 0;
        if (a == mk4Rev && b == ooRev) return;
        mk4Rev = a;
        ooRev = b;
        codesChanged = true;
        ConnLog.add("4.0 reverse code: speed " + a + ", on/off " + b);
    }

    private long lastHexLog;
    private String lastHex = "";
    private static final long CONNECT_FLIP_MS = 150L;
    private static final int CHANNELS = 6;
    private static final int COMPANY_ID = 0xFFF0;
    private static final long CONNECT_MS = 3000L;
    private static final int CTX = 37;
    /**
     * Build 262: three hubs again. A Mould King 6.0 hub has only three slots (1, 2 or 3 blinks); a fourth 6.0 hub
     * shares a slot and copies that hub. Build 260/261 allowed six (6.0 plus 4.0 or on/off), which only worked with
     * mixed hub types, so Azim chose three.
     */
    static final int MAX_HUBS = 3;
    private static final long MIN_GAP_MS = 60L;
    private static final long NEUTRAL_BEFORE_STOP_MS = 250L;
    private static final long ROTATE_MS = 100L;
    private static final int MAX_FAILS = 40;
    static final long WATCHDOG_MS = 500L;
    private static final long WATCHDOG_CHECK_MS = 100L;

    private final BluetoothAdapter adapter;
    private final Listener listener;
    private final Handler handler = new Handler(Looper.getMainLooper());

    private BluetoothLeAdvertiser advertiser;
    private AdvertisingSet set;
    private final AdvertisingSet[] extra = new AdvertisingSet[MAX_HUBS];
    private final SetCb[] extraCb = new SetCb[MAX_HUBS];

    private boolean running;
    private boolean starting;
    private boolean stopping;
    private boolean connecting;
    private boolean parallel;
    private boolean pushScheduled;
    private boolean extrasFailed;
    private int extrasPending;
    private int failCount;
    private int rotateIdx;
    private long lastPushAt;
    private long lastFrameAt;
    private boolean liveNonZero;
    /** Battery saver: while every output is 0 the radio advertises less often (set by the app after a few idle seconds). */
    private boolean idle;
    /** Advertising paused for a moment so a gamepad can pair (see {@link #quiet}). */
    private boolean quiet;
    /** How long advertising pauses when a gamepad connects. */
    static final long PAD_QUIET_MS = 1500L;
    private static final long MAX_QUIET_MS = 3000L;

    // ---- diagnostics (read by the app's Hub screen) ----
    private long statOk;
    private long statFail;
    private long statFrames;
    private long statStartedAt;
    private long statWatchdog;
    private int statTxPower = Integer.MIN_VALUE;
    private int statLastError;
    private long statLastErrorAt;

    private int lastLoggedFail;
    private long lastLoggedFailAt;

    private void noteFail(int status) {
        long t = SystemClock.uptimeMillis();
        if (status != lastLoggedFail || t - lastLoggedFailAt > 1000L) {
            ConnLog.add("Bluetooth error " + status + " (fail count " + (statFail + 1) + ")");
            lastLoggedFail = status;
            lastLoggedFailAt = t;
        }
        statFail++;
        statLastError = status;
        statLastErrorAt = SystemClock.uptimeMillis();
    }

    private int[] modules = {0};
    private int connectIdx;
    private byte[][] connects = {connect6()};

    static boolean isMk4Mod(int m) {
        return m >= MK4 && m < MK4 + 3;
    }

    static boolean isOnOffMod(int m) {
        return m >= MK4OO && m < MK4OO + 3;
    }

    static boolean isMk5Mod(int m) {
        return m == MK5;
    }

    /** True when the list holds an MK5.0 module together with a 4.0 speed hub (same telegram identifiers: they would clash). */
    static boolean mk5Clash(int[] mods) {
        boolean five = false, four = false;
        for (int m : mods) {
            if (isMk5Mod(m)) five = true;
            if (isMk4Mod(m)) four = true;
        }
        return five && four;
    }

    private boolean isMk5(int slot) {
        return isMk5Mod(modules[slot]);
    }

    private boolean isMk4(int slot) {
        return isMk4Mod(modules[slot]);
    }

    private boolean isOnOff(int slot) {
        return isOnOffMod(modules[slot]);
    }

    /** The connect telegrams of the hub types in use: 6.0, then 4.0 (also MK5.0), then 4.0 on/off. */
    static byte[][] connectsFor(int[] mods) {
        boolean six = false, four = false, oo = false;
        for (int m : mods) {
            if (isOnOffMod(m)) oo = true;
            else if (isMk4Mod(m) || isMk5Mod(m)) four = true; // MK5.0 uses the 4.0 connect telegram
            else six = true;
        }
        int n = (six ? 1 : 0) + (four ? 1 : 0) + (oo ? 1 : 0), k = 0;
        byte[][] out = new byte[n][];
        if (six) out[k++] = connect6();
        if (four) out[k++] = connect4();
        if (oo) out[k] = CONNECT_OO;
        return out;
    }

    /** The advert payloads (manufacturer data without the company id) of the connect telegrams for these hubs. */
    static java.util.List<byte[]> connectPayloads(int[] mods) {
        java.util.List<byte[]> out = new java.util.ArrayList<>();
        for (byte[] c : connectsFor(mods)) out.add(Mk6Crypt.rfPayload(ADDR, c, CTX));
        return out;
    }

    /** Mixed hub types: the connect telegrams take turns during the connect window. */
    private final Runnable connectFlipTask = new Runnable() {
        @Override
        public void run() {
            if (!running || !connecting || set == null) return;
            connectIdx = (connectIdx + 1) % connects.length;
            try {
                set.setAdvertisingData(dataFor(connects[connectIdx]));
            } catch (RuntimeException ignored) {
            }
            handler.postDelayed(this, CONNECT_FLIP_MS);
        }
    };
    private int[][] latest = new int[1][CHANNELS];
    private final int[] sent = new int[MAX_HUBS * CHANNELS];

    /** Primary advertising set callback. */
    private final AdvertisingSetCallback callback = new AdvertisingSetCallback() {
        @Override
        public void onAdvertisingSetStarted(AdvertisingSet advertisingSet, int txPower, int status) {
            handler.post(() -> {
                starting = false;
                ConnLog.add("Advertising set started: status " + status + ", tx " + txPower + " dBm");
                if (status == ADVERTISE_SUCCESS) {
                    statTxPower = txPower;
                    statStartedAt = SystemClock.uptimeMillis();
                } else {
                    noteFail(status);
                }
                if (status == ADVERTISE_SUCCESS && !stopping) {
                    set = advertisingSet;
                    running = true;
                    connecting = true;
                    listener.onState("connecting");
                    // mixed hub types share the window, so give each extra type one more second
                    handler.postDelayed(finishConnect, CONNECT_MS + 1000L * (connects.length - 1));
                    if (connects.length > 1) {
                        connectIdx = 0;
                        handler.postDelayed(connectFlipTask, CONNECT_FLIP_MS);
                    }
                } else if (status == ADVERTISE_SUCCESS) {
                    // stop() was requested while starting
                    set = advertisingSet;
                    running = true;
                    stopNow();
                } else {
                    running = false;
                    listener.onState("error");
                }
            });
        }

        @Override
        public void onAdvertisingDataSet(AdvertisingSet advertisingSet, int status) {
            handler.post(() -> {
                if (status == ADVERTISE_SUCCESS) {
                    statOk++;
                    failCount = 0;
                    return;
                }
                noteFail(status);
                if (!running || connecting || stopping) return;
                failCount++;
                if (failCount > MAX_FAILS) {
                    stopNow();
                    listener.onState("error");
                } else if (modules.length == 1 || parallel) {
                    schedulePush();
                }
            });
        }

        @Override
        public void onAdvertisingSetStopped(AdvertisingSet advertisingSet) {
            handler.post(() -> {
                set = null;
                running = false;
                starting = false;
            });
        }
    };

    /** End of the CONNECT handshake window: start extra hubs and push real data. */
    private final Runnable finishConnect = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            connecting = false;
            ConnLog.add("Connect window over, sending real data (" + modules.length + " hub"
                    + (modules.length == 1 ? "" : "s") + ")");
            handler.removeCallbacks(connectFlipTask);
            if (modules.length > 1) startExtras();
            pushDirty(true);
            lastFrameAt = SystemClock.uptimeMillis();
            handler.removeCallbacks(watchdog);
            handler.postDelayed(watchdog, WATCHDOG_CHECK_MS);
            listener.onState("ready");
        }
    };

    /** Fallback when only one advertising set is available: cycle hubs. */
    private final Runnable rotateTask = new Runnable() {
        @Override
        public void run() {
            if (!running || connecting) return;
            if (rotateIdx >= modules.length) rotateIdx = 0;
            pushModule(rotateIdx);
            rotateIdx = (rotateIdx + 1) % modules.length;
            handler.postDelayed(this, idle ? 3 * ROTATE_MS : ROTATE_MS);
        }
    };

    private final Runnable pushTask = new Runnable() {
        @Override
        public void run() {
            pushScheduled = false;
            if (parallel || modules.length == 1) pushDirty(false);
        }
    };

    /** Sets every channel to neutral if the page stops sending while something moves. */
    private final Runnable watchdog = new Runnable() {
        @Override
        public void run() {
            if (!running || stopping) return;
            if (!connecting && set != null && liveNonZero
                    && SystemClock.uptimeMillis() - lastFrameAt > WATCHDOG_MS) {
                for (int i = 0; i < modules.length; i++) Arrays.fill(latest[i], 0);
                liveNonZero = false;
                if (parallel || modules.length == 1) pushDirty(true);
                statWatchdog++;
                ConnLog.add("Safety stop: no frame from the app for " + WATCHDOG_MS + " ms, outputs set to 0");
                listener.onState("watchdog");
            }
            handler.postDelayed(this, WATCHDOG_CHECK_MS);
        }
    };

    private final Runnable stopTask = new Runnable() {
        @Override
        public void run() {
            stopNow();
        }
    };

    /** Callback for the additional (hub 1, hub 2) advertising sets. */
    private final class SetCb extends AdvertisingSetCallback {
        final int idx;

        SetCb(int idx) {
            this.idx = idx;
        }

        @Override
        public void onAdvertisingSetStarted(AdvertisingSet advertisingSet, int txPower, int status) {
            handler.post(() -> onExtraStarted(idx, advertisingSet, status));
        }

        @Override
        public void onAdvertisingDataSet(AdvertisingSet advertisingSet, int status) {
            handler.post(() -> {
                if (status == ADVERTISE_SUCCESS) {
                    statOk++;
                    return;
                }
                noteFail(status);
                if (parallel && running && !connecting && !stopping) schedulePush();
            });
        }

        @Override
        public void onAdvertisingSetStopped(AdvertisingSet advertisingSet) {
            handler.post(() -> {
                if (extra[idx] == advertisingSet) extra[idx] = null;
            });
        }
    }

    Mk6Advertiser(BluetoothAdapter adapter, Listener listener) {
        this.adapter = adapter;
        this.listener = listener;
    }

    /** Maps -100..100 to the hub's 0..255 byte, 128 = neutral (±1 dead zone). */
    static int channelByte(float v) {
        if (v >= -1f && v <= 1f) return 128;
        float mag = Math.min(Math.abs(v), 100f) * 128f / 100f;
        mag = Math.min(128f, mag);
        if (v < 0f) return (int) Math.max(0f, 128f - mag);
        return (int) Math.min(255f, 128f + mag);
    }

    /** Maps -100..100 to a Mould King 4.0 nibble: 8 = stop, 9..15 forward steps 1..7, 1..7 reverse steps 1..7. */
    static int nibble4(float v) {
        float f = Math.max(-1f, Math.min(1f, v / 100f));
        int mode = mk4Rev;
        if (f <= -1f / 7f) {
            int n = Math.min(7, (int) (-f * 7f));
            return mode == 1 ? 8 - n : mode == 2 ? 8 + n : n;
        }
        if (f >= 1f / 7f) {
            int n = Math.min(7, (int) (f * 7f));
            return mode == 2 ? n : 8 + n;
        }
        return 8;
    }

    /**
     * Mould King 4.0 telegram for every 4.0 slot: 7D, app id, 6 bytes of nibbles, 82.
     * Module m, port p (0..3) sits in byte 3 + 2m + p/2: ports A and C in the high nibble, B and D in the low one.
     */
    static byte[] telegram4(int[] mods, int[][] values) {
        byte[] id = ID_BYTES[hubId];
        byte[] t = {0x7D, id[0], id[1], (byte) 0x88, (byte) 0x88, (byte) 0x88, (byte) 0x88, (byte) 0x88, (byte) 0x88, (byte) 0x82};
        for (int k = 0; k < mods.length; k++) {
            if (!isMk4Mod(mods[k])) continue;
            int m = mods[k] - MK4;
            for (int p = 0; p < 4; p++) {
                int pos = 3 + m * 2 + (p >> 1);
                int n = nibble4(values[k][p]);
                int b = t[pos] & 0xFF;
                b = (p & 1) == 1 ? (b & 0xF0) | n : (b & 0x0F) | (n << 4);
                t[pos] = (byte) b;
            }
        }
        return t;
    }

    /**
     * Older 4.0 on/off telegram for every on/off slot: 77 00 00 m1 m2 m3 00 88.
     * Each module byte holds two bits per port (forward, reverse): A = bits 1/0, B = 7/6, C = 5/4, D = 3/2.
     */
    static byte[] telegramOO(int[] mods, int[][] values) {
        byte[] t = {0x77, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, (byte) 0x88};
        final int[] fwdBit = {1, 7, 5, 3};
        for (int k = 0; k < mods.length; k++) {
            if (!isOnOffMod(mods[k])) continue;
            int m = mods[k] - MK4OO, b = 0;
            for (int p = 0; p < 4; p++) {
                int v = values[k][p];
                if (v > ONOFF_THRESHOLD) b |= 1 << fwdBit[p];
                else if (v < -ONOFF_THRESHOLD) b |= ooRev == 1 ? (1 << fwdBit[p]) | (1 << (fwdBit[p] - 1)) : 1 << (fwdBit[p] - 1);
            }
            t[3 + m] = (byte) b;
        }
        return t;
    }

    /**
     * Maps -100..100 to an MK5.0 nibble: {@code zero} = stop, 9..15 forward steps 1..7, 1..7 reverse steps 1..7
     * (MK5.ProcessChannelValue_AnalogChannel in BrickController 2, as documented in MK5.0.md section 3.1).
     */
    static int nibble5(float v, int zero) {
        float f = Math.max(-1f, Math.min(1f, v / 100f));
        if (f <= -1f / 7f) return Math.min(7, (int) (-f * 7f));
        if (f >= 1f / 7f) return Math.min(15, (int) (f * 7f) + 8);
        return zero;
    }

    /**
     * MK5.0 tank telegram: 7D, app id, (drive | turret), (fire | turn), 80 80 80 80, 82.
     * Channels: 0 = drive (tracks A + B), 1 = turret rotation (sent inverted), 2 = fire (on/off),
     * 3 = turn on the spot, 4 = turret lock (on/off: changes the turret's neutral nibble from 0 to 2), 5 = not used.
     * Fire and lock count as on beyond {@link #ONOFF_THRESHOLD} so a resting stick never fires.
     */
    static byte[] telegram5(int[] ch) {
        int lockZero = Math.abs(ch[4]) > ONOFF_THRESHOLD ? 0x2 : 0x0;
        int fire = Math.abs(ch[2]) > ONOFF_THRESHOLD ? 0xF : 0x0;
        int b3 = (nibble5(ch[0], 0) << 4) | nibble5(-ch[1], lockZero);
        int b4 = (fire << 4) | nibble5(ch[3], 0);
        return new byte[]{0x7D, 0x7B, (byte) 0xA7, (byte) b3, (byte) b4,
                (byte) 0x80, (byte) 0x80, (byte) 0x80, (byte) 0x80, (byte) 0x82};
    }

    private byte[] telegramFor(int slot) {
        if (isMk5(slot)) return telegram5(latest[slot]);
        if (isOnOff(slot)) return telegramOO(modules, latest);
        return isMk4(slot) ? telegram4(modules, latest) : telegram(modules[slot], latest[slot]);
    }


    static byte[] telegram(int module, int[] channels) {
        byte[] t = new byte[10];
        t[0] = (byte) (module + 0x61);
        byte[] id = ID_BYTES[hubId];
        t[1] = id[0];
        t[2] = id[1];
        for (int i = 0; i < CHANNELS; i++) {
            t[3 + i] = (byte) channelByte(channels[i]);
        }
        t[9] = (byte) (0x9E - module);
        return t;
    }

    private static AdvertiseData dataFor(byte[] telegram) {
        byte[] payload = Mk6Crypt.rfPayload(ADDR, telegram, CTX);
        return new AdvertiseData.Builder()
                .setIncludeDeviceName(false)
                .setIncludeTxPowerLevel(false)
                .addManufacturerData(COMPANY_ID, payload)
                .build();
    }

    private AdvertisingSetParameters params() {
        return new AdvertisingSetParameters.Builder()
                .setLegacyMode(true)
                .setConnectable(true)
                .setScannable(true)
                .setInterval(idle ? AdvertisingSetParameters.INTERVAL_MEDIUM : AdvertisingSetParameters.INTERVAL_LOW)
                .setTxPowerLevel(AdvertisingSetParameters.TX_POWER_HIGH)
                .build();
    }

    /** Link diagnostics as JSON text for the app's Hub screen. */
    String stats() {
        long now = SystemClock.uptimeMillis();
        String mode = !running ? "off" : connecting ? "connecting"
                : modules.length == 1 ? "single" : parallel ? "parallel" : "rotate";
        StringBuilder b = new StringBuilder(200);
        b.append("{\"mode\":\"").append(mode).append('"')
                .append(",\"hubs\":").append(modules.length)
                .append(",\"ok\":").append(statOk)
                .append(",\"fail\":").append(statFail)
                .append(",\"frames\":").append(statFrames)
                .append(",\"watchdog\":").append(statWatchdog)
                .append(",\"up\":").append(running && statStartedAt > 0 ? (now - statStartedAt) : 0)
                .append(",\"lastFrameAgo\":").append(lastFrameAt > 0 ? (now - lastFrameAt) : -1)
                .append(",\"tx\":").append(statTxPower == Integer.MIN_VALUE ? "null" : String.valueOf(statTxPower))
                .append(",\"err\":").append(statLastError)
                .append(",\"errAgo\":").append(statLastErrorAt > 0 ? (now - statLastErrorAt) : -1);
        // Per hub: module number and whether its radio set is on air right now
        b.append(",\"mods\":[");
        for (int i = 0; i < modules.length; i++) { if (i > 0) b.append(','); b.append(modules[i]); }
        b.append("],\"alive\":[");
        for (int i = 0; i < modules.length; i++) {
            if (i > 0) b.append(',');
            boolean on = running && !connecting && set != null
                    && (i == 0 || !parallel || extra[i] != null);
            b.append(on ? 1 : 0);
        }
        long lat = !running ? 0 : (modules.length > 1 && !parallel) ? modules.length * ROTATE_MS : MIN_GAP_MS;
        b.append("],\"lat\":").append(lat).append('}');
        return b.toString();
    }

    boolean isActive() {
        return running || starting;
    }

    /** @param mods hub module codes (0..2, 10..12, 20..22, 30), unique, 1..3 entries */
    void start(int[] mods) {
        if (running || starting) {
            ConnLog.add("Start ignored: link already " + (running ? "running" : "starting"));
            return;
        }
        ConnLog.add("Start requested: hubs " + (mods == null ? "none" : describe(mods)));
        if (mods == null || mods.length < 1 || mods.length > MAX_HUBS) {
            listener.onState("error");
            return;
        }
        for (int i = 0; i < mods.length; i++) {
            if ((mods[i] < 0 || mods[i] > 2) && !isMk4Mod(mods[i]) && !isOnOffMod(mods[i]) && !isMk5Mod(mods[i])) {
                listener.onState("error");
                return;
            }
            for (int j = 0; j < i; j++) {
                if (mods[i] == mods[j]) {
                    listener.onState("error");
                    return;
                }
            }
        }
        if (mk5Clash(mods)) {
            ConnLog.add("An MK5.0 module and a 4.0 hub use the same radio codes and can't be used together");
            listener.onState("error");
            return;
        }
        if (adapter == null) {
            ConnLog.add("No Bluetooth adapter on this phone");
            listener.onState("unsupported");
            return;
        }
        if (!adapter.isEnabled()) {
            ConnLog.add("Bluetooth is off");
            listener.onState("off");
            return;
        }
        advertiser = adapter.getBluetoothLeAdvertiser();
        if (advertiser == null) {
            ConnLog.add("This phone cannot advertise over Bluetooth LE");
            listener.onState("unsupported");
            return;
        }
        modules = mods.clone();
        applyHubId();
        connects = connectsFor(modules);
        latest = new int[modules.length][CHANNELS];
        rotateIdx = 0;
        parallel = false;
        extrasPending = 0;
        extrasFailed = false;
        Arrays.fill(sent, Integer.MIN_VALUE);
        failCount = 0;
        stopping = false;
        starting = true;
        try {
            ConnLog.add("Connect telegram (hub ID " + hubIdName(hubId) + "): " + ConnLog.hex(connects[0]) + (connects.length > 1 ? " (+" + (connects.length - 1) + " more, taking turns)" : ""));
            advertiser.startAdvertisingSet(params(), dataFor(connects[0]), null, null, null, callback);
        } catch (SecurityException e) {
            starting = false;
            ConnLog.add("Bluetooth permission denied");
            listener.onState("denied");
        } catch (RuntimeException e) {
            starting = false;
            ConnLog.add("Could not start advertising: " + e.getClass().getSimpleName());
            listener.onState("error");
        }
    }

    /** Flat frame: hub i channel j at index i*6+j, values -100..100. */
    /** Battery saver on or off. Any non-zero frame also turns it off at once (see setFrame). */
    void setIdle(boolean on) {
        if (on == idle) return;
        if (on && (!running || connecting || stopping || starting || liveNonZero)) return;
        idle = on;
        applyInterval();
        ConnLog.add(on ? "Battery saver: idle, slower advertising" : "Battery saver: full rate");
    }

    private void applyInterval() {
        AdvertisingSetParameters p = params();
        applyInterval(set, p, !quiet);
        for (int i = 1; i < extra.length; i++) applyInterval(extra[i], p, !quiet);
    }

    private static void applyInterval(AdvertisingSet s, AdvertisingSetParameters p, boolean enable) {
        if (s == null) return;
        try {
            s.enableAdvertising(false, 0, 0);
            s.setAdvertisingParameters(p);
            if (enable) s.enableAdvertising(true, 0, 0);
        } catch (RuntimeException e) {
            ConnLog.add("Battery saver: could not change the interval (" + e.getClass().getSimpleName() + ")");
        }
    }

    /**
     * Gives the radio room for a moment (idea from esphome-mould-king's connect quiet time; BrickController 2
     * issue #152: DS4 input lag with MK 6.0): a gamepad pairing over Bluetooth while the phone advertises
     * flat out can take long or lag. Pauses advertising for {@code ms} (at most 3 s), but only while every
     * output is 0 and the link is up; any non-zero frame ends the pause at once.
     * @return true when advertising was paused
     */
    boolean quiet(long ms) {
        if (ms <= 0 || !running || set == null || connecting || stopping || starting || liveNonZero) return false;
        for (int[] hub : latest) for (int v : hub) if (v != 0) return false;
        if (!quiet) {
            quiet = true;
            enableAll(false);
            ConnLog.add("Gamepad connecting: advertising paused for " + Math.min(ms, MAX_QUIET_MS) + " ms (outputs at 0)");
        }
        handler.removeCallbacks(quietEnd);
        handler.postDelayed(quietEnd, Math.min(ms, MAX_QUIET_MS));
        return true;
    }

    boolean isQuiet() {
        return quiet;
    }

    private final Runnable quietEnd = new Runnable() {
        @Override
        public void run() {
            endQuiet();
        }
    };

    private void endQuiet() {
        handler.removeCallbacks(quietEnd);
        if (!quiet) return;
        quiet = false;
        if (!running || set == null) return;
        enableAll(true);
        if (!connecting && (parallel || modules.length == 1)) pushDirty(true);
    }

    private void enableAll(boolean on) {
        enable(set, on);
        for (int i = 1; i < extra.length; i++) enable(extra[i], on);
    }

    private static void enable(AdvertisingSet s, boolean on) {
        if (s == null) return;
        try {
            s.enableAdvertising(on, 0, 0);
        } catch (RuntimeException e) {
            ConnLog.add("Could not " + (on ? "resume" : "pause") + " advertising (" + e.getClass().getSimpleName() + ")");
        }
    }

    void setFrame(int[] frame) {
        statFrames++;
        lastFrameAt = SystemClock.uptimeMillis();
        boolean nz = false;
        for (int v : frame) {
            if (v != 0) {
                nz = true;
                break;
            }
        }
        liveNonZero = nz;
        if (nz && idle) setIdle(false);
        for (int i = 0; i < modules.length; i++) {
            for (int j = 0; j < CHANNELS; j++) {
                int k = i * CHANNELS + j;
                latest[i][j] = k < frame.length ? frame[k] : 0;
            }
        }
        // something moves: the pause for a gamepad ends at once
        if (nz && quiet) endQuiet();
        if (running && !connecting && set != null && (parallel || modules.length == 1)) {
            schedulePush();
        }
    }

    /** "6.0 M1, 4.0 M2" style text for the log. */
    private static String describe(int[] mods) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < mods.length; i++) {
            if (i > 0) b.append(", ");
            b.append(isMk5Mod(mods[i]) ? "5.0 tank" : isOnOffMod(mods[i]) ? "4.0 on/off M" + (mods[i] - MK4OO + 1)
                    : isMk4Mod(mods[i]) ? "4.0 M" + (mods[i] - MK4 + 1) : "6.0 M" + (mods[i] + 1));
        }
        return b.toString();
    }

    /** Graceful stop: send neutral to every hub first, then tear down. */
    void stop() {
        if (!running && !starting) return;
        ConnLog.add("Stop requested");
        stopping = true;
        handler.removeCallbacks(finishConnect);
        handler.removeCallbacks(connectFlipTask);
        handler.removeCallbacks(pushTask);
        pushScheduled = false;
        handler.removeCallbacks(watchdog);
        liveNonZero = false;
        idle = false;
        if (quiet) endQuiet();
        if (running && set != null) {
            for (int i = 0; i < modules.length; i++) {
                Arrays.fill(latest[i], 0);
            }
            connecting = false;
            long delay;
            if (!parallel && modules.length != 1) {
                handler.removeCallbacks(rotateTask);
                handler.post(rotateTask);
                delay = modules.length * 200L + 150L;
            } else {
                pushDirty(true);
                delay = NEUTRAL_BEFORE_STOP_MS;
            }
            handler.postDelayed(stopTask, delay);
        } else if (!starting) {
            stopNow();
        }
    }

    void destroy() {
        handler.removeCallbacksAndMessages(null);
        stopNow();
    }

    /**
     * The app is dying (uncaught exception, see {@link CrashGuard}): put neutral on air at once,
     * without the main-thread handler (it may be dead), and keep it on air for a moment so the hubs
     * hear it before Android takes the advertising down. Best effort; never throws.
     * @param sleep waits the given ms (Thread.sleep in the app, the fake clock in the tests)
     */
    void panic(java.util.function.LongConsumer sleep) {
        AdvertisingSet s = set;
        liveNonZero = false;
        // nothing is driven before the connect window ends: only the connect telegram is on air
        if (!running || s == null || connecting) return;
        try {
            if (quiet) {
                quiet = false;
                enableAll(true);
            }
            for (int i = 0; i < modules.length; i++) Arrays.fill(latest[i], 0);
            if (parallel || modules.length == 1) {
                for (int i = 0; i < modules.length; i++) {
                    AdvertisingSet t = i == 0 ? s : extra[i];
                    if (t != null) t.setAdvertisingData(dataFor(telegramFor(i)));
                }
                sleep.accept(NEUTRAL_BEFORE_STOP_MS);
            } else {
                // one set takes turns: each hub's neutral telegram in turn, once round
                for (int i = 0; i < modules.length; i++) {
                    s.setAdvertisingData(dataFor(telegramFor(i)));
                    sleep.accept(ROTATE_MS + 50L);
                }
            }
        } catch (RuntimeException ignored) {
        }
    }

    private void schedulePush() {
        if (pushScheduled) return;
        long wait = Math.max(0L, lastPushAt + MIN_GAP_MS - SystemClock.uptimeMillis());
        pushScheduled = true;
        handler.postDelayed(pushTask, wait);
    }

    /** Push every hub whose channels changed since last send (or all, if forced). */
    private void pushDirty(boolean force) {
        if (!running || set == null || connecting) return;
        if (codesChanged) {
            codesChanged = false;
            force = true;
        }
        try {
            boolean[] dirtyAt = new boolean[modules.length];
            boolean mk4Dirty = false, ooDirty = false;
            for (int i = 0; i < modules.length; i++) {
                boolean dirty = force;
                for (int j = 0; j < CHANNELS && !dirty; j++) {
                    if (sent[i * CHANNELS + j] != latest[i][j]) dirty = true;
                }
                dirtyAt[i] = dirty;
                if (dirty && isMk4(i)) mk4Dirty = true;
                if (dirty && isOnOff(i)) ooDirty = true;
            }
            for (int i = 0; i < modules.length; i++) {
                // 4.0 hubs share one telegram: a change on one 4.0 hub is sent by every 4.0 slot
                if (!dirtyAt[i] && !(mk4Dirty && isMk4(i)) && !(ooDirty && isOnOff(i))) continue;
                AdvertisingSet target = i == 0 ? set : extra[i];
                if (target == null) continue;
                byte[] tg = telegramFor(i);
                target.setAdvertisingData(dataFor(tg));
                if (isMk4(i) || isOnOff(i) || isMk5(i)) logHex(isMk5(i) ? "5.0" : "4.0", tg);
                for (int j = 0; j < CHANNELS; j++) {
                    sent[i * CHANNELS + j] = latest[i][j];
                }
            }
            lastPushAt = SystemClock.uptimeMillis();
        } catch (RuntimeException e) {
            stopNow();
            listener.onState("error");
        }
    }

    /** The 4.0 / 5.0 data telegrams in the connection log (changes only, at most two a second). */
    private void logHex(String kind, byte[] tg) {
        String h = ConnLog.hex(tg);
        long now = SystemClock.uptimeMillis();
        if (h.equals(lastHex) || now - lastHexLog < 500) return;
        lastHex = h;
        lastHexLog = now;
        ConnLog.add(kind + " data: " + h);
    }

    private void pushModule(int i) {
        if (!running || set == null || i >= modules.length) return;
        try {
            set.setAdvertisingData(dataFor(telegramFor(i)));
            lastPushAt = SystemClock.uptimeMillis();
        } catch (RuntimeException e) {
            stopNow();
            listener.onState("error");
        }
    }

    private void startExtras() {
        extrasPending = 0;
        extrasFailed = false;
        AdvertisingSetParameters p = params();
        for (int i = 1; i < modules.length; i++) {
            extraCb[i] = new SetCb(i);
            extrasPending++;
            try {
                advertiser.startAdvertisingSet(p, dataFor(telegramFor(i)),
                        null, null, null, extraCb[i]);
            } catch (RuntimeException e) {
                extrasPending--;
                extrasFailed = true;
            }
        }
        if (extrasPending == 0 && extrasFailed) fallBackToRotate();
    }

    private void onExtraStarted(int idx, AdvertisingSet s, int status) {
        extrasPending--;
        if (status != AdvertisingSetCallback.ADVERTISE_SUCCESS) {
            extrasFailed = true;
        } else {
            extra[idx] = s;
            if (!running || stopping) {
                try {
                    if (extraCb[idx] != null) advertiser.stopAdvertisingSet(extraCb[idx]);
                } catch (RuntimeException ignored) {
                }
                extra[idx] = null;
            }
        }
        if (extrasPending > 0 || !running || stopping) return;
        if (extrasFailed) {
            fallBackToRotate();
            return;
        }
        parallel = true;
        ConnLog.add("All hubs on air at the same time");
        pushDirty(true);
    }

    private void fallBackToRotate() {
        ConnLog.add("This phone cannot run several advertising sets: hubs take turns");
        stopExtras();
        parallel = false;
        handler.removeCallbacks(rotateTask);
        handler.post(rotateTask);
    }

    private void stopExtras() {
        for (int i = 1; i < MAX_HUBS; i++) {
            if (extraCb[i] != null) {
                try {
                    advertiser.stopAdvertisingSet(extraCb[i]);
                } catch (RuntimeException ignored) {
                }
            }
            extra[i] = null;
        }
    }

    private void stopNow() {
        handler.removeCallbacks(watchdog);
        handler.removeCallbacks(quietEnd);
        quiet = false;
        liveNonZero = false;
        handler.removeCallbacks(stopTask);
        handler.removeCallbacks(finishConnect);
        handler.removeCallbacks(connectFlipTask);
        handler.removeCallbacks(pushTask);
        handler.removeCallbacks(rotateTask);
        pushScheduled = false;
        connecting = false;
        parallel = false;
        stopExtras();
        try {
            if (advertiser != null && (running || starting)) {
                advertiser.stopAdvertisingSet(callback);
            }
        } catch (RuntimeException ignored) {
        }
        set = null;
        running = false;
        starting = false;
        stopping = false;
        ConnLog.add("Link stopped");
        listener.onState("stopped");
    }
}
