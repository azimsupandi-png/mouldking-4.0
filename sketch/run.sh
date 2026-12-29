# Build 370: its new tests on this build and on the one before; the gate's own comparison against the approved sketch (369 with cerah.css over it, nothing allowed); Colour-blind and Outdoor in Light
OB=4f09d28; git worktree add -f /tmp/old $OB >/dev/null 2>&1; cp -r /tmp/old /tmp/spec; cp -r /tmp/old /tmp/base
python - <<'P'
p='/tmp/spec/app/src/main/assets/index.html'; s=open(p,encoding='utf-8').read(); i=s.rindex('</body>'); c=open('sketch/light/cerah.css',encoding='utf-8').read(); open(p,'w',encoding='utf-8').write(s[:i]+'<style>'+c+'</style>'+s[i:])
P
echo '[]' > tests/ui/compare_allow.json
(MK6_PAR=2 python tests/ui/gate_ui.py --only t_b370_read1,t_b370_read2,t_b370_read3,t_b370_touch1,t_b370_touch2,t_b370_touch3 > /tmp/new.txt 2>&1) &
(MK6_PAR=1 python tests/ui/gate_ui.py --only t_b370_read1 --app /tmp/base > /tmp/base.txt 2>&1) & 
(PAR=2 MAXB=8 OLD=/tmp/spec OUT=/tmp/out/cmp timeout 900 python tests/ui/compare.py oppo light mk home,drive,d-rec,h-diag,s-abt > /tmp/cmp.txt 2>&1) &
wait; cat /tmp/new.txt; echo ==== BASE; cut -c1-1500 /tmp/base.txt; echo ==== CMP; cat /tmp/cmp.txt
python sketch/light/send.py
