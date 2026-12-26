package com.azimsupandi.mk6console;

/**
 * Build 273: LEGO Wireless Protocol 3 messages (LEGO hubs) against the byte layout in LEGO's LWP3 documentation
 * and node-poweredup (MIT), and the hub list text for LEGO hubs.
 */
public final class LegoTest {
    static int fails = 0;

    static void eq(String name, Object got, Object want) {
        boolean ok = String.valueOf(got).equals(String.valueOf(want));
        System.out.println((ok ? "PASS " : "FAIL ") + name + (ok ? "" : ": got " + got + ", want " + want));
        if (!ok) fails++;
    }

    static byte[] b(int... v) {
        byte[] o = new byte[v.length];
        for (int i = 0; i < v.length; i++) o[i] = (byte) v[i];
        return o;
    }

    public static void main(String[] args) {
        // output commands: [len, 0, 0x81, port, 0x11, sub command, ...]
        eq("power +50 port A", LegoProtocol.hex(LegoProtocol.power(0, 50)), "08 00 81 00 11 51 00 32");
        eq("power -100 port D", LegoProtocol.hex(LegoProtocol.power(3, -100)), "08 00 81 03 11 51 00 9C");
        eq("power clamps", LegoProtocol.hex(LegoProtocol.power(1, 300)), "08 00 81 01 11 51 00 64");
        eq("brake", LegoProtocol.hex(LegoProtocol.power(1, LegoProtocol.BRAKE)), "08 00 81 01 11 51 00 7F");
        eq("goto -90 at 50%", LegoProtocol.hex(LegoProtocol.gotoAngle(2, -90, 50)), "0E 00 81 02 11 0D A6 FF FF FF 32 64 7F 00");
        eq("goto 360", LegoProtocol.hex(LegoProtocol.gotoAngle(0, 360, 100)), "0E 00 81 00 11 0D 68 01 00 00 64 64 7F 00");
        eq("zero here", LegoProtocol.hex(LegoProtocol.presetZero(1)), "0B 00 81 01 11 51 02 00 00 00 00");
        eq("position reports", LegoProtocol.hex(LegoProtocol.inputFormat(0, 2, 2, true)), "0A 00 41 00 02 02 00 00 00 01");
        eq("hub LED blue", LegoProtocol.hex(LegoProtocol.ledColour(50, 3)), "08 00 81 32 11 51 00 03");
        eq("battery updates", LegoProtocol.hex(LegoProtocol.batteryUpdates()), "05 00 01 06 02");
        eq("disconnect", LegoProtocol.hex(LegoProtocol.disconnect()), "04 00 02 02");
        eq("power of 1", LegoProtocol.powerOf(1f), 100);
        eq("power of -0.5", LegoProtocol.powerOf(-0.5f), -50);

        // Hub Attached I/O: an L motor (46 = 0x2E) on port B
        LegoProtocol.In at = LegoProtocol.parse(b(0x0F, 0x00, 0x04, 0x01, 0x01, 0x2E, 0x00, 0, 0, 0, 0x10, 0, 0, 0, 0x10));
        eq("attached port", at.port, 1);
        eq("attached event", at.event, 1);
        eq("attached type", at.value, 46);
        eq("L motor is tacho", LegoProtocol.isTacho(at.value), true);
        LegoProtocol.In det = LegoProtocol.parse(b(0x05, 0x00, 0x04, 0x02, 0x00));
        eq("detached", det.event + "/" + det.value, "0/0");
        // position report: port A at -720 degrees
        LegoProtocol.In pv = LegoProtocol.parse(b(0x08, 0x00, 0x45, 0x00, 0x30, 0xFD, 0xFF, 0xFF));
        eq("position", pv.value, -720);
        LegoProtocol.In bat = LegoProtocol.parse(b(0x06, 0x00, 0x01, 0x06, 0x06, 0x57));
        eq("battery", bat.value, 87);
        eq("feedback ignored", LegoProtocol.parse(b(0x05, 0x00, 0x82, 0x00, 0x0A)) == null, true);

        // advert kinds and ports
        eq("technic kind", LegoProtocol.hubKindFromAdvert(b(0x00, 0x80, 0x06, 0x00, 0x41, 0x00)), 0x80);
        eq("technic ports", LegoProtocol.portsOf(0x80), 4);
        eq("city ports", LegoProtocol.portsOf(0x41), 2);
        eq("move ports", LegoProtocol.portsOf(0x40), 4);
        eq("small technic ports", LegoProtocol.portsOf(0x83), 2);
        eq("remote not a hub", LegoProtocol.portsOf(0x42), 0);
        eq("hub LED red, for a program", LegoProtocol.hex(LegoProtocol.ledColour(50, 9)), "08 00 81 32 11 51 00 09");
        eq("hub LED not tacho", LegoProtocol.isTacho(23), false);
        eq("XL tacho", LegoProtocol.isTacho(47), true);
        eq("M 88008 tacho", LegoProtocol.isTacho(38), true);

        // app end stops: {high, low} in degrees
        int[] ends = {90, -90};
        eq("inside", LegoProtocol.limit(60, 10, ends), 60);
        eq("at high going up", LegoProtocol.limit(60, 95, ends), LegoProtocol.BRAKE);
        eq("at high going down", LegoProtocol.limit(-60, 95, ends), -60);
        eq("at low going down", LegoProtocol.limit(-60, -90, ends), LegoProtocol.BRAKE);
        eq("no position yet", LegoProtocol.limit(60, null, ends), 60);
        eq("slot colours", LegoProtocol.colourForSlot(0) + "," + LegoProtocol.colourForSlot(1) + "," + LegoProtocol.colourForSlot(2), "3,6,7");

        // build 280: hub properties, constant speed, name, tilt, speed
        eq("button updates", LegoProtocol.hex(LegoProtocol.propertyUpdates(LegoProtocol.PROP_BUTTON)), "05 00 01 02 02");
        eq("rssi updates", LegoProtocol.hex(LegoProtocol.propertyUpdates(LegoProtocol.PROP_RSSI)), "05 00 01 05 02");
        LegoProtocol.In btn = LegoProtocol.parse(b(0x06, 0x00, 0x01, 0x02, 0x06, 0x01));
        eq("button pressed", btn.event + "/" + btn.value, "2/1");
        LegoProtocol.In rs = LegoProtocol.parse(b(0x06, 0x00, 0x01, 0x05, 0x06, 0xC4));
        eq("rssi -60", rs.event + "/" + rs.value, "5/-60");
        eq("battery is property 6", bat.event, 6);
        eq("other property ignored", LegoProtocol.parse(b(0x06, 0x00, 0x01, 0x03, 0x06, 0x01)) == null, true);
        eq("speed +50 port B", LegoProtocol.hex(LegoProtocol.speed(1, 50, 100)), "09 00 81 01 11 07 32 64 00");
        eq("speed -100 clamps", LegoProtocol.hex(LegoProtocol.speed(0, -300, 100)), "09 00 81 00 11 07 9C 64 00");
        eq("rename Kren", LegoProtocol.hex(LegoProtocol.rename("Kren")), "09 00 01 01 01 4B 72 65 6E");
        eq("name cleaned", LegoProtocol.cleanName("  Trak  Besar!!*  "), "Trak  Besar");
        eq("name 14 max", LegoProtocol.cleanName("ABCDEFGHIJKLMNOPQRS"), "ABCDEFGHIJKLMN");
        eq("empty name refused", LegoProtocol.rename("!!") == null, true);
        // tilt sensor on port 0x63: z=5, y=-20, x=30 degrees
        LegoProtocol.In tv = LegoProtocol.parse(b(0x0A, 0x00, 0x45, 0x63, 0x05, 0x00, 0xEC, 0xFF, 0x1E, 0x00));
        int[] t = LegoProtocol.tiltOf(tv.raw);
        eq("tilt x/y", t[0] + "/" + t[1], "30/-20");
        eq("tilt needs 6 bytes", LegoProtocol.tiltOf(b(1, 2, 3)) == null, true);
        eq("position raw kept", pv.raw.length, 4);
        eq("deg per sec", LegoProtocol.degPerSec(0, 180, 500), 360);
        eq("deg per sec back", LegoProtocol.degPerSec(90, 0, 250), -360);
        eq("deg per sec no time", LegoProtocol.degPerSec(0, 90, 0), 0);
        // LEGO remote 88010: one-byte button reports on port 0 (left) and 1 (right)
        LegoProtocol.In rk = LegoProtocol.parse(b(0x05, 0x00, 0x45, 0x01, 0xFF));
        eq("remote report parsed", rk != null && rk.port == 1 && rk.raw.length == 1, true);
        eq("remote down", LegoProtocol.remoteKey(rk.raw), "kdown");
        eq("remote up", LegoProtocol.remoteKey(b(0x01)), "kup");
        eq("remote stop", LegoProtocol.remoteKey(b(0x7F)), "kstop");
        eq("remote released", LegoProtocol.remoteKey(b(0x00)), "krel");
        eq("remote other", LegoProtocol.remoteKey(b(0x33)), null);
        eq("port value too short", LegoProtocol.parse(b(0x04, 0x00, 0x45, 0x01)), null);
        // build 287: Move Hub tilt sensor (two signed bytes, side negated) and the colour & distance sensor 88007
        eq("move tilt", java.util.Arrays.toString(LegoProtocol.moveTiltOf(b(0x05, 0xF6))), "[-5, -10]");
        eq("move tilt short", LegoProtocol.moveTiltOf(b(0x05)) == null, true);
        LegoProtocol.In cd = LegoProtocol.parse(b(0x08, 0x00, 0x45, 0x02, 0x09, 0x03, 0x00, 0x02));
        eq("sensor report parsed", cd != null && cd.port == 2 && cd.raw.length == 4, true);
        eq("red at 3 plus a half", java.util.Arrays.toString(LegoProtocol.sensorOf(37, cd.raw)), "[9, 68]");
        eq("no colour, touching", java.util.Arrays.toString(LegoProtocol.sensorOf(37, b(0xFF, 0x00, 0x00, 0x00))), "[-1, 0]");
        eq("far", java.util.Arrays.toString(LegoProtocol.sensorOf(37, b(0xFF, 0x0A, 0x00, 0x00))), "[-1, 234]");
        eq("technic colour", java.util.Arrays.toString(LegoProtocol.sensorOf(61, b(0x06))), "[6, -1]");
        eq("technic colour none", java.util.Arrays.toString(LegoProtocol.sensorOf(61, b(0xFF))), "[-1, -1]");
        eq("technic distance", java.util.Arrays.toString(LegoProtocol.sensorOf(62, b(0x2C, 0x01))), "[-1, 300]");
        eq("is sensor", LegoProtocol.isSensor(37) && LegoProtocol.isSensor(62) && !LegoProtocol.isSensor(39), true);
        eq("sensor mode", LegoProtocol.sensorMode(37) + " " + LegoProtocol.sensorMode(61), "8 0");
        // build 347: a sensor that stopped answering, told from one whose reading stays the same
        eq("ask a port's value", LegoProtocol.hex(LegoProtocol.askValue(3)), "05 00 21 03 00");
        LegoProtocol.SensorLife sl = new LegoProtocol.SensorLife();
        eq("no reading yet: ask", sl.ask(1000) + " " + sl.ask(1300) + " " + sl.age(1300), "true false -1");
        sl.reading(1400);
        long t0 = 1400;
        for (int k = 0; k < 5; k++) {
            eq("same reading: not asked while fresh, age unknown yet " + k, sl.ask(t0 + 600) + " " + sl.age(t0 + 600), "false -1");
            eq("quiet: asked " + k, sl.ask(t0 + 700), true);
            t0 += 750;
            sl.reading(t0);
        }
        eq("the hub answers: the age counts", sl.age(t0 + 100), 100L);
        eq("asked again when quiet", sl.ask(t0 + 700) + " " + sl.ask(t0 + 1400) + " " + sl.ask(t0 + 2100), "true true true");
        eq("no answer: the reading gets old", sl.age(t0 + 2600), 2600L);
        sl.reading(t0 + 2700);
        eq("it answers again: fresh", sl.age(t0 + 2710), 10L);
        sl.reset();
        eq("unplugged: nothing known", sl.age(t0 + 9000), -1L);
        LegoProtocol.SensorLife mute = new LegoProtocol.SensorLife();
        mute.reading(100);
        for (long k = 800; k < 9000; k += 700) mute.ask(k);
        eq("a hub that never answers questions is not called silent", mute.age(9000), -1L);
        for (int k = 0; k < 3; k++) mute.refuse();
        eq("a hub that refuses is not asked again", mute.ask(20000), false);
        eq("move motor counts turns", LegoProtocol.isTacho(39), true);

        // build 292: hub warnings, hub ramp, end states, the motor's own zero, readings, heading and drive straight
        eq("alert updates", LegoProtocol.hex(LegoProtocol.alertUpdates(LegoProtocol.ALERT_LOW_VOLTAGE)), "05 00 03 01 01");
        LegoProtocol.In al = LegoProtocol.parse(b(0x06, 0x00, 0x03, 0x01, 0x04, 0xFF));
        eq("low voltage alert", al != null && al.type == LegoProtocol.HUB_ALERT && al.event == 1 && al.value == 1, true);
        LegoProtocol.In ok = LegoProtocol.parse(b(0x06, 0x00, 0x03, 0x02, 0x04, 0x00));
        eq("high current fine", ok != null && ok.event == 2 && ok.value == 0, true);
        eq("alert not an update", LegoProtocol.parse(b(0x05, 0x00, 0x03, 0x01, 0x01)), null);
        eq("acc time", LegoProtocol.hex(LegoProtocol.accTime(1, 600)), "09 00 81 01 11 05 58 02 00");
        eq("dec time", LegoProtocol.hex(LegoProtocol.decTime(0, 400)), "09 00 81 00 11 06 90 01 00");
        eq("ramp capped", LegoProtocol.hex(LegoProtocol.accTime(0, 9000)), "09 00 81 00 11 05 B8 0B 00");
        eq("profile flags", LegoProtocol.profileOf(600, 0) + " " + LegoProtocol.profileOf(0, 400) + " " + LegoProtocol.profileOf(1, 1) + " " + LegoProtocol.profileOf(0, 0), "1 2 3 0");
        eq("speed with ramp", LegoProtocol.hex(LegoProtocol.speed(0, -50, 100, 3)), "09 00 81 00 11 07 CE 64 03");
        eq("speed as before", LegoProtocol.hex(LegoProtocol.speed(0, 50, 100)), LegoProtocol.hex(LegoProtocol.speed(0, 50, 100, 0)));
        eq("hold at", LegoProtocol.hex(LegoProtocol.holdAt(2, -90)), "0E 00 81 02 11 0D A6 FF FF FF 1E 64 7E 00");
        eq("preset at", LegoProtocol.hex(LegoProtocol.presetAt(1, 37)), "0B 00 81 01 11 51 02 25 00 00 00");
        eq("absolute motors", LegoProtocol.hasAbsolute(46) && LegoProtocol.hasAbsolute(47) && !LegoProtocol.hasAbsolute(38) && !LegoProtocol.hasAbsolute(39), true);
        eq("abs angle", LegoProtocol.absOf(b(0xA6, 0xFF)), -90);
        eq("abs 180", LegoProtocol.absOf(b(0xB4, 0x00)), -180);
        eq("voltage technic", LegoProtocol.voltageMv(true, b(0x8A, 0x0D)), 8138);
        eq("voltage city", LegoProtocol.voltageMv(false, b(0x2D, 0x0C)), 7698);
        eq("current technic", LegoProtocol.currentMa(true, b(0x48, 0x03)), 856);
        eq("temperature", LegoProtocol.tempTenths(b(0x36, 0x01)), 310);
        eq("heading", LegoProtocol.headingOf(b(0x03, 0x00, 0, 0, 0, 0)), -3);
        eq("angle diff wraps", LegoProtocol.angleDiff(170, -175) + " " + LegoProtocol.angleDiff(-175, 170) + " " + LegoProtocol.angleDiff(10, 3), "-15 15 7");
        eq("same way", LegoProtocol.sameWay(0.8f, 0.75f) && LegoProtocol.sameWay(-0.5f, -0.5f), true);
        eq("not same way", LegoProtocol.sameWay(0.8f, -0.8f) || LegoProtocol.sameWay(0.8f, 0.3f) || LegoProtocol.sameWay(0f, 0.5f), false);
        float[] st = LegoProtocol.straight(0.5f, 0.5f, 3, 2);
        eq("turned right: right track faster", st[1] > 0.5f && st[0] < 0.5f, true);
        float[] sb = LegoProtocol.straight(-0.5f, -0.5f, 3, 2);
        eq("backward too: right runs more forward", sb[1] > -0.5f && sb[0] < -0.5f, true);
        eq("strong is stronger", LegoProtocol.straight(1f, 1f, 5, 3)[1] - 1f <= 0f && LegoProtocol.straight(0.5f, 0.5f, 5, 3)[1] > LegoProtocol.straight(0.5f, 0.5f, 5, 1)[1], true);
        eq("correction capped", LegoProtocol.straight(0.5f, 0.5f, 90, 3)[1], 0.65f);
        eq("device names", LegoProtocol.deviceName(20) + "/" + LegoProtocol.deviceName(60), "voltage/hub temperature");

        // build 350: turn by degrees
        LegoProtocol.Turn tu = new LegoProtocol.Turn();
        eq("no turn: as usual", tu.step(50, 10, null, 0), 0);
        tu.arm(90, true);
        eq("an old push never starts it", tu.step(50, 10, null, 0) + " " + tu.step(-50, 10, null, 50) + " " + tu.state(), "1 1 1");
        eq("0 makes it ready", tu.step(0, 10, null, 100) + " " + tu.state(), "1 2");
        eq("a push starts it", tu.step(-40, 10, null, 200) + " " + tu.state() + " " + tu.target(), "2 3 -80");
        eq("sent again: the same place", tu.step(-60, -30, null, 300) + " " + tu.target(), "2 -80");
        tu.look(-79, 390, 400);
        eq("still moving: not there yet", tu.state(), 3);
        tu.look(-79, 390, 500);
        eq("there when it stands still", tu.state(), 4);
        eq("held until 0", tu.step(-40, -80, null, 600) + " " + tu.step(0, -80, null, 700) + " " + tu.state(), "2 0 0");
        tu.arm(90, true); tu.step(0, 0, null, 0); tu.step(40, 0, null, 10);
        eq("0 in the middle stops it", tu.step(0, 30, null, 60) + " " + tu.state(), "0 0");
        eq("and it does not start again", tu.step(40, 30, null, 90), 0);
        tu.arm(90, true); tu.step(0, 0, null, 0); tu.step(40, 0, null, 10);
        tu.look(83, 300, 500); int early = tu.state(); tu.look(83, 300, 710);
        eq("a loaded motor may stop a little short", early + " " + tu.state(), "3 4");
        tu.arm(90, true); tu.step(0, 0, null, 0); tu.step(40, 0, null, 10); tu.look(60, 300, 9000);
        eq("far from the place is not there", tu.state(), 3);
        tu.arm(360, true); tu.step(0, 0, new int[]{100, -50}, 0); tu.step(40, 0, new int[]{100, -50}, 10);
        eq("the app's end stops hold", tu.target(), 100);
        tu.arm(360, true); tu.step(0, 0, new int[]{100, -50}, 0); tu.step(-40, 0, new int[]{100, -50}, 10);
        eq("the other end too", tu.target(), -50);
        tu.arm(90, false);
        eq("cannot: stays at 0", tu.step(40, null, null, 0) + " " + tu.state(), "1 5");
        tu.arm(0, true);
        eq("0 degrees forgets it", tu.step(40, 0, null, 0) + " " + tu.state(), "0 0");
        eq("turn message", LegoProtocol.hex(LegoProtocol.gotoAngle(0, -80, 40)), "0E 00 81 00 11 0D B0 FF FF FF 28 64 7F 00");

        // hub list text
        HubSpec s = HubSpec.parse("L4=90:84:2b:00:00:01,L2=90:84:2B:00:00:02,0");
        eq("lego spec parses", s != null, true);
        eq("lego 4 ports", s.hubs.get(0).ports + " " + s.hubs.get(0).isLego() + " " + s.hubs.get(0).isHall(), "4 true true");
        eq("lego 2 ports", s.hubs.get(1).ports + " " + s.hubs.get(1).addr, "2 90:84:2B:00:00:02");
        eq("6.0 not lego", s.hubs.get(2).isLego(), false);
        eq("advert mods skip lego", s.advMods().length, 1);
        eq("same address twice", HubSpec.parse("L4=90:84:2B:00:00:01,H4=90:84:2B:00:00:01") == null, true);
        eq("H4 not lego", HubSpec.parse("H4=90:84:2B:00:00:01").hubs.get(0).isLego(), false);
        eq("bad L3", HubSpec.parse("L3=90:84:2B:00:00:01") == null, true);

        System.out.println(fails == 0 ? "All LEGO checks passed" : fails + " LEGO checks FAILED");
        if (fails > 0) System.exit(1);
    }
}
