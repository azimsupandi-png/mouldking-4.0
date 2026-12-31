package com.azimsupandi.mk6console;

import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;

/** Two real links over the computer's own network: the code, the values, the delay, and what happens when the other phone goes quiet or away. */
public final class PhoneLinkTest {
    static int fails;
    static void check(String n, boolean ok) { System.out.println((ok ? "PASS " : "FAIL ") + n); if (!ok) fails++; }

    static final class Box implements PhoneLink.Events {
        final LinkedBlockingQueue<String> q = new LinkedBlockingQueue<>();
        volatile String last = "";
        volatile int lines;
        PhoneLink echo;
        final List<Long> rtt = Collections.synchronizedList(new ArrayList<>());
        public void on(String w, String d) {
            if (w.equals("line")) { lines++; last = d; if (d.startsWith("E ")) { rtt.add(System.nanoTime() - Long.parseLong(d.substring(2))); return; } if (d.startsWith("V ")) return; }
            q.add(w + ":" + d);
        }
        String want(String w, int ms) throws InterruptedException {
            long end = System.nanoTime() + ms * 1000000L;
            for (long l; (l = end - System.nanoTime()) > 0; ) { String s = q.poll(l, TimeUnit.NANOSECONDS); if (s == null) return null; if (s.startsWith(w + ":")) return s.substring(w.length() + 1); }
            return null;
        }
    }

