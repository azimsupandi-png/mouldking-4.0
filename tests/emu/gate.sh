#!/bin/bash
# The emulator part of the publish gate. gate.sh turn|drive|claude NEW.apk BASE.apk ; results go to /tmp/res through tools/gate.py
set -u; W=$1; NEW=$2; BASE=$3; P=com.azimsupandi.mk6console; G="python3 tools/gate.py"
put() { adb uninstall $P >/dev/null 2>&1; adb install -r "$1" >/dev/null || { sleep 10; adb install -r "$1"; }; }
if [ "$W" = drive ]; then
  for t in 1 2; do
    put "$BASE"; timeout 330 python3 tests/emu/use368.py before 30 | grep -v ^SHOT | tee /tmp/use-a.txt
    put "$NEW"; timeout 330 python3 tests/emu/use368.py after 30 | grep -v ^SHOT | tee /tmp/use-c.txt
    $G drive /tmp/use-a.txt /tmp/use-c.txt && break; [ $t = 1 ] && echo "== once more"
  done; exit 0
fi
if [ "$W" = claude ]; then  # Ask Claude: copy, open the Claude app (a stand-in), paste, with Android's own clipboard
  for t in 1 2; do adb uninstall com.anthropic.claude >/dev/null 2>&1; put "$NEW"; timeout 420 python3 tests/emu/claude365.py "$(dirname "$NEW")/stub.apk" | grep -v ^SHOT; R=${PIPESTATUS[0]}; [ "$R" = 0 ] && break; [ $t = 1 ] && echo "== once more"; done
  # the words of the blocks at every Text size, which only a real WebView knows; the build before 371 has to fail here
  for t in 1 2; do put "$NEW"; timeout 200 python3 tests/emu/text371.py; T=$?; [ $T = 0 ] && break; [ $t = 1 ] && echo "== once more"; done; [ $T = 0 ] || R=$T
  if [ $T = 0 ] && python3 -c "import sys; sys.path.insert(0, 'tools'); import gate; sys.exit(0 if gate.base()[0] < 371 else 1)"; then
    put "$BASE"; timeout 200 python3 tests/emu/text371.py; [ $? = 1 ] || { echo "REFUSED: the words test does not fail on the build before"; R=9; }
  fi
  # the Error log, which hides errors only where the app's code comes from files, as on the phone; the build before 372 has to fail here
  for t in 1 2; do put "$NEW"; timeout 240 python3 tests/emu/errlog372.py; T=$?; [ $T = 0 ] && break; [ $t = 1 ] && echo "== once more"; done; [ $T = 0 ] || R=$T
  if [ $T = 0 ] && python3 -c "import sys; sys.path.insert(0, 'tools'); import gate; sys.exit(0 if gate.base()[0] < 372 else 1)"; then
    put "$BASE"; timeout 240 python3 tests/emu/errlog372.py; [ $? = 1 ] || { echo "REFUSED: the Error log test does not fail on the build before"; R=9; }
  fi
  # the front camera hole, with Android's own pretend holes; the build before 377 has to fail here
  for t in 1 2; do put "$NEW"; timeout 500 python3 tests/emu/hole377.py | grep -v ^SHOT; T=${PIPESTATUS[0]}; [ $T = 0 ] && break; [ $t = 1 ] && echo "== once more"; done; [ $T = 0 ] || R=$T
  if [ $T = 0 ] && python3 -c "import sys; sys.path.insert(0, 'tools'); import gate; sys.exit(0 if gate.base()[0] < 377 else 1)"; then
    put "$BASE"; timeout 500 python3 tests/emu/hole377.py | grep -v ^SHOT; [ "${PIPESTATUS[0]}" = 1 ] || { echo "REFUSED: the camera hole test does not fail on the build before"; R=9; }
  fi
  # My models by finger on Android's own old WebView; the build before 395 has no carousel and has to fail here
  for t in 1 2; do put "$NEW"; timeout 240 python3 tests/emu/carousel395.py | grep -v ^SHOT; T=${PIPESTATUS[0]}; [ $T = 0 ] && break; [ $t = 1 ] && echo "== once more"; done; [ $T = 0 ] || R=$T
  if [ $T = 0 ] && python3 -c "import sys; sys.path.insert(0, 'tools'); import gate; sys.exit(0 if gate.base()[0] < 395 else 1)"; then
    put "$BASE"; timeout 240 python3 tests/emu/carousel395.py | grep -v ^SHOT; [ "${PIPESTATUS[0]}" = 1 ] || { echo "REFUSED: the carousel test does not fail on the build before"; R=9; }
  fi
  # 20 models with photos on a screen with the pixels of his OPPO: every card keeps its frame; the build before 396 has to fail here
  for t in 1 2; do put "$NEW"; timeout 300 python3 tests/emu/cards396.py | grep -v ^SHOT; T=${PIPESTATUS[0]}; [ $T = 0 ] && break; [ $t = 1 ] && echo "== once more"; done; [ $T = 0 ] || R=$T
  if [ $T = 0 ] && python3 -c "import sys; sys.path.insert(0, 'tools'); import gate; sys.exit(0 if gate.base()[0] < 396 else 1)"; then
    put "$BASE"; timeout 300 python3 tests/emu/cards396.py | grep -v ^SHOT; [ "${PIPESTATUS[0]}" = 1 ] || { echo "REFUSED: the cards test does not fail on the build before"; R=9; }
  fi
  $G result claude $R; exit 0
