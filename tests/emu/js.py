# Run JS in the debug app's WebView on the emulator (through an intent) and print the result the app logs.
import base64, subprocess, sys, time, re
def run(js, delay=0, wait=4):
    b = base64.b64encode(js.encode()).decode()
    subprocess.run(['adb', 'logcat', '-c'])
    cmd = "am start -n com.azimsupandi.mk6console/.MainActivity --es mk6_js \"eval(atob('%s'))\" --ei mk6_delay %d" % (b, delay)
    subprocess.run(['adb', 'shell', cmd], capture_output=True)
    for _ in range(int(wait * 2) + 10):
        time.sleep(.5)
        out = subprocess.run(['adb', 'logcat', '-d', '-s', 'MK6TEST:I'], capture_output=True, text=True).stdout
        m = re.findall(r'MK6TEST\s*:\s*js=(.*)', out)
        if m: return m[-1]
    return None
if __name__ == '__main__':
    print(run(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 0))
