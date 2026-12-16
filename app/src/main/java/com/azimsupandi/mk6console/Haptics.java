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
        return play(v, kind, 1);
    }

    /**
     * Build 273: strength 1 = Light (the old feel), 2 = Normal (about half as strong again), 3 = Strong.
     * Strong always returns false, so the caller plays the longer full-power pattern of {@link #scale}.
     */
    static boolean play(Vibrator v, String kind, int level) {
        if (Build.VERSION.SDK_INT < 30 || v == null || kind == null || level >= 3) return false;
        final int lv = level <= 1 ? 1 : 2;
        final String key = kind + "#" + lv;
        try {
            if (!v.hasVibrator()) return false;
            VibrationEffect e;
            synchronized (CACHE) {
                if (CACHE.containsKey(key)) {
                    e = CACHE.get(key);
                } else {
                    e = build(v, kind, lv == 2 ? 1.5f : 1f);
                    CACHE.put(key, e);
                }
            }
            if (e == null) return false;
            v.vibrate(e);
            return true;
        } catch (RuntimeException ex) {
            return false;
        }
    }

    /** Strength of one primitive: the old value times k, never above 1. */
    static float str(float s, float k) {
        return Math.min(1f, s * k);
    }

    /**
     * The timing pattern for a strength level: the "on" parts (odd places) last longer,
     * 1.5 times for Normal and 2.2 times for Strong; Light keeps the old pattern.
     */
    static long[] scale(long[] pattern, int level) {
        if (pattern == null || level <= 1) return pattern;
        double k = level == 2 ? 1.5 : 2.2;
        long[] out = pattern.clone();
        for (int i = 1; i < out.length; i += 2) out[i] = Math.max(1, Math.round(out[i] * k));
        return out;
    }

    private static VibrationEffect build(Vibrator v, String kind, float k) {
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
            case "slide": // build 273: a sliding pill: a click as it leaves, a light tick as its spring lands
                p = new int[]{click, tick}; s = new float[]{0.7f, 0.8f}; d = new int[]{0, 250};
                break;
            default: // "ok" and anything new
                p = new int[]{click}; s = new float[]{0.7f}; d = new int[]{0};
                break;
        }
        if (!v.areAllPrimitivesSupported(p)) return null;
        VibrationEffect.Composition c = VibrationEffect.startComposition();
        for (int i = 0; i < p.length; i++) c.addPrimitive(p[i], str(s[i], k), d[i]);
        return c.compose();
    }
}
