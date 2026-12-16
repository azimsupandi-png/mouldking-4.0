package com.azimsupandi.mk6console;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedList;
import java.util.List;
import java.util.ListIterator;

/**
 * Send queue policy for the H4.0 / H6.0 hubs (ideas from ViVa-JR/SControl's README: stop commands
 * first and a bounded queue; no code from it). When writes are slow, a plain FIFO made Stop wait
 * behind old speed messages. Here:
 * <ul>
 * <li>STOP (all ports 0) goes to the front and drops every speed message not sent yet.</li>
 * <li>SPEED and ANGLE: a newer one replaces the one of the same kind still waiting at the end of the
 *     queue (among the speed and position messages queued after the last other message; heartbeats do
 *     not count), and goes last. What is sent is the same messages in the same order, minus the ones made out of date.</li>
 * <li>KEEPALIVE (heartbeat): one waiting is enough.</li>
 * <li>OTHER (connect, settings, end stops, goodbye): first in, first out, never dropped.</li>
 * <li>Bounded: past {@code max} messages the oldest SPEED / ANGLE / KEEPALIVE are dropped.</li>
 * </ul>
 * Whole messages only: the hub's chunks of the message being written are not in here.
 * No Android classes, so the JVM tests can run it. Not thread safe (main thread only).
 */
final class HallQueue<T> {
    static final int OTHER = 0;
    static final int SPEED = 1;
    static final int STOP = 2;
    static final int ANGLE = 3;
    static final int KEEPALIVE = 4;

    private static final class Item<T> {
        final int kind;
        final T msg;

        Item(int kind, T msg) {
            this.kind = kind;
            this.msg = msg;
        }
    }

    private final LinkedList<Item<T>> q = new LinkedList<>();
    private final int max;
    private long dropped;

    HallQueue(int max) {
        this.max = Math.max(4, max);
    }

    void add(int kind, T msg) {
        if (msg == null) return;
        switch (kind) {
            case STOP:
                for (Iterator<Item<T>> it = q.iterator(); it.hasNext(); ) {
                    int k = it.next().kind;
                    if (k == SPEED || k == STOP) {
                        it.remove();
                        dropped++;
                    }
                }
                q.addFirst(new Item<>(STOP, msg));
                break;
            case SPEED:
            case ANGLE:
                for (ListIterator<Item<T>> it = q.listIterator(q.size()); it.hasPrevious(); ) {
                    int k = it.previous().kind;
                    if (k == KEEPALIVE) continue; // a heartbeat's place does not matter
                    if (k != SPEED && k != ANGLE) break;
                    if (k == kind) {
                        it.remove();
                        dropped++;
                        break;
                    }
                }
                q.addLast(new Item<>(kind, msg));
                break;
            case KEEPALIVE:
                for (Item<T> i : q) if (i.kind == KEEPALIVE) return;
                q.addLast(new Item<>(KEEPALIVE, msg));
                break;
            default:
                q.addLast(new Item<>(OTHER, msg));
        }
        // bounded: drop the oldest messages that a newer one makes up for (never a stop, an OTHER,
        // or the newest speed or position message)
        if (q.size() <= max) return;
        Item<T> lastSpeed = null, lastAngle = null;
        for (Item<T> i : q) {
            if (i.kind == SPEED) lastSpeed = i;
            else if (i.kind == ANGLE) lastAngle = i;
        }
        for (Iterator<Item<T>> it = q.iterator(); q.size() > max && it.hasNext(); ) {
            Item<T> i = it.next();
            int k = i.kind;
            if ((k == SPEED && i != lastSpeed) || (k == ANGLE && i != lastAngle) || k == KEEPALIVE) {
                it.remove();
                dropped++;
            }
        }
    }

    /** The next message to write, or null. */
    T poll() {
        Item<T> i = q.pollFirst();
        return i == null ? null : i.msg;
    }

    int size() {
        return q.size();
    }

    boolean isEmpty() {
        return q.isEmpty();
    }

    void clear() {
        q.clear();
    }

    /** How many messages were dropped as out of date (diagnostics). */
    long dropped() {
        return dropped;
    }

    /** The waiting messages, first to be sent first (for the tests and the log). */
    List<T> pending() {
        List<T> out = new ArrayList<>(q.size());
        for (Item<T> i : q) out.add(i.msg);
        return out;
    }
}
