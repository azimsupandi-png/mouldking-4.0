package com.azimsupandi.mk6console;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

/** Pure-Java safety helpers: the crash handler (CrashGuard), the H-hub send queue (HallQueue),
 * the quiet retry of a first H-hub connection (HallRetry). */
public final class SafetyTest {
    static int fails = 0;

    static void check(String name, boolean ok) {
        System.out.println((ok ? "PASS " : "FAIL ") + name);
        if (!ok) fails++;
    }

    public static void main(String[] a) throws Exception {
        crashGuard();
        hallQueue();
        hallRetry();
        System.out.println(fails == 0 ? "SafetyTest ALL PASS" : "SafetyTest FAILURES " + fails);
        if (fails > 0) System.exit(1);
    }

    static HallQueue<String> q(int max) { return new HallQueue<>(max); }

    static void hallQueue() {
        HallQueue<String> a = q(16);
        a.add(HallQueue.OTHER, "connect");
        a.add(HallQueue.SPEED, "s1");
        a.add(HallQueue.SPEED, "s2");
        a.add(HallQueue.SPEED, "s3");
        check("queue: speeds not sent yet are replaced by the newest", a.pending().equals(java.util.Arrays.asList("connect", "s3")));
        check("queue: replaced speeds are counted", a.dropped() == 2);

        HallQueue<String> b = q(16);
        b.add(HallQueue.OTHER, "cfg");
        b.add(HallQueue.SPEED, "s1");
        b.add(HallQueue.OTHER, "ends");
        b.add(HallQueue.SPEED, "s2");
        b.add(HallQueue.STOP, "stop");
        check("queue: stop goes to the front and drops every waiting speed", b.pending().equals(java.util.Arrays.asList("stop", "cfg", "ends")));
        b.add(HallQueue.SPEED, "s3");
        check("queue: a speed after the stop waits behind it", b.pending().equals(java.util.Arrays.asList("stop", "cfg", "ends", "s3")));
        b.add(HallQueue.STOP, "stop2");
        check("queue: a second stop replaces the first, still first", b.pending().equals(java.util.Arrays.asList("stop2", "cfg", "ends")));
        check("queue: poll gives the stop first", "stop2".equals(b.poll()) && "cfg".equals(b.poll()));

        HallQueue<String> c = q(16);
        for (int i = 0; i < 5; i++) c.add(HallQueue.OTHER, "o" + i);
        check("queue: other messages stay first in, first out", c.pending().equals(java.util.Arrays.asList("o0", "o1", "o2", "o3", "o4")));
        c.add(HallQueue.OTHER, "o4");
        check("queue: other messages are never merged", c.size() == 6);

        // speed and position messages: same order as sent one by one, minus the out-of-date ones
        HallQueue<String> d = q(16);
        d.add(HallQueue.SPEED, "s1");
        d.add(HallQueue.ANGLE, "a1");
        d.add(HallQueue.SPEED, "s2");
        check("queue: newer speed goes after the waiting position", d.pending().equals(java.util.Arrays.asList("a1", "s2")));
        d.add(HallQueue.ANGLE, "a2");
        check("queue: newer position replaces the waiting one", d.pending().equals(java.util.Arrays.asList("s2", "a2")));
        d.add(HallQueue.OTHER, "ends");
        d.add(HallQueue.SPEED, "s3");
        check("queue: a speed queued before an other message is not moved past it", d.pending().equals(java.util.Arrays.asList("s2", "a2", "ends", "s3")));

        HallQueue<String> e = q(16);
        e.add(HallQueue.KEEPALIVE, "hb");
        e.add(HallQueue.SPEED, "s1");
        e.add(HallQueue.KEEPALIVE, "hb");
        check("queue: one heartbeat waiting is enough", e.pending().equals(java.util.Arrays.asList("hb", "s1")));
        e.add(HallQueue.SPEED, "s2");
        check("queue: a heartbeat in between does not stop a speed being replaced", e.pending().equals(java.util.Arrays.asList("hb", "s2")));

        // bounded: a long stall with other messages in between still keeps the queue small
        HallQueue<String> f = q(8);
        for (int i = 0; i < 50; i++) { f.add(HallQueue.SPEED, "s" + i); f.add(HallQueue.OTHER, "x" + (i % 3 == 0 ? i : 0)); }
        check("queue: bounded while other messages keep coming (only the newest speed is left)", countPrefix(f.pending(), "s") == 1 && f.pending().contains("s49") && countPrefix(f.pending(), "x") == 50);
        HallQueue<String> g = q(6);
        for (int i = 0; i < 40; i++) { g.add(HallQueue.SPEED, "s" + i); g.add(HallQueue.ANGLE, "a" + i); g.add(HallQueue.KEEPALIVE, "hb"); g.add(HallQueue.OTHER, "x"); g.poll(); }
        check("queue: with a slow link, speed and position stay one each (the newest)", countPrefix(g.pending(), "s") == 1 && countPrefix(g.pending(), "a") == 1 && g.pending().contains("s39") && g.pending().contains("a39"));
        HallQueue<String> h = q(4);
        for (int i = 0; i < 10; i++) { h.add(HallQueue.SPEED, "s" + i); h.add(HallQueue.OTHER, "o" + i); }
        List<String> hp = h.pending();
        check("queue: bound drops old speeds, keeps every other message and the newest speed", countPrefix(hp, "o") == 10 && hp.contains("s9") && countPrefix(hp, "s") == 1);
        HallQueue<String> k = q(4);
        for (int i = 0; i < 30; i++) { k.add(HallQueue.SPEED, "s" + i); k.add(HallQueue.ANGLE, "a" + i); k.add(HallQueue.KEEPALIVE, "hb"); }
        check("queue: speed + position + heartbeat stream stays tiny", k.size() <= 4 && k.pending().contains("s29") && k.pending().contains("a29"));
        k.add(HallQueue.STOP, "stop");
        check("queue: stop is first even in a full queue, waiting speed gone", "stop".equals(k.pending().get(0)) && !k.pending().contains("s29"));
        k.clear();
        check("queue: clear and empty poll", k.isEmpty() && k.poll() == null);
        k.add(HallQueue.SPEED, null);
        check("queue: null message ignored", k.isEmpty());
    }

