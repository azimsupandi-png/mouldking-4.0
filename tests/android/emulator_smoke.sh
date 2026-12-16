#!/bin/bash
# Build 260: opens the MK6 Widgets APK on an Android emulator in CI and checks it starts and keeps running.
# No Mould King hub is there, so this checks start-up, the WebView page, turning the screen, going to the
# background and back, and a short burst of random taps, with no crash and no script error.
set -u
APK=$1; OUT=$2
mkdir -p "$OUT"
fails=0
pass() { echo "PASS $1"; echo "PASS $1" >> "$OUT/results.txt"; }
fail() { echo "FAIL $1"; echo "FAIL $1" >> "$OUT/results.txt"; fails=$((fails+1)); }
: > "$OUT/results.txt"
PKG=com.azimsupandi.mk6console.widgets
shot() { adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png "$OUT/$1.png" >/dev/null; }
alive() { adb shell pidof $PKG >/dev/null; }
adb install -r "$APK" && pass "APK installs" || fail "APK installs"
adb shell pm grant $PKG android.permission.ACCESS_FINE_LOCATION 2>/dev/null || true
adb logcat -c
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 15
alive && pass "app is running 15 s after start" || fail "app is running 15 s after start"
shot start
# the page itself: the WebView must have loaded app.js without a script error
adb logcat -d > "$OUT/logcat-start.txt"
grep -i "chromium\|console" "$OUT/logcat-start.txt" | grep -qi "Uncaught" && { fail "no script error while the page loads"; grep -i "Uncaught" "$OUT/logcat-start.txt" | head -20; } || pass "no script error while the page loads"
# a dialog (Bluetooth permission) may be on top: dismiss it so the page shows
adb shell input keyevent KEYCODE_BACK; sleep 2
alive || { adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 8; }
shot page
# turn the screen
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
sleep 5
alive && pass "still running in landscape" || fail "still running in landscape"
shot landscape
adb shell settings put system user_rotation 0
sleep 4
# background and back
adb shell input keyevent KEYCODE_HOME; sleep 3
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 5
alive && pass "comes back from the background" || fail "comes back from the background"
shot back
# random taps and swipes inside the app (fixed seed, no system keys)
adb shell monkey -p $PKG -s 260 --throttle 250 --pct-syskeys 0 --pct-appswitch 0 --pct-anyevent 0 --ignore-security-exceptions -v 300 > "$OUT/monkey.txt" 2>&1
grep -q "CRASH\|ANR" "$OUT/monkey.txt" && { fail "300 random taps: no crash or freeze"; grep -A15 "CRASH\|ANR" "$OUT/monkey.txt" | head -40; } || pass "300 random taps: no crash or freeze"
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 4
alive && pass "app still running at the end" || fail "app still running at the end"
shot end
adb logcat -d -b crash > "$OUT/crash.txt" || true
[ -s "$OUT/crash.txt" ] && { fail "no crash in the log"; head -40 "$OUT/crash.txt"; } || pass "no crash in the log"
adb logcat -d > "$OUT/logcat.txt" || true
grep -i "chromium.*Uncaught\|Console.*Uncaught" "$OUT/logcat.txt" | head -20 > "$OUT/js-errors.txt"
[ -s "$OUT/js-errors.txt" ] && fail "no uncaught script error in the whole run" || pass "no uncaught script error in the whole run"
rm -f "$OUT/logcat-start.txt"
gzip -f "$OUT/logcat.txt"
echo "$fails failed" | tee -a "$OUT/results.txt"
exit $fails
