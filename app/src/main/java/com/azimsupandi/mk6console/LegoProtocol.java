package com.azimsupandi.mk6console;

/**
 * Build 273: messages of the LEGO Wireless Protocol 3 (LWP3) used by LEGO Powered Up and Control+ hubs
 * (Technic Hub 88012, City Hub 88009, Move Hub 88006, Technic Small Hub). No Android code, so it is tested on the JVM.
 *
 * Message layout and numbers follow LEGO's published LWP3 documentation and node-poweredup
 * (MIT, Copyright (c) 2018 Nathan Kellenicki): every message is [length, hub id 0, type, ...].
 * Output commands go to one port: [0x81, port, 0x11, sub command, ...].
 */
final class LegoProtocol {
    private LegoProtocol() {}

    static final String SERVICE = "00001623-1212-efde-1623-785feabcd123";
    static final String CHARACTERISTIC = "00001624-1212-efde-1623-785feabcd123";
    /** Manufacturer id in a LEGO hub's advertisement. */
    static final int COMPANY = 0x0397;

    // hub kinds (second byte of the manufacturer data)
    static final int HUB_MOVE = 0x40, HUB_CITY = 0x41, HUB_TECHNIC = 0x80, HUB_TECHNIC_SMALL = 0x83;

    // message types
    static final int HUB_PROPERTY = 0x01, HUB_ACTION = 0x02, ATTACHED_IO = 0x04, ERROR = 0x05,
            INPUT_FORMAT = 0x41, PORT_VALUE = 0x45, OUTPUT = 0x81, OUTPUT_FEEDBACK = 0x82;

    // device types (Attached I/O)
    static final int DEV_SIMPLE_MOTOR = 1, DEV_TRAIN_MOTOR = 2, DEV_LIGHT = 8, DEV_HUB_LED = 23,
            DEV_MEDIUM_LINEAR = 38, DEV_MOVE_HUB_MOTOR = 39, DEV_TECHNIC_LARGE = 46, DEV_TECHNIC_XL = 47,
            DEV_SPIKE_MEDIUM = 48, DEV_SPIKE_LARGE = 49, DEV_SPIKE_SMALL = 65, DEV_TECHNIC_MEDIUM_ANGULAR = 75,
            DEV_TECHNIC_LARGE_ANGULAR = 76;
    /** Build 280: the Technic hub's own tilt sensor (an internal port, 0x63 on the hubs seen so far). */
    static final int DEV_TECHNIC_HUB_TILT = 59;
    /** Build 287: the Move Hub's own tilt sensor (port 58 on the Move Hub): mode 0 = side and front tilt, one byte each. */
    static final int DEV_MOVE_HUB_TILT = 40;
    /** Build 287: sensors: BOOST colour &amp; distance sensor 88007 (37), SPIKE / Technic colour sensor (61) and distance sensor (62). */
    static final int DEV_COLOR_DISTANCE = 37, DEV_TECHNIC_COLOR = 61, DEV_TECHNIC_DISTANCE = 62;
    /** Build 287: mode 8 of the colour &amp; distance sensor: colour, distance and the distance fraction in one report. */
    static final int MODE_COLOR_AND_DISTANCE = 8;

    /** Build 280: hub properties: name, button, signal strength (RSSI), battery. */
    static final int PROP_NAME = 0x01, PROP_BUTTON = 0x02, PROP_RSSI = 0x05, PROP_BATTERY = 0x06;
    /** Longest hub name the hub keeps (LWP3: 14 characters). */
    static final int NAME_MAX = 14;

    /** Hub LED colours (LWP3 colour numbers). */
    static final int LED_BLUE = 3, LED_GREEN = 6, LED_YELLOW = 7, LED_WHITE = 10;

    /** End state of a position move: hold the place. */
    static final int END_HOLD = 0x7F;
    /** Power value that brakes the motor. */
    static final int BRAKE = 127;

    /** Ports the page can drive on a hub kind (A, B, C, D are port numbers 0..3 on every kind). */
    static int portsOf(int hubKind) {
        return hubKind == HUB_TECHNIC || hubKind == HUB_MOVE ? 4 : hubKind == HUB_CITY || hubKind == HUB_TECHNIC_SMALL ? 2 : 0;
    }

