package com.azimsupandi.mk6console;

import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;

import java.util.HashMap;
import java.util.Map;

/**
 * Sharper haptics on Android 11+ (API 30): the page's feedback kinds as VibrationEffect.Composition
 * primitives (CLICK, TICK, QUICK_RISE on API 30; LOW_TICK, THUD on API 31), played only when the
 * phone says it supports every primitive used. Otherwise {@link #play} returns false and the caller
 * keeps the old timing patterns. Idea from the android/platform-samples haptics sample (Apache-2.0); own code.
 * The page decides whether to vibrate at all (Settings › Haptics), as before.
 */
final class Haptics {
    private Haptics() {
    }

    /** Built effect per kind; a kind maps to null when the phone can't play its primitives. */
    private static final Map<String, VibrationEffect> CACHE = new HashMap<>();

    /** @return true if a composed effect was played; false = use the old pattern */
    static boolean play(Vibrator v, String kind) {
        if (Build.VERSION.SDK_INT < 30 || v == null || kind == null) return false;
        try {
            if (!v.hasVibrator()) return false;
            VibrationEffect e;
            synchronized (CACHE) {
                if (CACHE.containsKey(kind)) {
                    e = CACHE.get(kind);
                } else {
                    e = build(v, kind);
                    CACHE.put(kind, e);
                }
            }
            if (e == null) return false;
            v.vibrate(e);
            return true;
        } catch (RuntimeException ex) {
            return false;
        }
    }

    private static VibrationEffect build(Vibrator v, String kind) {
        if (Build.VERSION.SDK_INT < 30) return null;
        final int click = VibrationEffect.Composition.PRIMITIVE_CLICK;
        final int tick = VibrationEffect.Composition.PRIMITIVE_TICK;
        final int rise = VibrationEffect.Composition.PRIMITIVE_QUICK_RISE;
        int lowTick = -1, thud = -1;
        if (Build.VERSION.SDK_INT >= 31) {
            lowTick = VibrationEffect.Composition.PRIMITIVE_LOW_TICK;
            thud = VibrationEffect.Composition.PRIMITIVE_THUD;
        }
        int[] p;
        float[] s;
        int[] d;
        switch (kind) {
            case "tick": // slider and dial steps
                p = new int[]{tick}; s = new float[]{0.6f}; d = new int[]{0};
                break;
            case "dial":
                p = new int[]{tick}; s = new float[]{0.9f}; d = new int[]{0};
                break;
            case "drag":
                if (lowTick >= 0) { p = new int[]{lowTick}; s = new float[]{0.8f}; } else { p = new int[]{tick}; s = new float[]{0.4f}; }
                d = new int[]{0};
                break;
            case "limit": // a control hits its end
                if (lowTick >= 0) { p = new int[]{lowTick}; s = new float[]{1f}; } else { p = new int[]{tick}; s = new float[]{1f}; }
                d = new int[]{0};
                break;
            case "tap":
                p = new int[]{click}; s = new float[]{0.5f}; d = new int[]{0};
                break;
            case "drop":
                p = new int[]{click}; s = new float[]{0.9f}; d = new int[]{0};
                break;
            case "hold":
                p = new int[]{click}; s = new float[]{1f}; d = new int[]{0};
                break;
            case "success": // a short rise, then a click
                p = new int[]{rise, click}; s = new float[]{0.5f, 0.8f}; d = new int[]{0, 40};
                break;
            case "lost": // error: a reject-like double click
                p = new int[]{click, click}; s = new float[]{1f, 1f}; d = new int[]{0, 90};
                break;
            case "warn": // three firm clicks, like the old three pulses
                p = new int[]{click, click, click}; s = new float[]{1f, 1f, 1f}; d = new int[]{0, 110, 110};
                break;
            case "estop": // two heavy thuds; without THUD (API 30) the old pattern stays
                if (thud < 0) return null;
                p = new int[]{thud, thud}; s = new float[]{1f, 1f}; d = new int[]{0, 60};
                break;
            default: // "ok" and anything new
                p = new int[]{click}; s = new float[]{0.7f}; d = new int[]{0};
                break;
        }
        if (!v.areAllPrimitivesSupported(p)) return null;
        VibrationEffect.Composition c = VibrationEffect.startComposition();
        for (int i = 0; i < p.length; i++) c.addPrimitive(p[i], s[i], d[i]);
        return c.compose();
    }
}
