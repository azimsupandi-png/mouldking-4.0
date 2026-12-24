# Run JS in the debug app's WebView on the emulator (through an intent) and print the result the app logs.
import base64, subprocess, sys, time, re
N = [0]
def run(js, delay=0, wait=4):
    N[0] += 1; tag = 'R%d:' % N[0]
    js = "'%s'+String((function(){return eval(atob('%s'))})())" % (tag, base64.b64encode(js.encode()).decode())
    b = base64.b64encode(js.encode()).decode()
    subprocess.run(['adb', 'logcat', '-c'])
    cmd = "am start -n com.azimsupandi.mk6console/.MainActivity --es mk6_js \"eval(atob('%s'))\" --ei mk6_delay %d" % (b, delay)
    subprocess.run(['adb', 'shell', cmd], capture_output=True)
    for _ in range(int(wait * 2) + 10):
        time.sleep(.5)
        out = subprocess.run(['adb', 'logcat', '-d', '-s', 'MK6TEST:I'], capture_output=True, text=True).stdout
        m = [x for x in re.findall(r'MK6TEST\s*:\s*js="(.*)"', out) if x.startswith(tag)]
        if m: return m[-1][len(tag):].encode().decode('unicode_escape')
    return None
if __name__ == '__main__':
    print(run(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 0))