    /** Short English name of a hub kind for the log. */
    static String nameOf(int hubKind) {
        switch (hubKind) {
            case HUB_TECHNIC: return "Technic Hub";
            case HUB_CITY: return "City Hub";
            case HUB_MOVE: return "Move Hub";
            case HUB_TECHNIC_SMALL: return "Technic Small Hub";
            default: return "LEGO hub " + Integer.toHexString(hubKind);
        }
    }

    /** A motor that knows its position (a tacho motor): M, L and XL Control+ motors, SPIKE and angular motors. */
    static boolean isTacho(int type) {
        switch (type) {
            case DEV_MEDIUM_LINEAR: case DEV_MOVE_HUB_MOTOR: case DEV_TECHNIC_LARGE: case DEV_TECHNIC_XL:
            case DEV_SPIKE_MEDIUM: case DEV_SPIKE_LARGE: case DEV_SPIKE_SMALL:
            case DEV_TECHNIC_MEDIUM_ANGULAR: case DEV_TECHNIC_LARGE_ANGULAR:
                return true;
            default:
                return false;
        }
    }

    /** Build 287: a sensor the app reads (colour and distance), not a motor it drives. */
    static boolean isSensor(int type) {
        return type == DEV_COLOR_DISTANCE || type == DEV_TECHNIC_COLOR || type == DEV_TECHNIC_DISTANCE;
    }

    /** Build 287: the mode a sensor reports in: colour &amp; distance together (8) on the BOOST sensor, else mode 0. */
    static int sensorMode(int type) {
        return type == DEV_COLOR_DISTANCE ? MODE_COLOR_AND_DISTANCE : 0;
    }

    /** Build 347: asks for a port's value now (port information request, type 0); the hub answers with a port value. */
    static final int PORT_INFO_REQUEST = 0x21;
    static byte[] askValue(int port) {
        return msg(PORT_INFO_REQUEST, port, 0x00);
    }

    /**
     * Build 350: one turn by degrees ("turn A1 90 deg" in a program). The hub's own position control does the turn, to a fixed
     * place, so sending the command again never turns further. The app's value for the port gives direction and speed: it must
     * be seen at 0 first (an old value never starts a turn), and any 0 after that ends the turn.
     */
    static final class Turn {
        static final int NONE = 0, WAIT = 1, READY = 2, TURNING = 3, DONE = 4, CANNOT = 5;
        private int state, degrees, target;
        private long startedAt;

        int state() { return state; }
        int target() { return target; }
        void arm(int deg, boolean can) { degrees = Math.min(3600, Math.abs(deg)); state = deg == 0 ? NONE : can ? WAIT : CANNOT; }
        void clear() { state = NONE; }

        /** The power wanted now (-100..100) goes in; what to do comes out: 0 = as usual, 1 = keep the motor at 0, 2 = go to target(). */
        int step(int want, Integer pos, int[] ends, long now) {
            switch (state) {
                case NONE: return 0;
                case CANNOT: return 1;
                case WAIT:
                    if (want == 0) state = READY;
                    return 1;
                case READY:
                    if (want == 0) return 1;
                    if (pos == null) { state = CANNOT; return 1; }
                    target = pos + (want > 0 ? degrees : -degrees);
                    if (ends != null) target = want > 0 ? Math.max(pos, Math.min(target, ends[0])) : Math.min(pos, Math.max(target, ends[1]));
                    startedAt = now;
                    state = TURNING;
                    return 2;
                default:
                    if (want == 0) { state = NONE; return 0; }
                    return 2;
            }
        }

        /** Looks at the position: there when close and standing still (a loaded motor may stop a few degrees short). */
        void look(Integer pos, long posAt, long now) {
            if (state != TURNING || pos == null) return;
            long still = now - Math.max(posAt, startedAt);
            int off = Math.abs(pos - target);
            if (off <= 4 && still >= 100L || off <= 10 && still >= 400L) state = DONE;
        }
    }

    /**
     * Build 347: is a sensor still answering? Sensors report only when their reading changes, so silence alone says nothing.
     * The app asks for the value when a sensor has been quiet; once the hub has answered five such questions in a row (soon enough
     * not to be a chance change), a missing answer means the reading is old. A hub that does not answer them is never called silent.
     */
    static final class SensorLife {
        static final long QUIET_MS = 700L, ANSWER_MS = 300L;
        static final int PROVEN = 5;
        private long at, askedAt;
        private int answered, refused;
        private boolean waiting, seen;

