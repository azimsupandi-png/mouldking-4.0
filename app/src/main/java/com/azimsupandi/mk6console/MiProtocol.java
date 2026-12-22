package com.azimsupandi.mk6console;

/**
 * Build 309: messages of the Xiaomi Mi Robot Builder controller (MITU Builder, "Mibot"), over Bluetooth LE.
 *
 * The robot uses the Nordic UART service: the app writes to RX, the robot notifies on TX. Every message is 20 bytes:
 * 0x55, three command bytes, 14 data bytes, the XOR of bytes 0..17, then 0xAA. Numbers follow the open protocol notes of
 * GitMarkLab/mibot-control (MIT, checked on a real robot) and Yurii77777/dzyga (driven on a real robot, Dec 18 2026);
 * our own code.
 *
 * Driving: 55 02 02 00 [X] 00 [Y], 0..255 with 128 = stop, repeated a few times a second. Two readings of X and Y are
 * published: throttle + turn (GitMarkLab, dzyga: the robot balancing on its two wheels) and left wheel + right wheel
 * (mi-robot-web-controller, ZiBrick). The app can send either; the user picks the one their robot follows.
 *
 * Two messages are never sent: group 0x05 (it was seen starting the motors on their own) and group 0x06 (it writes the
 * factory balance calibration). {@link #frame} refuses to build them.
 */
final class MiProtocol {
    private MiProtocol() {}

    static final String SERVICE = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
    /** The robot's RX: the app writes here. */
    static final String RX = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
    /** The robot's TX: it notifies here. */
    static final String TX = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";

    /** Drive reading: X = throttle (both wheels), Y = turn (> 128 turns left). */
    static final int READ_THROTTLE_TURN = 0;
    /** Drive reading: X = left wheel (port A), Y = right wheel (port B). */
    static final int READ_LEFT_RIGHT = 1;

    static final int CENTRE = 128;

    /** The app's hello, sent once after the link is up (the official app sends it; no answer). */
    static byte[] hello() {
        return new byte[]{0x57, 0x01, 0x02, (byte) 0xAA};
    }

    /** Group 5 and 6 are never built: one starts the motors by itself, the other overwrites the balance calibration. */
    static boolean blocked(int group) {
        return group == 0x05 || group == 0x06;
    }

    /** A 20-byte message from its command bytes and data (data bytes 4..17), or null when it is a blocked one. */
    static byte[] frame(int group, int type, int cmd, int... data) {
        if (blocked(group & 0xFF)) return null;
        byte[] f = new byte[20];
        f[0] = 0x55;
        f[1] = (byte) group;
        f[2] = (byte) type;
        f[3] = (byte) cmd;
        for (int i = 0; data != null && i < data.length && i < 14; i++) f[4 + i] = (byte) data[i];
        int x = 0;
        for (int i = 0; i < 18; i++) x ^= f[i] & 0xFF;
        f[18] = (byte) x;
        f[19] = (byte) 0xAA;
        return f;
    }

    /** True for a complete message of this protocol (start, end and checksum right). */
    static boolean valid(byte[] m) {
        if (m == null || m.length != 20 || (m[0] & 0xFF) != 0x55 || (m[19] & 0xFF) != 0xAA) return false;
        int x = 0;
        for (int i = 0; i < 18; i++) x ^= m[i] & 0xFF;
        return x == (m[18] & 0xFF);
    }

    /** Connect message (01 01 00). */
    static byte[] connect() {
        return frame(0x01, 0x01, 0x00);
    }

    /**
     * Build 314: the connect message as mi-robot-web-controller sends it (bytes 16 and 17 = 55 55); that project drives
     * Rover builds. Meaning of the two bytes unknown.
     */
    static byte[] connectRover() {
        return frame(0x01, 0x01, 0x00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x55, 0x55);
    }

    /**
     * Build 314: balancing gains (55 03 00 03 P D: angle; 55 03 00 05 P I: speed). mi-robot-web-controller and ZiBrick
     * set all four to 0 for a Rover (no balancing), so each drive byte goes straight to its wheel. The app never sends
     * "save to flash" (55 03 00 07): the hub keeps its own gains once it is switched off and on.
     */
    static byte[] pidAngle(int p, int d) {
        return frame(0x03, 0x00, 0x03, clampByte(p), clampByte(d));
    }

    static byte[] pidSpeed(int p, int i) {
        return frame(0x03, 0x00, 0x05, clampByte(p), clampByte(i));
    }

    /** Live drive with the raw X and Y bytes (0..255, 128 = stop). */
    static byte[] drive(int x, int y) {
        return frame(0x02, 0x02, 0x00, clampByte(x), 0, clampByte(y), 0);
    }