fi
# a backup with model photos is 3 MB: written, listed and read back the same, twice the same day
B=0; put "$NEW"
for i in 1 2; do
  adb logcat -c; adb shell am start -W -n $P/.MainActivity --ez mk6_bktest true >/dev/null; for k in $(seq 40); do sleep 1; adb logcat -d -s MK6TEST:I | grep -q ': done' && break; done
  adb logcat -d -s MK6TEST:I | tee /tmp/bk.txt | tail -6; { grep -q first=true /tmp/bk.txt && grep -q second=true /tmp/bk.txt && grep -q readback=same /tmp/bk.txt; } || B=1; adb shell am force-stop $P
done; $G result backup $B
# turning the phone; bugs whose test is this file must also fail on the build before
R=1; for t in 1 2; do put "$NEW"; timeout 400 python3 tests/emu/rot367.py after 30 | grep -v ^SHOT; R=${PIPESTATUS[0]}; [ "$R" = 0 ] && break; echo "== once more"; done
if [ "$R" = 0 ] && python3 -c "
import sys; sys.path.insert(0, 'tools'); import gate; b = gate.base()[0]
sys.exit(0 if any(y['fixed'] > b and any('rot367' in t for t in y['tests']) for y in gate.load('release/bugs.json', [])) else 1)"; then
  put "$BASE"; timeout 400 python3 tests/emu/rot367.py after 30 | grep -v ^SHOT; [ "${PIPESTATUS[0]}" = 1 ] || { echo "REFUSED: the turning test does not fail on the build before"; R=9; }
fi
# the yellow cab: its camera, with Android's own question, and the sliders of the cards after it; the build before 379 has to fail here
for t in 1 2; do put "$NEW"; timeout 420 python3 tests/emu/cab379.py | grep -v ^SHOT; T=${PIPESTATUS[0]}; [ $T = 0 ] && break; [ $t = 1 ] && echo "== once more"; done; [ $T = 0 ] || R=$T
if [ $T = 0 ] && python3 -c "import sys; sys.path.insert(0, 'tools'); import gate; sys.exit(0 if gate.base()[0] < 379 else 1)"; then
  put "$BASE"; timeout 420 python3 tests/emu/cab379.py | grep -v ^SHOT; [ "${PIPESTATUS[0]}" = 1 ] || { echo "REFUSED: the cab test does not fail on the build before"; R=9; }
fi
$G result turn $R; exit 0
