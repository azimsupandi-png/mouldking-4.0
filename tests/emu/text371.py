# Text size Small, Medium and Large on a real Android WebView: do the words of the blocks stay inside their blocks? Exit code 1 = words outside.
import json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__))
import js
run = js.run; PK = 'com.azimsupandi.mk6console'
for p in ('BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT', 'BLUETOOTH_ADVERTISE', 'ACCESS_FINE_LOCATION'): subprocess.run(['adb', 'shell', 'pm', 'grant', PK, 'android.permission.' + p], capture_output=True)
subprocess.run(['adb', 'shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0']); subprocess.run(['adb', 'shell', 'am', 'start', '-W', '-n', PK + '/.MainActivity'], capture_output=True); time.sleep(14)
print('phone', run("var g=document.getElementById('gSkip');g&&g.click();document.querySelectorAll('.gedit,#gEdit,.mm-pop,.mm-dim').forEach(function(e){e.remove()});navigator.userAgent"), flush=True)
LOOK = """(function(){var o=[],n=0;Blockly.getMainWorkspace().getAllBlocks(true).forEach(function(b){var q=b.pathObject.svgPath.getBoundingClientRect();b.inputList.forEach(function(i){i.fieldRow.forEach(function(f){var g=f.getSvgRoot(),x=g&&g.querySelector('text');if(!x||!x.textContent.trim()) return;n++;
  var l=x.getComputedTextLength(),s=f.getSize().width;if(l>s+1.5||s>l*1.12+44) o.push([x.textContent,Math.round(l),Math.round(s)])})})});var t=document.querySelector('.pge .blocklyText');return JSON.stringify([n,getComputedStyle(t).fontSize,getComputedStyle(document.documentElement).fontSize,o])})()"""
bad = 0
for f in (90, 100, 120):
    run("mk6Go('d-seq');document.querySelector('#sTextSeg [data-f=\"%d\"]').click();'ok'" % f); time.sleep(2)
    run("document.getElementById('seqBlocks').click();'ok'"); time.sleep(4)
    run("var w=Blockly.getMainWorkspace();if(w.getAllBlocks().length<3) ['p_fol','q_cm'].forEach(function(t,i){Blockly.serialization.blocks.append({type:t,x:10,y:200+i*150},w)});'ok'"); time.sleep(1)
    r = json.loads(run(LOOK) or 'null'); print('Text size', f, json.dumps(r), flush=True)
    if not r or not r[0]: print('no blocks to look at'); sys.exit(2)
    bad += len(r[3]); run("mk6Back();'ok'"); time.sleep(1)
print('%d words that do not fit their place' % bad); sys.exit(1 if bad else 0)
