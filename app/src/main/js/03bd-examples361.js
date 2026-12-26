  /* ---------- build 361 (Azim: "On every block info, add a set of at least 5 line of program example") ----------
     A whole little program for every kind of block, drawn as real blocks in its Info. Each one is written in the steps a program is
     saved in, so a test can clean, start and run it. o: j the joystick, c the channel of the held block (else a motor), w the wheels
     to keep turning, a the arm (a motor beside the wheels), l a light, s the sensor port, v a servo, q the held block as a step.
     Every entry gives [what the program does, rows under "when tapped", other scripts...]. At least 5 rows, starts not counted. */
  function pgxOf(type,held,q){
    var B=held||{},j=(B.type==='p_drive'||B.type==='q_drv')&&q&&q.j||pgDrives()[0],used=j.map(function(e){return e[0]}),act=activeIdx(),mot=act.filter(function(i){return !tkLight(i)}),f=mot.filter(function(i){return used.indexOf(i)<0}),
      lit=act.filter(tkLight),own=q&&q.c>=0&&['p_dist','p_col','q_sd','q_sc','p_servo','q_srv'].indexOf(type)<0?q.c:-1,sv=act.filter(function(i){return !!pgSvR(i)}),L=lgSenPorts();
    var a=f.length?f[0]:mot.length?mot[0]:0,sp=(type==='p_dist'||type==='p_col'||type==='q_sd'||type==='q_sc')&&q?q.c:L.length?L[0]:act.filter(function(i){return isLego((i/PER)|0)&&used.indexOf(i)<0&&i!==a&&!tkLight(i)}).pop();if(sp==null) sp=used.indexOf(3)<0&&a!==3?3:5;
    if(a===sp) a=f.filter(function(i){return i!==sp})[0];if(a==null) a=used[0];
    var c=own>=0?own:used[0],l=(type==='p_light'||type==='p_lights')&&own>=0?own:lit.length?lit[0]:+pgeLit()[0][1],s=(type==='p_servo'||type==='q_srv')&&q?q.c:sv.length?sv[0]:-1;
    // steps
    var D=function(m,p,d){return {t:'drive',j:j,m:m,p:p,d:d}},R=function(c,p,d,e){return {t:'run',c:c,p:p,d:d,e:e||0}},K=function(c,p){return {t:'set',c:c,p:p}},X=function(c){return {t:'stop',c:c==null?-1:c}},W=function(d){return {t:'wait',d:d}},
      go=function(p){var g=j.filter(function(e){return !e[5]&&e[0]!==sp}).slice(0,2);return (g.length?g:[[used[0],100]]).map(function(e){return K(e[0],Math.round(e[1]*p/100))})},
      say=function(t,d){return {t:'say',w:{a:t,b:d}}},sk=function(t){return {t:'sayk',w:{a:t}}},rep=function(n,s){return {t:'rep',n:n,s:s}},ev=function(s){return {t:'for',s:s}},un=function(q,u){var o={t:'until',q:q};if(u) o.u=u;return o},ru=function(q,s){return {t:'ru',s:s,q:q}},
      If=function(q,s,x){var o={t:'if',q:q,s:s};if(x) o.x=x;return o},tap=function(t){return {t:'tap',tx:t}},ask=function(t){return {t:'ask',w:{a:t}}},vs=function(n,v){return {t:'var',n:n,w:{a:v}}},vc=function(n,v){return {t:'vadd',n:n,w:{a:v}}},
      k=function(c,v){return {t:'vset',c:c,w:{a:v}}},r=function(c,v,d){return {t:'vrun',c:c,w:{a:v,b:d}}},vd=function(m,p,d){return {t:'vdrv',j:j,o:m,w:{a:p,b:d}}},add=function(n,v){return {t:'ladd',n:n,w:{a:v}}},vr=function(n,s){return {t:'vrep',w:{a:n},s:s}},
      msg=function(n,o){return {t:'msg',n:n,o:o}},call=function(i,n,w){return {t:'call',id:i,n:n,w:w||{}}},
    // values
      V=function(n){return {k:'var',n:n}},op=function(a,o,b){return {k:'op',a:a,o:o,b:b}},cmp=function(a,o,b){return {k:'cmp',a:a,o:o,b:b}},J=function(a,b){return {k:'join',a:a,b:b}},T={k:'timer'},ans={k:'ans'},tilt=function(v){return {k:'tilt',v:v}},near=function(v){return {k:'dist',c:sp,v:v}},see=function(v){return {k:'col',c:sp,v:v}},
      it=function(i,n){return {k:'item',a:i,n:n}},li=function(n){return {k:'list',n:n}},ll=function(n){return {k:'llen',n:n}},key=function(o){return {k:'key',o:o}},
    // other scripts
      when=function(q,s){return {h:2,q:q,s:s}},recv=function(n,s){return {h:3,m:n,s:s}},def=function(i,n,a,s){return {h:4,id:i,n:n,a:a,s:s}},o=q&&q.o||0;
    var E={
    p_start:function(){return ['Says that it starts, then drives there and back.',[say('Here I go',1),D(0,60,2),W(1),D(1,60,2),sk('Back again')]]},
    p_when:function(){return ['Drives there and back. Tilt the phone left meanwhile, and the arm moves.',[D(0,50,3),D(1,50,3)],when(tilt(0),[R(a,40,1),W(1),R(a,-40,1)])]},
    p_drive:function(){return ['Forward, a turn to the left, forward again, a turn to the right, and back.',[D(0,60,2),D(2,50,.8),D(0,60,2),D(3,50,.8),D(1,60,2)]]},
    p_run:function(){return ['The motor goes there and back, then runs fast for 1 second.',[R(c,60,2),W(.5),R(c,-60,2),W(.5),R(c,100,1)]]},
    p_runs:function(){return ['Starts and stops gently both ways, then once more, faster and even softer.',[R(c,60,2,1),W(1),R(c,-60,2,1),W(1),R(c,90,4,2)]]},
    p_set:function(){return ['Slow for 2 seconds, then fast for 2 seconds. The motor never stops in between.',[K(c,40),W(2),K(c,80),W(2),X(c)]]},
    p_stop:function(){var z=own>=0?own:a;return ['Turns two motors on. One stops first, and the rest a second later.',go(60).slice(0,1).concat([K(z===j[0][0]?a:z,40),W(2),X(z),W(1),X()])]},
    p_ramp:function(){return ['Speeds up slowly, holds the speed for 2 seconds, and slows down again.',[{t:'ramp',c:c,p:0,z:80,d:3},K(c,80),W(2),{t:'ramp',c:c,p:80,z:0,d:3},say('Done',1)]]},
    p_turn:function(){var u=function(v,p){return {t:'turn',c:c,v:v,p:p}};return ['A quarter turn, the same turn back, then one whole turn.',[u(90,40),W(1),u(-90,40),W(1),u(360,60)]]},
    p_servo:function(){var u=function(v){return {t:'servo',c:s,v:v}};return ['Steers, drives a curve, and puts the wheels straight again.',[u(30),W(.5),D(0,50,2),u(0),W(.5),D(0,50,1)]]},
    p_fol:function(){return ['You steer the motor with the phone until you tap Continue.',[sk('Tilt the phone'),{t:'fol',c:c,a:0,p:60},tap('Stop steering'),X(c),sk('Done')]]},
    p_light:function(){var u=function(m,d){return {t:'light',c:l,p:100,d:d,e:0,m:m}};return ['The light blinks before each move and shines at the end.',[u(1,2),D(0,60,2),u(1,2),D(1,60,2),u(0,3)]]},
    p_lights:function(){var u=function(p,m,d,e){return {t:'light',c:l,p:p,d:d,e:e,m:m}};return ['A lamp that comes up in steps, breathes, and fades away.',[u(20,0,1,1),u(50,0,1,0),u(90,0,2,0),u(60,2,4,0),u(30,0,2,2)]]},
    p_wait:function(){return ['Drives a corner and rests between the moves.',[D(0,60,2),W(1),D(3,50,.8),W(1),D(0,60,2)]]},
    p_wrnd:function(){return ['The arm moves when you do not expect it, again and again.',[ev([{t:'rnd',d:1,u:4},R(a,50,.5),W(.5),R(a,-50,.5)])]]},
    p_until:function(){return ['Drives until something is close, stops, and backs away.',go(50).concat([un(near(10)),X(),say('A wall!',1),D(1,50,1)])]},
    p_untl:function(){return ['Looks for red for 5 seconds. Then it stops either way, and says if it saw red.',go(40).concat([un(see(9),5),X(),If(see(9),[say('Found red',2)])])]},
    p_tap:function(){return ['Brings bricks to you. You decide when it goes on.',[D(0,60,2),tap('Load the bricks'),D(1,60,2),tap('Take them out'),say('Thank you',2)]]},
    p_prog:function(){var id=q&&q.id&&pgBy(q.id)?q.id:pgeProgs()[0][1],u={t:'prog',id:id==='-'?'example':id};return ['Runs another program twice, with a turn in between.',[u,W(1),D(3,50,1),JSON.parse(JSON.stringify(u)),say('All done',2)]]},
    p_end:function(){return ['Drives up and down. Tilt the phone back, and everything ends.',[ev([D(0,50,2),D(1,50,2)])],when(tilt(3),[say('The end',1),{t:'end'}])]},
    p_rep:function(){return ['The arm waves 3 times, then the model drives off.',[rep(3,[R(a,40,1),W(.5),R(a,-40,1),W(.5)]),D(0,60,2)]]},
    p_ru:function(){return ['Goes on in small steps until something is close.',[ru(near(10),[D(0,40,.5),W(.2)]),X(),say('A wall!',1),D(1,50,1)]]},
    p_for:function(){return ['Patrols up and down until you tap Stop.',[ev([D(0,60,2),W(.5),D(1,60,2),W(.5)])]]},
    p_all:function(){return ['Drives and moves the arm together, first out, then back.',[{t:'all',s:[D(0,60,3),R(a,40,1)]},W(1),{t:'all',s:[D(1,60,3),R(a,-40,1)]}]]},
    p_grp:function(){return ['While the model drives, the arm goes up, waits, and comes down.',[{t:'all',s:[D(0,60,4),{t:'grp',s:[R(a,40,1),W(1),R(a,-40,1)]}]}]]},
    p_if:function(){return ['Drives on in small steps. When it sees red, it says so and backs off.',[ev([D(0,40,.5),If(see(9),[say('Red!',1),D(1,40,1)])])]]},
    p_ife:function(){return ['Free road: it drives. Something close: it backs off and turns.',[ev([If(near(15),[D(1,50,1),D(2,50,.8)],[D(0,50,.5)])])]]},
    p_if2:function(){return ['The arm moves when something is close and you tilt the phone left.',[ev([{t:'if2',q:near(10),r:tilt(0),o:o,s:[R(a,40,1),R(a,-40,1)]},W(.2)])]]},
    p_cadd:function(){return ['Counts the red marks it drives over, and stops at the fifth.',[{t:'cset',v:0}].concat(go(40),[un({k:'cnt',v:5}),X()]),when(see(9),[{t:'cadd',v:1}])]},
    p_cset:function(){return ['The count starts at 3, so two rounds bring it to 5.',[{t:'cset',v:3},ru({k:'cnt',v:5},[D(0,50,1),D(1,50,1),{t:'cadd',v:1}]),say('Two rounds',2)]]},
    p_tilt:function(){return ['Tilt left and the arm goes up. Tilt right and it comes down.',[ev([If(tilt(0),[R(a,40,.3)]),If(tilt(1),[R(a,-40,.3)]),W(.1)])]]},
    p_dist:function(){return ['Drives, backs off when something is close, and turns away from it.',go(40).concat([un(near(10)),X(),D(1,50,1),D(2,50,.8)])]},
    p_col:function(){return ['A traffic light: green makes it go, red makes it stop.',[sk('Show me a colour')],when(see(6),go(50).concat([sk('Green: go')])),when(see(9),[X(),sk('Red: stop')])]},
    p_stk:function(){return ['Closes the grab until it holds something, waits, and opens it again.',[K(c,40),un({k:'stk',c:c}),X(c),W(1),R(c,-40,1)]]},
    p_cnt:function(){return ['Tilt the phone left 3 times, and the model drives off.',[un({k:'cnt',v:3}),D(0,60,2),D(1,60,2)],when(tilt(0),[{t:'cadd',v:1},say('One more',.5)])]},
    p_note:function(){var u=function(t){return {t:'note',tx:t}};return ['Three notes show what each part does. They change nothing.',[u('Go to the bricks'),D(0,60,2),u('Lift them'),R(a,40,1),u('Go home'),D(1,60,2)]]},
    p_lean:function(){return ['Climbs until the model leans back too far, then rolls down a little.',go(60).concat([un({k:'lean',v:3}),X(),say('Too steep',1),D(1,40,1)])]},

    q_recv:function(){return ['Drives out, lets the other script lift the arm, and drives back.',[D(0,60,2),msg('lift',1),D(1,60,2)],recv('lift',[R(a,40,1),W(.5),R(a,-40,1)])]},
    q_msg:function(){return o?['The model waits until the arm has waved, then drives back.',[D(0,60,2),msg('wave',1),D(1,60,2)],recv('wave',[R(a,50,.5),R(a,-50,.5)])]:['The arm waves while the model drives on.',[msg('wave',0),D(0,60,2),msg('wave',0),D(1,60,2)],recv('wave',[R(a,50,.5),R(a,-50,.5)])]},
    q_set:function(){return ['Starts slowly and goes faster every second.',[vs('speed','30'),rep(3,[k(c,V('speed')),W(1),vc('speed',20)]),X(c)]]},
    q_run:function(){return ['Four bursts, each one stronger than the last.',[vs('speed','30'),rep(4,[r(c,V('speed'),1),W(.5),vc('speed',20)])]]},
    q_drv:function(){return ['Three trips there and back, each one a second longer.',[vs('far','1'),rep(3,[vd(0,60,V('far')),vd(1,60,V('far')),vc('far',1)])]]},
    q_turn:function(){return ['A quarter turn, then half a turn, then three quarters.',[vs('angle','90'),rep(3,[{t:'vturn',c:c,p:40,w:{a:V('angle')}},W(1),vc('angle',90)])]]},
    q_srv:function(){var u=function(v){return {t:'vsrv',c:s,w:{a:v}}};return ['Looks from one side to the other in steps, then straight ahead.',[vs('angle','-40'),rep(5,[u(V('angle')),W(1),vc('angle',20)]),u(0)]]},
    q_wait:function(){return ['Get ready: you never know when it goes.',[rep(5,[sk('Ready\u2026'),{t:'vwait',w:{a:{k:'rnd',a:1,b:4}}},sk('Go!'),D(0,60,1)])]]},
    q_rep:function(){return ['Drives as many laps as you type.',[ask('How many laps?'),vr(ans,[D(0,60,2),D(3,50,.8)]),say('Finished',2)]]},
    q_endt:function(){return o===2?['Drives up and down. Tilt the phone back: that row ends, the program says so.',[ev([D(0,50,2),D(1,50,2)])],when(tilt(3),[{t:'endt',o:2},X(),say('Stopped',2)])]:['Drives on in small steps. Close to a wall this row ends.',[ev([D(0,40,.5),If(near(10),[say('A wall!',1),D(1,50,1),{t:'endt',o:1}])])]]},
    q_ask:function(){return ['The motor runs for 2 seconds at the power you type.',[ask('How fast?'),k(c,ans),W(2),X(c),say('Thank you',2)]]},
    q_tmr:function(){return ['Times how long it takes to reach something.',[{t:'tmr0'}].concat(go(40),[un(near(10)),X(),say(J('Seconds: ',T),3)])]},
    q_vset:function(){return ['Slow for 2 seconds, then fast for 2 seconds, with one variable.',[vs('speed','40'),k(c,V('speed')),W(2),vs('speed','80'),k(c,V('speed')),W(2),X(c)]]},
    q_vadd:function(){return ['Drives 3 laps and shows the number of each one.',[rep(3,[D(0,60,1),D(1,60,1),vc('lap',1),sk(J('Lap ',V('lap')))])]]},
    q_vsee:function(){var u=function(n,v){return {t:'vsee',n:n,o:v}};return o?['The score stays hidden while it plays. It shows at the end.',[u('score',0),rep(3,[D(0,60,1),D(1,60,1),vc('score',5)]),u('score',1),W(3)]]:['Hides the helper \u201cstep\u201d. You see only the speed.',[u('step',0),rep(4,[vc('step',1),vs('speed',op(V('step'),2,20)),k(c,V('speed')),W(1)])]]},
    q_ladd:function(){return ['Measures 4 times on the way, keeps every number, and says the last one.',[rep(4,[add('log',{k:'sd',c:sp}),D(0,40,.5),W(.5)]),say(it('last','log'),3)]]},
    q_ldel:function(){return ['Says the first thing of the route, takes it out, and says the next.',[add('route','left'),add('route','right'),say(it(1,'route'),2),{t:'ldel',n:'route',w:{a:1}},say(it(1,'route'),2)]]},
    q_lclr:function(){return ['Measures 3 times, empties the list, and does it once more.',[rep(2,[{t:'lclr',n:'log'},rep(3,[add('log',{k:'sd',c:sp}),W(.5)]),say(li('log'),2)])]]},
    q_lins:function(){return ['Puts left at the front of a route, then says the first stop and all of it.',[add('route','right'),add('route','home'),{t:'lins',n:'route',w:{a:'left',b:1}},say(it(1,'route'),2),say(li('route'),2)]]},
    q_lrep:function(){return ['Changes the first speed of two, then runs both.',[add('speeds','30'),add('speeds','60'),{t:'lrep',n:'speeds',w:{a:1,b:'90'}},r(c,it(1,'speeds'),1),r(c,it(2,'speeds'),1)]]},
    q_lsee:function(){var u=function(v){return {t:'lsee',n:'log',o:v}};return ['Hides the list while it measures, and shows it at the end.',[u(0),rep(5,[add('log',{k:'sd',c:sp}),W(1)]),u(1),W(3)]]},
    q_say:function(){return ['Tells you what it does while it loads and drives off.',[say('Ready to load',2),R(a,40,1),say('Loaded',1),D(0,60,2),say('Here we are',2)]]},
    q_sayk:function(){return ['Lifts 3 loads. The message shows which one.',[rep(3,[vc('load',1),sk(J('Load ',V('load'))),R(a,40,1),R(a,-40,1)])]]},
    q_led:function(){var u=function(v){return {t:'led',o:v}};return ['Green while it drives out, red while it waits, blue on the way back.',[u(0),D(0,60,2),u(1),W(1),u(2),D(1,60,2)]]},
    q_cm:function(){var u=function(v,n){return {t:'cm',o:v,w:{a:n}}};return ['Fetches something 40 cm away and brings it home.',[u(0,40),W(1),R(a,40,1),u(1,40),say('Home',2)]]},
    q_deg:function(){return ['Drives a square with sides of 30 cm.',[rep(4,[{t:'cm',o:0,w:{a:30}},W(.5),{t:'deg',o:0,w:{a:90}}]),say('A square',2)]]},
    q_key:function(){return ['Hold R1 to drive. Press A and the arm moves.',[ev([If(key(5),[D(0,60,.2)],[W(.1)])])],when(key(0),[R(a,40,1),R(a,-40,1)])]},
    q_shk:function(){return ['Waits for you to shake the phone, then the arm waves.',[sk('Shake the phone'),un({k:'shk'}),R(a,50,.5),R(a,-50,.5),say('Hello!',2)]]},
    q_ans:function(){return ['Drives there and back for the seconds you type.',[ask('How many seconds?'),vd(0,50,ans),W(1),vd(1,50,ans),say(J('Seconds: ',ans),2)]]},
    q_timer:function(){return ['Drives for 5 seconds, stops, and comes back.',go(50).concat([un(cmp(T,2,'5')),X(),say('Time is up',1),D(1,50,2)])]},
    q_now:function(){return ['Greets you by the time of day before it drives.',[If(cmp({k:'now',o:4},0,'12'),[say('Good morning',2)],[say('Hello',2)]),D(0,60,2),D(1,60,2)]]},
    q_days:function(){return ['Says the number of the day before it drives.',[vs('day',{k:'fn',o:1,a:{k:'days'}}),say(J('Day ',V('day')),2),D(0,60,2),W(1),D(1,60,2)]]},
    q_num:function(){return ['Each count makes the motor faster.',[rep(4,[{t:'cadd',v:1},k(c,op({k:'num'},2,20)),W(1)]),X(c)]]},
    q_ptl:function(){return ['The more you tilt the phone, the faster the motor.',[sk('Tilt the phone'),ev([vs('tilt',{k:'ptl',o:o}),k(c,op(V('tilt'),2,3)),W(.1)])]]},
    q_pow:function(){return ['Reads the power, adds 10%, and gives it back: 6 steps up.',[rep(6,[vs('now',{k:'pow',c:c}),vc('now',10),k(c,V('now')),W(.5)]),X(c)]]},
    q_sd:function(){return ['Slower and slower as the wall comes closer. It shows the distance.',[ev([vs('gap',{k:'sd',c:sp}),sk(J('cm: ',V('gap'))),k(c===sp?a:c,op(V('gap'),2,4)),W(.1)])]]},
    q_sc:function(){return ['Hold up 3 bricks one by one. It says the colours at the end.',[rep(3,[tap('Next brick'),add('bricks',{k:'sc',c:sp}),sk({k:'sc',c:sp})]),say(li('bricks'),3)]]},
    q_ang:function(){return ['Turns the motor twice around, then says where it stopped.',[K(c,40),un(cmp({k:'ang',c:c},2,'720')),X(c),W(1),say({k:'ang',c:c},3)]]},
    q_mtl:function(){return ['Drives and shows how much the model leans. Over 20\u00b0 it stops.',go(50).concat([ru(cmp(V('lean'),2,'20'),[vs('lean',{k:'mtl',o:o}),sk(V('lean')),W(.1)]),X()])]},
    q_op:function(){var z=[['30','30, 50, 70: 20 more each time.',20],['90','90, 70, 50: 20 less each time.',20],['20','20, 40, 80: twice as fast each time.',2],['100','100, 50, 25: half as fast each time.',2]][o];return [z[1],[vs('speed',z[0]),rep(3,[k(c,V('speed')),W(1),vs('speed',op(V('speed'),o,z[2]))]),X(c)]]},
    q_rnd:function(){return ['Four runs, each with a speed that nobody knows.',[rep(4,[vs('speed',{k:'rnd',a:30,b:90}),k(c,V('speed')),{t:'vwait',w:{a:{k:'rnd',a:1,b:3}}}]),X(c)]]},
    q_cmp:function(){return o===0?['Throws a die 5 times. Under 4 it drives forward, else back.',[rep(5,[vs('die',{k:'rnd',a:1,b:6}),If(cmp(V('die'),0,'4'),[D(0,50,1)],[D(1,50,1)])])]]:['Drives laps until the variable says that it is enough.',[ru(cmp(V('lap'),o,o===1?'3':'2'),[D(0,60,1),D(1,60,1),vc('lap',1)]),say('3 laps done',2)]]},
    q_and:function(){return [o?'Drives until you tilt the phone left or right.':'Drives until you tilt the phone forward and left together.',go(50).concat([un({k:'and',o:o,a:tilt(o?1:2),b:tilt(0)}),X(),say('Stopped',1),D(1,50,1)])]},
    q_not:function(){return ['Drives only while you hold the phone tilted forward.',[sk('Tilt to drive'),un(tilt(2))].concat(go(50),[un({k:'not',a:tilt(2)}),X()])]},
    q_has:function(){return ['Type fast, or anything else, and the motor listens.',[ask('Fast or slow?'),If({k:'has',a:ans,b:'fast'},[k(c,90)],[k(c,40)]),W(2),X(c)]]},
    q_mod:function(){return ['Forward on odd turns, back on even ones.',[rep(6,[vc('lap',1),vs('odd',{k:'mod',a:V('lap'),b:2}),If(cmp(V('odd'),1,'1'),[R(c,50,1)],[R(c,-50,1)])])]]},
    q_round:function(){return ['Tests how fast you tap, and tells the whole seconds.',[{t:'tmr0'},tap('Tap me now'),vs('time',{k:'round',a:T}),say(J('Seconds: ',V('time')),2),D(0,60,1)]]},
    q_fn:function(){return o<4?['Makes 4 numbers and lets this function turn them into a power.',[rep(4,[vs('n',{k:'rnd',a:o?1:-90,b:90}),vs('power',{k:'fn',o:o,a:V('n')}),k(c,V('power')),W(1)]),X(c)]]:['Swings the motor back and forth like a wave, with sin.',[sk('Swinging'),ev([vs('wave',{k:'fn',o:4,a:op(T,2,90)}),k(c,op(V('wave'),2,60)),W(.1)])]]},
    q_join:function(){return ['Greets you by name before and after the ride.',[ask('Your name?'),say(J('Hello ',ans),2),D(0,60,2),D(1,60,2),say(J('Bye ',ans),2)]]},
    q_let:function(){return ['Looks at the first letter: f goes forward, anything else goes back.',[ask('f or b?'),vs('first',{k:'let',a:1,b:ans}),If(cmp(V('first'),1,'f'),[D(0,60,2)],[D(1,60,2)])]]},
    q_len:function(){return ['The arm waves once for every letter of the word you type.',[ask('Type a word'),vs('n',{k:'len',a:ans}),vr(V('n'),[R(a,50,.4),R(a,-50,.4)])]]},
    q_var:function(){return ['Two runs at the same speed. Change it in one place, and both change.',[vs('speed','60'),r(c,V('speed'),2),W(1),r(c,V('speed'),1),say(J('Speed ',V('speed')),2)]]},
    q_list:function(){return ['Says the whole route, and turns left if left is in it.',[add('route','left'),add('route','home'),say(li('route'),2),If({k:'has',a:li('route'),b:'left'},[D(2,50,1)])]]},
    q_item:function(){return ['Runs through a list of speeds, one after another.',[add('speeds','30'),add('speeds','60'),add('speeds','90'),vr(ll('speeds'),[vc('i',1),k(c,it(V('i'),'speeds')),W(1)]),X(c)]]},
    q_idx:function(){return ['Finds the place of blue in a row of bricks.',[add('bricks','red'),add('bricks','blue'),add('bricks','green'),vs('place',{k:'idx',n:'bricks',a:'blue'}),say(J('Blue is ',V('place')),2)]]},
    q_llen:function(){return ['Drives once for every stop of the route, then says how many.',[add('route','shop'),add('route','home'),vr(ll('route'),[D(0,60,1),W(1)]),say(ll('route'),2)]]},
    q_lhas:function(){return ['Moves the arm only if dig is on the list of jobs.',[add('jobs','dig'),add('jobs','drive'),If({k:'lhas',n:'jobs',a:'dig'},[R(a,40,1),R(a,-40,1)]),say('Jobs done',2)]]},
    q_def:function(){return ['One block of your own lifts the arm and lowers it again.',[call('exl','lift',{p:40}),W(1),call('exl','lift',{p:-40})],def('exl','lift',[{i:'p',n:'power',k:'n'}],[r(a,{k:'arg',n:'power'},1),W(.5)])]},
    q_call:function(){return ['Drives, dances, drives back, and dances again.',[D(0,60,2),call('exd','dance'),D(1,60,2),call('exd','dance')],def('exd','dance',[],[D(2,50,.5),D(3,50,.5)])]},
    q_arg:function(){return ['Three trips. The number in the block is how long each one takes.',[call('ext','trip',{p:1}),call('ext','trip',{p:2}),call('ext','trip',{p:3})],def('ext','trip',[{i:'p',n:'seconds',k:'n'}],[vd(0,50,{k:'arg',n:'seconds'}),vd(1,50,{k:'arg',n:'seconds'})])]},
    q_argb:function(){return ['Drives off. The arm moves only if you tilt the phone left at the start.',[sk('Tilt left to lift'),W(2),call('exg','go',{p:tilt(0)})],def('exg','go',[{i:'p',n:'lift',k:'b'}],[D(0,60,2),If({k:'argb',n:'lift'},[R(a,40,1)])])]}
    };
    var f0=Object.prototype.hasOwnProperty.call(E,type)&&E[type]();if(!f0) return null;
    return {t:f0[0],pg:{v:1,s:[{x:10,y:10,h:1,s:f0[1]}].concat(f0.slice(2).map(function(k,i){return Object.assign({x:10,y:900*(i+1)},k)}))}}}
  // rows of a program: the starts do not count
  function pgxRows(pg){var n=0;pg.s.forEach(function(k){pgEach(k.s,function(){n++})});return n}
  // the example as a picture. Its blocks stand on the page of the editor for a moment, unseen and unsaved, so they look like any other block.
  function pgxPic(pg,box){var ws=PGE.ws,E=Blockly.Events,made=[],df=PGE.df,N='http://www.w3.org/2000/svg',ij=document.createElement('div'),sv=document.createElementNS(N,'svg'),y=0,w=0;ij.className=($('.injectionDiv',PGE.el)||{className:'injectionDiv'}).className;sv.setAttribute('class','blocklySvg');ij.appendChild(sv);box.appendChild(ij);
    PGE.df=Object.assign({},df);pg.s.forEach(function(k){if(k.h===4) PGE.df[k.id]={id:k.id,n:k.n,a:k.a}});E.disable();ws.setResizesEnabled(false);
    // far away from the blocks of the program: the library pushes blocks apart that lie on top of each other
    try{pgeJson(pg).blocks.blocks.forEach(function(b,i){b.x=1e5;b.y=1e5+i*5000;made.push(Blockly.serialization.blocks.append(b,ws,{recordUndo:false}))});Blockly.renderManagement.triggerQueuedRenders(ws);
      made.forEach(function(b){var g=pgiCopy(b);sv.appendChild(g);var q=g.getBBox();g.setAttribute('transform','translate('+(4-q.x)+','+(y+4-q.y)+')');y+=q.height+22;w=Math.max(w,q.width+8)})}
    finally{made.forEach(function(b){try{b.dispose(false)}catch(_){}});ws.setResizesEnabled(true);E.enable();PGE.df=df}
    var h=y-10,k=Math.max(.56,Math.min(innerWidth>=360?.92:.86,(box.clientWidth-18)/w));sv.setAttribute('viewBox',[0,0,w,h].join(' '));sv.setAttribute('width',Math.floor(w*k));sv.setAttribute('height',Math.round(h*k))}
