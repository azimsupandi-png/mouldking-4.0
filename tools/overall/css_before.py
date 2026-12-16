"""Writes app/src/main/assets/_cssbefore.html: the build 258 styles (commit given) with the same app.js and the same
new winch rules as now, so a screenshot difference can only come from the styles build 259 removed."""
import subprocess, sys
commit = sys.argv[1]
old = subprocess.check_output(['git', 'show', commit + ':app/src/main/assets/index.html']).decode()
for a in ['.swp-sv,:root.dash .dw.sww .swp-p{', '.swp{', '.swp-sv{', '.swp-sv span{', '.swp-p b{', '.swp-p span{']:
    sel = ':root.dash .dw.sww ' + a if not a.startswith('.swp-sv,') else ':root.dash .dw.sww ' + a
    if a.startswith('.swp-sv,'):
        old = old.replace(':root.dash .dw.sww .swp-sv,:root.dash .dw.sww .swp-p{', ':root.dash .dw.sww .swp-sv,:root.dash .dw.sww .swp-p,:root.dash .dw.wnw .swp-sv,:root.dash .dw.wnw .swp-p{', 1)
    else:
        old = old.replace(':root.dash .dw.sww ' + a, ':root.dash .dw.sww ' + a[:-1] + ',:root.dash .dw.wnw ' + a, 1)
open('app/src/main/assets/_cssbefore.html', 'w').write(old)
print('wrote _cssbefore.html', len(old))
