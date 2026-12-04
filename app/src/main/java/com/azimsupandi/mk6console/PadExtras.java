package com.azimsupandi.mk6console;

import android.annotation.SuppressLint;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.lights.Light;
import android.hardware.lights.LightState;
import android.hardware.lights.LightsManager;
import android.hardware.lights.LightsRequest;
import android.os.Build;
import android.os.CombinedVibration;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.InputDevice;
import android.view.MotionEvent;

import org.json.JSONObject;

import java.util.List;

/**
 * Game controller extras the browser gamepad API cannot reach: rumble, the light bar (Android 12+),
 * and the touchpad of a PS4 / PS5 controller (finger position and click).
 * Everything is best effort: a controller or phone that does not offer a feature reports it as missing.
 */
final class PadExtras {

    private final Context ctx;
    private Object lightSession; // LightsManager.LightsSession, kept open while a colour is set (closing restores the default)
    private int lightDev = -1;
    private boolean lightLogged;
    private int lightSets;

    PadExtras(Context ctx) {
        this.ctx = ctx;
    }

    private boolean listed;
    private String lastPick = "?";

    /** The connected game controller (not its touchpad or motion sensor half), or null. Sony controllers first. */
    private InputDevice pad() {
        InputDevice best = null;
        int bestScore = 0;
        StringBuilder all = listed ? null : new StringBuilder("Input devices:");
        for (int id : InputDevice.getDeviceIds()) {
            InputDevice d = InputDevice.getDevice(id);
            if (d == null) continue;
            int s = d.getSources();
            String n = d.getName() == null ? "" : d.getName();
            String ln = n.toLowerCase();
            if (all != null) all.append(String.format(" [%s src %08X %04X:%04X%s]", n, s, d.getVendorId(), d.getProductId(), d.isVirtual() ? " virtual" : ""));
            if (d.isVirtual()) continue;
            int score = 0;
            // some phones show a PS4 controller as one device named "... Touchpad" (sticks, buttons and touchpad together):
            // a name only rules a device out when it has no gamepad or joystick part
            boolean padBits = (s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
            if (!padBits && (ln.contains("touchpad") || ln.contains("motion"))) continue;
            if (ln.contains("touchpad") || ln.contains("motion")) score -= 1;
            if ((s & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD) score += 4;
            if ((s & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK) score += 4;
            if ((s & InputDevice.SOURCE_CLASS_JOYSTICK) != 0) score += 2;
            if (d.getVendorId() == 0x054C) score += 3;
            if (ln.contains("controller") || ln.contains("gamepad") || ln.contains("dualshock") || ln.contains("dualsense")) score += 1;
            if (score >= 4 && score > bestScore) {
                best = d;
                bestScore = score;
            }
        }
        String pick = best == null ? "" : best.getName() + "#" + best.getId();
        if (all != null) {
            listed = true;
            if (!pick.equals(lastPick)) {
                if (best == null) ConnLog.add(all.toString());
                ConnLog.add(best == null ? "Gamepad: no controller found" : "Gamepad: using " + best.getName());
            }
        }
        lastPick = pick;
        return best;
    }

    /** True for a touchpad click / pointer event from a game controller's touchpad (never for its sticks or buttons). */
    static boolean isPadTouch(MotionEvent e) {
        int src = e.getSource();
        boolean pointer = (src & InputDevice.SOURCE_CLASS_POINTER) != 0 || (src & InputDevice.SOURCE_CLASS_POSITION) != 0;
        if (!pointer) return false;
        if ((src & InputDevice.SOURCE_TOUCHSCREEN) == InputDevice.SOURCE_TOUCHSCREEN) return false;
        InputDevice d = e.getDevice();
        if (d == null) return false;
        String n = d.getName() == null ? "" : d.getName().toLowerCase();
        int ds = d.getSources();
        boolean pad = (ds & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (ds & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
        return n.contains("touchpad") || (pad && d.getVendorId() == 0x054C);
    }

    /** {"name":..,"rumble":bool,"light":bool,"touch":bool,"api":int} */
    String caps() {
        JSONObject o = new JSONObject();
        try {
            listed = false; // log the device list each time the Gamepad page asks
            InputDevice d = pad();
            o.put("api", Build.VERSION.SDK_INT);
            o.put("name", d == null ? "" : d.getName());
            o.put("rumble", d != null && hasRumble(d));
            o.put("light", d != null && rgbLights(d) > 0);
            boolean touch = false;
            for (int id : InputDevice.getDeviceIds()) {
                InputDevice t = InputDevice.getDevice(id);
                if (t == null || t.getName() == null) continue;
                String n = t.getName().toLowerCase();
                if (!t.isVirtual() && (n.contains("touchpad") || (t.getSources() & InputDevice.SOURCE_TOUCHPAD) == InputDevice.SOURCE_TOUCHPAD)) touch = true;
            }
            o.put("touch", touch);
            o.put("tilt", d != null && accel(d) != null);
        } catch (Exception ignored) {
        }
        return o.toString();
    }

    @SuppressLint("NewApi")
    @SuppressWarnings("deprecation")
    private boolean hasRumble(InputDevice d) {
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager vm = d.getVibratorManager();
            if (vm != null && vm.getVibratorIds().length > 0) return true;
        }
        Vibrator v = d.getVibrator();
        return v != null && v.hasVibrator();
    }

    /** Rumble the controller: strength 1..255, for ms milliseconds. */
    @SuppressLint("NewApi")
    @SuppressWarnings("deprecation")
    void rumble(int strength, int ms) {
        InputDevice d = pad();
        if (d == null) return;
        int amp = Math.max(1, Math.min(255, strength));
        long dur = Math.max(20, Math.min(2000, ms));
        try {
            VibrationEffect fx = VibrationEffect.createOneShot(dur, amp);
            if (Build.VERSION.SDK_INT >= 31) {
                VibratorManager vm = d.getVibratorManager();
                if (vm != null && vm.getVibratorIds().length > 0) {
                    vm.vibrate(CombinedVibration.createParallel(fx));
                    return;
                }
            }
            Vibrator v = d.getVibrator();
            if (v != null && v.hasVibrator()) v.vibrate(fx);
        } catch (Exception e) {
            ConnLog.add("Gamepad rumble failed: " + e.getClass().getSimpleName());
        }
    }

    @SuppressLint("NewApi")
    private int rgbLights(InputDevice d) {
        if (Build.VERSION.SDK_INT < 31) return 0;
        try {
            int n = 0;
            for (Light l : d.getLightsManager().getLights()) if (l.hasRgbControl()) n++;
            return n;
        } catch (Exception e) {
            return 0;
        }
    }

    /** Light bar colour as 0xAARRGGBB; 0 gives the light back to the system (its normal colour). */
    @SuppressLint("NewApi")
    void light(int argb) {
        if (Build.VERSION.SDK_INT < 31) return;
        try {
            InputDevice d = pad();
            if (argb == 0 || d == null || d.getId() != lightDev) closeLight();
            if (d == null) return;
            if (argb == 0) return;
            LightsManager lm = d.getLightsManager();
            List<Light> ls = lm.getLights();
            if (!lightLogged) {
                lightLogged = true;
                StringBuilder sb = new StringBuilder("Gamepad lights on " + d.getName() + ": " + ls.size());
                for (Light l : ls) sb.append(" [").append(l.getName()).append(" type ").append(l.getType()).append(l.hasRgbControl() ? " rgb" : "").append(l.hasBrightnessControl() ? " brightness" : "").append("]");
                ConnLog.add(sb.toString());
            }
            LightsRequest.Builder b = new LightsRequest.Builder();
            int n = 0;
            for (Light l : ls) {
                if (!l.hasRgbControl()) continue;
                b.addLight(l, new LightState.Builder().setColor(argb).build());
                n++;
            }
            if (n == 0) return;
            if (lightSession == null) {
                lightSession = lm.openSession();
                lightDev = d.getId();
            }
            ((LightsManager.LightsSession) lightSession).requestLights(b.build());

        } catch (Exception e) {
            ConnLog.add("Gamepad light failed: " + e.getClass().getSimpleName());
            closeLight();
        }
    }

    @SuppressLint("NewApi")
    void closeLight() {
        if (lightSession == null) return;
        try {
            ((LightsManager.LightsSession) lightSession).close();
        } catch (Exception ignored) {
        }
        lightSession = null;
        lightDev = -1;
    }

    private boolean batLogged;

    /**
     * The controller's own battery: {"pct":0..100,"chg":bool} or {} when nothing says.
     * First the input device (Android 12+), then the Bluetooth battery level Android keeps for paired devices.
     */
    @SuppressLint({"NewApi", "MissingPermission"})
    String battery() {
        JSONObject o = new JSONObject();
        String why = "";
        try {
            InputDevice d = pad();
            if (d == null) return "{}";
            if (Build.VERSION.SDK_INT >= 31) {
                android.hardware.BatteryState b = d.getBatteryState();
                float c = b == null ? Float.NaN : b.getCapacity();
                if (b != null && b.isPresent() && !Float.isNaN(c) && c >= 0) {
                    if (!batLogged) {
                        batLogged = true;
                        ConnLog.add("Gamepad battery: " + Math.round(c * 100) + "% (from the controller)");
                    }
                    o.put("pct", Math.round(c * 100));
                    o.put("chg", b.getStatus() == android.hardware.BatteryState.STATUS_CHARGING);
                    return o.toString();
                }
                why = b == null ? "no battery state" : ("present " + b.isPresent() + ", capacity " + c);
            }
            int lvl = btLevel(d.getName());
            if (lvl >= 0) {
                if (!batLogged) {
                    batLogged = true;
                    ConnLog.add("Gamepad battery: " + lvl + "% (from Bluetooth)");
                }
                o.put("pct", lvl);
                o.put("chg", false);
                return o.toString();
            }
            if (!batLogged) {
                batLogged = true;
                ConnLog.add("Gamepad battery: not reported (" + why + "; Bluetooth level " + lvl + ")");
            }
        } catch (Exception e) {
            if (!batLogged) {
                batLogged = true;
                ConnLog.add("Gamepad battery failed: " + e.getClass().getSimpleName());
            }
        }
        return o.toString();
    }

    /** Battery level Android's Bluetooth keeps for a paired controller (hidden API; -1 when unknown). */
    @SuppressLint("MissingPermission")
    private int btLevel(String inputName) {
        try {
            android.bluetooth.BluetoothManager bm = (android.bluetooth.BluetoothManager) ctx.getSystemService(Context.BLUETOOTH_SERVICE);
            if (bm == null || bm.getAdapter() == null) return -1;
            String want = inputName == null ? "" : inputName.toLowerCase().replace(" touchpad", "").replace(" motion sensors", "");
            for (android.bluetooth.BluetoothDevice bd : bm.getAdapter().getBondedDevices()) {
                String n = bd.getName() == null ? "" : bd.getName().toLowerCase();
                if (!(n.equals(want) || n.contains("wireless controller") || n.contains("dualshock") || n.contains("dualsense"))) continue;
                java.lang.reflect.Method m = bd.getClass().getMethod("getBatteryLevel");
                Object r = m.invoke(bd);
                int v = r instanceof Integer ? (Integer) r : -1;
                if (v >= 0 && v <= 100) return v;
            }
        } catch (Exception ignored) {
        }
        return -1;
    }

    // ---- the controller's own motion sensor: tilt for steering ----
    interface TiltSink {
        void tilt(float x, float y, float z);
    }

    private SensorEventListener tiltL;
    private SensorManager tiltSm;

    @SuppressLint("NewApi")
    private Sensor accel(InputDevice d) {
        if (Build.VERSION.SDK_INT < 31) return null;
        try {
            SensorManager sm = d.getSensorManager();
            return sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        } catch (Exception e) {
            return null;
        }
    }

    @SuppressLint("NewApi")
    void tilt(boolean on, TiltSink sink) {
        if (tiltL != null && tiltSm != null) {
            try {
                tiltSm.unregisterListener(tiltL);
            } catch (Exception ignored) {
            }
        }
        tiltL = null;
        tiltSm = null;
        if (!on || Build.VERSION.SDK_INT < 31) return;
        InputDevice d = pad();
        Sensor a = d == null ? null : accel(d);
        if (a == null) {
            ConnLog.add("Gamepad tilt: the controller reports no motion sensor");
            return;
        }
        tiltSm = d.getSensorManager();
        tiltL = new SensorEventListener() {
            long last;

            @Override
            public void onSensorChanged(SensorEvent e) {
                long now = android.os.SystemClock.uptimeMillis();
                if (now - last < 40 || e.values.length < 3) return;
                last = now;
                sink.tilt(e.values[0], e.values[1], e.values[2]);
            }

            @Override
            public void onAccuracyChanged(Sensor sensor, int accuracy) {
            }
        };
        tiltSm.registerListener(tiltL, a, SensorManager.SENSOR_DELAY_GAME);
    }

    /** Finger position on the touchpad as 0..1 (x left to right, y top to bottom). */
    static float[] norm(MotionEvent e) {
        InputDevice d = e.getDevice();
        float x = e.getX(), y = e.getY();
        if (d != null) {
            InputDevice.MotionRange rx = d.getMotionRange(MotionEvent.AXIS_X, e.getSource());
            InputDevice.MotionRange ry = d.getMotionRange(MotionEvent.AXIS_Y, e.getSource());
            if (rx != null && rx.getRange() > 0) x = (x - rx.getMin()) / rx.getRange();
            if (ry != null && ry.getRange() > 0) y = (y - ry.getMin()) / ry.getRange();
        }
        return new float[]{Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))};
    }
}
