# Light theme audit of build 368 (nothing in app/ is changed)
export OUTD=/tmp/out
timeout 1080 python sketch/light/crawl.py oppo light lego & timeout 1080 python sketch/light/crawl.py oppo light mk home,drive,models,h-hubs,h-diag,h-wire,s-hub,m-ch,medit &
timeout 1080 python sketch/light/crawl.py oppo light off home,drive,h-diag,h-hubs,backup,m-pad,m-tilt & timeout 1080 python sketch/light/crawl.py oppo-side light lego &
wait
python sketch/light/send.py
