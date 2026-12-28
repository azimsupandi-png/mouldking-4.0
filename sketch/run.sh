# Light theme sketches (nothing in app/ is changed)
export OUTD=/tmp/out Q=45
(MODE=pics NONOW=1 PAR=3 python sketch/light/scenes.py oppo light lego drive,chshare,chpop,edit,add,huberr,qs,home,mmenu,medit,recent,mch,ramp,cal,rec*,pad2,pad3,tilt2,ws-*
 mkdir -p /tmp/out/base; NOCSS=1 OUTD=/tmp/out/base MODE=same python sketch/light/scenes.py oppo dark lego) &
(CSS=sketch/light/cerah.css MAXB=30 MAXS=4 PAR=2 timeout 900 python sketch/light/crawl.py oppo light mi home,drive,models,h-hubs,h-diag,h-wire,s-hub,m-ch,medit,h-prob) &
(CSS=sketch/light/cerah.css MAXB=30 MAXS=4 PAR=2 timeout 900 python sketch/light/crawl.py oppo light c1 home,drive,h-hubs,h-wire,m-ch; CSS=sketch/light/cerah.css MAXB=30 MAXS=4 PAR=2 timeout 900 python sketch/light/crawl.py redmi light mk home,h-hubs,h-wire,d-rec,s-hub,medit) &
wait
python sketch/light/send.py