    /**
     * Build 317: the drive message with one servo, as the official app's Super controller sends it
     * (gf::CustomComponentBase::sendSuvCarWen -> BlueService::moveSuvStrAndMotorCustomJoy, libMyGame.so):
     * 55 02 02 00 [A] 00 [B] 00 00 [C] [D] 01 [servo] 01 [angle hi] [angle lo] [fraction]. The servo is the number the
     * official app reads as hex from the servo's name ("Steering motor19" = 0x19). The angle is the servo's place in its
     * Rotation interval (-100..100 by default) as a signed 16-bit whole number; the fraction (hundredths) is 0 here.
     * C and D stay 0, as in the drive message that moves A and B.
     */
    static byte[] driveServo(int x, int y, int servo, int angle) {
        int a = Math.max(-32768, Math.min(32767, angle));
        return frame(0x02, 0x02, 0x00, clampByte(x), 0, clampByte(y), 0, 0, 0, 0, 1, servo & 0xFF, 1, (a >> 8) & 0xFF, a & 0xFF, 0);
    }

    /**
     * Build 324: the Mi Builder C1 (Bluetooth name Mi_Builder_C1B). The official app connects to it the same way as to
     * the Mi robot (BlueAutoConnectLayer keeps names with "Mibot" or "Mi_Builder_C1B"; BlueService, the 6e400001 link) and
     * drives its four outputs with the same 20-byte drive message (MIRockerCommand, 10 values, libMyGame.so):
     * 55 02 02 00 [A] 00 [B] 00 00 [C] [D] 01 [servo] 01 [angle hi] [angle lo] [fraction]. Each speed is 128 for stop
     * (the Off-road screen's form puts 80 80 in C and D when it does not use them). Without a servo the servo part is 0.
     */
    static byte[] driveC1(int a, int b, int c, int d, int servo, int angle) {
        int v = Math.max(-32768, Math.min(32767, angle));
        boolean sv = servo >= 0;
        return frame(0x02, 0x02, 0x00, clampByte(a), 0, clampByte(b), 0, 0, clampByte(c), clampByte(d),
                sv ? 1 : 0, sv ? servo & 0xFF : 0, sv ? 1 : 0, sv ? (v >> 8) & 0xFF : 0, sv ? v & 0xFF : 0, 0);
    }

    /** Build 324: all four C1 outputs stopped, servo part off. */
    static byte[] stopC1() {
        return driveC1(CENTRE, CENTRE, CENTRE, CENTRE, -1, 0);
    }

    /** Build 317: a servo angle from a control value (-1..1) in the range lo..hi, the way the official slider does it. */
    static int servoAngle(float v, int lo, int hi) {
        float p = Math.max(-1f, Math.min(1f, v));
        return Math.round(lo + (p + 1f) / 2f * (hi - lo));
    }

    /**
     * Build 317: a hub report that looks like the official app's sensor report (55 01 04 00 04 ..., read by
     * BlueService::bytesReceivedCallfun: serial in bytes 6-10, number in byte 11). Returns byte 11, or -1. Which report
     * the hub sends for a servo is not yet seen on a real hub, so the page shows it beside the number the user set.
     */
    static int partNumber(byte[] m) {
        if (!valid(m) || (m[1] & 0xFF) != 0x01 || (m[2] & 0xFF) != 0x04 || (m[3] & 0xFF) != 0x00 || (m[4] & 0xFF) != 0x04) return -1;
        boolean any = false;
        for (int i = 6; i <= 10; i++) if (m[i] != 0) any = true;
        return any ? m[11] & 0xFF : -1;
    }

    /** Stop: X and Y in the middle. */
    static byte[] stop() {
        return drive(CENTRE, CENTRE);
    }

    /** The official app's "stop all" form (80 80 80), sent with {@link #stop} when a test ends. */
    static byte[] stopAll() {
        return frame(0x02, 0x02, 0x00, CENTRE, CENTRE, CENTRE);
    }

    /**
     * Build 310: controller mode (55 02 05 01 m). 1 = single-motor mode (each motor on its own, balancing off), 0 = back.
     * GitMarkLab: motors take single-motor commands only after mode 1 and about a second's wait. Not the blocked
     * group 5: this one is group 2, type 5.
     */
    static byte[] mode(int m) {
        return frame(0x02, 0x05, 0x01, m == 1 ? 1 : 0);
    }

