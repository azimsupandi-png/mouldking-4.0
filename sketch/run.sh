# Light theme sketches (nothing in app/ is changed)
S="python sketch/light/scenes.py"; mkdir -p /tmp/out/main /tmp/out/narrow
OUTD=/tmp/out/main Q=80 $S oppo light lego port & OUTD=/tmp/out/narrow Q=60 WIDE=1 $S narrow light lego port,rec & wait; python sketch/light/send.py