    static void hallRetry() {
        check("retry: status 133 retried after about 1 s", HallRetry.delay(133, 0) >= 800 && HallRetry.delay(133, 0) <= 1500);
        check("retry: second quiet retry", HallRetry.delay(133, 1) >= 800 && HallRetry.delay(133, 1) <= 2000);
        check("retry: no third quiet retry (the error shows)", HallRetry.delay(133, 2) == -1 && HallRetry.delay(133, 5) == -1);
        check("retry: connection timeouts 8, 62 and 147 retried", HallRetry.delay(8, 0) > 0 && HallRetry.delay(62, 0) > 0 && HallRetry.delay(147, 1) > 0);
        check("retry: other statuses show the error at once", HallRetry.delay(0, 0) == -1 && HallRetry.delay(19, 0) == -1 && HallRetry.delay(22, 0) == -1 && HallRetry.delay(5, 0) == -1 && HallRetry.delay(257, 0) == -1);
        check("retry: bad count is no retry", HallRetry.delay(133, -1) == -1);
        // the whole sequence for a hub that keeps answering 133: two quiet retries, then the error
        int tries = 0;
        long waited = 0;
        while (true) { long w = HallRetry.delay(133, tries); if (w < 0) break; waited += w; tries++; }
        check("retry: 133 every time gives exactly 2 quiet retries, under the 20 s connect limit", tries == HallRetry.MAX_RETRIES && tries == 2 && waited < 5000);
    }

    static int countPrefix(List<String> l, String p) { int n = 0; for (String s : l) if (s.startsWith(p)) n++; return n; }

    static void crashGuard() throws Exception {
        File f = File.createTempFile("mk6crash", ".txt");
        f.delete();
        List<String> order = new ArrayList<>();
        Thread.UncaughtExceptionHandler prev = (t, e) -> order.add("prev:" + e.getMessage());
        Thread.UncaughtExceptionHandler h = CrashGuard.handler(() -> order.add("stop"), f, prev);
        h.uncaughtException(Thread.currentThread(), new IllegalStateException("boom"));
        check("crash: hubs stopped first, then the old handler", order.size() == 2 && order.get(0).equals("stop") && order.get(1).equals("prev:boom"));
        check("crash: report saved", f.isFile() && f.length() > 0);
        String note = CrashGuard.take(f);
        check("crash: report names the exception and the stack", note != null && note.contains("IllegalStateException: boom") && note.contains("SafetyTest"));
        check("crash: first line is the summary for the Error log", CrashGuard.firstLine(note).startsWith("App crash ") && CrashGuard.firstLine(note).contains("boom") && !CrashGuard.firstLine(note).contains("\n"));
        check("crash: shown once (taken note is deleted)", CrashGuard.take(f) == null && !f.exists());

        // the stop itself throws: the report is still saved and Android's handler still runs
        List<String> o2 = new ArrayList<>();
        Thread.UncaughtExceptionHandler h2 = CrashGuard.handler(() -> { throw new RuntimeException("stop failed"); }, f, (t, e) -> o2.add("prev"));
        h2.uncaughtException(Thread.currentThread(), new NullPointerException("npe"));
        check("crash: a failing stop still saves and chains", o2.size() == 1 && CrashGuard.take(f) != null);

        // a second crash while the first is handled goes straight on (no loop)
        List<String> o3 = new ArrayList<>();
        Thread.UncaughtExceptionHandler[] self = new Thread.UncaughtExceptionHandler[1];
        self[0] = CrashGuard.handler(() -> { o3.add("stop"); self[0].uncaughtException(Thread.currentThread(), new RuntimeException("again")); }, f, (t, e) -> o3.add("prev:" + e.getMessage()));
        self[0].uncaughtException(Thread.currentThread(), new RuntimeException("first"));
        check("crash: nested crash does not stop twice", o3.equals(java.util.Arrays.asList("stop", "prev:again", "prev:first")));
        CrashGuard.take(f);

        // no previous handler: still stops and saves
        int[] n = {0};
        CrashGuard.handler(() -> n[0]++, f, null).uncaughtException(Thread.currentThread(), new Error("e"));
        check("crash: works with no previous handler", n[0] == 1 && CrashGuard.take(f) != null);

        // the note stays small
        StringBuilder big = new StringBuilder();
        for (int i = 0; i < 3000; i++) big.append("line ").append(i).append('\n');
        check("crash: report is cut to a small size", CrashGuard.report(Thread.currentThread(), new RuntimeException(big.toString()), 0L).length() <= CrashGuard.MAX_CHARS);
        CrashGuard.save(f, big.toString());
        String t = CrashGuard.take(f);
        check("crash: saved note is cut too", t != null && t.length() <= CrashGuard.MAX_CHARS);
        check("crash: no file, no note", CrashGuard.take(new File(f.getParentFile(), "mk6-none-" + System.nanoTime())) == null && CrashGuard.take(null) == null);
    }
}
