package com.azimsupandi.mk6console;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Build 383: a direct link between two phones on the same Wi-Fi (or on the hotspot of one of them). No server, no internet, no extra
 * permission. The first phone listens; the other one comes in with a code of six digits: they hold the last number of the first phone's
 * address and a secret of three digits, so nothing has to be searched for. Text lines go both ways.
 *
 * "V ..." lines are the values of the second phone, many times a second. Only the newest one is kept while the Wi-Fi is slow, the first
 * phone answers each with "E ..." so the other can measure the delay, and when none comes for LATE_MS the page is told ("late"): it puts
 * those motors at 0. Nothing here knows about Android, so the tests run it as it is (tests/jvm PhoneLinkTest).
 */
final class PhoneLink {
    static final int[] PORTS = {47382, 47383, 47384};
    static final int LATE_MS = 700, QUIET_MS = 3500, CONNECT_MS = 1500, TRIES = 5, MAX_LINE = 6 * 1024, MAX_MODEL = 17 * 1024 * 1024;
    private static final int M = 1000000, K = 387429, ADD = 271828;

    interface Events {
        /** what: ready, join, line, late, ok, end, fail, locked, sent */
        void on(String what, String data);
    }

    private final Events ev;
    private final SecureRandom rnd = new SecureRandom();
    private volatile boolean closed;
    private volatile ServerSocket server;
    private volatile Peer peer;
    private volatile String model;      // the model given away; null = the second phone drives along
    private volatile String fileName = "model.mk6.json";
    private volatile int pin, octet, port, wrong;
    private String ip = "";

    PhoneLink(Events ev) {
        this.ev = ev;
    }

    // ---- the code ----
    static String code(int octet, int pin) {
        long n = (long) (octet * 1000 + pin) * K + ADD;
        return String.format(java.util.Locale.US, "%06d", n % M);
    }

    /** {last number of the address, secret}, or null when no phone can have this code. */
    static int[] decode(String c) {
        if (c == null || !c.matches("\\d{6}")) return null;
        long n = ((Long.parseLong(c) - ADD) % M + M) % M * INV % M;
        int o = (int) (n / 1000);
        return o >= 1 && o <= 254 ? new int[]{o, (int) (n % 1000)} : null;
    }

    private static final long INV = java.math.BigInteger.valueOf(K).modInverse(java.math.BigInteger.valueOf(M)).longValue();

