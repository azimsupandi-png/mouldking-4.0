# Light theme sketches (nothing in app/ is changed)
export OUTD=/tmp/out Q=45
MODE=pics PAR=4 python sketch/light/scenes.py oppo light lego names,tpls,port,rec,recplay,recmenu,pad3,add,wckrun,chpop &
MODE=pics PAR=4 python sketch/light/scenes.py oppo light mi drive,hubs2,wire,mch0,home2,diag &
CSS=sketch/light/cerah.css MAXB=1 PAR=3 python sketch/light/crawl.py oppo light mi h-hubs,h-prob,drive &
wait
python sketch/light/send.py