        void reset() { at = 0; askedAt = 0; answered = 0; refused = 0; waiting = false; seen = false; }

        /** true: ask the sensor now. */
        boolean ask(long now) {
            if (refused >= 3) return false;
            if (seen && now - at < QUIET_MS || askedAt > 0 && now - askedAt < QUIET_MS) return false;
            if (waiting && answered < PROVEN) answered = 0;
            askedAt = now;
            waiting = true;
            return true;
        }

        void reading(long now) {
            if (waiting && seen && answered < PROVEN) answered = now - askedAt < ANSWER_MS ? answered + 1 : 0;
            waiting = false;
            at = now;
            seen = true;
        }

        /** the hub refused the question: after three it is not asked again, and silence means nothing. */
        void refuse() {
            if (++refused >= 3) answered = 0;
        }

        /** ms since the last reading, or -1 when that says nothing. */
        long age(long now) { return seen && answered >= PROVEN ? now - at : -1; }
    }

    /** Build 287: a sensor report as {colour, distance in mm}: colour 0-10 (LEGO's numbers) or -1 for none, distance -1 for none. */
    static int[] sensorOf(int type, byte[] raw) {
        if (raw == null || raw.length < 1) return null;
        if (type == DEV_COLOR_DISTANCE) {
            if (raw.length < 2) return null;
            int c = raw[0] & 0xFF;
            double d = raw[1] & 0xFF;
            int part = raw.length >= 4 ? raw[3] & 0xFF : 0;
            if (part > 0) d += 1.0 / part;
            int mm = (int) Math.floor(d * 25.4) - 20;
            return new int[]{c > 10 ? -1 : c, Math.max(0, mm)};
        }
        if (type == DEV_TECHNIC_COLOR) {
            int c = raw[0];
            return new int[]{c < 0 || c > 10 ? -1 : c, -1};
        }
        if (type == DEV_TECHNIC_DISTANCE) {
            if (raw.length < 2) return null;
            int mm = (raw[0] & 0xFF) | ((raw[1] & 0xFF) << 8);
            return new int[]{-1, mm <= 0 || mm > 2500 ? -1 : mm};
        }
        return null;
    }

    /** Build 287: the Move Hub tilt sensor's mode 0 value (two signed bytes) as {x, y}: sideways and forward tilt, degrees. */
    static int[] moveTiltOf(byte[] raw) {
        if (raw == null || raw.length < 2) return null;
        return new int[]{-raw[0], raw[1]};
    }

    /** Short name of a device type for the log. */
    static String deviceName(int type) {
        switch (type) {
            case DEV_SIMPLE_MOTOR: return "simple motor";
            case DEV_TRAIN_MOTOR: return "train motor";
            case DEV_LIGHT: return "lights";
            case DEV_HUB_LED: return "hub LED";
            case DEV_MEDIUM_LINEAR: return "M motor 88008";
            case DEV_MOVE_HUB_MOTOR: return "Move Hub motor";
            case DEV_MOVE_HUB_TILT: return "Move Hub tilt sensor";
            case DEV_TECHNIC_HUB_TILT: return "hub tilt sensor";
            case DEV_VOLTAGE: return "voltage";
            case DEV_CURRENT: return "current";
            case DEV_TECHNIC_HUB_TEMP: return "hub temperature";
            case DEV_COLOR_DISTANCE: return "colour & distance sensor 88007";
            case DEV_TECHNIC_COLOR: return "colour sensor";
            case DEV_TECHNIC_DISTANCE: return "distance sensor";
            case DEV_TECHNIC_LARGE: return "L motor 88013";
            case DEV_TECHNIC_XL: return "XL motor 88014";
            case DEV_SPIKE_MEDIUM: return "SPIKE M motor";
            case DEV_SPIKE_LARGE: return "SPIKE L motor";
            case DEV_SPIKE_SMALL: return "SPIKE S motor";
            case DEV_TECHNIC_MEDIUM_ANGULAR: return "Technic M angular motor";
            case DEV_TECHNIC_LARGE_ANGULAR: return "Technic L angular motor";
            default: return "device " + type;
        }
    }

    /** Adds the length and hub id 0 in front of a message body. */
    static byte[] msg(int... body) {
        byte[] o = new byte[body.length + 2];
        o[0] = (byte) o.length;
        o[1] = 0x00;
        for (int i = 0; i < body.length; i++) o[i + 2] = (byte) body[i];
        return o;
    }