    /** The phone's own addresses on a Wi-Fi or its hotspot, the most likely first. */
    static List<Inet4Address> own() {
        List<Inet4Address> a = new ArrayList<>(), b = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                String s = n.getName() == null ? "" : n.getName();
                if (s.startsWith("rmnet") || s.startsWith("ccmni") || s.startsWith("tun") || s.startsWith("ppp")) continue;
                for (InetAddress x : Collections.list(n.getInetAddresses()))
                    if (x instanceof Inet4Address && x.isSiteLocalAddress()) (s.startsWith("p2p") ? b : a).add((Inet4Address) x);
            }
        } catch (IOException | RuntimeException ignored) {
        }
        a.addAll(b);
        return a;
    }

    // ---- the first phone ----
    /** Starts to listen. give: the model to hand over, or null when the other phone is to drive. */
    synchronized void host(String give, String name) {
        List<Inet4Address> mine = own();
        host(give, name, mine.isEmpty() ? null : mine.get(0));
    }

    synchronized void host(String give, String name, InetAddress at) {
        if (at == null) {
            fire("fail", "wifi");
            return;
        }
        model = give;
        if (name != null) fileName = name;
        ServerSocket s = null;
        for (int p : PORTS)
            try {
                s = new ServerSocket();
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(at, p), 4);
                port = p;
                break;
            } catch (IOException e) {
                quiet(s);
                s = null;
            }
        if (s == null) {
            fire("fail", "port");
            return;
        }
        server = s;
        ip = at.getHostAddress();
        octet = at.getAddress()[3] & 255;
        newPin();
        final ServerSocket ss = s;
        thread("phone-listen", () -> {
            while (!closed)
                try {
                    Socket c = ss.accept();
                    if (!(c.getInetAddress().isSiteLocalAddress() || c.getInetAddress().isLoopbackAddress())) {
                        quiet(c);
                        continue;
                    }
                    thread("phone-guest", () -> greet(c));
                } catch (IOException e) {
                    if (!closed) fire("end", "listen");
                    return;
                }
        });
    }

    private void newPin() {
        pin = rnd.nextInt(1000);
        wrong = 0;
        fire("ready", code(octet, pin) + " " + ip + " " + port);
    }

    private boolean right(String c) {
        if (code(octet, pin).equals(c)) return true;
        synchronized (this) {
            // a wrong code five times: somebody is guessing, so the code changes
            if (++wrong >= TRIES) {
                fire("locked", "");
                newPin();
            }
        }
        return false;
    }

    /** The first line says who comes: a web browser (the QR code opened by the phone's camera) or the app. */
    private void greet(Socket c) {
        boolean kept = false;
        try {
            c.setSoTimeout(4000);
            c.setTcpNoDelay(true);
            InputStream in = new BufferedInputStream(c.getInputStream(), 8192);
            String l = line(in, 300);
            if (l == null) return;
            if (l.startsWith("GET ")) {
                web(c, l);
                return;
            }
            String[] p = l.split(" ", 4);
            if (p.length < 3 || !p[0].equals("MK6")) return;
            if (!p[1].equals("1")) {
                put(c, "NO version");
                return;
            }
            if (!right(p[2])) {
                put(c, "NO code");
                return;
            }
            String who = p.length > 3 ? p[3] : "";
            if (model != null) {
                c.setSoTimeout(20000);
                put(c, "MODEL " + model.replace('\n', ' ').replace('\r', ' '));
                line(in, 20); // the other phone says that it has all of it
                fire("sent", who);
                return;
            }
            Peer q = new Peer(c, in, true);
            synchronized (this) {
                if (peer != null || closed) {
                    put(c, "NO busy");
                    return;
                }
                peer = q;
            }
            kept = true;
            put(c, "OK");
            q.start();
            fire("join", who);
            q.read();
        } catch (IOException | RuntimeException ignored) {
        } finally {
            if (!kept) quiet(c);
        }
    }

    /** What the camera of the other phone opens: one page with one button, which opens this app there. */
    private void web(Socket c, String l) throws IOException {
        String path = l.split(" ")[1];
        boolean ok = path.length() == 7 && right(path.substring(1));
        String cd = ok ? path.substring(1) : "", b = ok
                ? "<h1>MK6 Console</h1><p>" + (model != null ? "Take the model from the other phone." : "Drive together with the other phone.") + "</p><a href=\"intent://link?h=" + ip + "&p=" + port + "&c=" + cd
                + "#Intent;scheme=mk6console;package=com.azimsupandi.mk6console;end\">Open MK6 Console</a><p>Nothing opens? In MK6 Console type the code <b>" + cd.substring(0, 3) + " " + cd.substring(3) + "</b> under Second phone.</p>"
                : "<h1>MK6 Console</h1><p>This code has expired. Look at the first phone for the new one.</p>";
        byte[] h = ("<!doctype html><meta charset=utf-8><meta name=viewport content=\"width=device-width\"><title>MK6 Console</title><style>body{margin:0;padding:12vh 24px;background:#0d1014;color:#e8e8ea;font:17px/1.5 sans-serif;text-align:center}h1{color:#ffc400;font-size:26px}a{display:block;margin:28px auto;max-width:320px;padding:16px;border-radius:16px;background:#ffc400;color:#16181c;font-weight:700;text-decoration:none}</style>" + b).getBytes(StandardCharsets.UTF_8);
        OutputStream o = c.getOutputStream();
        o.write(("HTTP/1.1 " + (ok ? "200 OK" : "404 Not Found") + "\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nConnection: close\r\nContent-Length: " + h.length + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        o.write(h);
        o.flush();
    }

    // ---- the second phone ----
    void join(String code, String name) {
        int[] d = decode(code);
        if (d == null) {
            fire("fail", "code");
            return;
        }
        List<InetSocketAddress> at = new ArrayList<>();
        for (Inet4Address a : own()) {
            byte[] b = a.getAddress().clone();
            if ((b[3] & 255) == d[0]) continue;
            b[3] = (byte) d[0];
            for (int p : PORTS)
                try {
                    at.add(new InetSocketAddress(InetAddress.getByAddress(b), p));
                } catch (IOException ignored) {
                }
        }
        join(at, code, name);
    }

    void join(String host, int p, String code, String name) {
        List<InetSocketAddress> at = new ArrayList<>();
        try {
            if (host != null && host.matches("\\d{1,3}(\\.\\d{1,3}){3}") && p > 1023 && p < 65536) {
                InetAddress a = InetAddress.getByName(host);
                if (a.isSiteLocalAddress() || a.isLoopbackAddress()) at.add(new InetSocketAddress(a, p));
            }
        } catch (IOException ignored) {
        }
        join(at, code, name);
    }

    /** All the places at once; the first one that knows the code is the other phone. */
    private void join(List<InetSocketAddress> at, String code, String name) {
        if (at.isEmpty()) {
            fire("fail", "wifi");
            return;
        }
        final AtomicBoolean got = new AtomicBoolean();
        final int[] left = {at.size()};
        final String[] why = {"none"};
        final String who = name == null ? "" : name.replaceAll("[\\r\\n]", " ").trim();
        for (InetSocketAddress x : at)
            thread("phone-join", () -> {
                Socket c = new Socket();
                String no = null;
                boolean kept = false;
                try {
                    c.connect(x, CONNECT_MS);
                    c.setTcpNoDelay(true);
                    c.setSoTimeout(4000);
                    put(c, "MK6 1 " + code + " " + (who.length() > 40 ? who.substring(0, 40) : who));
                    InputStream in = new BufferedInputStream(c.getInputStream(), 16384);
                    String r = line(in, MAX_MODEL);
                    if (r == null) return;
                    if (r.startsWith("NO ")) {
                        no = r.substring(3);
                        return;
                    }
                    if (closed || !got.compareAndSet(false, true)) return;
                    if (r.startsWith("MODEL ")) {
                        put(c, "GOT");
                        fire("model", r.substring(6));
                        return;
                    }
                    if (!r.equals("OK")) return;
                    Peer q = new Peer(c, in, false);
                    synchronized (this) {
                        peer = q;
                    }
                    kept = true;
                    q.start();
                    fire("join", "");
                    q.read();
                } catch (IOException | RuntimeException ignored) {
                } finally {
                    if (!kept) quiet(c);
                    synchronized (left) {
                        if (no != null) why[0] = no;
                        if (--left[0] == 0 && !got.get() && !closed) fire("fail", why[0]);
                    }
                }
            });
    }

    // ---- both ----
    /** Sends a line. A new "V" line takes the place of one that still waits. */
    void send(String l) {
        Peer q = peer;
        if (q != null && l != null && l.length() <= MAX_MODEL) q.push(l.replace('\n', ' ').replace('\r', ' '));
    }

    /** The other phone goes, the code stays: it, or another one, can come back. */
    void drop() {
        Peer q = peer;
        if (q != null) q.end("you");
    }

    void close() {
        closed = true;
        quiet(server);
        Peer q = peer;
        if (q != null) q.end("you");
    }

    private void fire(String w, String d) {
        try {
            ev.on(w, d);
        } catch (RuntimeException ignored) {
        }
    }

    private final class Peer {
        final Socket s;
        final InputStream in;
        final boolean first;
        final ArrayDeque<String> out = new ArrayDeque<>();
        String v, e;
        boolean over;
        volatile long at = System.nanoTime(), vAt = 0;

        Peer(Socket s, InputStream in, boolean first) {
            this.s = s;
            this.in = in;
            this.first = first;
        }

        void start() throws IOException {
            s.setSoTimeout(QUIET_MS);
            thread("phone-send", () -> {
                try {
                    OutputStream o = s.getOutputStream();
                    while (true) {
                        String l;
                        synchronized (out) {
                            // a quiet link still says that it is there
                            if (e == null && out.isEmpty() && v == null && !over) out.wait(1000);
                            if (over) return;
                            l = e != null ? e : !out.isEmpty() ? out.poll() : v != null ? v : "P";
                            if (l == e) e = null;
                            else if (l == v) v = null;
                        }
                        o.write((l + "\n").getBytes(StandardCharsets.UTF_8));
                        o.flush();
                    }
                } catch (IOException x) {
                    end("lost");
                } catch (InterruptedException ignored) {
                }
            });
            if (first) thread("phone-watch", () -> {
                boolean late = false;
                while (!over) {
                    try {
                        Thread.sleep(50);
                    } catch (InterruptedException x) {
                        return;
                    }
                    // only once values have come: before that the other phone still loads the model
                    boolean l = vAt != 0 && System.nanoTime() - vAt > LATE_MS * 1000000L;
                    if (l != late && !over) {
                        late = l;
                        fire(l ? "late" : "ok", "");
                    }
                }
            });
        }

        void push(String l) {
            synchronized (out) {
                if (over) return;
                if (l.startsWith("V ")) v = l;
                else if (out.size() < 60) out.add(l);
                out.notifyAll();
            }
        }

        void read() {
            String why = "lost";
            try {
                String l;
                while ((l = line(in, first ? MAX_LINE : MAX_MODEL)) != null) {
                    if (l.equals("P")) continue;
                    if (l.equals("BYE")) {
                        why = "bye";
                        break;
                    }
                    if (first && l.startsWith("V ")) {
                        vAt = System.nanoTime();
                        int k = l.indexOf(' ', 2);
                        synchronized (out) {
                            e = "E " + (k > 0 ? l.substring(2, k) : l.substring(2));
                            out.notifyAll();
                        }
                    }
                    fire("line", l);
                }
            } catch (IOException ignored) {
            }
            end(why);
        }

        void end(String why) {
            synchronized (out) {
                if (over) return;
                over = true;
                out.notifyAll();
            }
            synchronized (PhoneLink.this) {
                if (peer == this) peer = null;
            }
            if (why.equals("you")) thread("phone-bye", () -> {
                try {
                    put(s, "BYE");
                } catch (IOException ignored) {
                }
                quiet(s);
            });
            else quiet(s);
            fire("end", why);
        }
    }

    // ---- small things ----
    private static void put(Socket c, String l) throws IOException {
        OutputStream o = c.getOutputStream();
        synchronized (c) {
            o.write((l + "\n").getBytes(StandardCharsets.UTF_8));
            o.flush();
        }
    }

    private static String line(InputStream in, int max) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream(256);
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') return new String(b.toByteArray(), StandardCharsets.UTF_8).trim();
            if (b.size() >= max) throw new IOException("long");
            b.write(c);
        }
        return null;
    }

    private static void quiet(java.io.Closeable c) {
        if (c != null) try {
            c.close();
        } catch (IOException ignored) {
        }
    }

    private static void thread(String n, Runnable r) {
        Thread t = new Thread(r, n);
        t.setDaemon(true);
        t.start();
    }
}
