package com.azimsupandi.mk6console;

import android.Manifest;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.graphics.drawable.Icon;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.input.InputManager;
import android.media.AudioManager;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.util.Base64;
import android.graphics.Color;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Hosts the MK6 Console web UI (assets/index.html) in a WebView and exposes
 * native features to it through the {@code MK6Bridge} JavaScript interface.
 *
 * JS -> native: MK6Bridge.start/send/stop/stats/haptic/tilt/immersive/battery/btOn/
 *               btSettings/exportFile/importFile/pickWallpaper/autoBackup/
 *               shortcuts/theme/textZoom/shareFile
 * native -> JS: window.onHubState, onAppEvent, onTilt, onFileResult,
 *               onImportText, onWallpaper, openModel, onSharedModel
 */
public class MainActivity extends Activity {

    private static final String PAGE = "file:///android_asset/index.html";
    private static final String ASSET_PREFIX = "file:///android_asset/";
    private static final String REPO_URL = "https://github.com/azimsupandi-png/";
    private static final String RELEASE_API = "https://api.github.com/repos/azimsupandi-png/mk6-console-releases/releases/tags/latest";
    private static final String MODEL_ID = "[A-Za-z0-9_-]{1,40}";
    private static final String BACKUP_NAME = "MK6-Console-backup.json";
    /* Build 343 (Azim: "Could not read that file (over 1 MB)"): model photos travel inside backups and model files
       (up to about 600 KB each), so a backup with two photos passed the old 1 MB limit and both Back up now and Restore
       refused it. Files up to 16 MB are now read, written and shared. */
    private static final int MAX_IMPORT_BYTES = 16 * 1024 * 1024;
    private static final int MAX_WALLPAPER_PX = 1600;
    private static final long TILT_MIN_MS = 16L;

    private static final int REQ_BLUETOOTH = 41;
    private static final int REQ_EXPORT = 42;
    private static final int REQ_IMPORT = 43;
    private static final int REQ_WALL = 44;
    private static final int REQ_SCAN = 45;
    private static final int REQ_CAMERA = 46;
    private static final int REQ_MIC = 47;
    private static final int REQ_WD = 48;
    private VoiceInput voice;
    /** A camera request from the page waiting for the Android camera permission. */
    private PermissionRequest pendingCam;
    /** Photos and videos from the Camera widget being written to the gallery, by id. */
    private final java.util.Map<Integer, Object[]> media = new java.util.HashMap<>();
    private int mediaSeq = 0;

    private WebView web;
    private FrameLayout root;
    private boolean barLight;
    private int barColor = 0xFF1B1E23;
    private String pendingShared;
    private HubLink mk6;
    /** Build 280: a LEGO remote 88010 used as a controller (no outputs; only its buttons). */
    private LegoHub legoRemote;
    private int legoRemoteState = DirectHub.CLOSED;
    private BleInspector inspector;
    private Vibrator vibrator;
    /** Build 293: Volume Down is an E-Stop key too (set from the page). */
    private volatile boolean volBoth;
    // Build 294: Settings › Connection › Wifi direct (old phone as a WiFi camera without a router)
    private WifiDirect wifiDirect;
    private String[] pendingWd;
    /** Build 273: vibration strength from Settings (1 Light, 2 Normal, 3 Strong); set by the page. */
    private volatile int hapLevel = 2;
    /** Build 274: one vibration per touch (see HapticGate). */
    private final HapticGate hapGate = new HapticGate();
    private PadExtras padX;
    private boolean padTouchOn;
    private SensorManager sm;

    private boolean pageReady;
    private boolean fullScreen = true;
    /** Build 377: where the camera holes are, for the page; see readCutout. Written on the main thread, read by the bridge. */
    private volatile String cutout = "";
    private boolean tiltOn;
    private long lastTilt;
    private boolean btReceiverOn;

    private HubSpec pendingSpec;
    /** A crash of the app or of its screen, for the page's Error log (read once by MK6Bridge.lastCrash). */
    private volatile String pendingCrash;
    /** The activity the crash handler stops hubs through (one handler per process, installed once). */
    private static volatile MainActivity live;
    private static boolean crashGuardOn;
    private String pendingModel;
    private String pendingExport;
    private String pendingWall;

