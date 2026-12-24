#!/bin/sh
# Restore from backup through the system file picker: pick our "(1)" backup and see whether the app can read it.
N=$(adb shell ls /sdcard/Download/MK6/backup/ | tr -d '\r' | grep '(1)' | head -1); echo "file: $N"
adb shell am force-stop com.azimsupandi.mk6console; adb logcat -c; adb shell am start -W -n com.azimsupandi.mk6console/.MainActivity --ez mk6_pick true; sleep 6
python3 tests/emu/tap.py "$N" || { python3 tests/emu/tap.py "Show roots" "Open navigation drawer"; sleep 1; python3 tests/emu/tap.py "Downloads"; sleep 2; python3 tests/emu/tap.py "MK6"; sleep 2; python3 tests/emu/tap.py "backup"; sleep 2; python3 tests/emu/tap.py "$N"; }
sleep 5; adb logcat -d -s MK6TEST:I | tail -5
