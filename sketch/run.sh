# Light theme sketches (nothing in app/ is changed)
export OUTD=/tmp/out Q=45
MODE=pics timeout 1000 python sketch/light/scenes.py oppo light lego & sleep 1
MODE=same timeout 1000 python sketch/light/scenes.py oppo dark lego & sleep 1
MODE=same timeout 1000 python sketch/light/scenes.py oppo-side light lego &
wait
python sketch/light/send.py