    private static int[] withInt32(int[] head, int value, int[] tail) {
        int[] o = new int[head.length + 4 + tail.length];
        System.arraycopy(head, 0, o, 0, head.length);
        o[head.length] = value & 0xFF;
        o[head.length + 1] = (value >> 8) & 0xFF;
        o[head.length + 2] = (value >> 16) & 0xFF;
        o[head.length + 3] = (value >>> 24) & 0xFF;
        System.arraycopy(tail, 0, o, head.length + 4, tail.length);
        return o;
    }

    /** -1..1 to the motor power -100..100. */
    static int powerOf(float v) {
        float x = Math.max(-1f, Math.min(1f, v));
        return Math.round(x * 100f);
    }

    /** Runs a port at a power -100..100 (0 lets it coast, 127 brakes). Works for every motor and the lights. */
    static byte[] power(int port, int power) {
        int p = power == BRAKE ? BRAKE : Math.max(-100, Math.min(100, power));
        return msg(OUTPUT, port, 0x11, 0x51, 0x00, p & 0xFF);
    }

    /** Moves a tacho motor to an angle in degrees from its zero, then holds it there. */
    static byte[] gotoAngle(int port, int degrees, int speedPct) {
        int sp = Math.max(1, Math.min(100, speedPct));
        return msg(withInt32(new int[]{OUTPUT, port, 0x11, 0x0D}, degrees, new int[]{sp, 100, END_HOLD, 0x00}));
    }

    /** Makes where the motor is now its zero (preset encoder). */
    static byte[] presetZero(int port) {
        return msg(withInt32(new int[]{OUTPUT, port, 0x11, 0x51, 0x02}, 0, new int[0]));
    }

    /** Asks the hub to report a port's mode, with notifications when the value moves by delta. */
    static byte[] inputFormat(int port, int mode, int delta, boolean notify) {
        return msg(withInt32(new int[]{INPUT_FORMAT, port, mode}, delta, new int[]{notify ? 1 : 0}));
    }

    /** Mode 2 of a tacho motor is its position in degrees. */
    static final int MODE_POSITION = 2;

    /** Colour of the hub's own light (port of the hub LED). */
    static byte[] ledColour(int ledPort, int colour) {
        return msg(OUTPUT, ledPort, 0x11, 0x51, 0x00, colour);
    }

    /** Asks for battery level updates (hub property 6). */
    static byte[] batteryUpdates() {
        return msg(HUB_PROPERTY, 0x06, 0x02);
    }

    /** Build 280: asks the hub to report a property each time it changes (button, RSSI, battery). */
    static byte[] propertyUpdates(int prop) {
        return msg(HUB_PROPERTY, prop, 0x02);
    }

    /**
     * Build 280: keeps a speed (-100..100 % of the motor's top speed) with the motor's own speed control, so it
     * slows less up a hill or under load. Only for motors that know their position (tacho motors).
     */
    static byte[] speed(int port, int speedPct, int maxPower) {
        int sp = Math.max(-100, Math.min(100, speedPct));
        int mp = Math.max(1, Math.min(100, maxPower));
        return msg(OUTPUT, port, 0x11, 0x07, sp & 0xFF, mp, 0x00);
    }