    public static void main(String[] a) throws Exception {
        InetAddress me = InetAddress.getByName("127.0.0.1");
        boolean ok = true, look = false; Set<String> seen = new HashSet<>();
        for (int o = 1; o < 255; o++) for (int p = 0; p < 1000; p += 7) { String c = PhoneLink.code(o, p); int[] d = PhoneLink.decode(c); ok &= c.length() == 6 && d != null && d[0] == o && d[1] == p; seen.add(c); }
        check("every address and secret comes back from its code", ok && seen.size() == 254 * 143);
        int bad = 0; for (int i = 0; i < 1000000; i += 13) if (PhoneLink.decode(String.format("%06d", i)) == null) bad++;
        check("most mistyped codes are refused at once", bad > 1000000 / 13 * .7);
        check("letters are no code", PhoneLink.decode("12a456") == null && PhoneLink.decode("") == null && PhoneLink.decode(null) == null);

        Box h = new Box(), g = new Box(); PhoneLink H = new PhoneLink(h), G = new PhoneLink(g);
        H.host(null, null, me); String[] r = h.want("ready", 2000).split(" "); int port = Integer.parseInt(r[2]);
        G.join(r[1], port, r[0], "Redmi"); check("the second phone gets in with the code", "".equals(g.want("join", 3000)) && "Redmi".equals(h.want("join", 3000)));
        H.send("S {\"name\":\"Excavator\"}"); check("the model goes over", "S {\"name\":\"Excavator\"}".equals(g.want("line", 2000)));
        for (int i = 0; i < 200; i++) { G.send("V " + System.nanoTime() + " 0,0,-" + (i % 100) + ",0"); Thread.sleep(10); }
        Thread.sleep(150); check("200 values arrive, the last one last", h.lines >= 190 && h.last.endsWith("-99,0")); Collections.sort(g.rtt); double mid = g.rtt.get(g.rtt.size() / 2) / 1e6, p95 = g.rtt.get(g.rtt.size() * 95 / 100) / 1e6;
        System.out.printf("     delay there and back on this computer: %.2f ms, 95%% under %.2f ms%n", mid, p95); check("the link itself adds next to no delay", mid < 15);
        long t = System.nanoTime(); check("no values any more: late", h.want("late", 1500) != null); double q = (System.nanoTime() - t) / 1e6; check("within 0.8 s of the last value", q < 850);
        G.send("V 1 0"); check("values again: ok", h.want("ok", 500) != null);
        Box g2 = new Box(); PhoneLink G2 = new PhoneLink(g2); G2.join(r[1], port, r[0], "Third"); check("a third phone is told that it is busy", "busy".equals(g2.want("fail", 3000)));
        G.close(); check("the second phone leaves: the first knows at once", "bye".equals(h.want("end", 1000)));
        Box g3 = new Box(); PhoneLink G3 = new PhoneLink(g3); G3.join(r[1], port, r[0], "Redmi"); check("and can come back with the same code", g3.want("join", 3000) != null && h.want("join", 3000) != null);
        H.drop(); check("Stop on the first phone ends it", "bye".equals(g3.want("end", 1000))); h.want("end", 500);

        // the wire is cut without a word: a socket that just disappears
        try (Socket s = new Socket(me, port)) { s.getOutputStream().write(("MK6 1 " + r[0] + " Wire\n").getBytes()); check("joined by hand", h.want("join", 1000) != null); s.getOutputStream().write("V 5 9\n".getBytes()); Thread.sleep(100); s.setSoLinger(true, 0); }
        check("a cut link is seen at once", "lost".equals(h.want("end", 1000)));
        try (Socket s = new Socket(me, port)) { s.getOutputStream().write(("MK6 1 " + r[0] + " Quiet\n").getBytes()); h.want("join", 1000); s.getOutputStream().write("V 5 9\n".getBytes()); check("a phone that hangs: late first", h.want("late", 1500) != null); check("then gone", "lost".equals(h.want("end", 5000))); }

        // wrong codes
        for (int i = 0; i < 5; i++) { Box b = new Box(); new PhoneLink(b).join(r[1], port, "000000", "X"); check("wrong code " + (i + 1), "code".equals(b.want("fail", 3000))); }
        String[] r2 = h.want("ready", 1000).split(" "); check("after five wrong codes there is a new one", !r2[0].equals(r[0])); Box b = new Box(); new PhoneLink(b).join(r[1], port, r[0], "X"); check("the old code no longer works", "code".equals(b.want("fail", 3000)));
        // junk and a very long first line do no harm
        try (Socket s = new Socket(me, port)) { byte[] j = new byte[50000]; Arrays.fill(j, (byte) 'x'); try { s.getOutputStream().write(j); } catch (IOException ignored) { } }
        // the page that the camera opens
        HttpURLConnection c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + "/" + r2[0]).openConnection(); String page = new String(c.getInputStream().readAllBytes(), "UTF-8"); check("the camera's page opens the app with the code", c.getResponseCode() == 200 && page.contains("intent://link?h=127.0.0.1&p=" + port + "&c=" + r2[0]) && page.contains("scheme=mk6console"));
        c = (HttpURLConnection) new URL("http://127.0.0.1:" + port + "/123456").openConnection(); check("a wrong address shows nothing", c.getResponseCode() == 404);
        H.close(); Thread.sleep(100); boolean shut = false; try { new Socket(me, port).close(); } catch (IOException e) { shut = true; } check("closed is closed", shut);

        // a model given away: 3 MB with photos
        char[] big = new char[3000000]; Arrays.fill(big, 'q'); String m = "{\"a\":\"" + new String(big) + "\u00e9\"}"; Box h4 = new Box(), g4 = new Box(); PhoneLink H4 = new PhoneLink(h4); H4.host(m, "Excavator.mk6.json", me); String[] r4 = h4.want("ready", 1000).split(" "); new PhoneLink(g4).join(r4[1], Integer.parseInt(r4[2]), r4[0], "Redmi");
        check("a model of 3 MB arrives whole", m.equals(g4.want("model", 8000)) && "Redmi".equals(h4.want("sent", 3000))); H4.close();
        Box g5 = new Box(); new PhoneLink(g5).join("8.8.8.8", 47382, r[0], "X"); check("no address outside the own network", "wifi".equals(g5.want("fail", 1000)));
        System.out.println(fails == 0 ? "ALL PASS" : fails + " FAILED"); System.exit(fails == 0 ? 0 : 1);
    }
}
