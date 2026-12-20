package com.azimsupandi.mk6console;

/**
 * Build 309: Xiaomi Mi Robot Builder messages against the bytes in the open protocol notes (GitMarkLab/mibot-control,
 * MIT; Yurii77777/dzyga's captures of a real robot), the two drive readings, the blocked groups and the hub list text.
 */
public final class MiTest {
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
        eq("hello", MiProtocol.hex(MiProtocol.hello()), "57 01 02 aa");
        // stop as dzyga builds it: 55 02 02 00 80 00 80 00 ... XOR aa
        byte[] st = MiProtocol.stop();
        eq("stop length", st.length, 20);
        eq("stop", MiProtocol.hex(st), "55 02 02 00 80 00 80 00 00 00 00 00 00 00 00 00 00 00 55 aa");
        eq("stop valid", MiProtocol.valid(st), true);
        // dzyga: "drive 144 128" = forward about 15 cm
        eq("drive 144/128", MiProtocol.hex(MiProtocol.drive(144, 128)), "55 02 02 00 90 00 80 00 00 00 00 00 00 00 00 00 00 00 45 aa");
        eq("drive clamps", MiProtocol.hex(MiProtocol.drive(400, -5)).substring(12, 23), "ff 00 00 00");
        eq("connect", MiProtocol.hex(MiProtocol.connect()).substring(0, 11), "55 01 01 00");
        eq("volume 15", MiProtocol.hex(MiProtocol.volume(40)).substring(0, 14), "55 02 03 00 0f");
        // never built: group 5 (motors start by themselves) and group 6 (balance calibration)
        eq("group 5 blocked", MiProtocol.frame(0x05, 0x01, 0x00), null);
        eq("group 6 blocked", MiProtocol.frame(0x06, 0x00, 0x00, 1, 0), null);
        eq("group 2 allowed", MiProtocol.frame(0x02, 0x02, 0x00) != null, true);
        // a bad checksum is not a message
        byte[] bad = MiProtocol.stop().clone();
        bad[18] ^= 1;
        eq("bad checksum", MiProtocol.valid(bad), false);

        // drive readings: throttle + turn (A = left wheel, B = right wheel)
        eq("tt stop", join(MiProtocol.driveBytes(0, 0, MiProtocol.READ_THROTTLE_TURN)), "128,128");
        eq("tt forward", join(MiProtocol.driveBytes(1, 1, MiProtocol.READ_THROTTLE_TURN)), "255,128");
        eq("tt back", join(MiProtocol.driveBytes(-1, -1, MiProtocol.READ_THROTTLE_TURN)), "1,128");
        // dzyga: Y 160 turns left; turning left = right wheel faster
        eq("tt spin left", join(MiProtocol.driveBytes(-1, 1, MiProtocol.READ_THROTTLE_TURN)), "128,255");
        eq("tt spin right", join(MiProtocol.driveBytes(1, -1, MiProtocol.READ_THROTTLE_TURN)), "128,1");
        eq("tt half", join(MiProtocol.driveBytes(0.5, 0, MiProtocol.READ_THROTTLE_TURN)), "160,96");
        // left + right wheel
        eq("lr forward", join(MiProtocol.driveBytes(1, 1, MiProtocol.READ_LEFT_RIGHT)), "255,255");
        eq("lr left only", join(MiProtocol.driveBytes(0.5, 0, MiProtocol.READ_LEFT_RIGHT)), "192,128");
        eq("lr clamps", join(MiProtocol.driveBytes(3, -3, MiProtocol.READ_LEFT_RIGHT)), "255,1");

        // from the robot: battery (55 02 06 00 c8 00 00 00 2d 46 = 11590 mV), charger notice, heartbeat
        byte[] bat = MiProtocol.frame(0x02, 0x06, 0x00, 0xC8, 0, 0, 0, 0x2D, 0x46);
        eq("battery mV", MiProtocol.batteryMv(bat), 11590);
        eq("battery %", MiProtocol.batteryPercent(11590), 52);
        eq("battery full", MiProtocol.batteryPercent(12800), 100);
        eq("battery none", MiProtocol.batteryPercent(-1), -1);
        eq("not battery", MiProtocol.batteryMv(MiProtocol.stop()), -1);
        byte[] chg = new byte[20];
        chg[0] = 0x55; chg[1] = 0x01; chg[2] = 0x05; chg[3] = 0x01; chg[4] = 0x06;
        int x = 0;
        for (int i = 0; i < 18; i++) x ^= chg[i] & 0xFF;
        chg[18] = (byte) x; chg[19] = (byte) 0xAA;
        eq("charger notice", MiProtocol.chargerNotice(chg), 1);
        eq("not a notice", MiProtocol.chargerNotice(bat), -1);
        eq("heartbeat", MiProtocol.heartbeat(MiProtocol.frame(0x01, 0x02, 0x00)), true);
        eq("not heartbeat", MiProtocol.heartbeat(bat), false);

        // the hub list: X2=address is a Mi robot with ports A and B
        HubSpec s = HubSpec.parse("X2=aa:bb:cc:dd:ee:01");
        eq("mi parses", s != null, true);
        eq("mi is hall", s.hubs.get(0).isHall(), true);
        eq("mi flag", s.hubs.get(0).isMi(), true);
        eq("mi not lego", s.hubs.get(0).isLego(), false);
        eq("mi ports", s.hubs.get(0).ports, 2);
        eq("mi with MK 6.0", HubSpec.parse("0,X2=AA:BB:CC:DD:EE:01") != null, true);
        eq("mi same address twice", HubSpec.parse("X2=AA:BB:CC:DD:EE:01,X2=AA:BB:CC:DD:EE:01"), null);
        eq("mi bad address", HubSpec.parse("X2=nope"), null);
        eq("lego unchanged", HubSpec.parse("L4=AA:BB:CC:DD:EE:02").hubs.get(0).isMi(), false);

        if (fails > 0) {
            System.out.println(fails + " FAILED");
            System.exit(1);
        }
        System.out.println("All Mi robot tests passed");
    }

    static String join(int[] a) {
        return a[0] + "," + a[1];
    }
}
