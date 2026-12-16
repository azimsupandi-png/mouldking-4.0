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
