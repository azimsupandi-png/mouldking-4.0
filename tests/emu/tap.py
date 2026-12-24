# Tap the first on-screen item whose text or description is one of the names given (Android emulator, uiautomator).
import re, subprocess, sys, time
def dump():
    subprocess.run(['adb', 'shell', 'uiautomator', 'dump', '/sdcard/ui.xml'], capture_output=True)
    return subprocess.run(['adb', 'shell', 'cat', '/sdcard/ui.xml'], capture_output=True, text=True).stdout
for _ in range(3):
    x = dump()
    for name in sys.argv[1:]:
        for m in re.finditer(r'<node [^>]*?(?:text|content-desc)="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x):
            if m.group(1) == name:
                a, b, c, d = map(int, m.groups()[1:])
                subprocess.run(['adb', 'shell', 'input', 'tap', str((a + c) // 2), str((b + d) // 2)])
                print('tapped', name); sys.exit(0)
    time.sleep(2)
print('not found', sys.argv[1:], 'screen texts:', sorted(set(t for t in re.findall(r'text="([^"]+)"', x)))[:40]); sys.exit(1)
