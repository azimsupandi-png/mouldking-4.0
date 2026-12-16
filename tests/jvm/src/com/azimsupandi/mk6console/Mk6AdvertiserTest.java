package com.azimsupandi.mk6console;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.le.AdvertisingSet;
import android.os.Handler;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/** Runs the real Mk6Advertiser against stubbed Android classes and a fake clock. */
public final class Mk6AdvertiserTest {
    static int fails = 0;
    static byte[] b(int... v) { byte[] o = new byte[v.length]; for (int i = 0; i < v.length; i++) o[i] = (byte) v[i]; return o; }
    static void check(String name, boolean ok) { System.out.println((ok ? "PASS " : "FAIL ") + name); if (!ok) fails++; }
    static byte[] neutral(int module) { return Mk6Crypt.rfPayload(new byte[]{(byte)0xC1,(byte)0xC2,(byte)0xC3,(byte)0xC4,(byte)0xC5}, Mk6Advertiser.telegram(module, new int[6]), 37); }
    static byte[] frameFor(int module, int[] ch) { return Mk6Crypt.rfPayload(new byte[]{(byte)0xC1,(byte)0xC2,(byte)0xC3,(byte)0xC4,(byte)0xC5}, Mk6Advertiser.telegram(module, ch), 37); }

    public static void main(String[] a) {
        BluetoothAdapter ad = new BluetoothAdapter();
        List<String> states = new ArrayList<>();
        Mk6Advertiser m = new Mk6Advertiser(ad, states::add);
        AdvertisingSet set = new AdvertisingSet();

        m.start(new int[]{0});
        ad.adv.started.get(0).onAdvertisingSetStarted(set, 0, 0);
        Handler.advance(10);
        check("connecting reported", states.contains("connecting"));
        Handler.advance(3100);
        check("ready after connect window", states.contains("ready"));

        // driving: frames keep arriving every 150 ms with a non-zero value
        int[] drive = {60, 0, 0, 0, 0, 0};
        for (int i = 0; i < 20; i++) { m.setFrame(drive); Handler.advance(150); }
        check("no watchdog while frames arrive", !states.contains("watchdog"));
        check("drive frame was sent", Arrays.equals(set.sent.get(set.sent.size() - 1), frameFor(0, drive)));

        // page freezes: no more frames (150 ms already passed since the last frame)
        Handler.advance(300);
        check("no watchdog before 500 ms", !states.contains("watchdog"));
        Handler.advance(200);
        check("watchdog after 500 ms without frames", states.contains("watchdog"));
        check("neutral frame sent by watchdog", Arrays.equals(set.sent.get(set.sent.size() - 1), neutral(0)));
        int n = set.sent.size();
        long wd = states.stream().filter("watchdog"::equals).count();
        Handler.advance(2000);
        check("watchdog reported once", states.stream().filter("watchdog"::equals).count() == wd);
        check("no extra frames while frozen", set.sent.size() == n);

        // page comes back and drives again
        m.setFrame(drive); Handler.advance(100);
        check("driving resumes after freeze", Arrays.equals(set.sent.get(set.sent.size() - 1), frameFor(0, drive)));

        // all-zero frames (idle): silence must not trigger the watchdog
        states.clear();
        m.setFrame(new int[6]); Handler.advance(5000);
        check("no watchdog when idle at zero", !states.contains("watchdog"));

        // diagnostics for the Hub screen
        String st = m.stats();
        check("stats: single-hub mode while running", st.contains("\"mode\":\"single\""));
        check("stats: counts frames from the page", st.matches(".*\"frames\":(2[0-9]|[3-9][0-9]|[1-9][0-9]{2,}),.*"));
        check("stats: counts the watchdog stop", st.contains("\"watchdog\":1,"));
        check("stats: last frame age known", !st.contains("\"lastFrameAgo\":-1"));

        // stop: neutral then stopped, watchdog off
        m.setFrame(drive); Handler.advance(100);
        m.stop(); Handler.advance(400);
        check("stopped after stop()", states.contains("stopped"));
        check("neutral sent before stop", Arrays.asList(set.sent.toArray(new byte[0][])).stream().anyMatch(b -> Arrays.equals(b, neutral(0))));
        states.clear(); Handler.advance(3000);
        check("no watchdog after stop", !states.contains("watchdog"));
        check("stats: mode off after stop", m.stats().contains("\"mode\":\"off\""));

        // two hubs on a phone with a single advertising set: rotation mode
        Handler.QUEUE.clear();
        BluetoothAdapter ad2 = new BluetoothAdapter();
        List<String> st2 = new ArrayList<>();
        Mk6Advertiser m2 = new Mk6Advertiser(ad2, st2::add);
        AdvertisingSet s2 = new AdvertisingSet();
        m2.start(new int[]{0, 1});
        ad2.adv.started.get(0).onAdvertisingSetStarted(s2, 0, 0);
        Handler.advance(3200);
        check("2 hubs: extra set requested", ad2.adv.started.size() == 2);
        ad2.adv.started.get(1).onAdvertisingSetStarted(null, 0, 1); // phone refuses a second set
        Handler.advance(10);
        int[] two = {50, 0, 0, 0, 0, 0, 0, 40, 0, 0, 0, 0};
        for (int i = 0; i < 10; i++) { m2.setFrame(two); Handler.advance(150); }
        check("rotation sends hub 1 frame", s2.sent.stream().anyMatch(b -> Arrays.equals(b, frameFor(0, new int[]{50,0,0,0,0,0}))));
        check("rotation sends hub 2 frame", s2.sent.stream().anyMatch(b -> Arrays.equals(b, frameFor(1, new int[]{0,40,0,0,0,0}))));
        Handler.advance(700);
        check("2 hubs: watchdog fires", st2.contains("watchdog"));
        int k = s2.sent.size();
        Handler.advance(400);
        List<byte[]> after = s2.sent.subList(k, s2.sent.size());
        check("2 hubs: both hubs get neutral after watchdog", after.stream().anyMatch(b -> Arrays.equals(b, neutral(0))) && after.stream().anyMatch(b -> Arrays.equals(b, neutral(1)))
            && after.stream().allMatch(b -> Arrays.equals(b, neutral(0)) || Arrays.equals(b, neutral(1))));

        // Mixed hubs at the same time: 4.0 on/off M1, 4.0 on/off M2 and 4.0 speed M3 all drive outputs together
        byte[] AD = {(byte)0xC1,(byte)0xC2,(byte)0xC3,(byte)0xC4,(byte)0xC5};
        int[] mods3 = {Mk6Advertiser.MK4OO, Mk6Advertiser.MK4OO + 1, Mk6Advertiser.MK4 + 2};
        int[] f3 = {100, 0, 100, 0, 0, 0,   0, 100, 0, 100, 0, 0,   0, 0, 100, 0, 0, 0};
        int[][] v3 = {{100, 0, 100, 0, 0, 0}, {0, 100, 0, 100, 0, 0}, {0, 0, 100, 0, 0, 0}};
        byte[] oo3 = Mk6Crypt.rfPayload(AD, Mk6Advertiser.telegramOO(mods3, v3), 37);
        byte[] mk3 = Mk6Crypt.rfPayload(AD, Mk6Advertiser.telegram4(mods3, v3), 37);
        check("mixed: on/off telegram carries both boxes at once", (Mk6Advertiser.telegramOO(mods3, v3)[3] & 0xFF) == 0x22 && (Mk6Advertiser.telegramOO(mods3, v3)[4] & 0xFF) == 0x88);
        BluetoothAdapter ad3 = new BluetoothAdapter();
        Mk6Advertiser m3 = new Mk6Advertiser(ad3, x -> {});
        AdvertisingSet p3 = new AdvertisingSet(), e1 = new AdvertisingSet(), e2 = new AdvertisingSet();
        m3.start(mods3);
        ad3.adv.started.get(0).onAdvertisingSetStarted(p3, 0, 0);
        Handler.advance(4200);
        check("mixed: two extra sets requested after the longer connect window", ad3.adv.started.size() == 3);
        ad3.adv.started.get(1).onAdvertisingSetStarted(e1, 0, 0);
        ad3.adv.started.get(2).onAdvertisingSetStarted(e2, 0, 0);
        Handler.advance(10);
        for (int i = 0; i < 6; i++) { m3.setFrame(f3); Handler.advance(150); }
        check("mixed parallel: hub 1 (on/off M1) set ends on the combined on/off telegram", Arrays.equals(p3.sent.get(p3.sent.size() - 1), oo3));
        check("mixed parallel: hub 2 (on/off M2) set ends on the same combined telegram", Arrays.equals(e1.sent.get(e1.sent.size() - 1), oo3));
        check("mixed parallel: hub 3 (4.0 M3) set ends on the 4.0 telegram", Arrays.equals(e2.sent.get(e2.sent.size() - 1), mk3));
        BluetoothAdapter ad4 = new BluetoothAdapter();
        Mk6Advertiser m4 = new Mk6Advertiser(ad4, x -> {});
        AdvertisingSet p4 = new AdvertisingSet();
        m4.start(mods3);
        ad4.adv.started.get(0).onAdvertisingSetStarted(p4, 0, 0);
        Handler.advance(4200);
        ad4.adv.started.get(1).onAdvertisingSetStarted(null, 0, 1);
        ad4.adv.started.get(2).onAdvertisingSetStarted(null, 0, 1);
        Handler.advance(10);
        for (int i = 0; i < 6; i++) { m4.setFrame(f3); Handler.advance(150); }
        List<byte[]> last = p4.sent.subList(Math.max(0, p4.sent.size() - 6), p4.sent.size());
        check("mixed rotation: both telegrams stay on air", last.stream().anyMatch(b -> Arrays.equals(b, oo3)) && last.stream().anyMatch(b -> Arrays.equals(b, mk3)));

        // crash handler (CrashGuard): neutral goes on air straight away, without the handler, and is held a moment
        Handler.QUEUE.clear();
        BluetoothAdapter ad5 = new BluetoothAdapter();
        Mk6Advertiser m5 = new Mk6Advertiser(ad5, x -> {});
        AdvertisingSet p5 = new AdvertisingSet();
        m5.start(new int[]{0});
        ad5.adv.started.get(0).onAdvertisingSetStarted(p5, 0, 0);
        Handler.advance(3200);
        for (int i = 0; i < 4; i++) { m5.setFrame(drive); Handler.advance(150); }
        long[] slept = {0};
        Handler.QUEUE.clear(); // the main thread is dead: nothing posted runs
        m5.panic(ms -> slept[0] += ms);
        check("panic: neutral on air at once, without the handler", Arrays.equals(p5.sent.get(p5.sent.size() - 1), neutral(0)));
        check("panic: held on air about 250 ms", slept[0] >= 200 && slept[0] <= 500);
        BluetoothAdapter ad6 = new BluetoothAdapter();
        Mk6Advertiser m6 = new Mk6Advertiser(ad6, x -> {});
        AdvertisingSet p6 = new AdvertisingSet();
        m6.start(new int[]{0, 1});
        ad6.adv.started.get(0).onAdvertisingSetStarted(p6, 0, 0);
        Handler.advance(3200);
        ad6.adv.started.get(1).onAdvertisingSetStarted(null, 0, 1);
        Handler.advance(10);
        for (int i = 0; i < 4; i++) { m6.setFrame(two); Handler.advance(150); }
        Handler.QUEUE.clear();
        int k6 = p6.sent.size();
        long[] slept6 = {0};
        m6.panic(ms -> slept6[0] += ms);
        List<byte[]> pan = p6.sent.subList(k6, p6.sent.size());
        check("panic, hubs taking turns: each hub gets neutral", pan.size() == 2 && Arrays.equals(pan.get(0), neutral(0)) && Arrays.equals(pan.get(1), neutral(1)));
        check("panic, hubs taking turns: well under a second", slept6[0] > 0 && slept6[0] < 800);
        BluetoothAdapter ad7 = new BluetoothAdapter();
        Mk6Advertiser m7 = new Mk6Advertiser(ad7, x -> {});
        AdvertisingSet p7 = new AdvertisingSet();
        m7.start(new int[]{0});
        ad7.adv.started.get(0).onAdvertisingSetStarted(p7, 0, 0);
        Handler.advance(10);
        int k7 = p7.sent.size();
        m7.panic(ms -> {});
        check("panic during the connect window leaves the connect telegram alone", p7.sent.size() == k7);
        new Mk6Advertiser(new BluetoothAdapter(), x -> {}).panic(ms -> {});
        check("panic with no link does nothing and does not throw", true);
        Handler.QUEUE.clear();

        // a gamepad connecting: advertising pauses ~1.5 s while every output is 0, never while something moves
        Handler.QUEUE.clear();
        BluetoothAdapter ad8 = new BluetoothAdapter();
        List<String> st8 = new ArrayList<>();
        Mk6Advertiser m8 = new Mk6Advertiser(ad8, st8::add);
        AdvertisingSet p8 = new AdvertisingSet();
        check("quiet: refused before the link is up", !m8.quiet(Mk6Advertiser.PAD_QUIET_MS));
        m8.start(new int[]{0});
        ad8.adv.started.get(0).onAdvertisingSetStarted(p8, 0, 0);
        Handler.advance(10);
        check("quiet: refused during the connect window", !m8.quiet(Mk6Advertiser.PAD_QUIET_MS) && p8.enabled);
        Handler.advance(3200);
        m8.setFrame(drive); Handler.advance(100);
        check("quiet: refused while an output is not 0", !m8.quiet(Mk6Advertiser.PAD_QUIET_MS) && p8.enabled && !m8.isQuiet());
        m8.setFrame(new int[6]); Handler.advance(100);
        check("quiet: paused when every output is 0", m8.quiet(Mk6Advertiser.PAD_QUIET_MS) && !p8.enabled && m8.isQuiet());
        Handler.advance(1400);
        check("quiet: still paused before 1.5 s", !p8.enabled);
        Handler.advance(150);
        check("quiet: advertising back after 1.5 s", p8.enabled && !m8.isQuiet());
        check("quiet: no watchdog from the pause", !st8.contains("watchdog"));
        int n8 = p8.sent.size();
        m8.setFrame(drive); Handler.advance(100);
        check("quiet: driving works after the pause", p8.sent.size() > n8 && Arrays.equals(p8.sent.get(p8.sent.size() - 1), frameFor(0, drive)));
        m8.setFrame(new int[6]); Handler.advance(100);
        m8.quiet(Mk6Advertiser.PAD_QUIET_MS); Handler.advance(300);
        m8.setFrame(drive);
        check("quiet: a non-zero frame ends the pause at once", p8.enabled && !m8.isQuiet());
        Handler.advance(100);
        check("quiet: and the frame goes on air", Arrays.equals(p8.sent.get(p8.sent.size() - 1), frameFor(0, drive)));
        Handler.advance(3000);
        check("quiet: the ended pause does not turn advertising off later", p8.enabled);
        m8.setFrame(new int[6]); Handler.advance(100);
        m8.quiet(Mk6Advertiser.PAD_QUIET_MS);
        m8.setIdle(true);
        check("quiet: battery saver does not turn advertising back on during the pause", !p8.enabled);
        Handler.advance(1600);
        check("quiet: battery saver and the pause end well together", p8.enabled);
        m8.quiet(60000);
        Handler.advance(3100);
        check("quiet: never longer than 3 s", p8.enabled);
        m8.quiet(Mk6Advertiser.PAD_QUIET_MS);
        m8.stop();
        check("quiet: stop turns advertising back on so neutral goes on air", p8.enabled && Arrays.equals(p8.sent.get(p8.sent.size() - 1), neutral(0)));
        Handler.advance(2000);
        check("quiet: no pause after stop", !m8.isQuiet() && st8.contains("stopped"));
        Handler.QUEUE.clear();

        // Hub ID AE 18: chosen before start, used by the connect telegram and every 6.0 / 4.0 frame
        byte[] addrI = {(byte) 0xC1, (byte) 0xC2, (byte) 0xC3, (byte) 0xC4, (byte) 0xC5};
        Mk6Advertiser.setHubId("ae18");
        check("hub ID: choosing AE 18 does not change the ID in use before the next start", Mk6Advertiser.hubId == Mk6Advertiser.ID_7BA7);
        BluetoothAdapter adI5 = new BluetoothAdapter();
        Mk6Advertiser mI5 = new Mk6Advertiser(adI5, x -> {});
        AdvertisingSet pI5 = new AdvertisingSet();
        mI5.start(new int[]{0});
        check("hub ID AE 18: the 6.0 connect telegram uses AE 18",
                Arrays.equals(adI5.adv.startData.get(0), Mk6Crypt.rfPayload(addrI, b(0x6D, 0xAE, 0x18, 0x80, 0x80, 0x80, 0x80, 0x92), 37)));
        adI5.adv.started.get(0).onAdvertisingSetStarted(pI5, 0, 0);
        Handler.advance(3100);
        int[] dI5 = {60, 0, 0, 0, 0, 0};
        for (int i = 0; i < 3; i++) { mI5.setFrame(dI5); Handler.advance(150); }
        byte[] wantI5 = Mk6Crypt.rfPayload(addrI, b(0x61, 0xAE, 0x18, Mk6Advertiser.channelByte(60), 0x80, 0x80, 0x80, 0x80, 0x80, 0x9E), 37);
        check("hub ID AE 18: drive frames use AE 18", Arrays.equals(pI5.sent.get(pI5.sent.size() - 1), wantI5));
        Mk6Advertiser.setHubId("7ba7");
        for (int i = 0; i < 3; i++) { mI5.setFrame(new int[]{-60, 0, 0, 0, 0, 0}); Handler.advance(150); }
        byte[] stillI5 = Mk6Crypt.rfPayload(addrI, b(0x61, 0xAE, 0x18, Mk6Advertiser.channelByte(-60), 0x80, 0x80, 0x80, 0x80, 0x80, 0x9E), 37);
        check("hub ID: a change while driving waits for the next connect (the bound hub keeps working)", Arrays.equals(pI5.sent.get(pI5.sent.size() - 1), stillI5));
        mI5.destroy();
        BluetoothAdapter adI6 = new BluetoothAdapter();
        Mk6Advertiser mI6 = new Mk6Advertiser(adI6, x -> {});
        mI6.start(new int[]{Mk6Advertiser.MK4});
        check("hub ID back to 7B A7: the 4.0 connect telegram is the old one again",
                Arrays.equals(adI6.adv.startData.get(0), Mk6Crypt.rfPayload(addrI, b(0xAD, 0x7B, 0xA7, 0x80, 0x80, 0x80, 0x4F, 0x52), 37)));
        mI6.destroy();

        // build 262: three hubs again; a mixed set (6.0 M1, 6.0 M2, 4.0 M1) is on air at once
        Handler.QUEUE.clear();
        BluetoothAdapter ad3h = new BluetoothAdapter();
        Mk6Advertiser m3h = new Mk6Advertiser(ad3h, x -> {});
        int[] modsM3 = {0, 1, Mk6Advertiser.MK4};
        m3h.start(modsM3);
        check("3 mixed hubs: start accepted", ad3h.adv.started.size() == 1);
        AdvertisingSet[] s3 = new AdvertisingSet[3];
        for (int i = 0; i < 3; i++) s3[i] = new AdvertisingSet();
        ad3h.adv.started.get(0).onAdvertisingSetStarted(s3[0], 0, 0);
        Handler.advance(4200);
        check("3 mixed hubs: two extra sets requested", ad3h.adv.started.size() == 3);
        for (int i = 1; i < 3; i++) ad3h.adv.started.get(i).onAdvertisingSetStarted(s3[i], 0, 0);
        Handler.advance(10);
        int[] fM3 = new int[18];
        fM3[0] = 10; fM3[7] = 20; fM3[12] = 40;
        for (int i = 0; i < 4; i++) { m3h.setFrame(fM3); Handler.advance(150); }
        check("3 mixed hubs: hub 1 (6.0 M1) gets its own frame", Arrays.equals(s3[0].sent.get(s3[0].sent.size() - 1), frameFor(0, new int[]{10,0,0,0,0,0})));
        check("3 mixed hubs: hub 2 (6.0 M2) gets its own frame", Arrays.equals(s3[1].sent.get(s3[1].sent.size() - 1), frameFor(1, new int[]{0,20,0,0,0,0})));
        int[][] vM3 = {{10,0,0,0,0,0},{0,20,0,0,0,0},{40,0,0,0,0,0}};
        byte[] wantM3 = Mk6Crypt.rfPayload(addrI, Mk6Advertiser.telegram4(modsM3, vM3), 37);
        check("3 mixed hubs: the 4.0 hub gets the 4.0 telegram", Arrays.equals(s3[2].sent.get(s3[2].sent.size() - 1), wantM3));
        m3h.destroy();
        BluetoothAdapter ad4h = new BluetoothAdapter();
        List<String> st4 = new ArrayList<>();
        Mk6Advertiser m4h = new Mk6Advertiser(ad4h, st4::add);
        m4h.start(new int[]{0, 1, 2, Mk6Advertiser.MK4});
        check("4 hubs refused (a 6.0 hub has only 3 slots)", st4.contains("error") && ad4h.adv.started.isEmpty());

        System.out.println(fails == 0 ? "ALL PASSED" : (fails + " FAILED"));
        System.exit(fails == 0 ? 0 : 1);
    }
}