    /**
     * Build 310: turn one motor by an angle (55 02 02 04 ID SP A_hi A_lo). id 1 = port A, 2 = port B (both checked by
     * GitMarkLab and dzyga); 3 and 4 for ports C and D are a guess. sp -100..100, sign = direction (+ clockwise); the
     * notes say a smaller size is faster. deg 0..720. The robot answers 55 02 02 05 ID when the motor is done.
     */
    static byte[] rotate(int id, int sp, int deg) {
        int s = Math.max(-100, Math.min(100, sp));
        int d = Math.max(0, Math.min(720, deg));
        return frame(0x02, 0x02, 0x04, id & 0xFF, s & 0xFF, (d >> 8) & 0xFF, d & 0xFF);
    }

    /**
     * Build 312: the speed byte of {@link #rotate} from a speed in % (-100..100). GitMarkLab's web tool (the one that
     * turned a real motor) sends 101 - speed, so 100% is byte 1 and 1% is byte 100; the sign is the direction.
     */
    static int rotateSpeed(int percent) {
        int p = Math.max(-100, Math.min(100, percent));
        if (p == 0) return 0;
        int mag = 101 - Math.abs(p);
        return p > 0 ? mag : -mag;
    }

    /**
     * Build 312: a message the user typed as hex: the bytes after 0x55 (group, type, command, data...). Null when it
     * can't be read, is longer than 17 bytes or is a blocked group.
     */
    static byte[] fromHex(String text) {
        if (text == null) return null;
        String[] t = text.trim().toLowerCase(java.util.Locale.US).replace(",", " ").split("\\s+");
        java.util.List<Integer> b = new java.util.ArrayList<>();
        for (String s : t) {
            if (s.isEmpty()) continue;
            if (s.startsWith("0x")) s = s.substring(2);
            if (!s.matches("[0-9a-f]{1,2}")) return null;
            b.add(Integer.parseInt(s, 16));
        }
        if (!b.isEmpty() && b.get(0) == 0x55) b.remove(0);
        if (b.size() < 3 || b.size() > 17) return null;
        int[] data = new int[b.size() - 3];
        for (int i = 0; i < data.length; i++) data[i] = b.get(3 + i);
        return frame(b.get(0), b.get(1), b.get(2), data);
    }

    // ---------- build 313: a short program, the way the official app moves a motor ----------

    /**
     * Build 313: speed byte of a program's MOTOR MOVE step: 128 is stop, forward 128 + size, back 128 - size, where size
     * is the app's speed x 1.25, at most 20 (GitMarkLab measured 1 -> 129, 16 -> 148, back 15 -> 108).
     */
    static int programSpeed(int speed, boolean forward) {
        int mag = Math.min(20, Math.max(1, (int) Math.round(Math.abs(speed) * 1.25)));
        return forward ? CENTRE + mag : CENTRE - mag;
    }

    /**
     * Build 313: the messages that run one motor for a while as a program, in order (GitMarkLab/mibot-control, recorded
     * from the official app; MOTOR MOVE checked on motor A): enter programming (55 01 05 00 0C), block begin, PROGRAM
     * START, MOTOR MOVE in time mode, PROGRAM END, block end, then run (twice). The hub then runs it by itself.
     * id 1..4 (A..D), speed 1..16 (the app's scale), tenths of a second 1..255.
     */
    static byte[][] motorProgram(int id, int speed, boolean forward, int tenths) {
        int mid = Math.max(1, Math.min(4, id));
        int sp = programSpeed(Math.max(1, Math.min(16, speed)), forward);
        int t = Math.max(1, Math.min(255, tenths));
        int n = 3;
        return new byte[][]{
                frame(0x01, 0x05, 0x00, 0x0C),
                frame(0x01, 0x03, 0x00, 1, 2, 7, 1, 0, 0, 0, n),
                frame(0x02, 0x07, 0x00, 0xA1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1),
                frame(0x02, 0x07, 0x00, 0x2C, mid, sp, 0, t, 0xFF, 1, 1, 0, 0, 0, 0, 0, 2),
                frame(0x02, 0x07, 0x00, 0xA2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2),
                frame(0x01, 0x03, 0x01, 1, 2, 7, 1, 0, 0, 0, n),
                frame(0x01, 0x03, 0x00, 1, 2, 8, 1, 0, 0, 0, 0),
                frame(0x01, 0x03, 0x01, 1, 2, 8, 1, 0, 0, 0, 0)};
    }

    // ---------- build 331: the hub's MIDI sounds, played by a short program (official app, op 0x2B) ----------