    private final BroadcastReceiver btReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (!BluetoothAdapter.ACTION_STATE_CHANGED.equals(intent.getAction())) return;
            int state = intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, Integer.MIN_VALUE);
            if (state == BluetoothAdapter.STATE_ON) notifyApp("bt1");
            boolean goingOff = state == BluetoothAdapter.STATE_OFF || state == BluetoothAdapter.STATE_TURNING_OFF;
            if (goingOff) {
                notifyApp("bt0");
                boolean wasActive = mk6.isActive();
                mk6.destroy();
                if (wasActive) notifyApp("btoff");
            }
        }
    };

    // ---- Game controller added / removed, straight from Android (BrickController 2 issue #251: a pad switched
    // off while a stick was held kept the motors running until the browser noticed, late or never).
    private InputManager inputMgr;
    /** Ids of the game controllers seen: a removed device can no longer be asked what it was. */
    private final java.util.Set<Integer> padIds = new java.util.HashSet<>();

    private static boolean isPad(android.view.InputDevice d) {
        if (d == null || d.isVirtual()) return false;
        int s = d.getSources();
        return (s & android.view.InputDevice.SOURCE_GAMEPAD) == android.view.InputDevice.SOURCE_GAMEPAD
                || (s & android.view.InputDevice.SOURCE_JOYSTICK) == android.view.InputDevice.SOURCE_JOYSTICK;
    }

    private final InputManager.InputDeviceListener padL = new InputManager.InputDeviceListener() {
        @Override
        public void onInputDeviceAdded(int id) {
            android.view.InputDevice d = android.view.InputDevice.getDevice(id);
            if (!isPad(d) || !padIds.add(id)) return;
            ConnLog.add("Gamepad connected (Android): " + d.getName());
            padAdded();
        }

        @Override
        public void onInputDeviceRemoved(int id) {
            if (!padIds.remove(id)) return;
            ConnLog.add("Gamepad gone (Android): gamepad outputs released");
            if (web != null && pageReady) web.evaluateJavascript("window.mk6NativePadGone&&window.mk6NativePadGone(" + padIds.size() + ")", null);
        }

        @Override
        public void onInputDeviceChanged(int id) {
            // a device that only now says it is a game controller counts as added
            android.view.InputDevice d = android.view.InputDevice.getDevice(id);
            if (isPad(d) && padIds.add(id)) {
                ConnLog.add("Gamepad connected (Android): " + d.getName());
                padAdded();
            }
        }
    };

    private void padAdded() {
        // give the radio room while the pad pairs (never while anything moves); needs testing on real hardware
        try {
            mk6.quietForPad(Mk6Advertiser.PAD_QUIET_MS);
        } catch (RuntimeException ignored) {
        }
        if (web != null && pageReady) web.evaluateJavascript("window.mk6NativePadAdded&&window.mk6NativePadAdded()", null);
    }

    private void watchPads() {
        inputMgr = (InputManager) getSystemService(Context.INPUT_SERVICE);
        if (inputMgr == null) return;
        try {
            for (int id : inputMgr.getInputDeviceIds()) if (isPad(inputMgr.getInputDevice(id))) padIds.add(id);
            inputMgr.registerInputDeviceListener(padL, null);
        } catch (RuntimeException e) {
            ConnLog.add("Gamepad watch not available: " + e.getClass().getSimpleName());
        }
    }

    private final SensorEventListener tiltL = new SensorEventListener() {
        @Override
        public void onSensorChanged(SensorEvent event) {
            long now = SystemClock.uptimeMillis();
            if (now - lastTilt < TILT_MIN_MS) return;
            lastTilt = now;
            int rotation;
            try {
                rotation = getWindowManager().getDefaultDisplay().getRotation() * 90;
            } catch (RuntimeException e) {
                rotation = 0;
            }
            String js = String.format(Locale.US, "window.onTilt&&window.onTilt(%.2f,%.2f,%d,%.2f)",
                    event.values[0], event.values[1], rotation, event.values[2]);
            web.evaluateJavascript(js, null);
        }

        @Override
        public void onAccuracyChanged(Sensor sensor, int accuracy) {
        }
    };

    // ---------------------------------------------------------------- lifecycle

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        registerBackCallback();
        if (BuildConfig.DEBUG && getIntent() != null && getIntent().getBooleanExtra("mk6_bktest", false)) backupSelfTest();
        if (BuildConfig.DEBUG && getIntent() != null && getIntent().getBooleanExtra("mk6_pick", false)) {
            Intent pi = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            pi.addCategory(Intent.CATEGORY_OPENABLE);
            pi.setType("*/*");
            startActivityForResult(pi, REQ_IMPORT);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            try {
                WindowManager.LayoutParams lp = getWindow().getAttributes();
                lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                        ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                        : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
                getWindow().setAttributes(lp);
            } catch (RuntimeException ignored) {
            }
        }
        // build 265: a turn fades between the two screens instead of spinning a picture of the old one
        try {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.rotationAnimation = WindowManager.LayoutParams.ROTATION_ANIMATION_CROSSFADE;
            getWindow().setAttributes(lp);
        } catch (RuntimeException ignored) {
        }

        BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = bm != null ? bm.getAdapter() : null;
        inspector = new BleInspector(adapter);
        mk6 = new HubLink(this, adapter, state -> {
            // The safety watchdog is an app event, not a link state: the hub stays connected.
            if ("watchdog".equals(state)) notifyApp("watchdog");
            else notifyPage(state);
        });
        // build 268: a smart motor's position, for the channel settings (zero / centre / end here)
        mk6.setPosListener((h, port, ticks) -> {
            if (web == null) return;
            String js = "window.onHallPos&&window.onHallPos(" + h + "," + port + "," + ticks + ")";
            web.post(() -> web.evaluateJavascript(js, null));
        });
        // build 280: the hub's own news (its button, a tip-over, a stuck motor)
        mk6.setEventListener((h, kind, port) -> {
            if (web == null || kind == null || !kind.matches("[a-z]{1,10}")) return;
            String js = "window.onHubEvent&&window.onHubEvent(" + h + ",'" + kind + "'," + port + ")";
            web.post(() -> web.evaluateJavascript(js, null));
        });

        installCrashGuard();

        try {
            registerReceiver(btReceiver, new IntentFilter(BluetoothAdapter.ACTION_STATE_CHANGED));
            btReceiverOn = true;
        } catch (RuntimeException e) {
            btReceiverOn = false;
        }

        root = new FrameLayout(this);
        root.setBackgroundColor(barColor);
        makeWeb();
        lastOrient = getResources().getConfiguration().orientation;
        setContentView(root);
        setupEdgeToEdge();

        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        padX = new PadExtras(this);
        watchPads();
        // A model shortcut (or a shared file) is acted on once, when it is really tapped. Android hands the
        // same old intent back when the app is reopened from Recents or rebuilt after it was closed in the
        // background; acting on it again switched to the shortcut's model (other wiring, other hubs) by itself.
        boolean fresh = savedInstanceState == null
                && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
        if (fresh) {
            readModelExtra(getIntent());
            readSharedFile(getIntent());
        } else {
            getIntent().removeExtra("model");
            getIntent().setData(null);
            getIntent().removeExtra(Intent.EXTRA_STREAM);
        }
        web.loadUrl(PAGE);
    }

    /**
     * Uncaught exception anywhere in the app: neutral to every hub first, then the stack trace is kept
     * for the next start, then Android's own handler ends the app (see CrashGuard). Also reads the note
     * a crash left last time: the whole report goes to the connection log, its first line to the Error log.
     */
    private void installCrashGuard() {
        live = this;
        File f = new File(getFilesDir(), "last_crash.txt");
        String last = CrashGuard.take(f);
        if (last != null) {
            ConnLog.add("The app crashed last time (every motor was sent stop first):\n" + last.trim());
            pendingCrash = CrashGuard.firstLine(last);
        }
        if (crashGuardOn) return;
        crashGuardOn = true;
        Thread.setDefaultUncaughtExceptionHandler(CrashGuard.handler(MainActivity::panicStop, f,
                Thread.getDefaultUncaughtExceptionHandler()));
    }

    /** From the crash handler: neutral to every hub, quickly (about half a second at most). */
    private static void panicStop() {
        MainActivity a = live;
        HubLink link = a != null ? a.mk6 : null;
        if (link == null) return;
        java.util.function.LongConsumer sleep = ms -> {
            try {
                Thread.sleep(ms);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        };
        if (android.os.Looper.myLooper() == android.os.Looper.getMainLooper()) {
            link.panic(sleep);
            return;
        }
        // crashed on another thread: the main thread still runs, and the hubs belong to it
        java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
        try {
            a.runOnUiThread(() -> {
                try {
                    link.panic(sleep);
                } finally {
                    done.countDown();
                }
            });
            done.await(800, java.util.concurrent.TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (RuntimeException ignored) {
        }
    }

    /** The WebView's render process is gone: throw the dead WebView away and load the page in a new one. */
    private void rebuildWeb(WebView dead) {
        boolean current = dead == web;
        try {
            root.removeView(dead);
            dead.destroy();
        } catch (RuntimeException ignored) {
        }
        if (!current) return;
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED); // the page that held the screen still is gone
        makeWeb();
        root.requestApplyInsets();
        web.loadUrl(PAGE);
    }

    /** Makes the WebView that shows the page (again after its render process died) and puts it under root. */
    private void makeWeb() {
        pageReady = false;
        web = new WebView(this);
        root.addView(web, 0, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        web.setHapticFeedbackEnabled(false);
        web.setLongClickable(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // build 251: the WiFi camera widget shows an http picture (an old phone on the same WiFi) in the page
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                deliverModel();
                deliverShared();
                debugJs(getIntent());
            }

            /**
             * The page's render process crashed or was killed by Android (memory). The page cannot send
             * frames any more, so stop every hub now (neutral first, as a normal stop), note it for the
             * Error log, and bring the page back in a new WebView. True = the app handled it and lives on.
             */
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                boolean crashed = detail != null && detail.didCrash();
                String why = "The screen " + (crashed ? "crashed" : "was closed by Android to free memory")
                        + ", so every motor was stopped and the screen was reloaded";
                ConnLog.add("WebView render process gone (" + (crashed ? "crash" : "killed") + "): motors stopped, reloading the page");
                try {
                    mk6.stop();
                } catch (RuntimeException e) {
                    ConnLog.add("Stop after render crash failed: " + e.getClass().getSimpleName());
                }
                pendingCrash = why;
                rebuildWeb(view);
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Keep navigation inside the bundled app.
                return !request.getUrl().toString().startsWith(ASSET_PREFIX);
            }
        });
        // Camera widget: the page asks for the camera (getUserMedia); Android asks the user once
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean video = false;
                    for (String r : request.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) video = true;
                    if (!video) { request.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                        return;
                    }
                    if (pendingCam != null) { try { pendingCam.deny(); } catch (RuntimeException ignored) { } }
                    pendingCam = request;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingCam == request) pendingCam = null;
            }
        });
        web.addJavascriptInterface(new Bridge(), "MK6Bridge");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        readModelExtra(intent);
        deliverModel();
        readSharedFile(intent);
        if (pageReady) debugJs(intent);
    }

    /** Debug builds only (CI on an emulator): run the JS in extra "mk6_js" and log its result (tag MK6TEST). */
    private void debugJs(Intent i) {
        if (!BuildConfig.DEBUG || i == null || web == null) return;
        String js = i.getStringExtra("mk6_js");
        if (js == null) return;
        i.removeExtra("mk6_js");
        web.postDelayed(() -> web.evaluateJavascript(js, v -> android.util.Log.i("MK6TEST", "js=" + v)), i.getIntExtra("mk6_delay", 0));
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.resumeTimers();
        }
        notifyApp("resume");
        if (!mk6.isActive() && pendingSpec == null) notifyPage("stopped");
    }

    @Override
    protected void onPause() {
        // Safety: never keep driving a model while the app is in the background.
        mk6.stop();
        if (padX != null) {
            padX.closeLight();
            padX.tilt(false, null);
        }
        if (inspector != null) inspector.stop();
        if (voice != null) voice.close();
        setTilt(false);
        // Battery: no page timers or rendering while the app is in the background.
        if (web != null) {
            // build 257: the page gathers its saves; write the last changes now, before its timers stop
            try {
                web.evaluateJavascript("window.mk6Flush&&mk6Flush()", null);
            } catch (RuntimeException ignored) {
            }
            web.onPause();
            web.pauseTimers();
        }
        super.onPause();
    }

    private void remoteJs(String kind, int port) {
        if (web == null) return;
        String js = "window.onLegoRemote&&window.onLegoRemote('" + kind + "'," + port + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    @Override
    protected void onDestroy() {
        if (btReceiverOn) {
            try {
                unregisterReceiver(btReceiver);
            } catch (RuntimeException ignored) {
            }
            btReceiverOn = false;
        }
        setTilt(false);
        if (wifiDirect != null) wifiDirect.close();
        phoneClose();
        if (legoRemote != null) {
            legoRemote.close();
            legoRemote = null;
        }
        if (inputMgr != null) {
            try {
                inputMgr.unregisterInputDeviceListener(padL);
            } catch (RuntimeException ignored) {
            }
        }
        mk6.destroy();
        if (live == this) live = null;
        super.onDestroy();
    }

    // ---- PS4 / PS5 touchpad click: only the click is taken (window.onPadTouch('c')), while the page asks for it.
    // Nothing else from the touchpad is touched: holding the pointer or hiding it stopped the sticks and buttons reaching the page.
    private boolean padTouch(android.view.MotionEvent e) {
        if (!padTouchOn || web == null || !pageReady || !PadExtras.isPadTouch(e)) return false;
        int a = e.getActionMasked();
        if (a == android.view.MotionEvent.ACTION_BUTTON_PRESS) {
            web.evaluateJavascript("window.onPadTouch&&window.onPadTouch('c',0,0)", null);
            return true;
        }
        // the click's own down / up / release must not click the page under the pointer
        return a == android.view.MotionEvent.ACTION_BUTTON_RELEASE || a == android.view.MotionEvent.ACTION_DOWN || a == android.view.MotionEvent.ACTION_UP;
    }

    @Override
    public boolean dispatchGenericMotionEvent(android.view.MotionEvent e) {
        if (padTouch(e)) return true;
        padHat(e);
        return super.dispatchGenericMotionEvent(e);
    }

    // ---- D-pad: some controllers send it only as the hat axes. Passed to the page as buttons 12-15
    // (up, down, left, right), the same way as L3 / R3, so a mapped D-pad works either way.
    private int hatBits = 0;
    private void padHat(android.view.MotionEvent e) {
        if (web == null || !pageReady) return;
        if ((e.getSource() & android.view.InputDevice.SOURCE_JOYSTICK) != android.view.InputDevice.SOURCE_JOYSTICK) return;
        if (e.getActionMasked() != android.view.MotionEvent.ACTION_MOVE) return;
        float hx = e.getAxisValue(android.view.MotionEvent.AXIS_HAT_X), hy = e.getAxisValue(android.view.MotionEvent.AXIS_HAT_Y);
        int bits = (hy < -0.5f ? 1 : 0) | (hy > 0.5f ? 2 : 0) | (hx < -0.5f ? 4 : 0) | (hx > 0.5f ? 8 : 0);
        if (bits == hatBits) return;
        StringBuilder js = new StringBuilder("if(window.mk6PadKey){");
        for (int i = 0; i < 4; i++) {
            int m = 1 << i;
            if ((bits & m) != (hatBits & m)) js.append("mk6PadKey(").append(12 + i).append(',').append((bits & m) != 0).append(",'h');");
        }
        js.append('}');
        if (hatBits == 0 && bits != 0 && padKeysSeen.add(-1)) ConnLog.add("Gamepad D-pad: hat axes");
        hatBits = bits;
        web.evaluateJavascript(js.toString(), null);
    }

    @Override
    public boolean dispatchTouchEvent(android.view.MotionEvent e) {
        if (padTouch(e)) return true;
        return super.dispatchTouchEvent(e);
    }

    private void padCapture() {
        if (web == null) return;
        try {
            if (web.hasPointerCapture()) web.releasePointerCapture();
        } catch (Exception ignored) {
        }
    }

    /**
     * Volume Up is the emergency stop while the app is open: one press turns E-Stop on (the page
     * releases it only from its red banner). The key never changes the volume here. Since build 294 Volume Down
     * is E-Stop too, always (Settings › Sound changes the phone's volume instead).
     */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_UP && web != null && pageReady) {
            if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
                ConnLog.add("Volume Up: E-Stop");
                web.evaluateJavascript("window.mk6VolUp&&window.mk6VolUp()", null);
            }
            return true;
        }
        // Build 294: Volume Down turns E-Stop on too, always
        if (event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_DOWN && web != null && pageReady) {
            if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
                ConnLog.add("Volume Down: E-Stop");
                web.evaluateJavascript("window.mk6VolUp&&window.mk6VolUp('Volume Down')", null);
            }
            return true;
        }
        // D-pad keys from a controller (some send the D-pad as keys, and Android turns the hat into keys when
        // the page does not take it): passed to the page as buttons 12-15 and kept from moving the page focus.
        int dk = event.getKeyCode();
        int didx = dk == KeyEvent.KEYCODE_DPAD_UP ? 12 : dk == KeyEvent.KEYCODE_DPAD_DOWN ? 13 : dk == KeyEvent.KEYCODE_DPAD_LEFT ? 14 : dk == KeyEvent.KEYCODE_DPAD_RIGHT ? 15 : -1;
        if (didx >= 0 && web != null && pageReady && fromPad(event)) {
            if (event.getRepeatCount() == 0 && (event.getAction() == KeyEvent.ACTION_DOWN || event.getAction() == KeyEvent.ACTION_UP)) {
                boolean dn = event.getAction() == KeyEvent.ACTION_DOWN;
                if (dn && padKeysSeen.add(dk)) ConnLog.add("Gamepad key: " + KeyEvent.keyCodeToString(dk));
                web.evaluateJavascript("window.mk6PadKey&&window.mk6PadKey(" + didx + "," + dn + ",'k')", null);
            }
            return true;
        }
        // Gamepad buttons: the first press of each key is logged (to tell which code a controller sends),
        // and the stick buttons are also passed to the page directly, for controllers whose L3 / R3
        // never reach the page's gamepad buttons 10 and 11.
        if (KeyEvent.isGamepadButton(event.getKeyCode()) && web != null && pageReady && event.getRepeatCount() == 0) {
            int kc = event.getKeyCode();
            boolean down = event.getAction() == KeyEvent.ACTION_DOWN;
            if (down && padKeysSeen.add(kc)) ConnLog.add("Gamepad key: " + KeyEvent.keyCodeToString(kc));
            int idx = kc == KeyEvent.KEYCODE_BUTTON_THUMBL ? 10 : kc == KeyEvent.KEYCODE_BUTTON_THUMBR ? 11 : -1;
            if (idx >= 0 && (down || event.getAction() == KeyEvent.ACTION_UP)) {
                web.evaluateJavascript("window.mk6PadKey&&window.mk6PadKey(" + idx + "," + down + ")", null);
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private static boolean fromPad(KeyEvent e) {
        int src = e.getSource();
        if ((src & android.view.InputDevice.SOURCE_GAMEPAD) == android.view.InputDevice.SOURCE_GAMEPAD) return true;
        if ((src & android.view.InputDevice.SOURCE_JOYSTICK) == android.view.InputDevice.SOURCE_JOYSTICK) return true;
        android.view.InputDevice d = e.getDevice();
        if (d == null || d.isVirtual()) return false;
        int ds = d.getSources();
        return (ds & android.view.InputDevice.SOURCE_GAMEPAD) == android.view.InputDevice.SOURCE_GAMEPAD
                || (ds & android.view.InputDevice.SOURCE_JOYSTICK) == android.view.InputDevice.SOURCE_JOYSTICK;
    }

    private final java.util.Set<Integer> padKeysSeen = new java.util.HashSet<>();

    /** Back before Android 13 (and whenever the system still calls it): the same logic as the callback below. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();
    }

    /**
     * Android 13+ (predictive back, android:enableOnBackInvokedCallback="true"): back arrives here instead of
     * onBackPressed(). The callback stays registered; at the page's root it hands over to the system default.
     */
    private void registerBackCallback() {
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        } catch (RuntimeException e) {
            ConnLog.add("Back callback not registered: " + e.getClass().getSimpleName());
        }
    }

    /** Back goes up one screen inside the app; it only leaves the app from Home. */
    private void handleBack() {
        if (web == null || !pageReady) {
            systemBack();
            return;
        }
        web.evaluateJavascript("(window.mk6Back&&window.mk6Back())?1:0", result -> {
            if (!"1".equals(result)) systemBack();
        });
    }

    /**
     * The system's own back at the page's root, as before (Android 12+ moves the app to the background, older
     * versions finish it). Activity.onBackPressed() does that without going back through our callback.
     */
    @SuppressWarnings("deprecation")
    private void systemBack() {
        super.onBackPressed();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyFull();
            padCapture();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_CAMERA) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            PermissionRequest r = pendingCam;
            pendingCam = null;
            if (r != null) {
                try {
                    if (ok) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else r.deny();
                } catch (RuntimeException ignored) {
                }
            }
            return;
        }
        if (requestCode == REQ_MIC + 1) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (!ok) sendVoice("{\"type\":\"error\",\"code\":9}");
            return;
        }
        if (requestCode == REQ_MIC) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) voiceInput().start(); else sendVoice("{\"type\":\"error\",\"code\":9}");
            return;
        }
        if (requestCode == REQ_WD) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            String[] w = pendingWd;
            pendingWd = null;
            if (ok && w != null) wd().start(w[0], w[1]);
            else if (w != null) sendWd("{\"type\":\"state\",\"state\":\"error\",\"why\":\"perm\"}");
            return;
        }
        if (requestCode == REQ_SCAN) {
            boolean ok = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) inspector.start();
            else ConnLog.add("Scan: permission refused");
            return;
        }
        if (requestCode != REQ_BLUETOOTH) return;
        boolean all = grantResults.length > 0;
        for (int g : grantResults) if (g != PackageManager.PERMISSION_GRANTED) all = false;
        if (all && pendingSpec != null) {
            mk6.start(pendingSpec);
            checkOtherSenders(pendingSpec);
        } else {
            ConnLog.add("Bluetooth permission refused");
            notifyPage("denied");
        }
        pendingSpec = null;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == AppAuth.REQ) { authHelper().result(resultCode == RESULT_OK); return; }

        if (requestCode == REQ_WALL) {
            String slot = pendingWall;
            pendingWall = null;
            if (slot != null && resultCode == RESULT_OK && data != null && data.getData() != null) {
                Uri uri = data.getData();
                new Thread(() -> notifyWall(slot, loadWallpaper(uri))).start();
                return;
            }
            notifyWall(slot != null ? slot : "p", null);
            return;
        }

        if (requestCode != REQ_EXPORT && requestCode != REQ_IMPORT) return;
        String kind = requestCode == REQ_EXPORT ? "export" : "import";
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            pendingExport = null;
            notifyFile(kind, "cancel");
            return;
        }
        Uri uri = data.getData();
        lastFileWhy = "";
        try {
            if (requestCode == REQ_EXPORT) {
                String text = pendingExport != null ? pendingExport : "";
                pendingExport = null;
                try (OutputStream os = getContentResolver().openOutputStream(uri, "wt")) {
                    if (os == null) throw new IOException("no stream");
                    os.write(text.getBytes(StandardCharsets.UTF_8));
                }
                notifyFile("export", "ok");
            } else {
                String text = null;
                Exception readErr = null;
                try {
                    text = readLimited(uri);
                } catch (Exception e) {
                    readErr = e;
                }
                if (text == null) {
                    // build 342: one of our own backups can still be read through the media store by its name
                    String nm = shownName(uri);
                    if (nm != null && nm.matches("MK6_backup_.*\\.json")) {
                        String own = readOwnBackup(nm);
                        if (own != null) { text = own; ConnLog.add("Import: read " + nm + " from Download/MK6/backup"); }
                    }
                }
                if (text == null && readErr != null) throw readErr;
                if (text == null) {
                    ConnLog.add("Import: could not read the file (missing, or over 16 MB)");
                    notifyFile("import", "fail");
                    return;
                }
                ConnLog.add("Import: read " + text.length() + " characters");
                if (BuildConfig.DEBUG) android.util.Log.i("MK6TEST", "import read " + text.length() + " from " + uri);
                String js = "window.onImportText&&window.onImportText(" + JSONObject.quote(text) + ")";
                web.post(() -> web.evaluateJavascript(js, null));
            }
        } catch (Exception e) {
            lastFileWhy = e.getClass().getSimpleName();
            if (BuildConfig.DEBUG) android.util.Log.i("MK6TEST", kind + " failed " + e + " from " + uri);
            ConnLog.add(kind + " failed: " + e.getClass().getSimpleName() + (e.getMessage() != null ? " " + e.getMessage() : "") + " (" + uri.getAuthority() + ")");
            notifyFile(kind, "fail");
        }
    }

    // ---------------------------------------------------------------- helpers

    /** Full screen hides the system bars; otherwise the page sits between them (edge-to-edge, padded by insets). */
    @SuppressWarnings("deprecation")
    private void applyFull() {
        int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN;
        if (fullScreen) {
            flags |= View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
        }
        if (barLight && Build.VERSION.SDK_INT < 30) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        try {
            getWindow().getDecorView().setSystemUiVisibility(flags);
        } catch (RuntimeException ignored) {
        }
        applyBarLook();
        if (root != null) root.requestApplyInsets();
    }

    /** Status / navigation bar icons dark on the light theme, light on the dark theme. */
    private void applyBarLook() {
        if (root != null) root.setBackgroundColor(barColor);
        if (Build.VERSION.SDK_INT >= 30) {
            try {
                WindowInsetsController c = getWindow().getInsetsController();
                if (c != null) {
                    int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    c.setSystemBarsAppearance(barLight ? mask : 0, mask);
                }
            } catch (RuntimeException ignored) {
            }
        }
    }

    @SuppressWarnings("deprecation")
    private void setupEdgeToEdge() {
        try {
            if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            if (Build.VERSION.SDK_INT >= 29) {
                getWindow().setNavigationBarContrastEnforced(false);
                getWindow().setStatusBarContrastEnforced(false);
            }
        } catch (RuntimeException ignored) {
        }
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int l = 0, t = 0, r = 0, b = 0;
            if (!fullScreen) {
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets in = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    l = in.left; t = in.top; r = in.right; b = in.bottom;
                } else {
                    l = insets.getSystemWindowInsetLeft(); t = insets.getSystemWindowInsetTop();
                    r = insets.getSystemWindowInsetRight(); b = insets.getSystemWindowInsetBottom();
                }
            }
            web.setPadding(0, 0, 0, 0);
            FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) web.getLayoutParams();
            if (lp.leftMargin != l || lp.topMargin != t || lp.rightMargin != r || lp.bottomMargin != b) {
                lp.setMargins(l, t, r, b);
                web.setLayoutParams(lp);
            }
            // Full screen off: the page already sits between the bars (the margins above), so the WebView must not
            // also get the bar insets - newer WebViews turn them into CSS safe-area padding and the page would be
            // padded twice (an empty band above the navigation buttons).
            readCutout(insets);
            if (!fullScreen) {
                if (Build.VERSION.SDK_INT >= 30) return WindowInsets.CONSUMED;
                WindowInsets c = insets.consumeSystemWindowInsets();
                if (Build.VERSION.SDK_INT >= 28) c = c.consumeDisplayCutout();
                return c;
            }
            return insets;
        });
    }

    /**
     * Build 377: the page knows how wide the strip beside the front camera is (CSS safe area), but not where in it the hole
     * sits, so the whole strip stayed empty. This is the hole itself, as Android tells it: "[left,top,right,bottom],..." in
     * the pixels of the page. Android calls this again when the phone is turned, also from one side straight to the other,
     * which changes no size; the page is told then. Full screen off: the page lies beside the hole, there is nothing to tell.
     */
    private void readCutout(WindowInsets insets) {
        StringBuilder o = new StringBuilder();
        if (fullScreen && Build.VERSION.SDK_INT >= 28) {
            android.view.DisplayCutout c = insets.getDisplayCutout();
            float d = getResources().getDisplayMetrics().density;
            if (c != null) for (android.graphics.Rect q : c.getBoundingRects()) {
                o.append(o.length() > 0 ? "," : "").append('[').append(Math.floor(q.left / d)).append(',').append(Math.floor(q.top / d))
                        .append(',').append(Math.ceil(q.right / d)).append(',').append(Math.ceil(q.bottom / d)).append(']');
            }
        }
        String now = o.toString();
        if (now.equals(cutout)) return;
        cutout = now;
        if (web != null && pageReady) web.post(() -> web.evaluateJavascript("window.mk6Cutout&&mk6Cutout()", null));
    }

    private void buzz(long[] pattern) {
        buzz(pattern, false);
    }

    /** full: play the "on" parts at full power where the phone can set the power (Strong vibration). */
    private void buzz(long[] pattern, boolean full) {
        if (vibrator == null || !vibrator.hasVibrator()) return;
        try {
            if (full && vibrator.hasAmplitudeControl()) {
                int[] amp = new int[pattern.length];
                for (int i = 1; i < amp.length; i += 2) amp[i] = 255;
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, amp, -1));
            } else {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
            }
        } catch (RuntimeException ignored) {
        }
    }

    private void requestStart(HubSpec spec) {
        if (Build.VERSION.SDK_INT >= 31) {
            java.util.ArrayList<String> need = new java.util.ArrayList<>();
            if (spec.advMods().length > 0
                    && checkSelfPermission(Manifest.permission.BLUETOOTH_ADVERTISE) != PackageManager.PERMISSION_GRANTED) {
                need.add(Manifest.permission.BLUETOOTH_ADVERTISE);
            }
            if (spec.hallCount() > 0
                    && checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                need.add(Manifest.permission.BLUETOOTH_CONNECT);
            }
            if (!need.isEmpty()) {
                pendingSpec = spec;
                requestPermissions(need.toArray(new String[0]), REQ_BLUETOOTH);
                return;
            }
        }
        mk6.start(spec);
        checkOtherSenders(spec);
    }

    /**
     * A short scan (about 2.5 s) alongside connecting: warns the page ("otherphone") when another phone or app
     * sends Mould King adverts (company 0xFFF0) nearby. Uses the scan permission only if it is already granted,
     * and never blocks or delays connecting. Needs testing that a phone receives those adverts.
     */
    private void checkOtherSenders(HubSpec spec) {
        if (inspector == null || spec == null || spec.advMods().length == 0) return;
        String perm = Build.VERSION.SDK_INT >= 31 ? Manifest.permission.BLUETOOTH_SCAN
                : Manifest.permission.ACCESS_FINE_LOCATION;
        if (checkSelfPermission(perm) != PackageManager.PERMISSION_GRANTED) {
            ConnLog.add("Other-sender check skipped: no permission to scan");
            return;
        }
        final OtherSenderCheck c = new OtherSenderCheck(Mk6Advertiser.connectPayloads(spec.advMods()));
        boolean ok;
        try {
            ok = inspector.startCheck(c, OtherSenderCheck.SCAN_MS, () -> {
                ConnLog.add(c.summary());
                if (c.found()) notifyApp("otherphone");
            });
        } catch (RuntimeException e) {
            ok = false;
        }
        if (ok) ConnLog.add("Checking for other Mould King senders nearby");
    }

    /** Starts the Bluetooth inspector scan, asking for the scan permission first when needed. */
    private void requestScan() {
        String perm = Build.VERSION.SDK_INT >= 31 ? Manifest.permission.BLUETOOTH_SCAN
                : Manifest.permission.ACCESS_FINE_LOCATION;
        if (checkSelfPermission(perm) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{perm}, REQ_SCAN);
            return;
        }
        inspector.start();
    }

    private void setTilt(boolean on) {
        if (on == tiltOn) return;
        if (sm == null) sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sm == null) {
            if (on) notifyApp("notilt");
            return;
        }
        if (on) {
            Sensor accel = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (accel == null) {
                notifyApp("notilt");
                return;
            }
            sm.registerListener(tiltL, accel, SensorManager.SENSOR_DELAY_GAME);
            tiltOn = true;
        } else {
            sm.unregisterListener(tiltL);
            tiltOn = false;
        }
    }

    /** 6 values per hub (1..3 hubs: 6, 12 or 18) comma separated, clamped to -100..100. */
    private static int[] parseFrame(String s) {
        if (s == null) return null;
        String[] parts = s.split(",");
        if (parts.length < 6 || parts.length > 6 * Mk6Advertiser.MAX_HUBS || parts.length % 6 != 0) return null;
        int[] out = new int[parts.length];
        try {
            for (int i = 0; i < parts.length; i++) {
                out[i] = Math.max(-100, Math.min(100, Integer.parseInt(parts[i].trim())));
            }
            return out;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    volatile String lastFileWhy = "";
    private String readLimited(Uri uri) throws IOException {
        InputStream in0;
        try {
            in0 = getContentResolver().openInputStream(uri);
        } catch (IOException | RuntimeException e) {
            // build 342: some file pickers hand over a document that only opens as a file descriptor
            ConnLog.add("Read: openInputStream " + e.getClass().getSimpleName() + ", trying the file descriptor");
            android.content.res.AssetFileDescriptor afd = getContentResolver().openAssetFileDescriptor(uri, "r");
            in0 = afd != null ? afd.createInputStream() : null;
        }
        try (InputStream in = in0) {
            if (in == null) { lastFileWhy = "no data"; return null; }
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) {
                bos.write(buf, 0, n);
                if (bos.size() > MAX_IMPORT_BYTES) { lastFileWhy = "over 16 MB"; return null; }
            }
            return new String(bos.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /** Decode, downscale (max 1600 px), apply EXIF rotation, return a JPEG data URL. */
    private String loadWallpaper(Uri uri) {
        try {
            ContentResolver cr = getContentResolver();
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inJustDecodeBounds = true;
            try (InputStream in = cr.openInputStream(uri)) {
                if (in == null) return null;
                BitmapFactory.decodeStream(in, null, opts);
            }
            if (opts.outWidth <= 0 || opts.outHeight <= 0) return null;

            int sample = 1;
            while (Math.max(opts.outWidth, opts.outHeight) / (sample * 2) >= MAX_WALLPAPER_PX) {
                sample *= 2;
            }
            opts.inJustDecodeBounds = false;
            opts.inSampleSize = sample;

            Bitmap bmp;
            try (InputStream in = cr.openInputStream(uri)) {
                if (in == null) return null;
                bmp = BitmapFactory.decodeStream(in, null, opts);
            }
            if (bmp == null) return null;

            int rotation = 0;
            try (InputStream in = cr.openInputStream(uri)) {
                if (in != null) {
                    int o = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
                    if (o == ExifInterface.ORIENTATION_ROTATE_90) rotation = 90;
                    else if (o == ExifInterface.ORIENTATION_ROTATE_180) rotation = 180;
                    else if (o == ExifInterface.ORIENTATION_ROTATE_270) rotation = 270;
                }
            } catch (Exception ignored) {
                // No EXIF info: keep as-is.
            }

            float scale = Math.min(1f, MAX_WALLPAPER_PX / (float) Math.max(bmp.getWidth(), bmp.getHeight()));
            Matrix m = new Matrix();
            if (scale < 1f) m.postScale(scale, scale);
            if (rotation != 0) m.postRotate(rotation);
            if (scale < 1f || rotation != 0) {
                bmp = Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
            }

            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 80, bos);
            return "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
        } catch (Exception | OutOfMemoryError e) {
            return null;
        }
    }

    /** Writes Downloads/MK6-Console-backup.json (Android 10+), replacing the previous one. */
    private boolean writeBackup(String json) {
        if (json == null || Build.VERSION.SDK_INT < 29) return false;
        try {
            byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
            if (bytes.length == 0 || bytes.length > MAX_IMPORT_BYTES) return false;
            ContentResolver cr = getContentResolver();
            Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            try {
                cr.delete(collection,
                        MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?",
                        new String[]{BACKUP_NAME, Environment.DIRECTORY_DOWNLOADS + "/"});
            } catch (RuntimeException ignored) {
            }
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, BACKUP_NAME);
            v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri item = cr.insert(collection, v);
            if (item == null) return false;
            try (OutputStream os = cr.openOutputStream(item, "wt")) {
                if (os == null) return false;
                os.write(bytes);
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Dated backups in Download/MK6/backup: writes one file, keeps the newest "keep" files of ours.
     *  Build 342 (Azim: "backup cannot be done"): an existing file of ours with that name is written over in place
     *  (no delete + insert); if Android will not create the name (a file of that name the app does not own, for
     *  example from before a reinstall), the backup gets the same day's name with the time added; "wt" falls back to
     *  "w" + truncate (some phones refuse "wt"); every failing step is written to the connection log, and the reason
     *  goes to the app's message. */
    private static final String BK_DIR = Environment.DIRECTORY_DOWNLOADS + "/MK6/backup/";
    volatile String lastBackupWhy = "";
    private void bkLog(String step, Exception e) {
        String why = step + ": " + e.getClass().getSimpleName() + (e.getMessage() != null ? " " + e.getMessage() : "");
        if (why.length() > 160) why = why.substring(0, 160);
        lastBackupWhy = why;
        ConnLog.add("Backup " + why);
    }
    private Uri ownBackup(ContentResolver cr, String name) {
        try (Cursor c = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{MediaStore.MediaColumns._ID},
                MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + "=?",
                new String[]{BK_DIR, name}, null)) {
            if (c != null && c.moveToFirst()) return ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(0));
        } catch (Exception e) {
            bkLog("find", e);
        }
        // Android names our file "MK6_backup_<day> (1).json" when another file (not ours, e.g. from before a reinstall)
        // already has the name: find that one too, so the same day's backups do not pile up as (2), (3)...
        if (name.endsWith(".json")) try (Cursor c = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{MediaStore.MediaColumns._ID},
                MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE ?",
                new String[]{BK_DIR, name.substring(0, name.length() - 5) + " (%).json"}, MediaStore.MediaColumns.DATE_MODIFIED + " DESC")) {
            if (c != null && c.moveToFirst()) return ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, c.getLong(0));
        } catch (Exception e) {
            bkLog("find (n)", e);
        }
        return null;
    }
    private boolean writeBytes(ContentResolver cr, Uri u, byte[] bytes) {
        try (OutputStream os = cr.openOutputStream(u, "wt")) {
            if (os == null) throw new IOException("no stream (wt)");
            os.write(bytes);
            return true;
        } catch (Exception e) {
            bkLog("write wt", e);
        }
        try (ParcelFileDescriptor pfd = cr.openFileDescriptor(u, "w")) {
            if (pfd == null) throw new IOException("no file (w)");
            try (FileOutputStream os = new FileOutputStream(pfd.getFileDescriptor())) {
                os.getChannel().truncate(0);
                os.write(bytes);
                os.getFD().sync();
            }
            return true;
        } catch (Exception e) {
            bkLog("write w", e);
        }
        return false;
    }
    private Uri newBackup(ContentResolver cr, String name) {
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, BK_DIR);
        try {
            Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) lastBackupWhy = "insert: refused";
            return u;
        } catch (Exception e) {
            bkLog("insert", e);
            return null;
        }
    }
    boolean writeDatedBackup(String json, String name, int keep) {
        lastBackupWhy = "";
        if (json == null || name == null) { lastBackupWhy = "no data"; return false; }
        if (Build.VERSION.SDK_INT < 29) { lastBackupWhy = "needs Android 10"; return false; }
        if (!name.matches("MK6_backup_[0-9]{4}-[0-9]{2}-[0-9]{2}\\.json")) { lastBackupWhy = "bad name"; return false; }
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        if (bytes.length == 0 || bytes.length > MAX_IMPORT_BYTES) { lastBackupWhy = "too large (" + (bytes.length / 1024) + " KB)"; ConnLog.add("Backup: " + lastBackupWhy); return false; }
        ContentResolver cr = getContentResolver();
        String saved = name;
        boolean ok = false;
        Uri item = ownBackup(cr, name);
        if (item != null) ok = writeBytes(cr, item, bytes);
        if (!ok) {
            if (item != null) try { cr.delete(item, null, null); } catch (Exception e) { bkLog("delete", e); }
            item = newBackup(cr, name);
            if (item == null) {
                saved = name.replace(".json", "_" + new java.text.SimpleDateFormat("HHmmss", Locale.US).format(new java.util.Date()) + ".json");
                item = newBackup(cr, saved);
            }
            if (item != null) {
                ok = writeBytes(cr, item, bytes);
                if (!ok) try { cr.delete(item, null, null); } catch (Exception ignored) { }
            }
        }
        if (!ok) {
            ConnLog.add("Backup failed: " + lastBackupWhy);
            return false;
        }
        // keep the newest ones (names sort by date)
        JSONArray all = listDatedBackups();
        for (int i = Math.max(1, keep); i < all.length(); i++) {
            try {
                cr.delete(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                        MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?",
                        new String[]{all.getJSONObject(i).getString("n"), BK_DIR});
            } catch (Exception ignored) {
            }
        }
        ConnLog.add("Backup saved: " + saved + " (" + Math.max(1, bytes.length / 1024) + " KB)");
        return true;
    }

    /** Debug builds only (CI on an emulator): back up twice under today's name, read it back, list. Log tag MK6TEST. */
    private void backupSelfTest() {
        new Thread(() -> {
            String d = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new java.util.Date());
            String name = "MK6_backup_" + d + ".json";
            String json = "{\"app\":\"mk6console\",\"version\":3,\"profiles\":[{\"name\":\"Test\",\"cfg\":{}}],\"t\":" + System.currentTimeMillis() + "}";
            boolean a = writeDatedBackup(json, name, 4);
            android.util.Log.i("MK6TEST", "first=" + a + " why=" + lastBackupWhy);
            // build 343: the second backup is 3 MB, like a backup with model photos (the old limit was 1 MB)
            StringBuilder big = new StringBuilder(3200000);
            while (big.length() < 3000000) big.append("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/");
            String json2 = json.replace("Test", "Test two").replace("\"cfg\":{}", "\"cfg\":{\"photo\":\"data:image/jpeg;base64," + big + "\"}");
            boolean b = writeDatedBackup(json2, name, 4);
            android.util.Log.i("MK6TEST", "second=" + b + " why=" + lastBackupWhy);
            JSONArray l = listDatedBackups();
            android.util.Log.i("MK6TEST", "list=" + l);
            String back = null;
            try { back = readOwnBackup(l.length() > 0 ? l.getJSONObject(0).getString("n") : name); } catch (Exception ignored) { }
            android.util.Log.i("MK6TEST", "readback=" + (json2.equals(back) ? "same " + json2.length() + " chars" : "DIFFERENT " + (back == null ? "null" : back.length() + " chars")));
            android.util.Log.i("MK6TEST", "done");
        }).start();
    }

    /** The file's name as the picker shows it, or null. */
    private String shownName(Uri uri) {
        try (Cursor c = getContentResolver().query(uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {
        }
        String last = uri.getLastPathSegment();
        if (last != null && last.contains("/")) last = last.substring(last.lastIndexOf('/') + 1);
        return last;
    }

    /** Text of one of our own backups (for the self-test and a restore that does not need the file picker). */
    String readOwnBackup(String name) {
        if (Build.VERSION.SDK_INT < 29 || name == null) return null;
        Uri u = ownBackup(getContentResolver(), name);
        if (u == null) return null;
        try {
            return readLimited(u);
        } catch (Exception e) {
            ConnLog.add("Backup read " + name + ": " + e.getClass().getSimpleName());
            return null;
        }
    }

    /** [{"n":"MK6_backup_2026-12-01.json","s":48123}, ...] newest first; only files this app wrote are visible. */
    private JSONArray listDatedBackups() {
        JSONArray out = new JSONArray();
        if (Build.VERSION.SDK_INT < 29) return out;
        try (Cursor c = getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                new String[]{MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE},
                MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + " LIKE 'MK6_backup_%'",
                new String[]{BK_DIR}, MediaStore.MediaColumns.DISPLAY_NAME + " DESC")) {
            if (c != null) while (c.moveToNext()) {
                JSONObject o = new JSONObject();
                o.put("n", c.getString(0));
                o.put("s", c.getLong(1));
                out.put(o);
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    private void readModelExtra(Intent intent) {
        if (intent == null) return;
        String model = intent.getStringExtra("model");
        if (model != null && model.matches(MODEL_ID)) pendingModel = model;
        intent.removeExtra("model");
    }

    /** A model file opened or shared from another app (WhatsApp, Files, e-mail…). */
    private void readSharedFile(Intent intent) {
        if (intent == null) return;
        Uri uri = null;
        String action = intent.getAction();
        if (Intent.ACTION_VIEW.equals(action)) uri = intent.getData();
        else if (Intent.ACTION_SEND.equals(action)) {
            Object o = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (o instanceof Uri) uri = (Uri) o;
        }
        if (uri == null) return;
        if ("mk6console".equals(uri.getScheme())) {
            // the QR code of another phone, opened by this phone's camera; the page asks before it joins
            intent.setData(null);
            try {
                String h = uri.getQueryParameter("h"), p = uri.getQueryParameter("p"), c = uri.getQueryParameter("c");
                if (h != null && h.matches("\\d{1,3}(\\.\\d{1,3}){3}") && p != null && p.matches("\\d{4,5}") && c != null && c.matches("\\d{6}")) {
                    pendingLink = "'" + h + "','" + p + "','" + c + "'";
                    deliverShared();
                }
            } catch (RuntimeException ignored) {
            }
            return;
        }
        final Uri u = uri;
        intent.setData(null);
        intent.removeExtra(Intent.EXTRA_STREAM);
        new Thread(() -> {
            String text = null;
            try {
                text = readLimited(u);
            } catch (Exception ignored) {
            }
            final String t = text;
            runOnUiThread(() -> {
                if (t == null) {
                    notifyApp("sharefail");
                    return;
                }
                pendingShared = t;
                deliverShared();
            });
        }).start();
    }

    // ---- build 383: the direct link with another phone (PhoneLink.java); what happens there goes to window.onPhone ----
    private volatile PhoneLink phone;
    private String pendingLink;

    private synchronized PhoneLink phoneNew() {
        phoneClose();
        final PhoneLink[] me = new PhoneLink[1];
        me[0] = new PhoneLink((what, data) -> {
            WebView w = web;
            if (w == null || phone != me[0]) return;
            String js = "window.onPhone&&window.onPhone('" + what + "'," + JSONObject.quote(data) + ")";
            w.post(() -> {
                if (phone == me[0]) w.evaluateJavascript(js, null);
            });
        });
        phone = me[0];
        return me[0];
    }

    private synchronized void phoneClose() {
        PhoneLink p = phone;
        phone = null;
        if (p != null) p.close();
    }

    private void deliverShared() {
        if (pageReady && pendingLink != null && web != null) {
            String js = "window.onPhoneLink&&window.onPhoneLink(" + pendingLink + ")";
            pendingLink = null;
            web.post(() -> web.evaluateJavascript(js, null));
        }
        if (!pageReady || pendingShared == null || web == null) return;
        String js = "window.onSharedModel&&window.onSharedModel(" + JSONObject.quote(pendingShared) + ")";
        pendingShared = null;
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private void deliverModel() {
        if (!pageReady || pendingModel == null || web == null) return;
        String js = "window.openModel&&window.openModel(" + JSONObject.quote(pendingModel) + ")";
        pendingModel = null;
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private Intent modelIntent(String id) {
        Intent i = new Intent(this, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.putExtra("model", id);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return i;
    }

    private ShortcutInfo shortcutFor(String prefix, String id, String name) {
        String label = name != null && !name.trim().isEmpty() ? name.trim() : "Model";
        String shortLabel = label.length() > 10 ? label.substring(0, 10) : label;
        return new ShortcutInfo.Builder(this, prefix + id)
                .setShortLabel(shortLabel)
                .setLongLabel(label)
                .setIcon(Icon.createWithResource(this, R.mipmap.ic_launcher))
                .setIntent(modelIntent(id))
                .build();
    }

    // ---------------------------------------------------------------- native -> JS

    private void notifyPage(String state) {
        if (web == null) return;
        web.post(() -> web.evaluateJavascript("window.onHubState&&window.onHubState('" + state + "')", null));
    }

    private void notifyApp(String event) {
        if (web == null) return;
        web.post(() -> web.evaluateJavascript("window.onAppEvent&&window.onAppEvent('" + event + "')", null));
    }

    private void notifyFile(String kind, String result) {
        if (web == null) return;
        web.post(() -> web.evaluateJavascript(
                "window.onFileResult&&window.onFileResult('" + kind + "','" + result + "')", null));
    }

    private void notifyWall(String slot, String dataUrl) {
        if (web == null) return;
        String js = "window.onWallpaper&&window.onWallpaper(" + JSONObject.quote(slot) + ","
                + (dataUrl == null ? "null" : JSONObject.quote(dataUrl)) + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    // build 265: hide the page while the phone turns, until it has laid itself out for the new shape (at most 600 ms),
    // so the old portrait or landscape screen is never drawn squeezed into the new one
    private int lastOrient = 0;
    private final Runnable showWeb = () -> { if (web != null) web.setAlpha(1f); };

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        if (web != null && lastOrient != 0 && c.orientation != lastOrient) {
            web.setAlpha(0f);
            web.removeCallbacks(showWeb);
            web.postDelayed(showWeb, 600);
        }
        lastOrient = c.orientation;
        super.onConfigurationChanged(c);
    }

    private void layoutReady() {
        if (web == null || web.getAlpha() >= 1f) return;
        // build 266: show it only once the WebView has a whole frame of the new layout to draw (no half-painted, black lower part)
        try {
            web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long requestId) {
                    if (web == null) return;
                    web.removeCallbacks(showWeb);
                    web.postOnAnimation(showWeb);
                }
            });
        } catch (RuntimeException e) {
            web.removeCallbacks(showWeb);
            web.postOnAnimation(showWeb);
        }
    }

    // build 264, App lock: fingerprint or the phone's own screen lock, for the page's lock screen
    private AppAuth appAuth;

    private AppAuth authHelper() {
        if (appAuth == null) appAuth = new AppAuth(this);
        return appAuth;
    }

    private void notifyAuth(boolean ok, String why) {
        if (web == null) return;
        String js = "window.onAppAuth&&window.onAppAuth(" + ok + "," + JSONObject.quote(why == null ? "" : why) + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    // ---------------------------------------------------------------- JS bridge

    private VoiceInput voiceInput() {
        if (voice == null) voice = new VoiceInput(this, this::sendVoice);
        return voice;
    }

    private void sendVoice(String json) {
        if (web == null) return;
        web.evaluateJavascript("window.mk6Voice&&window.mk6Voice(" + json + ")", null);
    }

    private WifiDirect wd() {
        if (wifiDirect == null) wifiDirect = new WifiDirect(this, this::sendWd);
        return wifiDirect;
    }

    private void sendWd(String json) {
        if (web == null) return;
        String js = "window.mk6Wd&&window.mk6Wd(" + json + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private String wdPerm() {
        return Build.VERSION.SDK_INT >= 33 ? "android.permission.NEARBY_WIFI_DEVICES" : Manifest.permission.ACCESS_FINE_LOCATION;
    }

    private static final int MAX_CLIP = 70000;

    private final class Bridge {

        /** Camera widget: start writing a photo ("image/jpeg") or a video ("video/mp4", "video/webm") into
         *  Pictures/MK6 or Movies/MK6. Returns an id for mediaChunk/mediaEnd, or 0 when it cannot be saved. */
        @JavascriptInterface
        public int mediaBegin(String name, String mime) {
            if (Build.VERSION.SDK_INT < 29 || name == null || mime == null) return 0;
            if (!name.matches("[A-Za-z0-9_.-]{1,80}")) return 0;
            boolean vid = mime.startsWith("video/");
            if (!vid && !mime.startsWith("image/")) return 0;
            try {
                ContentResolver cr = getContentResolver();
                Uri col = vid ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, (vid ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/MK6");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri item = cr.insert(col, v);
                if (item == null) return 0;
                OutputStream os = cr.openOutputStream(item, "w");
                if (os == null) { cr.delete(item, null, null); return 0; }
                synchronized (media) {
                    int id = ++mediaSeq;
                    media.put(id, new Object[]{item, os});
                    return id;
                }
            } catch (Exception e) {
                return 0;
            }
        }

        @JavascriptInterface
        public boolean mediaChunk(int id, String b64) {
            Object[] m;
            synchronized (media) { m = media.get(id); }
            if (m == null || b64 == null) return false;
            try {
                ((OutputStream) m[1]).write(Base64.decode(b64, Base64.DEFAULT));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** Finishes the file (ok) or throws it away. */
        @JavascriptInterface
        public boolean mediaEnd(int id, boolean ok) {
            Object[] m;
            synchronized (media) { m = media.remove(id); }
            if (m == null) return false;
            ContentResolver cr = getContentResolver();
            Uri item = (Uri) m[0];
            try {
                ((OutputStream) m[1]).close();
            } catch (Exception e) {
                ok = false;
            }
            try {
                if (!ok) { cr.delete(item, null, null); return false; }
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                cr.update(item, v, null, null);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** @param mods comma separated hub indices, e.g. "0" or "0,1" */
        @JavascriptInterface
        public void start(String mods) {
            HubSpec parsed = HubSpec.parse(mods);
            runOnUiThread(() -> {
                if (parsed == null) {
                    ConnLog.add("Start refused: bad hub list '" + mods + "'");
                    notifyPage("error");
                } else requestStart(parsed);
            });
        }

        /** @param frame 6 comma separated channel values -100..100 per hub (up to 3 hubs) */
        @JavascriptInterface
        public void send(String frame) {
            int[] parsed = parseFrame(frame);
            if (parsed == null) return;
            runOnUiThread(() -> mk6.setFrame(parsed));
        }

        /** Link diagnostics for the Hub screen (JSON text). */
        @JavascriptInterface
        public String stats() {
            final String[] out = {"{}"};
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    out[0] = mk6.stats();
                } finally {
                    done.countDown();
                }
            });
            try {
                done.await(300, java.util.concurrent.TimeUnit.MILLISECONDS);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            return out[0];
        }

        /** Build 280: what each hub reports about itself (JSON array in hub-list order; null for 6.0 / 4.0 hubs). */
        @JavascriptInterface
        public String hubInfo() {
            final String[] out = {"[]"};
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    out[0] = mk6.info();
                } finally {
                    done.countDown();
                }
            });
            try {
                done.await(200, java.util.concurrent.TimeUnit.MILLISECONDS);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            return out[0];
        }

        /** Build 280: connect the LEGO remote 88010 at this address (empty: disconnect). Its buttons come as window.onLegoRemote. */
        @JavascriptInterface
        public void remoteConnect(String address) {
            final String a = address == null ? "" : address.trim().toUpperCase(java.util.Locale.ROOT);
            if (!a.isEmpty() && !a.matches("([0-9A-F]{2}:){5}[0-9A-F]{2}")) return;
            runOnUiThread(() -> {
                if (legoRemote != null) {
                    legoRemote.close();
                    legoRemote = null;
                }
                legoRemoteState = DirectHub.CLOSED;
                if (a.isEmpty()) {
                    remoteJs("state", 2);
                    return;
                }
                legoRemote = new LegoHub(MainActivity.this, a, 0, 0, new DirectHub.Listener() {
                    @Override
                    public void onState(DirectHub hub, int state, String msg) {
                        if (hub != legoRemote) return;
                        legoRemoteState = state;
                        if (state == DirectHub.CLOSED) ConnLog.add("LEGO remote " + a + ": closed" + (msg != null ? " (" + msg + ")" : ""));
                        remoteJs("state", state);
                    }

                    @Override
                    public void onSmartPorts(DirectHub hub, boolean[] smart) {
                    }

                    @Override
                    public void onPosition(DirectHub hub, int port, long ticks) {
                    }

                    @Override
                    public void onEvent(DirectHub hub, String kind, int port) {
                        if (hub != legoRemote || kind == null || !kind.matches("[a-z]{1,10}")) return;
                        remoteJs(kind, port);
                    }
                });
                legoRemote.connect();
            });
        }

        /** Build 280: the remote's state: {"st":0 connecting / 1 on / 2 off, "bat":%} */
        @JavascriptInterface
        public String remoteState() {
            LegoHub r = legoRemote;
            int bat = -1;
            if (r != null && legoRemoteState == DirectHub.ACTIVE) {
                try {
                    bat = new org.json.JSONObject(r.info()).optInt("bat", -1);
                } catch (org.json.JSONException ignored) {
                }
            }
            return "{\"st\":" + (r == null ? DirectHub.CLOSED : legoRemoteState) + ",\"bat\":" + bat + "}";
        }

        /** Build 280: store a new name in a connected LEGO hub (h = position in the hub list). */
        @JavascriptInterface
        public boolean hubRename(int h, String name) {
            if (name == null || name.length() > 40) return false;
            final boolean[] out = {false};
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    out[0] = mk6.rename(h, name);
                } finally {
                    done.countDown();
                }
            });
            try {
                done.await(200, java.util.concurrent.TimeUnit.MILLISECONDS);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            return out[0];
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(() -> mk6.stop());
        }

        /** Battery saver: true while every output has been 0 for a few seconds. */
        @JavascriptInterface
        public void idle(boolean on) {
            runOnUiThread(() -> mk6.setIdle(on));
        }

        /** Options for the H4.0 / H6.0 hubs: stall protection, servo ports and end stops (JSON, see HubLink.configure). */
        @JavascriptInterface
        public void hallConfig(String json) {
            if (json == null || json.length() > 4000) return;
            runOnUiThread(() -> mk6.configure(json));
        }

        /** Build 268: ask where a smart motor is (h = position of the hub in the hub list); answer in onHallPos. */
        @JavascriptInterface
        public void hallPos(int h, int port) {
            runOnUiThread(() -> mk6.requestPosition(h, port));
        }

        /** Build 292: LEGO hubs: find a motor's ends (turn slowly each way until it stops); port -1 stops it. */
        @JavascriptInterface
        public void hubFindEnds(int h, int port) {
            if (port < -1 || port > 5) return;
            runOnUiThread(() -> mk6.findEnds(h, port));
        }

        /** Build 350: LEGO hubs: the next push on this port turns the motor by this many degrees; 0 forgets it. */
        @JavascriptInterface
        public void hubTurn(int h, int port, int degrees) {
            if (h < 0 || h > 5 || port < 0 || port > 5 || degrees < 0 || degrees > 3600) return;
            runOnUiThread(() -> mk6.turnBy(h, port, degrees));
        }

        /** Build 360: colour of a LEGO hub's own light (LEGO's colour number 0-10); -1 = the hub's own colour in the app again. */
        @JavascriptInterface
        public void hubLight(int h, int colour) {
            if (h < 0 || h > 5 || colour < -1 || colour > 10) return;
            runOnUiThread(() -> mk6.light(h, colour));
        }

        /** Build 309: Mi Robot Builder: one-second drive test (X forward, Y in the middle). False when it can't run now. */
        @JavascriptInterface
        public boolean hubTest(int h) {
            if (h < 0 || h > 5) return false;
            final boolean[] out = {false};
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    out[0] = mk6.test(h);
                } finally {
                    done.countDown();
                }
            });
            try {
                done.await(500, java.util.concurrent.TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return out[0];
        }

        /** Build 310: Mi Robot Builder port test: motor id 1-4 a quarter turn (dir 1 / -1), dir 0 stops. */
        @JavascriptInterface
        public boolean hubMotorTest(int h, int id, int dir) {
            if (h < 0 || h > 5 || id < 1 || id > 4 || dir < -1 || dir > 1) return false;
            final boolean[] out = {false};
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    out[0] = mk6.motorTest(h, id, dir);
                } finally {
                    done.countDown();
                }
            });
            try {
                done.await(500, java.util.concurrent.TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return out[0];
        }

        /** Build 312: Mi Robot Builder: send a message typed as hex (bytes after 0x55); blocked groups refused. */
        @JavascriptInterface
        public boolean hubSendRaw(int h, String hex) {
            if (h < 0 || h > 5 || hex == null || hex.length() > 80) return false;
            final boolean[] out = {false};
            final java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> {
                try {
                    out[0] = mk6.sendRaw(h, hex);
                } finally {
                    done.countDown();
                }
            });
            try {
                done.await(500, java.util.concurrent.TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return out[0];
        }

        /** Build 268: make where the smart motor is now its zero (command 8). */
        @JavascriptInterface
        public void hallZero(int h, int port) {
            runOnUiThread(() -> mk6.zero(h, port));
        }

        /** Build 268: an open-source licence text from assets/licenses (file name only), or "". */
        @JavascriptInterface
        public String licence(String name) {
            if (name == null || !name.matches("[a-z0-9-]{1,40}\\.txt")) return "";
            try (java.io.InputStream in = getAssets().open("licenses/" + name)) {
                java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) > 0 && b.size() < 65536) b.write(buf, 0, n);
                return b.toString("UTF-8");
            } catch (java.io.IOException e) {
                return "";
            }
        }

        /** Build 260 · hub ID for MK 6.0 / 4.0 hubs: "7ba7" (default) or "ae18". Used from the next start. */
        @JavascriptInterface
        public void hubId(String id) {
            if (id == null || id.length() > 8) return;
            runOnUiThread(() -> Mk6Advertiser.setHubId(id));
        }

        /** A crash of the app (last run) or of its screen, once, for the Error log; "" when there is none. */
        @JavascriptInterface
        public String lastCrash() {
            String c = pendingCrash;
            pendingCrash = null;
            return c == null ? "" : c;
        }

        /** Connection log text (newest last). */
        @JavascriptInterface
        public String log() {
            return ConnLog.dump();
        }

        @JavascriptInterface
        public void clearLog() {
            ConnLog.clear();
        }

        /** Voice commands: is a speech recogniser on this phone? */
        @JavascriptInterface
        public boolean voiceAvail() {
            return android.speech.SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        /** Voice commands: listen once (asks for the microphone the first time). */
        @JavascriptInterface
        public void voiceStart() {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                    return;
                }
                voiceInput().start();
            });
        }

        /** Voice commands turned on: ask for the microphone now (not later, while driving). */
        @JavascriptInterface
        public void voicePrep() {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC + 1);
            });
        }

        @JavascriptInterface
        public void voiceStop() {
            runOnUiThread(() -> { if (voice != null) voice.stop(); });
        }

        /** A line from the page for the connection log (gamepad checks). */
        @JavascriptInterface
        public void logNote(String line) {
            if (line == null) return;
            ConnLog.add(line.length() > 200 ? line.substring(0, 200) : line);
        }

        /** Starts a 30 s Bluetooth scan for the inspector. */
        @JavascriptInterface
        public void scanStart() {
            runOnUiThread(() -> requestScan());
        }

        @JavascriptInterface
        public void scanStop() {
            runOnUiThread(() -> inspector.stop());
        }

        /** Inspector results as JSON text. */
        @JavascriptInterface
        public String scanResults() {
            return inspector.json();
        }

        @JavascriptInterface
        public void haptic(String kind) {
            if (!hapGate.allow(kind, android.os.SystemClock.uptimeMillis())) return;
            final long[] pattern = HapticGate.pattern(kind);
            final int lv = hapLevel;
            // Android 11+: crisper composed primitives where the phone supports them, else the timing pattern
            runOnUiThread(() -> {
                if (!Haptics.play(vibrator, kind, lv)) buzz(Haptics.scale(pattern, lv), lv >= 3);
            });
        }

        /** Build 293: Volume Down also turns E-Stop on. Since build 294 it always does; kept so older pages still work. */
        @JavascriptInterface
        public void volBoth(boolean on) {
            volBoth = on;
        }

        /** Build 294: Settings › Sound › System volume: the phone's media volume, 0 to 100. */
        @JavascriptInterface
        public int sysVol() {
            try {
                AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (am == null) return -1;
                int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                if (max <= 0) return -1;
                return Math.round(am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100f / max);
            } catch (RuntimeException e) {
                return -1;
            }
        }

        @JavascriptInterface
        public void setSysVol(int pct) {
            int p = Math.max(0, Math.min(100, pct));
            runOnUiThread(() -> {
                try {
                    AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
                    if (am == null) return;
                    int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                    am.setStreamVolume(AudioManager.STREAM_MUSIC, Math.round(p * max / 100f), 0);
                } catch (RuntimeException ignored) {
                    // Do Not Disturb can refuse a volume change
                }
            });
        }

        /** Build 294: Settings › Connection › Bluetooth on: the phone asks the player to turn it on. */
        @JavascriptInterface
        public void btEnable() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE));
                } catch (RuntimeException e) {
                    try {
                        startActivity(new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS));
                    } catch (RuntimeException ignored) {
                    }
                }
            });
        }

        /** Build 294: Wifi direct on. Answers through window.mk6Wd. */
        @JavascriptInterface
        public void wdStart(String name, String pass) {
            if (name == null || pass == null || !name.matches("DIRECT-[A-Za-z0-9-]{2,24}") || !pass.matches("[A-Za-z0-9]{8,20}")) return;
            runOnUiThread(() -> {
                String perm = wdPerm();
                if (checkSelfPermission(perm) != PackageManager.PERMISSION_GRANTED) {
                    pendingWd = new String[]{name, pass};
                    requestPermissions(new String[]{perm}, REQ_WD);
                    return;
                }
                wd().start(name, pass);
            });
        }

        @JavascriptInterface
        public void wdStop() {
            runOnUiThread(() -> wd().stop());
        }

        /** Build 294: looks for the old phone's camera on the Wifi direct network. */
        @JavascriptInterface
        public void wdFind(int port) {
            wd().find(port);
        }

        /** Build 273: vibration strength from Settings (1 Light, 2 Normal, 3 Strong). */
        @JavascriptInterface
        public void hapticLevel(int n) {
            hapLevel = Math.max(1, Math.min(3, n));
        }

        @JavascriptInterface
        public void tilt(boolean on) {
            runOnUiThread(() -> setTilt(on));
        }

        @JavascriptInterface
        public void immersive(boolean on) {
            runOnUiThread(() -> {
                fullScreen = on;
                applyFull();
            });
        }

        /** Build 377: the camera holes in full screen, as JSON: [[left, top, right, bottom], ...] in the page's pixels. */
        @JavascriptInterface
        public String cutout() {
            return "[" + cutout + "]";
        }

        /** "land" turns the screen sideways (either way); "lock" keeps the screen as it is now (build 323, Tilt drive);
         *  "tall" keeps it upright (build 368, the Tilt steering page, which exists upright only); anything else gives rotation back to the phone. */
        @JavascriptInterface
        public void orient(String mode) {
            runOnUiThread(() -> setRequestedOrientation("land".equals(mode)
                    ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : "lock".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_LOCKED
                    : "tall".equals(mode) ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                    : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));
        }

        /** Light theme: light bars with dark icons; dark theme: dark bars with light icons. */
        @JavascriptInterface
        public void theme(boolean light) {
            runOnUiThread(() -> {
                barLight = light;
                barColor = light ? 0xFFFFFFFF : 0xFF1B1E23;
                applyFull();
            });
        }

        /** Text size in percent (100 = normal). */
        @JavascriptInterface
        public void textZoom(int pct) {
            int p = Math.max(85, Math.min(150, pct));
            runOnUiThread(() -> {
                if (web != null) web.getSettings().setTextZoom(p);
            });
        }

        /** Build 383: listen for another phone on this Wi-Fi; model = what it gets, empty = it drives along. */
        @JavascriptInterface
        public void phoneHost(String model, String name) {
            phoneNew().host(model == null || model.isEmpty() ? null : model, name);
        }

        @JavascriptInterface
        public void phoneJoin(String code, String name) {
            phoneNew().join(code, name);
        }

        @JavascriptInterface
        public void phoneJoinAt(String host, int port, String code, String name) {
            phoneNew().join(host, port, code, name);
        }

        @JavascriptInterface
        public void phoneSend(String line) {
            PhoneLink p = phone;
            if (p != null) p.send(line);
        }

        @JavascriptInterface
        public void phoneDrop() {
            PhoneLink p = phone;
            if (p != null) p.drop();
        }

        @JavascriptInterface
        public void phoneStop() {
            phoneClose();
        }

        @JavascriptInterface
        public String phoneName() {
            return android.os.Build.MODEL == null ? "Phone" : android.os.Build.MODEL;
        }

        /** Share one model as a .json file through the Android share sheet. */
        @JavascriptInterface
        public void shareFile(String fileName, String json, String title) {
            String safe = fileName == null ? "model.mk6.json" : fileName.replaceAll("[^A-Za-z0-9 ._()-]", "_");
            if (safe.isEmpty() || safe.length() > 80) safe = "model.mk6.json";
            final String name = safe;
            new Thread(() -> {
                try {
                    byte[] bytes = (json == null ? "" : json).getBytes(StandardCharsets.UTF_8);
                    if (bytes.length == 0 || bytes.length > MAX_IMPORT_BYTES) throw new IOException("size");
                    File dir = ShareProvider.dir(MainActivity.this);
                    File[] old = dir.listFiles();
                    if (old != null) for (File f : old) //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    try (FileOutputStream os = new FileOutputStream(new File(dir, name))) {
                        os.write(bytes);
                    }
                    Uri uri = ShareProvider.uriFor(name);
                    runOnUiThread(() -> {
                        try {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType("application/json");
                            send.putExtra(Intent.EXTRA_STREAM, uri);
                            send.putExtra(Intent.EXTRA_SUBJECT, title != null ? title : name);
                            send.setClipData(android.content.ClipData.newRawUri(name, uri));
                            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(Intent.createChooser(send, title != null ? title : name));
                        } catch (RuntimeException e) {
                            notifyApp("sharefail");
                        }
                    });
                } catch (Exception e) {
                    notifyApp("sharefail");
                }
            }).start();
        }

        // share a picture made by the page (the test report): base64 PNG -> cache/share/<name>.png -> share sheet
        @JavascriptInterface
        public void shareImage(String fileName, String b64, String title) {
            String safe = fileName == null ? "report.png" : fileName.replaceAll("[^A-Za-z0-9 ._()-]", "_");
            if (safe.isEmpty() || safe.length() > 80 || !safe.endsWith(".png")) safe = "report.png";
            final String name = safe;
            new Thread(() -> {
                try {
                    byte[] bytes = android.util.Base64.decode(b64 == null ? "" : b64, android.util.Base64.DEFAULT);
                    if (bytes.length == 0 || bytes.length > 4 * 1024 * 1024) throw new IOException("size");
                    File dir = ShareProvider.dir(MainActivity.this);
                    File[] old = dir.listFiles();
                    if (old != null) for (File f : old) //noinspection ResultOfMethodCallIgnored
                        f.delete();
                    try (FileOutputStream os = new FileOutputStream(new File(dir, name))) {
                        os.write(bytes);
                    }
                    Uri uri = ShareProvider.uriFor(name);
                    runOnUiThread(() -> {
                        try {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType("image/png");
                            send.putExtra(Intent.EXTRA_STREAM, uri);
                            send.putExtra(Intent.EXTRA_SUBJECT, title != null ? title : name);
                            send.setClipData(android.content.ClipData.newRawUri(name, uri));
                            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(Intent.createChooser(send, title != null ? title : name));
                        } catch (RuntimeException e) {
                            notifyApp("sharefail");
                        }
                    });
                } catch (Exception e) {
                    notifyApp("sharefail");
                }
            }).start();
        }

        // battery: the page keeps the screen on only while a hub is linked (and a short while after)
        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        // ---- game controller extras (PadExtras): rumble, light bar, touchpad ----
        @JavascriptInterface
        public String padCaps() {
            return padX == null ? "{}" : padX.caps();
        }

        @JavascriptInterface
        public String padBattery() {
            return padX == null ? "{}" : padX.battery();
        }

        @JavascriptInterface
        public void padRumble(int strength, int ms) {
            if (padX != null) padX.rumble(strength, ms);
        }

        @JavascriptInterface
        public void padLight(int argb) {
            runOnUiThread(() -> {
                if (padX != null) padX.light(argb);
            });
        }

        @JavascriptInterface
        public void padTilt(boolean on) {
            runOnUiThread(() -> {
                if (padX == null) return;
                padX.tilt(on, (x, y, z) -> {
                    if (web == null || !pageReady) return;
                    web.post(() -> web.evaluateJavascript("window.onPadTilt&&window.onPadTilt(" + x + "," + y + "," + z + ")", null));
                });
            });
        }

        @JavascriptInterface
        public void padTouch(boolean on) {
            runOnUiThread(() -> {
                padTouchOn = on;
                padCapture();
            });
        }

        @JavascriptInterface
        public int battery() {
            try {
                Intent b = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (b == null) return -1;
                int level = b.getIntExtra("level", -1);
                int scale = b.getIntExtra("scale", -1);
                if (level < 0 || scale <= 0) return -1;
                return Math.round(level * 100f / scale);
            } catch (RuntimeException e) {
                return -1;
            }
        }

        @JavascriptInterface
        public boolean btOn() {
            try {
                BluetoothManager bm = (BluetoothManager) getSystemService(Context.BLUETOOTH_SERVICE);
                BluetoothAdapter a = bm != null ? bm.getAdapter() : null;
                return a != null && a.isEnabled();
            } catch (RuntimeException e) {
                return false;
            }
        }

        @JavascriptInterface
        public void btSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS));
                } catch (RuntimeException ignored) {
                }
            });
        }

        /** Build 396: this app's own page in Android's settings, where a refused permission is given back. */
        @JavascriptInterface
        public void appSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            Uri.fromParts("package", getPackageName(), null)));
                } catch (RuntimeException ignored) {
                }
            });
        }

        @JavascriptInterface
        public void exportFile(String fileName, String json) {
            runOnUiThread(() -> {
                pendingExport = json;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, fileName);
                try {
                    startActivityForResult(i, REQ_EXPORT);
                } catch (RuntimeException e) {
                    pendingExport = null;
                    notifyFile("export", "fail");
                }
            });
        }

        @JavascriptInterface
        public void importFile() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(i, REQ_IMPORT);
                } catch (RuntimeException e) {
                    notifyFile("import", "fail");
                }
            });
        }

        @JavascriptInterface
        public void layoutDone() {
            runOnUiThread(MainActivity.this::layoutReady);
        }

        @JavascriptInterface
        public String lockCan() {
            return authHelper().can();
        }

        @JavascriptInterface
        public void lockAuth(boolean bio, String title) {
            runOnUiThread(() -> authHelper().ask(bio, title, (ok, why) -> notifyAuth(ok, why)));
        }

        @JavascriptInterface
        public void pickWallpaper(String slot) {
            runOnUiThread(() -> {
                pendingWall = slot;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("image/*");
                try {
                    startActivityForResult(i, REQ_WALL);
                } catch (RuntimeException e) {
                    pendingWall = null;
                    notifyWall(slot, null);
                }
            });
        }

        @JavascriptInterface
        public void autoBackup(String json) {
            new Thread(() -> notifyApp(writeBackup(json) ? "backupok" : "backupfail")).start();
        }

        @JavascriptInterface
        public void backupTo(String json, String name, int keep) {
            new Thread(() -> notifyApp(writeDatedBackup(json, name, keep) ? "backupok" : "backupfail")).start();
        }

        /** Build 342: why the last backup or file read failed, in a few words ("" when it did not fail). */
        @JavascriptInterface
        public String backupWhy() {
            return lastBackupWhy == null ? "" : lastBackupWhy;
        }

        @JavascriptInterface
        public String fileWhy() {
            return lastFileWhy == null ? "" : lastFileWhy;
        }

        @JavascriptInterface
        public String backupList() {
            return listDatedBackups().toString();
        }

        /** Version info for Settings: {"code":346,"name":"1.2","build":46,"date":"2026-11-13"} */
        @JavascriptInterface
        public String appInfo() {
            try {
                JSONObject o = new JSONObject();
                o.put("code", BuildConfig.VERSION_CODE);
                o.put("name", BuildConfig.VERSION_NAME);
                o.put("build", BuildConfig.VERSION_CODE - 300);
                o.put("date", BuildConfig.BUILD_DATE);
                o.put("label", getString(R.string.app_name));
                o.put("upd", BuildConfig.UPDATE_CHECK);
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        /** Asks GitHub for the latest release on a background thread; answers through window.onUpdate(json). */
        @JavascriptInterface
        public void checkUpdate() {
            if (!BuildConfig.UPDATE_CHECK) {
                // MK6 Fix: a test build, no published builds to update from (the page says so when asked)
                String off = "window.onUpdate&&window.onUpdate(" + JSONObject.quote("{\"error\":\"http 404\"}") + ")";
                web.post(() -> web.evaluateJavascript(off, null));
                return;
            }
            new Thread(() -> {
                String res;
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(RELEASE_API).openConnection();
                    c.setConnectTimeout(8000);
                    c.setReadTimeout(8000);
                    c.setRequestProperty("Accept", "application/vnd.github+json");
                    c.setRequestProperty("User-Agent", "MK6Console");
                    int code = c.getResponseCode();
                    if (code != 200) {
                        res = "{\"error\":\"http " + code + "\"}";
                    } else {
                        ByteArrayOutputStream bo = new ByteArrayOutputStream();
                        try (InputStream in = c.getInputStream()) {
                            byte[] buf = new byte[8192];
                            int n;
                            while ((n = in.read(buf)) > 0 && bo.size() < 400_000) bo.write(buf, 0, n);
                        }
                        JSONObject j = new JSONObject(new String(bo.toByteArray(), StandardCharsets.UTF_8));
                        JSONObject o = new JSONObject();
                        o.put("name", j.optString("name", ""));
                        o.put("date", j.optString("published_at", ""));
                        o.put("page", j.optString("html_url", ""));
                        String body = j.optString("body", "");
                        o.put("notes", body.length() > 3000 ? body.substring(0, 3000) : body);
                        JSONArray as = j.optJSONArray("assets");
                        if (as != null) for (int i = 0; i < as.length(); i++) {
                            JSONObject a = as.getJSONObject(i);
                            if (a.optString("name", "").endsWith(".apk")) {
                                o.put("apk", a.optString("browser_download_url", ""));
                                break;
                            }
                        }
                        res = o.toString();
                    }
                } catch (Exception e) {
                    res = "{\"error\":\"net\"}";
                } finally {
                    if (c != null) c.disconnect();
                }
                String js = "window.onUpdate&&window.onUpdate(" + JSONObject.quote(res) + ")";
                web.post(() -> web.evaluateJavascript(js, null));
            }).start();
        }

        /** Opens the app's own GitHub page (release page or APK download) in the browser. */
        @JavascriptInterface
        public void openUrl(String url) {
            if (url == null || !url.startsWith(REPO_URL)) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (RuntimeException ignored) {
                }
            });
        }

        /** Ask Claude: puts the text on the clipboard. False when the phone refuses. */
        @JavascriptInterface
        public boolean clipWrite(String text) {
            if (text == null || text.isEmpty() || text.length() > MAX_CLIP) return false;
            try {
                android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm == null) return false;
                cm.setPrimaryClip(android.content.ClipData.newPlainText("MK6 Console", text));
                return true;
            } catch (RuntimeException e) {
                return false;
            }
        }

        /** Ask Claude, a tap on Paste: the plain text on the clipboard, or "". Files and links to files are never opened. */
        @JavascriptInterface
        public String clipRead() {
            try {
                android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                android.content.ClipData d = cm == null ? null : cm.getPrimaryClip();
                CharSequence t = d == null || d.getItemCount() == 0 ? null : d.getItemAt(0).getText();
                if (t == null) return "";
                return t.length() > MAX_CLIP ? t.subSequence(0, MAX_CLIP).toString() : t.toString();
            } catch (RuntimeException e) {
                return "";
            }
        }

        /** Opens the Claude app (1), or its website when the app is not on this phone (2); 0 = neither. Nothing is sent along. */
        @JavascriptInterface
        public int openClaude() {
            Intent app = null;
            try {
                app = getPackageManager().getLaunchIntentForPackage("com.anthropic.claude");
            } catch (RuntimeException ignored) {
            }
            final Intent go = app != null ? app : new Intent(Intent.ACTION_VIEW, Uri.parse("https://claude.ai/new"));
            try {
                startActivity(go);
                return app != null ? 1 : 2;
            } catch (RuntimeException e) {
                return 0;
            }
        }

        /** @param json [{"id":"...","name":"..."}, ...] — up to 4 launcher shortcuts */
        @JavascriptInterface
        public void shortcuts(String json) {
            runOnUiThread(() -> {
                try {
                    ShortcutManager sm = getSystemService(ShortcutManager.class);
                    if (sm == null) return;
                    JSONArray arr = new JSONArray(json);
                    List<ShortcutInfo> list = new ArrayList<>();
                    int n = Math.min(arr.length(), Math.min(4, sm.getMaxShortcutCountPerActivity()));
                    for (int i = 0; i < n; i++) {
                        JSONObject o = arr.getJSONObject(i);
                        String id = o.optString("id", "");
                        if (!id.matches(MODEL_ID)) continue;
                        list.add(shortcutFor("dyn_", id, o.optString("name", "")));
                    }
                    sm.setDynamicShortcuts(list);
                } catch (Exception ignored) {
                }
            });
        }
    }
}
