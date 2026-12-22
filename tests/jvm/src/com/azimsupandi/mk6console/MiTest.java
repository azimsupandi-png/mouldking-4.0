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

        // build 310: single-motor mode and turning one motor by an angle (dzyga: "motor 1 50 360" = 55 02 02 04 01 32 01 68)
        eq("mode 1", MiProtocol.hex(MiProtocol.mode(1)).substring(0, 14), "55 02 05 01 01");
        eq("mode 0", MiProtocol.hex(MiProtocol.mode(0)).substring(0, 14), "55 02 05 01 00");
        eq("mode is not blocked", MiProtocol.mode(1) != null && MiProtocol.valid(MiProtocol.mode(1)), true);
        eq("rotate motor 1 50 360", MiProtocol.hex(MiProtocol.rotate(1, 50, 360)).substring(0, 23), "55 02 02 04 01 32 01 68");
        eq("rotate motor 3 back 90", MiProtocol.hex(MiProtocol.rotate(3, -60, 90)).substring(0, 23), "55 02 02 04 03 c4 00 5a");
        eq("rotate motor 4 clamps", MiProtocol.hex(MiProtocol.rotate(4, 300, 2000)).substring(0, 23), "55 02 02 04 04 64 02 d0");
        eq("rotate valid", MiProtocol.valid(MiProtocol.rotate(2, 60, 90)), true);
        eq("stop all", MiProtocol.hex(MiProtocol.stopAll()).substring(0, 23), "55 02 02 00 80 80 80 00");
        eq("motor done 3", MiProtocol.motorDone(MiProtocol.frame(0x02, 0x02, 0x05, 3)), 3);
        eq("not motor done", MiProtocol.motorDone(MiProtocol.stop()), -1);

        // build 311: replies that come in pieces (Azim's hub: 7 bytes, then 13) are joined back into whole messages
        byte[] beat = MiProtocol.frame(0x01, 0x02, 0x00);
        MiProtocol.Joiner j = new MiProtocol.Joiner();
        eq("piece 1 waits", j.add(java.util.Arrays.copyOfRange(beat, 0, 7)).size(), 0);
        java.util.List<byte[]> got = j.add(java.util.Arrays.copyOfRange(beat, 7, 20));
        eq("piece 2 makes a heartbeat", got.size() == 1 && MiProtocol.heartbeat(got.get(0)), true);
        byte[] two = new byte[43];
        two[0] = 0x00; two[1] = 0x01; two[2] = 0x02;
        System.arraycopy(bat, 0, two, 3, 20);
        System.arraycopy(beat, 0, two, 23, 20);
        got = j.add(two);
        eq("junk dropped, two messages", got.size() == 2 && MiProtocol.batteryMv(got.get(0)) == 11590 && MiProtocol.heartbeat(got.get(1)), true);
        eq("nothing left", j.waiting(), 0);
        // the message Azim's hub sent again and again (55 01 04 00 08 ca ... 92 aa) is a whole, valid message
        byte[] az = MiProtocol.frame(0x01, 0x04, 0x00, 0x08, 0xCA);
        eq("Azim's 01 04 message", MiProtocol.hex(az).endsWith("92 aa"), true);
        got = j.add(az);
        eq("01 04 joined", got.size(), 1);

        // build 312: speed byte as GitMarkLab's web tool sends it (101 - speed), and messages typed as hex
        eq("speed 50", MiProtocol.rotateSpeed(50), 51);
        eq("speed -50", MiProtocol.rotateSpeed(-50), -51);
        eq("speed 100", MiProtocol.rotateSpeed(100), 1);
        eq("speed 1", MiProtocol.rotateSpeed(1), 100);
        eq("rotate 1 at 50% one turn", MiProtocol.hex(MiProtocol.rotate(1, MiProtocol.rotateSpeed(50), 360)).substring(0, 23), "55 02 02 04 01 33 01 68");
        eq("typed mode 1", MiProtocol.hex(MiProtocol.fromHex("02 05 01 01")), MiProtocol.hex(MiProtocol.mode(1)));
        eq("typed with 55 and 0x", MiProtocol.hex(MiProtocol.fromHex("55 0x02 02 04 01 33 01 68")), MiProtocol.hex(MiProtocol.rotate(1, 51, 360)));
        eq("typed group 6 refused", MiProtocol.fromHex("06 00 00 01 00"), null);
        eq("typed group 5 refused", MiProtocol.fromHex("55 05 01"), null);
        eq("typed junk refused", MiProtocol.fromHex("02 zz 01"), null);
        eq("typed too short", MiProtocol.fromHex("02 05"), null);
        eq("typed too long", MiProtocol.fromHex("02 02 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00"), null);

        // build 313: a short program, byte for byte as GitMarkLab's web tool builds it (motor A, speed 13, 2.0 s)
        byte[][] pg = MiProtocol.motorProgram(1, 13, true, 20);
        eq("program length", pg.length, 8);
        eq("program gaps", MiProtocol.PROGRAM_GAPS.length, 8);
        for (byte[] f : pg) eq("program frame valid", MiProtocol.valid(f), true);
        eq("program enter", MiProtocol.hex(pg[0]).substring(0, 14), "55 01 05 00 0c");
        eq("program begin", MiProtocol.hex(pg[1]).substring(0, 35), "55 01 03 00 01 02 07 01 00 00 00 03");
        eq("program start", MiProtocol.hex(pg[2]).substring(0, 17), "55 02 07 00 a1 01");
        eq("program start step", pg[2][17] & 0xFF, 1);
        eq("program move", MiProtocol.hex(pg[3]).substring(0, 47), "55 02 07 00 2c 01 90 00 14 ff 01 01 00 00 00 00");
        eq("program move step", pg[3][17] & 0xFF, 2);
        eq("program end", MiProtocol.hex(pg[4]).substring(0, 14), "55 02 07 00 a2");
        eq("program end last step", pg[4][17] & 0xFF, 2);
        eq("program block end", MiProtocol.hex(pg[5]).substring(0, 35), "55 01 03 01 01 02 07 01 00 00 00 03");
        eq("program run", MiProtocol.hex(pg[6]).substring(0, 35), "55 01 03 00 01 02 08 01 00 00 00 00");
        eq("program run 2", MiProtocol.hex(pg[7]).substring(0, 35), "55 01 03 01 01 02 08 01 00 00 00 00");
        eq("program speed 1", MiProtocol.programSpeed(1, true), 129);
        eq("program speed 16", MiProtocol.programSpeed(16, true), 148);
        eq("program back 15 (the web tool's formula; the app was measured at 108)", MiProtocol.programSpeed(15, false), 109);
        eq("program motor D back", MiProtocol.hex(MiProtocol.motorProgram(4, 8, false, 20)[3]).substring(0, 20), "55 02 07 00 2c 04 76");
        eq("program id clamp", MiProtocol.motorProgram(9, 8, true, 20)[3][5] & 0xFF, 4);
        for (byte[] f : MiProtocol.motorProgram(3, 8, true, 20)) eq("program never group 5/6", MiProtocol.blocked(f[1] & 0xFF), false);

        // build 314: Rover connect and balancing gains 0 (never "save to flash")
        eq("rover connect", MiProtocol.hex(MiProtocol.connectRover()), "55 01 01 00 00 00 00 00 00 00 00 00 00 00 00 00 55 55 55 aa");
        eq("pid angle 0", MiProtocol.hex(MiProtocol.pidAngle(0, 0)).substring(0, 17), "55 03 00 03 00 00");
        eq("pid speed 0", MiProtocol.hex(MiProtocol.pidSpeed(0, 0)).substring(0, 17), "55 03 00 05 00 00");
        eq("pid valid", MiProtocol.valid(MiProtocol.pidSpeed(0, 0)), true);
        eq("pid clamp", MiProtocol.pidAngle(300, -5)[4] & 0xFF, 255);

        // the hub list: X2=address is a Mi robot with ports A and B, and channel C for its servo (build 317)
        HubSpec s = HubSpec.parse("X2=aa:bb:cc:dd:ee:01");
        eq("mi parses", s != null, true);
        eq("mi is hall", s.hubs.get(0).isHall(), true);
        eq("mi flag", s.hubs.get(0).isMi(), true);
        eq("mi not lego", s.hubs.get(0).isLego(), false);
        eq("mi ports", s.hubs.get(0).ports, 3);
        eq("mi with MK 6.0", HubSpec.parse("0,X2=AA:BB:CC:DD:EE:01") != null, true);
        eq("mi same address twice", HubSpec.parse("X2=AA:BB:CC:DD:EE:01,X2=AA:BB:CC:DD:EE:01"), null);
        eq("mi bad address", HubSpec.parse("X2=nope"), null);
        // build 317: the official Super controller's drive message with one servo (servo 0x19, angle -100 = ff 9c)
        eq("servo frame", MiProtocol.hex(MiProtocol.driveServo(128, 128, 0x19, -100)).startsWith("55 02 02 00 80 00 80 00 00 00 00 01 19 01 ff 9c 00"), true);
        eq("servo frame valid", MiProtocol.valid(MiProtocol.driveServo(200, 60, 0x19, 37)), true);
        eq("servo angle middle", MiProtocol.servoAngle(0f, -100, 100), 0);
        eq("servo angle left", MiProtocol.servoAngle(-1f, -100, 100), -100);
        eq("servo angle half right", MiProtocol.servoAngle(0.5f, -60, 100), 60);
        eq("servo angle clamps", MiProtocol.servoAngle(3f, -100, 100), 100);
        byte[] rep = MiProtocol.frame(0x01, 0x04, 0x00, 4, 0, 1, 2, 3, 4, 5, 0x19);
        eq("part report number", MiProtocol.partNumber(rep), 0x19);
        eq("error reply is no part", MiProtocol.partNumber(MiProtocol.frame(0x01, 0x04, 0x00, 8)), -1);
        eq("lego unchanged", HubSpec.parse("L4=AA:BB:CC:DD:EE:02").hubs.get(0).isMi(), false);
        // build 324: Mi Builder C1 (X4): five channels (A-D and the servo), the 20-byte drive message with C and D
        HubSpec c1 = HubSpec.parse("X4=f3:7f:0c:70:db:ef");
        eq("c1 parses", c1 != null, true);
        eq("c1 is mi", c1.hubs.get(0).isMi(), true);
        eq("c1 ports", c1.hubs.get(0).ports, 5);
        eq("c1 address", c1.hubs.get(0).addr, "F3:7F:0C:70:DB:EF");
        eq("c1 with a Mi robot", HubSpec.parse("X2=AA:BB:CC:DD:EE:01,X4=F3:7F:0C:70:DB:EF") != null, true);
        eq("c1 stop frame", MiProtocol.hex(MiProtocol.stopC1()).startsWith("55 02 02 00 80 00 80 00 00 80 80 00 00 00 00 00 00"), true);
        eq("c1 frame with servo", MiProtocol.hex(MiProtocol.driveC1(255, 1, 200, 60, 0x19, -100)).startsWith("55 02 02 00 ff 00 01 00 00 c8 3c 01 19 01 ff 9c 00"), true);
        eq("c1 frame valid", MiProtocol.valid(MiProtocol.driveC1(128, 128, 128, 128, 0x19, 0)), true);
        eq("c1 frame same length as the servo frame", MiProtocol.driveC1(128, 128, 128, 128, 0x19, 0).length, MiProtocol.driveServo(128, 128, 0x19, 0).length);
        eq("c1 frame not blocked group", MiProtocol.blocked(0x02), false);

        // build 330: the hub's own sounds (official app MIFireVolumeCommand; Controller horn = 22) and the volume
        eq("sound 22 (horn)", MiProtocol.hex(MiProtocol.sound(22)).substring(0, 14), "55 02 02 02 16");
        eq("sound frame valid", MiProtocol.valid(MiProtocol.sound(5)), true);
        eq("sound 0 sent as 1", MiProtocol.hex(MiProtocol.sound(0)).substring(0, 14), "55 02 02 02 01");
        eq("sound frame 20 bytes, ends AA", MiProtocol.sound(38).length == 20 && (MiProtocol.sound(38)[19] & 0xFF) == 0xAA, true);
        eq("volume 7", MiProtocol.hex(MiProtocol.volume(7)).substring(0, 14), "55 02 03 00 07");
        eq("volume below 0 is 0", MiProtocol.hex(MiProtocol.volume(-3)).substring(0, 14), "55 02 03 00 00");

        // build 331: tunes as a short program (official app: A1 start, 2B MIDI note, A4 pause in tenths, A2 end)
        byte[][] tp = MiProtocol.tuneProgram(new int[]{MiProtocol.drumStep(36), MiProtocol.noteStep(0, 60)}, 3);
        eq("tune: 2 steps = 5 + 1+2*2+1 messages", tp.length, 11);
        eq("tune: enter programming", MiProtocol.hex(tp[0]).toUpperCase().startsWith("55 01 05 00 0C"), true);
        eq("tune: begin with 6 statements", MiProtocol.hex(tp[1]).toUpperCase().startsWith("55 01 03 00 01 02 07 01 00 00 00 06"), true);
        eq("tune: program start", MiProtocol.hex(tp[2]).toUpperCase().startsWith("55 02 07 00 A1 01"), true);
        eq("tune: drum 36 on channel 9", MiProtocol.hex(tp[3]).toUpperCase().startsWith("55 02 07 00 2B 00 00 24 7F 09"), true);
        eq("tune: pause 3 tenths", MiProtocol.hex(tp[4]).toUpperCase().startsWith("55 02 07 00 A4 01 00 03 00"), true);
        eq("tune: piano note 60 on channel 0", MiProtocol.hex(tp[5]).toUpperCase().startsWith("55 02 07 00 2B 00 00 3C 7F 00"), true);
        eq("tune: statement ids", (tp[2][17] & 0xFF) + "," + (tp[3][17] & 0xFF) + "," + (tp[4][17] & 0xFF) + "," + (tp[5][17] & 0xFF) + "," + (tp[7][17] & 0xFF), "1,2,2,3,3");
        eq("tune: program end", MiProtocol.hex(tp[7]).toUpperCase().startsWith("55 02 07 00 A2"), true);
        eq("tune: block end", MiProtocol.hex(tp[8]).toUpperCase().startsWith("55 01 03 01 01 02 07 01 00 00 00 06"), true);
        eq("tune: run", MiProtocol.hex(tp[9]).toUpperCase().startsWith("55 01 03 00 01 02 08 01") && MiProtocol.hex(tp[10]).toUpperCase().startsWith("55 01 03 01 01 02 08 01"), true);
        boolean allOk = true;
        for (byte[] m : tp) allOk &= m != null && MiProtocol.valid(m);
        eq("tune: every message valid", allOk, true);
        eq("tune: violin is GM 40", MiProtocol.noteStep(7, 72) >> 8 & 0xFF, 40);
        eq("tune: drum note kept in 35..81", MiProtocol.drumStep(90) + "," + MiProtocol.drumStep(10), "81,35");
        eq("tune: at most 20 steps", MiProtocol.tuneProgram(new int[25], 3).length, 5 + 2 + 40);
        eq("program gaps as build 313", MiProtocol.programGap(0, 11) + "," + MiProtocol.programGap(1, 11) + "," + MiProtocol.programGap(5, 11) + "," + MiProtocol.programGap(10, 11), "300,150,120,150");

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
