package com.azimsupandi.mk6console;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/**
 * Decides, from a short Bluetooth scan made while the app connects, whether another phone or app
 * (the official Mould King app, BrickController 2, another MK6 Console...) is sending Mould King
 * adverts nearby. Such a sender clashes with ours and the hub may follow it instead
 * (idea: hornad-studio/railjoy warns when another program holds the train; BrickController 2 issue #252).
 *
 * Mould King modules listen to manufacturer-specific data with company id 0xFFF0
 * (J0EK3R/bluetooth-protocols). An advert counts as another sender when it carries 0xFFF0 data
 * that is not one of the adverts this app is sending right now (the connect telegrams of the hub
 * types in use). Pure Java, so it is tested on the JVM; the scan itself lives in BleInspector.
 * Needs testing that a phone actually receives these adverts from another phone.
 */
final class OtherSenderCheck {
    static final int COMPANY_ID = 0xFFF0;
    /** How long the connect check scans. */
    static final long SCAN_MS = 2500L;
    /** Adverts needed before we warn (another sender repeats its advert many times a second). */
    static final int MIN_ADVERTS = 2;

    /** First 8 bytes (XN297 preamble + address) of every Mould King advert built on Android and on iOS. */
    private static final byte[] MK_ANDROID = {0x6D, (byte) 0xB6, 0x43, (byte) 0xCF, 0x7E, (byte) 0x8F, 0x47, 0x11};
    private static final byte[] MK_IOS = {(byte) 0xF9, 0x08, 0x49, 0x22, 0x47, (byte) 0xBA, (byte) 0xC4, (byte) 0xBC};

    private final List<byte[]> own;
    private int foreign;
    private int foreignMk;
    private final List<String> senders = new ArrayList<>();

    /** @param own the advert payloads (without the company id) this app sends during the check */
    OtherSenderCheck(List<byte[]> own) {
        this.own = own == null ? new ArrayList<>() : new ArrayList<>(own);
    }

    /**
     * True when an advert with this company id and payload comes from someone else: company 0xFFF0,
     * at least 8 bytes, not one of our own payloads, and not an H4.0 / H6.0 hub announcing itself (YX-...).
     */
    static boolean isForeign(List<byte[]> own, String name, int companyId, byte[] data) {
        if (companyId != COMPANY_ID || data == null || data.length < 8) return false;
        if (name != null && name.startsWith("YX-")) return false;
        if (own != null) {
            for (byte[] o : own) if (Arrays.equals(o, data)) return false;
        }
        return true;
    }

    /** True when the payload starts like a Mould King advert built by an Android or iOS app. */
    static boolean looksLikeMk(byte[] data) {
        if (data == null || data.length < 8) return false;
        return Arrays.equals(Arrays.copyOf(data, 8), MK_ANDROID) || Arrays.equals(Arrays.copyOf(data, 8), MK_IOS);
    }

    /** Feeds one received advert. @return true when it counts as another sender */
    synchronized boolean offer(String addr, String name, int companyId, byte[] data) {
        if (!isForeign(own, name, companyId, data)) return false;
        foreign++;
        if (looksLikeMk(data)) foreignMk++;
        if (addr != null && !senders.contains(addr) && senders.size() < 8) senders.add(addr);
        return true;
    }

    /** True once enough adverts from another sender were seen. */
    synchronized boolean found() {
        return foreign >= MIN_ADVERTS;
    }

    synchronized int count() {
        return foreign;
    }

    /** One line for the connection log. */
    synchronized String summary() {
        if (foreign == 0) return "Other-sender check: no other Mould King sender heard";
        return String.format(Locale.US, "Other-sender check: %d advert%s with company 0xFFF0 not from this app (%d look like Mould King telegrams) from %d sender%s%s",
                foreign, foreign == 1 ? "" : "s", foreignMk, senders.size(), senders.size() == 1 ? "" : "s",
                found() ? ": warning shown" : "");
    }
}