    /** Build 331: the official app's 9 instruments (General MIDI program numbers, MidiElement's table). */
    static final int[] TUNE_INSTRUMENTS = {0, 10, 32, 24, 64, 72, 13, 40, 46};
    /** Build 331: at most 20 notes, as the official music editor allows. */
    static final int TUNE_MAX = 20;

    /** Build 331: one tune step: a drum (General MIDI drum note 35..81) ... */
    static int drumStep(int note) {
        return Math.max(35, Math.min(81, note));
    }

    /** ... or a note (48..83) on one of {@link #TUNE_INSTRUMENTS} (index 0..8). */
    static int noteStep(int instrument, int note) {
        int i = Math.max(0, Math.min(TUNE_INSTRUMENTS.length - 1, instrument));
        return 0x10000 | (TUNE_INSTRUMENTS[i] << 8) | Math.max(48, Math.min(83, note));
    }

    /** Build 331: one 14-byte program statement in its message (55 02 07 00 + statement); id in bytes 12 and 13. */
    static byte[] statement(int id, int... b) {
        int[] d = new int[14];
        for (int i = 0; b != null && i < b.length && i < 12; i++) d[i] = b[i] & 0xFF;
        d[12] = (id >> 8) & 0xFF;
        d[13] = id & 0xFF;
        return frame(0x02, 0x07, 0x00, d);
    }

    /**
     * Build 331: the messages that play a tune on the hub as a program, in the build 313 upload (enter programming,
     * block begin, statements, block end, run twice). Statements as the official app makes them: PROGRAM START (A1 01),
     * then per step a MIDI note (2B 00 instrument note 7F channel; drums: instrument 0, channel 9, as the official
     * percussion block) and a pause in tenths (A4 01 hi lo, the official delay_100ms), then PROGRAM END (A2).
     */
    static byte[][] tuneProgram(int[] steps, int tenths) {
        int n = steps == null ? 0 : Math.min(TUNE_MAX, steps.length);
        int t = Math.max(1, Math.min(50, tenths));
        java.util.List<byte[]> st = new java.util.ArrayList<>();
        int id = 1;
        st.add(statement(id, 0xA1, 1));
        for (int k = 0; k < n; k++) {
            int s = steps[k];
            id++;
            if ((s & 0x10000) != 0) st.add(statement(id, 0x2B, 0, (s >> 8) & 0xFF, Math.max(48, Math.min(83, s & 0xFF)), 0x7F, 0));
            else st.add(statement(id, 0x2B, 0, 0, drumStep(s & 0xFF), 0x7F, 9));
            st.add(statement(id, 0xA4, 1, (t >> 8) & 0xFF, t & 0xFF, 0));
        }
        st.add(statement(id, 0xA2));
        int c = st.size();
        byte[][] out = new byte[c + 5][];
        out[0] = frame(0x01, 0x05, 0x00, 0x0C);
        out[1] = frame(0x01, 0x03, 0x00, 1, 2, 7, 1, (c >> 24) & 0xFF, (c >> 16) & 0xFF, (c >> 8) & 0xFF, c & 0xFF);
        for (int i = 0; i < c; i++) out[2 + i] = st.get(i);
        out[c + 2] = frame(0x01, 0x03, 0x01, 1, 2, 7, 1, (c >> 24) & 0xFF, (c >> 16) & 0xFF, (c >> 8) & 0xFF, c & 0xFF);
        out[c + 3] = frame(0x01, 0x03, 0x00, 1, 2, 8, 1, 0, 0, 0, 0);
        out[c + 4] = frame(0x01, 0x03, 0x01, 1, 2, 8, 1, 0, 0, 0, 0);
        return out;
    }

    /** Build 331: the pause after message i of a program of len messages, in ms (build 313's gaps). */
    static long programGap(int i, int len) {
        if (i == 0) return 300L;
        if (i == 1 || i >= len - 3) return 150L;
        return 120L;
    }

    /** Build 313: the pause after each message of {@link #motorProgram}, in ms (as GitMarkLab's tool waits). */
    static final long[] PROGRAM_GAPS = {300L, 150L, 120L, 120L, 120L, 150L, 150L, 150L};

    /** Build 310: the motor id from "motor done" (55 02 02 05 ID), else -1. */
    static int motorDone(byte[] m) {
        if (!valid(m) || (m[1] & 0xFF) != 0x02 || (m[2] & 0xFF) != 0x02 || (m[3] & 0xFF) != 0x05) return -1;
        return m[4] & 0xFF;
    }

    /**
     * Build 330: play one of the hub's own stored sounds (the official app's MIFireVolumeCommand: 55 02 02 02 n; its
     * Controller horn is 22). Numbers 1..63 are let through; the hub's library holds at least 1..38.
     */
    static byte[] sound(int n) {
        return frame(0x02, 0x02, 0x02, Math.max(1, Math.min(63, n)));
    }

