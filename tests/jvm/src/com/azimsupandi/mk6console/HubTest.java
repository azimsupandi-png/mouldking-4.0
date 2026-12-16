package com.azimsupandi.mk6console;

public class HubTest {
    static int fails = 0;
    static void eq(String n, Object a, Object b) {
        if (!String.valueOf(a).equals(String.valueOf(b))) { fails++; System.out.println("FAIL " + n + ": got " + a + " want " + b); }
    }
    public static void main(String[] x) {
        hapticGate();
        eq("connect", HallProtocol.connect(), "T041AABBW");
        eq("disconnect", HallProtocol.disconnect(), "T002W");
        eq("heartbeat", HallProtocol.heartbeat(), "T00CW");
        eq("speed6", HallProtocol.speed(new float[6], null), "T1E4" + "00000".repeat(6) + "W");
        eq("speed4", HallProtocol.speed(new float[4], null), "T144" + "00000".repeat(4) + "W");
        eq("fwd", HallProtocol.speedField(1f, false), "07FFF");
        eq("rev", HallProtocol.speedField(-1f, false), "0FFFF");
        eq("rev half", HallProtocol.speedField(-0.5f, false), "0BFFF");
        eq("fwd half", HallProtocol.speedField(0.5f, false), "03FFF");
        eq("ports01", HallProtocol.portsForName("YX-01"), 4);
        eq("ports02", HallProtocol.portsForName("YX-02"), 6);
        eq("ports05", HallProtocol.portsForName("YX-05"), 4);
        eq("ports06", HallProtocol.portsForName("YX-06"), 6);
        eq("portsX", HallProtocol.portsForName("MK"), 0);
        HubSpec s = HubSpec.parse("0,H6=AA:BB:CC:DD:EE:FF,12");
        eq("spec ok", s != null, true);
        if (s != null) {
            eq("spec n", s.hubs.size(), 3);
            eq("spec hall", s.hallCount(), 1);
            eq("spec adv", s.advMods().length, 2);
            eq("spec ports", s.hubs.get(1).ports, 6);
        }
        HubSpec o = HubSpec.parse("20,21,10");
        eq("spec on/off ok", o != null, true);
        if (o != null) {
            eq("spec on/off ports", o.hubs.get(0).ports, 4);
            eq("spec on/off adv", o.advMods().length, 3);
        }
        eq("spec on/off out of range", HubSpec.parse("23"), null);
        HubSpec t5 = HubSpec.parse("30,0,20");
        eq("spec 5.0 tank with 6.0 and on/off", t5 != null ? t5.hubs.size() : -1, 3);
        if (t5 != null) eq("spec 5.0 ports", t5.hubs.get(0).ports, 5);
        eq("spec 5.0 with a 4.0 hub refused", HubSpec.parse("30,10"), null);
        eq("spec two 5.0 refused", HubSpec.parse("30,30"), null);
        eq("spec 5.0 module 2 does not exist", HubSpec.parse("31"), null);
        eq("spec between ranges", HubSpec.parse("15"), null);
        eq("dup", HubSpec.parse("0,0"), null);
        // build 262: three hubs again (build 260/261 took six)
        HubSpec three = HubSpec.parse("0,1,10");
        eq("three mixed hubs ok", three != null ? three.hubs.size() : -1, 3);
        eq("three hubs with an H6.0", HubSpec.parse("0,1,H6=AA:BB:CC:DD:EE:FF") != null, true);
        eq("four hubs refused", HubSpec.parse("0,1,2,10"), null);
        eq("six hubs refused", HubSpec.parse("0,1,2,10,11,12"), null);
        eq("bad", HubSpec.parse("H4=zz"), null);
        eq("null", HubSpec.parse(null), null);
        // build 268: zero / read position, and long-range servo (1000 turns of an XL motor) still fit 8 hex digits
        eq("zero port C", HallProtocol.setZero(2), "T02804W");
        eq("read position port B", HallProtocol.readPosition(1), "T02A02W");
        long[] pp = HallProtocol.parsePosition("0+232AAF80");
        eq("position +", pp != null ? pp[1] : -1, 590000000L);
        long[] pn = HallProtocol.parsePosition("1-00000064");
        eq("position -", pn != null ? pn[0] + ":" + pn[1] : "", "1:-100");
        eq("position short", HallProtocol.parsePosition("0+12"), null);
        int xl1000 = (int) Math.round(1000 * 360.0 * (590000 / 360.0));
        eq("1000 turns XL raw", xl1000, 590000000);
        eq("1000 turns XL end points", HallProtocol.endPoints(0, xl1000, -xl1000), "T149" + "01+232AAF80-232AAF80" + "W");
        // build 271: the servo centre can sit off the middle; 0 goes to the centre, -1 / +1 to the ends
        eq("servo 0 goes to the centre", HallProtocol.servoTarget(-100, 300, 50, 0f), 50);
        eq("servo -1 goes to lo", HallProtocol.servoTarget(-100, 300, 50, -1f), -100);
        eq("servo +1 goes to hi", HallProtocol.servoTarget(-100, 300, 50, 1f), 300);
        eq("servo -0.5 is half way to lo", HallProtocol.servoTarget(-100, 300, 50, -0.5f), -25);
        eq("servo +0.5 is half way to hi", HallProtocol.servoTarget(-100, 300, 50, 0.5f), 175);
        eq("servo middle centre is the old straight line", HallProtocol.servoTarget(-90, 90, 0, 0.5f), 45);
        eq("servo value past 1 is held at the end", HallProtocol.servoTarget(-90, 90, 0, 2f), 90);
        eq("servo centre outside the ends is brought in", HallProtocol.servoTarget(-90, 90, 500, 0f), 90);
        eq("1000 turns XL angle +", HallProtocol.angleField(xl1000, HallProtocol.servoSpeed(50)), "C000232AAF80");
        eq("1000 turns XL angle -", HallProtocol.angleField(-xl1000, HallProtocol.servoSpeed(50)), "4000232AAF80");
        eq("1000 turns XL fits int", (long) xl1000 <= Integer.MAX_VALUE, true);
        int m1000 = (int) Math.round(1000 * 360.0 * (395000 / 360.0));
        eq("1000 turns M end points", HallProtocol.endPoints(1, m1000, 0), "T149" + "02+178B38C0+00000000" + "W");
        // build 271: position answers go to the port that was asked, never to a neighbour
        HallPosAsk q = new HallPosAsk(4);
        eq("ask first port", q.want(0, 0), 0);
        eq("second waits while one is open", q.want(1, 10), -1);
        eq("answer as index 0", q.answer(0), 0);
        eq("hub uses index", q.style(), HallPosAsk.STYLE_INDEX);
        eq("then port B is asked", q.next(20), 1);
        eq("bit-style 2 not taken once index is known", q.answer(2), -1);
        eq("index 1 taken", q.answer(1), 1);
        q.want(2, 30);
        eq("late answer for B ignored while C is open", q.answer(1), -1);
        eq("C answered", q.answer(2), 2);
        HallPosAsk b = new HallPosAsk(4);
        b.want(2, 0);
        eq("bit 4 is port C", b.answer(4), 2);
        eq("hub uses bits", b.style(), HallPosAsk.STYLE_BIT);
        b.want(3, 0);
        eq("index 3 not taken once bits are known", b.answer(3), -1);
        eq("no new question before the timeout", b.next(500), -1);
        b.want(0, 600);
        eq("after the timeout the next port is asked", b.next(1200), 0);
        eq("bit 1 is port A", b.answer(1), 0);
        eq("timed-out port is not asked again by itself", b.next(1300), -1);
        HallPosAsk t = new HallPosAsk(4);
        t.want(0, 0); t.want(1, 0);
        eq("two boxes take turns: A answered", t.answer(1), 0);
        eq("then B", t.next(50), 1);
        t.want(0, 60);
        eq("B answered (1 teaches nothing)", t.answer(1), 1);
        eq("style still unknown", t.style(), HallPosAsk.STYLE_UNKNOWN);
        eq("then A again", t.next(70), 0);
        eq("out of range port ignored", t.want(7, 80), -1);
        eq("nothing open, answer ignored", new HallPosAsk(4).answer(0), -1);

        System.out.println(fails == 0 ? "HubTest ALL PASS" : "HubTest FAILURES " + fails);
        if (fails > 0) System.exit(1);
    }

