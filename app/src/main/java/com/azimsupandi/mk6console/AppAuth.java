package com.azimsupandi.mk6console;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;

/**
 * Build 264, App lock: the page draws its own PIN / pattern lock screen; this asks the phone for a fingerprint
 * (or face) or for the phone's own screen lock (the way back when the PIN and the pattern are forgotten).
 * Nothing is stored here: the result goes back to the page as ok / cancel / a reason.
 */
final class AppAuth {
    interface Done { void done(boolean ok, String why); }

    static final int REQ = 48; // MainActivity uses 41-47
    private final Activity act;
    private Done pending;
    private CancellationSignal signal;

    AppAuth(Activity act) { this.act = act; }

    /** "bio" when a fingerprint or face is ready, "dev" when the phone has a screen lock, comma separated. */
    String can() {
        boolean secure = false;
        try {
            KeyguardManager km = (KeyguardManager) act.getSystemService(Context.KEYGUARD_SERVICE);
            secure = km != null && km.isDeviceSecure();
        } catch (RuntimeException ignored) { }
        StringBuilder sb = new StringBuilder();
        if (bioReady(secure)) sb.append("bio");
        if (secure) { if (sb.length() > 0) sb.append(','); sb.append("dev"); }
        return sb.toString();
    }

    private boolean bioReady(boolean secure) {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                BiometricManager bm = act.getSystemService(BiometricManager.class);
                return bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK)
                        == BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT == 29) {
                BiometricManager bm = act.getSystemService(BiometricManager.class);
                return bm != null && bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT == 28) {
                return secure && act.getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
            }
        } catch (RuntimeException ignored) { }
        return false;
    }

    /** bio: fingerprint or face; otherwise the phone's own PIN, pattern or password. */
    void ask(boolean bio, String title, Done done) {
        finish(false, "cancel");
        pending = done;
        String t = title == null || title.isEmpty() ? "Unlock MK6 Console" : title;
        try {
            if (!bio && Build.VERSION.SDK_INT < 29) {
                KeyguardManager km = (KeyguardManager) act.getSystemService(Context.KEYGUARD_SERVICE);
                Intent i = km == null ? null : km.createConfirmDeviceCredentialIntent(t, "Use your phone's screen lock");
                if (i == null) { finish(false, "none"); return; }
                act.startActivityForResult(i, REQ);
                return;
            }
            if (Build.VERSION.SDK_INT < 28) { finish(false, "none"); return; }
            BiometricPrompt.Builder b = new BiometricPrompt.Builder(act).setTitle(t);
            if (bio) {
                b.setSubtitle("Touch the fingerprint sensor");
                if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                b.setNegativeButton("Cancel", act.getMainExecutor(), (dlg, which) -> finish(false, "cancel"));
            } else {
                b.setSubtitle("Use your phone's screen lock");
                if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                else b.setDeviceCredentialAllowed(true);
            }
            signal = new CancellationSignal();
            b.build().authenticate(signal, act.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) { finish(true, "ok"); }

                @Override
                public void onAuthenticationError(int code, CharSequence msg) {
                    boolean cancel = code == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED
                            || code == BiometricPrompt.BIOMETRIC_ERROR_CANCELED;
                    finish(false, cancel ? "cancel" : (msg == null ? "error" : msg.toString()));
                }
            });
        } catch (RuntimeException e) {
            finish(false, "error");
        }
    }

    /** the result of the phone's screen lock on Android 8 and 9 */
    void result(boolean ok) { finish(ok, ok ? "ok" : "cancel"); }

    private void finish(boolean ok, String why) {
        signal = null;
        Done d = pending;
        pending = null;
        if (d != null) d.done(ok, why);
    }
}