    /** Build 280: a name the hub may keep: plain letters, digits, space and - _ . only, 1..14 long, or null. */
    static String cleanName(String name) {
        if (name == null) return null;
        StringBuilder o = new StringBuilder();
        for (char c : name.trim().toCharArray()) {
            if (o.length() >= NAME_MAX) break;
            if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == ' ' || c == '-' || c == '_' || c == '.') o.append(c);
        }
        String r = o.toString().trim();
        return r.isEmpty() ? null : r;
    }

    /** Build 280: stores a new name in the hub (hub property 1, operation Set). */
    static byte[] rename(String name) {
        String n = cleanName(name);
        if (n == null) return null;
        int[] body = new int[3 + n.length()];
        body[0] = HUB_PROPERTY;
        body[1] = PROP_NAME;
        body[2] = 0x01;
        for (int i = 0; i < n.length(); i++) body[3 + i] = n.charAt(i);
        return msg(body);
    }

    /** Build 280: the tilt sensor's mode 0 value (z, y, x as 16-bit degrees) as {x, y}: sideways and forward tilt. */
    static int[] tiltOf(byte[] raw) {
        if (raw == null || raw.length < 6) return null;
        int y = (short) ((raw[2] & 0xFF) | ((raw[3] & 0xFF) << 8));
        int x = (short) ((raw[4] & 0xFF) | ((raw[5] & 0xFF) << 8));
        return new int[]{x, y};
    }

    /** Build 280: speed in degrees a second from two positions and the milliseconds between them. */
    static int degPerSec(int fromDeg, int toDeg, long ms) {
        if (ms <= 0) return 0;
        return (int) Math.round((toDeg - fromDeg) * 1000.0 / ms);
    }

    /** Build 280: the LEGO remote 88010 (hub kind 0x42): one button device on port 0 (left) and port 1 (right). */
    static final int HUB_REMOTE = 0x42, DEV_REMOTE_BUTTON = 55;

    /** Build 280: a remote button report (mode 0) as an event name: kup, kdown, kstop or krel; null if unknown. */
    static String remoteKey(byte[] raw) {
        if (raw == null || raw.length < 1) return null;
        switch (raw[0] & 0xFF) {
            case 0x01: return "kup";
            case 0xFF: return "kdown";
            case 0x7F: return "kstop";
            case 0x00: return "krel";
            default: return null;
        }
    }

    /** Asks the hub to drop the connection (it stays on). */
    static byte[] disconnect() {
        return msg(HUB_ACTION, 0x02);
    }

    /** Hub kind from the manufacturer data that Android gives (bytes after the company id), or -1. */
    static int hubKindFromAdvert(byte[] manufacturer) {
        if (manufacturer == null || manufacturer.length < 2) return -1;
        return manufacturer[1] & 0xFF;
    }

    /** One message from the hub. */
    static final class In {
        final int type;
        final int port;
        /** Attached I/O: 0 detached, 1 attached, 2 virtual port. */
        final int event;
        /** Attached I/O: device type; port value: position; hub property: its value (RSSI in dBm, signed). */
        final int value;
        /** Build 280: port value: the bytes after the port (for the tilt sensor's three values). */
        final byte[] raw;

        In(int type, int port, int event, int value) {
            this(type, port, event, value, null);
        }

        In(int type, int port, int event, int value, byte[] raw) {
            this.type = type;
            this.port = port;
            this.event = event;
            this.value = value;
            this.raw = raw;
        }
    }

    /** Reads one message, or null when it is not one we use. */
    static In parse(byte[] m) {
        if (m == null || m.length < 3) return null;
        int len = m[0] & 0xFF;
        int off = 1;
        if ((len & 0x80) != 0) {
            // two-byte length: never used by the messages we read, but skip it correctly
            off = 2;
        }
        if (m.length < off + 2) return null;
        int type = m[off + 1] & 0xFF;
        int b = off + 2; // first byte after the type
        switch (type) {
            case ATTACHED_IO: {
                if (m.length < b + 2) return null;
                int port = m[b] & 0xFF, ev = m[b + 1] & 0xFF;
                int dev = ev == 0 || m.length < b + 4 ? 0 : (m[b + 2] & 0xFF) | ((m[b + 3] & 0xFF) << 8);
                return new In(type, port, ev, dev);
            }
            case PORT_VALUE: {
                // build 280: a remote's button value is one byte; a motor position is four
                if (m.length < b + 2) return null;
                int port = m[b] & 0xFF;
                int v = m.length >= b + 5
                        ? (m[b + 1] & 0xFF) | ((m[b + 2] & 0xFF) << 8) | ((m[b + 3] & 0xFF) << 16) | ((m[b + 4] & 0xFF) << 24)
                        : m[b + 1];
                return new In(type, port, 0, v, java.util.Arrays.copyOfRange(m, b + 1, m.length));
            }
            case HUB_PROPERTY: {
                // update: [property, 0x06, value]; battery and button unsigned, RSSI signed dBm
                if (m.length < b + 3 || (m[b + 1] & 0xFF) != 0x06) return null;
                int prop = m[b] & 0xFF;
                if (prop != PROP_BATTERY && prop != PROP_BUTTON && prop != PROP_RSSI) return null;
                int v = prop == PROP_RSSI ? m[b + 2] : m[b + 2] & 0xFF;
                return new In(type, -1, prop, v);
            }
            case HUB_ALERT: {
                // build 292: update: [alert type, 0x04, 0x00 fine / 0xFF alert]
                if (m.length < b + 3 || (m[b + 1] & 0xFF) != 0x04) return null;
                return new In(type, -1, m[b] & 0xFF, (m[b + 2] & 0xFF) != 0 ? 1 : 0);
            }
            case ERROR: {
                if (m.length < b + 2) return null;
                return new In(type, -1, m[b] & 0xFF, m[b + 1] & 0xFF);
            }
            default:
                return null;
        }
    }

    /** Hex text of a message for the log. */
    static String hex(byte[] m) {
        StringBuilder s = new StringBuilder();
        for (byte x : m) {
            if (s.length() > 0) s.append(' ');
            s.append(String.format(java.util.Locale.US, "%02X", x & 0xFF));
        }
        return s.toString();
    }

    /**
     * Software end stops (LEGO hubs have none of their own): the power to send for a wanted power at a position.
     * @param ends {highest degrees, lowest degrees} or null
     * @return the wanted power, or {@link #BRAKE} when the motor would move further past an end
     */
    static int limit(int want, Integer position, int[] ends) {
        if (ends == null || position == null || want == 0 || want == BRAKE) return want;
        if (want > 0 && position >= ends[0]) return BRAKE;
        if (want < 0 && position <= ends[1]) return BRAKE;
        return want;
    }

    // ---------- build 292: hub warnings, hub ramp, brake / hold / coast, the motor's own zero, voltage, current, temperature, heading ----------

    /** Hub alerts (LWP3 message 0x03): the hub tells by itself when something is wrong. */
    static final int HUB_ALERT = 0x03;
    static final int ALERT_LOW_VOLTAGE = 1, ALERT_HIGH_CURRENT = 2, ALERT_LOW_SIGNAL = 3, ALERT_OVER_POWER = 4;
    /** Internal devices: voltage (20) and current (21) on every hub, temperature (60) on the Technic Hub. */
    static final int DEV_VOLTAGE = 20, DEV_CURRENT = 21, DEV_TECHNIC_HUB_TEMP = 60;
    /** What a motor does at the end of a command: float (coast), hold its place, or brake (LWP3 end state). */
    static final int STATE_FLOAT = 0, STATE_HOLD = 126, STATE_BRAKE = 127;
    /** Mode 3 of an L / XL / angular motor: its angle from its own fixed zero, -180..179 degrees. */
    static final int MODE_ABSOLUTE = 3;
    /** The longest hub ramp the app sets (ms). */
    static final int RAMP_MAX = 3000;

    /** Asks the hub to report one kind of alert each time it starts or ends. */
    static byte[] alertUpdates(int alert) {
        return msg(HUB_ALERT, alert, 0x01);
    }

    private static int clampMs(int ms) {
        return Math.max(0, Math.min(RAMP_MAX, ms));
    }

    /** Sets how long the motor takes to reach a new speed (acceleration profile 0). */
    static byte[] accTime(int port, int ms) {
        int t = clampMs(ms);
        return msg(OUTPUT, port, 0x11, 0x05, t & 0xFF, (t >> 8) & 0xFF, 0x00);
    }

    /** Sets how long the motor takes to slow down to a stop (deceleration profile 0). */
    static byte[] decTime(int port, int ms) {
        int t = clampMs(ms);
        return msg(OUTPUT, port, 0x11, 0x06, t & 0xFF, (t >> 8) & 0xFF, 0x00);
    }

    /** Use-profile flags for a speed command: 1 = use the acceleration time, 2 = the deceleration time. */
    static int profileOf(int accMs, int decMs) {
        return (accMs > 0 ? 1 : 0) | (decMs > 0 ? 2 : 0);
    }

    /** Keeps a speed with the hub's own speed control, using the hub ramp given by the profile flags. */
    static byte[] speed(int port, int speedPct, int maxPower, int profile) {
        int sp = Math.max(-100, Math.min(100, speedPct));
        int mp = Math.max(1, Math.min(100, maxPower));
        return msg(OUTPUT, port, 0x11, 0x07, sp & 0xFF, mp, profile & 0x03);
    }

    /** Moves to an angle from the zero and keeps that place, pushing back when turned by hand (end state hold). */
    static byte[] holdAt(int port, int degrees) {
        return msg(withInt32(new int[]{OUTPUT, port, 0x11, 0x0D}, degrees, new int[]{30, 100, STATE_HOLD, 0x00}));
    }

    /** Makes the motor's present place count as this angle (preset encoder). */
    static byte[] presetAt(int port, int degrees) {
        return msg(withInt32(new int[]{OUTPUT, port, 0x11, 0x51, 0x02}, degrees, new int[0]));
    }

    /** L and XL Control+ motors and the angular motors know their angle from a fixed zero inside the motor. */
    static boolean hasAbsolute(int type) {
        switch (type) {
            case DEV_TECHNIC_LARGE: case DEV_TECHNIC_XL: case DEV_SPIKE_MEDIUM: case DEV_SPIKE_LARGE: case DEV_SPIKE_SMALL:
            case DEV_TECHNIC_MEDIUM_ANGULAR: case DEV_TECHNIC_LARGE_ANGULAR:
                return true;
            default:
                return false;
        }
    }

    /** Mode 3 value (int16) as an angle -180..179, or null. */
    static Integer absOf(byte[] raw) {
        if (raw == null || raw.length < 2) return null;
        int a = (short) ((raw[0] & 0xFF) | ((raw[1] & 0xFF) << 8));
        a = ((a + 180) % 360 + 360) % 360 - 180;
        return a;
    }

    private static int u16(byte[] raw) {
        return raw == null || raw.length < 2 ? -1 : (raw[0] & 0xFF) | ((raw[1] & 0xFF) << 8);
    }

    /** Voltage reading in millivolts (scale as node-poweredup, MIT: 9.615 V full scale; 4095 steps on the Technic Hub, 3893 on others). */
    static int voltageMv(boolean technic, byte[] raw) {
        int v = u16(raw);
        return v < 0 ? -1 : (int) Math.round(v * 9615.0 / (technic ? 4095 : 3893));
    }

    /** Current reading in milliamps, for the whole hub (4175 mA full scale on the Technic Hub, 2444 mA on others). */
    static int currentMa(boolean technic, byte[] raw) {
        int v = u16(raw);
        return v < 0 ? -1 : (int) Math.round(v * (technic ? 4175.0 : 2444.0) / 4095);
    }

    /** Technic Hub temperature in tenths of a degree C, or null. */
    static Integer tempTenths(byte[] raw) {
        if (raw == null || raw.length < 2) return null;
        return (int) (short) ((raw[0] & 0xFF) | ((raw[1] & 0xFF) << 8));
    }

    /** Technic Hub tilt mode 0: the first value is the heading (turn about the upright axis), degrees, negated as node-poweredup does. */
    static Integer headingOf(byte[] raw) {
        if (raw == null || raw.length < 2) return null;
        return -(int) (short) ((raw[0] & 0xFF) | ((raw[1] & 0xFF) << 8));
    }

    /** a - b as an angle -180..180. */
    static int angleDiff(int a, int b) {
        int d = ((a - b) % 360 + 540) % 360 - 180;
        return d;
    }

    /** Both tracks pushed the same way at about the same amount (drive sense, -1..1). */
    static boolean sameWay(float l, float r) {
        if (l == 0f || r == 0f || (l > 0) != (r > 0)) return false;
        return Math.abs(l - r) <= 0.2f * Math.max(Math.abs(l), Math.abs(r)) + 0.05f;
    }

    /**
     * Drive straight: the two track values (drive sense) with a correction for how far the model has turned right of
     * where it started (degrees, negative = left). Turning back left needs the right track to run more forward than the left,
     * whichever way the model drives. Gain 1 gentle, 2 normal, 3 strong. Returns {left, right}.
     */
    static float[] straight(float l, float r, int rightDeg, int gain) {
        float k = gain <= 1 ? 0.01f : gain >= 3 ? 0.04f : 0.02f;
        float c = Math.max(-0.3f, Math.min(0.3f, rightDeg * k)) * Math.max(Math.abs(l), Math.abs(r));
        return new float[]{Math.max(-1f, Math.min(1f, l - c)), Math.max(-1f, Math.min(1f, r + c))};
    }

    /** Hub light colour for the hub's place in the model (Hub 1 blue, Hub 2 green, Hub 3 yellow). */
    static int colourForSlot(int slot) {
        return slot == 1 ? LED_GREEN : slot == 2 ? LED_YELLOW : LED_BLUE;
    }
}