    /** Speaker volume 0..15 (the official app's MIVolumeCommand: 55 02 03 00 v, written only up to 15). */
    static byte[] volume(int v) {
        return frame(0x02, 0x03, 0x00, Math.max(0, Math.min(15, v)));
    }

    static int clampByte(int v) {
        return Math.max(0, Math.min(255, v));
    }

    /** -1..1 to a drive byte: 1..255, 128 in the middle. */
    static int byteOf(double v) {
        double c = Math.max(-1.0, Math.min(1.0, v));
        return clampByte(CENTRE + (int) Math.round(c * 127.0));
    }

    /**
     * The two drive bytes {X, Y} for the left (port A) and right (port B) wheel values, -1..1, in the given reading.
     * Throttle + turn: X is the mean of the two wheels, Y half their difference (right faster = turn left = Y above 128),
     * so a stick mixed to two wheels drives the same way in both readings.
     */
    static int[] driveBytes(double left, double right, int reading) {
        double l = Math.max(-1.0, Math.min(1.0, left)), r = Math.max(-1.0, Math.min(1.0, right));
        if (reading == READ_LEFT_RIGHT) return new int[]{byteOf(l), byteOf(r)};
        return new int[]{byteOf((l + r) / 2.0), byteOf((r - l) / 2.0)};
    }

    /** Battery millivolts from a status message (55 02 06 00 C8 .. .. .. HI LO), else -1. */
    static int batteryMv(byte[] m) {
        if (!valid(m)) return -1;
        if ((m[1] & 0xFF) != 0x02 || (m[2] & 0xFF) != 0x06 || (m[3] & 0xFF) != 0x00 || (m[4] & 0xFF) != 0xC8) return -1;
        int mv = ((m[8] & 0xFF) << 8) | (m[9] & 0xFF);
        return mv > 3000 && mv < 20000 ? mv : -1;
    }

    /** Battery % from millivolts of the 3-cell pack (10.5 V empty, 12.6 V full). */
    static int batteryPercent(int mv) {
        if (mv <= 0) return -1;
        int p = (int) Math.round((mv - 10500) * 100.0 / (12600 - 10500));
        return Math.max(0, Math.min(100, p));
    }

    /** The robot's notice: 1 the charger is plugged in (motors locked), 0 another notice, -1 not a notice. */
    static int chargerNotice(byte[] m) {
        if (!valid(m) || (m[1] & 0xFF) != 0x01 || (m[2] & 0xFF) != 0x05 || (m[3] & 0xFF) != 0x01) return -1;
        return (m[4] & 0xFF) == 0x06 ? 1 : 0;
    }

    /** The robot's heartbeat (55 01 02 00), about every 0.2 s while it is connected. */
    static boolean heartbeat(byte[] m) {
        return valid(m) && (m[1] & 0xFF) == 0x01 && (m[2] & 0xFF) == 0x02 && (m[3] & 0xFF) == 0x00;
    }

    /**
     * Build 311: the robot's notifications can come in pieces (Azim's hub sent 7 bytes, then 13). Joiner keeps the
     * bytes and hands out each whole 20-byte message (0x55 ... checksum, 0xAA) once all of it has come; bytes that
     * can't start one are dropped.
     */
    static final class Joiner {
        private final byte[] buf = new byte[80];
        private int n;

        java.util.List<byte[]> add(byte[] chunk) {
            java.util.List<byte[]> out = new java.util.ArrayList<>();
            if (chunk == null) return out;
            for (byte b : chunk) {
                if (n == buf.length) drop(1);
                buf[n++] = b;
            }
            while (n > 0) {
                int s = 0;
                while (s < n && (buf[s] & 0xFF) != 0x55) s++;
                drop(s);
                if (n < 20) break;
                byte[] m = java.util.Arrays.copyOf(buf, 20);
                if (valid(m)) {
                    out.add(m);
                    drop(20);
                } else {
                    drop(1);
                }
            }
            return out;
        }

        int waiting() { return n; }

        private void drop(int k) {
            if (k <= 0) return;
            if (k >= n) { n = 0; return; }
            System.arraycopy(buf, k, buf, 0, n - k);
            n -= k;
        }
    }

    static String hex(byte[] v) {
        if (v == null) return "";
        StringBuilder sb = new StringBuilder();
        for (byte b : v) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(String.format(java.util.Locale.US, "%02x", b & 0xFF));
        }
        return sb.toString();
    }
}
