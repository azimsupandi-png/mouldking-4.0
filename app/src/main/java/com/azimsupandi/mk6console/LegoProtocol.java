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

    /** Short name of a device type for the log. */
    static String deviceName(int type) {
        switch (type) {
            case DEV_SIMPLE_MOTOR: return "simple motor";
            case DEV_TRAIN_MOTOR: return "train motor";
            case DEV_LIGHT: return "lights";
            case DEV_HUB_LED: return "hub LED";
            case DEV_MEDIUM_LINEAR: return "M motor 88008";
            case DEV_MOVE_HUB_MOTOR: return "Move Hub motor";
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
        /** Attached I/O: device type; port value: position; hub property: battery percent. */
        final int value;

        In(int type, int port, int event, int value) {
            this.type = type;
            this.port = port;
            this.event = event;
            this.value = value;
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
                if (m.length < b + 5) return null;
                int port = m[b] & 0xFF;
                int v = (m[b + 1] & 0xFF) | ((m[b + 2] & 0xFF) << 8) | ((m[b + 3] & 0xFF) << 16) | ((m[b + 4] & 0xFF) << 24);
                return new In(type, port, 0, v);
            }
            case HUB_PROPERTY: {
                // battery: [0x01, 0x06, 0x06, percent]
                if (m.length < b + 3 || (m[b] & 0xFF) != 0x06 || (m[b + 1] & 0xFF) != 0x06) return null;
                return new In(type, -1, 0, m[b + 2] & 0xFF);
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

    /** Hub light colour for the hub's place in the model (Hub 1 blue, Hub 2 green, Hub 3 yellow). */
    static int colourForSlot(int slot) {
        return slot == 1 ? LED_GREEN : slot == 2 ? LED_YELLOW : LED_BLUE;
    }
}
