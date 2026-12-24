# Tap the first on-screen item whose text or description is one of the names given (Android emulator, uiautomator).
import re, subprocess, sys, time
def dump():
    subprocess.run(['adb', 'shell', 'uiautomator', 'dump', '/sdcard/ui.xml'], capture_output=True)
    return subprocess.run(['adb', 'shell', 'cat', '/sdcard/ui.xml'], capture_output=True, text=True).stdout
x = ''
for _ in range(3):
    x = dump()
    nodes = re.findall(r'<node [^>]*>', x)
    for name in sys.argv[1:]:
        for n in nodes:
            t = re.search(r' text="([^"]*)"', n); d = re.search(r' content-desc="([^"]*)"', n); b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
            if b and name in ((t.group(1) if t else ''), (d.group(1) if d else '')):
                a, c, e, f = map(int, b.groups())
                subprocess.run(['adb', 'shell', 'input', 'tap', str((a + e) // 2), str((c + f) // 2)])
                print('tapped', name); sys.exit(0)
    time.sleep(2)
print('not found', sys.argv[1:], 'screen:', sorted(set(re.findall(r'(?:text|content-desc)="([^"]+)"', x)))[:40]); sys.exit(1)
