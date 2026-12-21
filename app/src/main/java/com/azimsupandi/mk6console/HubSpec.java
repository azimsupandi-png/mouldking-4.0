package com.azimsupandi.mk6console;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * The list of hubs the page asks the app to drive, from the text it passes to start().
 * Items are separated by commas and keep the order of the page's hubs (and of the frame):
 *   "0" 6.0 hub module 1..3 (0..2),  "10" 4.0 hub module 1..3 (10..12), "20" 4.0 on/off box module 1..3 (20..22),
 *   "30" MK5.0 tank module (one only, not together with a 4.0 speed hub),
 *   "H4=AA:BB:CC:DD:EE:FF" or "H6=AA:BB:CC:DD:EE:FF" an H4.0 or H6.0 hub at that Bluetooth address,
 *   "L4=AA:BB:CC:DD:EE:FF" a LEGO hub with 4 ports (Technic Hub, Move Hub), "L2=..." one with 2 ports (City Hub,
 *   Technic Small Hub) (build 273),
 *   "X2=AA:BB:CC:DD:EE:FF" a Xiaomi Mi Robot Builder controller, ports A and B (build 309); channel C = its servo (build 317).
 *   "X4=AA:BB:CC:DD:EE:FF" a Mi Builder C1 (build 324): outputs A, B, C and D, channel E = its servo.
 */
final class HubSpec {
    static final class Hub {
        /** Advertising module code (0..2 for 6.0, 10..12 for 4.0, 20..22 on/off, 30 MK5.0), or -1 for a hub with a connection. */
        final int adv;
        final String addr;
        final int ports;
        /** Build 273: a LEGO Powered Up / Control+ hub (also a hub with a connection, so isHall() is true). */
        final boolean lego;
        /** Build 309: a Xiaomi Mi Robot Builder controller (also a hub with a connection). */
        final boolean mi;

        Hub(int adv, String addr, int ports) {
            this(adv, addr, ports, false);
        }

        Hub(int adv, String addr, int ports, boolean lego) {
            this(adv, addr, ports, lego, false);
        }

        Hub(int adv, String addr, int ports, boolean lego, boolean mi) {
            this.adv = adv;
            this.addr = addr;
            this.ports = ports;
            this.lego = lego;
            this.mi = mi;
        }

        /** A hub with a Bluetooth connection (H4.0, H6.0 or LEGO), not an advertising one. */
        boolean isHall() { return adv < 0; }

        boolean isLego() { return lego; }

        boolean isMi() { return mi; }
    }

    final List<Hub> hubs = new ArrayList<>();

    /** @return null when the text is not a valid list of one to three different hubs (build 262: back to three after six in build 260) */
    static HubSpec parse(String text) {
        if (text == null) return null;
        String[] parts = text.split(",");
        if (parts.length < 1 || parts.length > Mk6Advertiser.MAX_HUBS) return null;
        HubSpec s = new HubSpec();
        for (String raw : parts) {
            String p = raw.trim();
            Hub h;
            if (p.startsWith("H4=") || p.startsWith("H6=") || p.startsWith("L4=") || p.startsWith("L2=") || p.startsWith("X2=") || p.startsWith("X4=")) {
                String a = p.substring(3).toUpperCase(Locale.US);
                if (!a.matches("([0-9A-F]{2}:){5}[0-9A-F]{2}")) return null;
                boolean lego = p.charAt(0) == 'L', mi = p.charAt(0) == 'X';
                // build 317: a Mi hub has A, B and a third channel (C) for its one servo on port C or D
                // build 324: X4 = a Mi Builder C1: outputs A-D and channel E for its servo
                h = new Hub(-1, a, mi ? (p.charAt(1) == '4' ? 5 : 3) : p.charAt(1) == '4' ? 4 : p.charAt(1) == '2' ? 2 : 6, lego, mi);
            } else {
                int v;
                try {
                    v = Integer.parseInt(p);
                } catch (NumberFormatException e) {
                    return null;
                }
                if (!((v >= 0 && v <= 2) || Mk6Advertiser.isMk4Mod(v) || Mk6Advertiser.isOnOffMod(v) || Mk6Advertiser.isMk5Mod(v))) return null;
                h = new Hub(v, null, Mk6Advertiser.isMk5Mod(v) ? 5 : v >= Mk6Advertiser.MK4 ? 4 : 6);
            }
            for (Hub o : s.hubs) {
                if (h.isHall() ? (o.isHall() && o.addr.equals(h.addr)) : o.adv == h.adv) return null;
            }
            s.hubs.add(h);
        }
        if (Mk6Advertiser.mk5Clash(s.advMods())) return null;
        return s;
    }

    /** Advertising module codes in page order. */
    int[] advMods() {
        int n = 0;
        for (Hub h : hubs) if (!h.isHall()) n++;
        int[] o = new int[n];
        int i = 0;
        for (Hub h : hubs) if (!h.isHall()) o[i++] = h.adv;
        return o;
    }

    int hallCount() {
        int n = 0;
        for (Hub h : hubs) if (h.isHall()) n++;
        return n;
    }
}