    /** Build 274: one vibration per touch. */
    static void hapticGate() {
        HapticGate g = new HapticGate();
        eq("gate first tap plays", g.allow("tap", 1000), true);
        eq("gate click 'tap' 90 ms later dropped", g.allow("tap", 1090), false);
        eq("gate button 'ok' 150 ms later dropped", g.allow("ok", 1150), false);
        eq("gate switch 'tick' 200 ms later dropped", g.allow("tick", 1200), false);
        eq("gate 'slide' 300 ms later dropped", g.allow("slide", 1300), false);
        eq("gate next touch 400 ms after the first plays", g.allow("tap", 1400), true);
        eq("gate success right after a tap plays", g.allow("success", 1450), true);
        eq("gate warn after success plays", g.allow("warn", 1460), true);
        eq("gate estop always plays", g.allow("estop", 1470), true);
        eq("gate tap during estop dropped", g.allow("tap", 1600), false);
        HapticGate d = new HapticGate();
        eq("gate dial step plays", d.allow("dial", 5000), true);
        eq("gate dial step 30 ms later dropped", d.allow("dial", 5030), false);
        eq("gate dial step 70 ms later plays", d.allow("dial", 5070), true);
        eq("gate tick 140 ms later plays", d.allow("tick", 5140), true);
        eq("gate hold after a long press plays", d.allow("hold", 5800), true);
        // build 276: every ordinary kind has the same pattern, whatever page asks for it
        String one = java.util.Arrays.toString(HapticGate.pattern("tap"));
        for (String k : new String[]{"ok", "tick", "dial", "drag", "drop", "limit", "hold", "slide", "release", "idle", "x"})
            eq("press pattern same for " + k, java.util.Arrays.toString(HapticGate.pattern(k)), one);
        eq("press pattern is one pulse", HapticGate.pattern("tap").length, 2);
        eq("warn keeps three pulses", HapticGate.pattern("warn").length, 6);
        eq("estop keeps its own", java.util.Arrays.toString(HapticGate.pattern("estop")), "[0, 90, 70, 90]");
    }
}
