package com.azimsupandi.mk6console;

/**
 * Build 274: one vibration per touch. A tap can ask for several vibrations at once (the press, the button's own
 * "ok", a switch's tick, a sliding pill), and on a phone they run into each other and feel doubled.
 * The first one plays; a later one that is not more important is dropped while the first is still felt:
 * 350 ms after a touch-type vibration, 60 ms after a repeating step (a dial, slider or drag tick), so ticks
 * while dragging still come one by one. A more important one (success, warning, lost hub, E-Stop) always plays.
 * Plain Java, no Android types, so the JVM tests can check it.
 */
final class HapticGate {
    static final long TOUCH_MS = 350;
    static final long STEP_MS = 60;

    private long lastAt;
    private int lastPrio;
    private boolean lastTouch;
    private boolean any;

    static int prio(String kind) {
        if (kind == null) return 1;
        switch (kind) {
            case "estop": return 5;
            case "lost": return 4;
            case "warn": return 3;
            case "success": return 2;
            default: return 1;
        }
    }

    /**
     * Build 276: the timing pattern (used where the phone has no crisp click, and for Strong). Alerts keep their own;
     * every other vibration (press, tick, step, pill, hold) is the same one pulse, so it feels the same on every page
     * and only Settings > Vibration strength changes it.
     */
    static long[] pattern(String kind) {
        if ("estop".equals(kind)) return new long[]{0, 90, 70, 90};
        if ("warn".equals(kind)) return new long[]{0, 200, 100, 200, 100, 200};
        if ("lost".equals(kind)) return new long[]{0, 300};
        if ("success".equals(kind)) return new long[]{0, 10, 30, 25};
        return new long[]{0, PRESS_MS};
    }

    static final long PRESS_MS = 14;

    /** Steps that come one after another while a finger moves. */
    static boolean step(String kind) {
        return "dial".equals(kind) || "drag".equals(kind) || "tick".equals(kind) || "limit".equals(kind);
    }

    /** @return true if this vibration should play now (and it becomes the one the next is measured against) */
    synchronized boolean allow(String kind, long nowMs) {
        int p = prio(kind);
        if (any) {
            long w = lastTouch ? TOUCH_MS : STEP_MS;
            if (nowMs - lastAt < w && p <= lastPrio) return false;
        }
        any = true;
        lastAt = nowMs;
        lastPrio = p;
        lastTouch = !step(kind);
        return true;
    }
}
