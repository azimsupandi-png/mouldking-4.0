package com.azimsupandi.mk6console;

import java.util.List;

/** The "another phone is controlling the hub" decision (OtherSenderCheck), without Android. */
public final class OtherSenderCheckTest {
    static int fails = 0;

    static void check(String name, boolean ok) {
        System.out.println((ok ? "PASS " : "FAIL ") + name);
        if (!ok) fails++;
    }

    static final byte[] ADDR = {(byte) 0xC1, (byte) 0xC2, (byte) 0xC3, (byte) 0xC4, (byte) 0xC5};

    public static void main(String[] args) {
        List<byte[]> own6 = Mk6Advertiser.connectPayloads(new int[]{0});
        check("own payloads: one 6.0 connect advert", own6.size() == 1
                && "6D B6 43 CF 7E 8F 47 11 88 66 59 38 D1 7A AA 26 49 5E 13 14 15 16 17 18".equals(ConnLog.hex(own6.get(0))));
        List<byte[]> mixed = Mk6Advertiser.connectPayloads(new int[]{0, Mk6Advertiser.MK4, Mk6Advertiser.MK4OO});
        check("own payloads: 6.0, 4.0 and on/off connect adverts", mixed.size() == 3
                && "6D B6 43 CF 7E 8F 47 11 48 66 59 38 D1 7A 65 E6 34 7F 13 14 15 16 17 18".equals(ConnLog.hex(mixed.get(1))));

        byte[] cmd4 = Mk6Crypt.rfPayload(ADDR, Mk6Advertiser.telegram4(new int[]{Mk6Advertiser.MK4}, new int[][]{new int[6]}), 37);
        byte[] cmd6 = Mk6Crypt.rfPayload(ADDR, Mk6Advertiser.telegram(1, new int[]{50, 0, 0, 0, 0, 0}), 37);
        int F = OtherSenderCheck.COMPANY_ID;

        check("our own connect advert is not another sender", !OtherSenderCheck.isForeign(own6, null, F, own6.get(0)));
        check("a 4.0 command advert from someone else is another sender", OtherSenderCheck.isForeign(own6, null, F, cmd4));
        check("a 6.0 command advert from someone else is another sender", OtherSenderCheck.isForeign(own6, "", F, cmd6));
        check("another company id is ignored", !OtherSenderCheck.isForeign(own6, null, 0x004C, cmd4));
        check("short or missing data is ignored", !OtherSenderCheck.isForeign(own6, null, F, new byte[]{1, 2, 3}) && !OtherSenderCheck.isForeign(own6, null, F, null));
        check("an H4.0 / H6.0 hub (YX-...) is not a phone", !OtherSenderCheck.isForeign(own6, "YX-02", F, cmd4));
        check("no own list: every 0xFFF0 advert counts", OtherSenderCheck.isForeign(null, null, F, own6.get(0)));
        check("Mould King prefix: Android and iOS adverts", OtherSenderCheck.looksLikeMk(cmd4)
                && OtherSenderCheck.looksLikeMk(new byte[]{(byte) 0xF9, 0x08, 0x49, 0x22, 0x47, (byte) 0xBA, (byte) 0xC4, (byte) 0xBC, 0})
                && !OtherSenderCheck.looksLikeMk(new byte[]{1, 2, 3, 4, 5, 6, 7, 8}));

        OtherSenderCheck c = new OtherSenderCheck(own6);
        for (int i = 0; i < 20; i++) c.offer("AA:BB:CC:DD:EE:01", null, F, own6.get(0));
        check("only our own adverts: no warning", !c.found() && c.count() == 0 && c.summary().contains("no other"));
        c.offer("AA:BB:CC:DD:EE:02", null, F, cmd4);
        check("a single foreign advert is not enough", !c.found());
        c.offer("AA:BB:CC:DD:EE:02", null, F, cmd4);
        check("two foreign adverts: warning", c.found() && c.count() == 2);
        check("summary counts adverts, Mould King look-alikes and senders",
                c.summary().contains("2 adverts") && c.summary().contains("2 look like") && c.summary().contains("1 sender:") && c.summary().contains("warning shown"));

        System.out.println(fails == 0 ? "ALL PASS" : fails + " FAILED");
        System.exit(fails == 0 ? 0 : 1);
    }
}
