package com.azimsupandi.mk6console;

import java.util.LinkedHashSet;

/**
 * Build 271: who asked for a smart motor's position, so each answer goes to the right port.
 *
 * The hub answers command A with one hex digit for the port, but it is not known whether that digit
 * is the port's index (A = 0, B = 1 ...) or its bit (A = 1, B = 2, C = 4 ...). Build 268 matched
 * answers to questions by order only, so one lost answer moved every later position one port along.
 *
 * Now only one question is open at a time per hub. An answer counts only when its digit fits the open
 * question as an index or as a bit, and once an answer shows which of the two the hub uses, only that
 * reading counts. A question with no answer after {@link #TIMEOUT_MS} is dropped and the next port is
 * asked. Ports take turns, so two open motor boxes both keep updating. Pure Java, tested in HubTest.
 */
final class HallPosAsk {
    static final long TIMEOUT_MS = 1000;
    static final int STYLE_UNKNOWN = 0, STYLE_INDEX = 1, STYLE_BIT = 2;

    private final int ports;
    private final LinkedHashSet<Integer> wanted = new LinkedHashSet<>();
    private int open = -1, last = -1, style = STYLE_UNKNOWN;
    private long openAt;

    HallPosAsk(int ports) { this.ports = ports; }

    /** A port's position is wanted. Returns the port to ask the hub about now, or -1 to wait. */
    int want(int port, long now) {
        if (port < 0 || port >= ports) return -1;
        if (port != open) wanted.add(port);
        return next(now);
    }

    /** Returns the next port to ask about, or -1 while a question is open (and not timed out) or none is wanted. */
    int next(long now) {
        if (open >= 0 && now - openAt < TIMEOUT_MS) return -1;
        open = -1;
        if (wanted.isEmpty()) return -1;
        for (int k = 1; k <= ports; k++) {
            int p = (last + k) % ports;
            if (wanted.remove(p)) {
                open = p;
                openAt = now;
                last = p;
                return p;
            }
        }
        return -1;
    }

    /** An answer came with this port digit. Returns the port it belongs to, or -1 to ignore it. */
    int answer(int digit) {
        if (open < 0) return -1;
        boolean asIndex = digit == open, asBit = open < 16 && digit == (1 << open);
        if (style == STYLE_INDEX) asBit = false;
        if (style == STYLE_BIT) asIndex = false;
        if (!asIndex && !asBit) return -1;
        // 1 and 2 can be an index or a bit of a neighbouring port (a late answer), so they teach nothing
        if (style == STYLE_UNKNOWN && asIndex != asBit && digit != 1 && digit != 2) style = asIndex ? STYLE_INDEX : STYLE_BIT;
        int p = open;
        open = -1;
        return p;
    }

    int style() { return style; }

    int openPort() { return open; }
}
