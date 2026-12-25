  // ---- Programs: the block editor and the Program tile (build 346, Azim picked "Butang timbul", then "Ganti terus") ----
  // The blocks are drawn and dragged by Blockly 13.5.1 (Apache-2.0, vendor/blockly.min.js, loaded when the editor first opens);
  // the look, the boxes, the pickers and the running of a program are MK6's own. A program is saved as pg (01-core-models.js),
  // never as Blockly's own data. Icons: Lucide.
  function tkEsc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function tkCol(c){return pcolOf(tagOf(c))||'#9aa3b0'}
  function tkLight(c){return !!(C.ch[c]&&C.ch[c].kind==='light')}
  function tkName(c){return (C.ch[c]&&C.ch[c].name)||tagOf(c)}
  var PGE={el:null,ws:null,q:null,ready:false,land:false,ids:[],last:'',t:0};
  var PGI={
    'play':'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    'square':'<rect width="18" height="18" x="3" y="3" rx="2"/>',
    'arrow-left':'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    'undo-2':'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
    'redo-2':'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13"/>',
    'cog':'<path d="M11 10.27 7 3.34"/><path d="m11 13.73-4 6.93"/><path d="M12 22v-2"/><path d="M12 2v2"/><path d="M14 12h8"/><path d="m17 20.66-1-1.73"/><path d="m17 3.34-1 1.73"/><path d="M2 12h2"/><path d="m20.66 17-1.73-1"/><path d="m20.66 7-1.73 1"/><path d="m3.34 17 1.73-1"/><path d="m3.34 7 1.73 1"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="8"/>',
    'lightbulb':'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'timer':'<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    'repeat':'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    'git-branch':'<path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>',
    'smartphone':'<rect x="6" y="2" width="12" height="20" rx="2" ry="2"/><path d="M12 18h.01"/>',
    'ruler':'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
    'palette':'<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
    'rotate-cw':'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    'infinity':'<path d="M6 16c5 0 7-8 12-8a4 4 0 0 1 0 8c-5 0-7-8-12-8a4 4 0 1 0 0 8"/>',
    'layers':'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    'arrow-down':'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    'puzzle':'<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>',
    'clock':'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'plus':'<path d="M5 12h14"/><path d="M12 5v14"/>',
    'minus':'<path d="M5 12h14"/>'
  };
  function pgeI(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+PGI[k]+'</svg>'}
  // colour of each kind of block, and the groups along the bottom (sideways: on the left)
  var PGK={start:'#b98a00',motor:'#2f7fd0',light:'#c06a10',flow:'#8a55cf',sense:'#17906a'};
  var PGCAT=[['Start','start','play',['p_start']],['Motors','motor','cog',['p_run','p_runs','p_set','p_stop']],['Lights','light','lightbulb',['p_light','p_lights']],['Flow','flow','repeat',['p_wait','p_rep','p_for','p_all','p_grp','p_if','p_ife']],['Sensors','sense','smartphone',['p_tilt','p_dist','p_col']]];
  // the channels a box can pick; whatever the block already holds stays in the list, also when its hub is not in the model
  function pgeOpt(c){return [tagOf(c)+' '+tkName(c),String(c)]}
  function pgeMot(){var a=activeIdx(),m=a.filter(function(i){return !tkLight(i)});m=m.length?m:a;return (m.length?m:[0]).map(pgeOpt)}
  function pgeLit(){var a=activeIdx(),m=a.filter(tkLight);m=m.length?m:a;return (m.length?m:[0]).map(pgeOpt)}
  function pgeAll(){return pgeMot().concat(activeIdx().filter(tkLight).map(pgeOpt)).filter(function(q,i,l){return l.findIndex(function(x){return x[1]===q[1]})===i})}
  function pgeSen(){var p=lgSenPorts();if(!p.length) p=activeIdx().filter(function(i){return isLego((i/PER)|0)});return (p.length?p:[3]).map(function(i){return [tagOf(i),String(i)]})}
  function pgeLego(){return activeSlots().some(function(s){return isLego(s)})}
  function pgeMix(c,k,p){var h=function(x){return [1,3,5].map(function(i){return parseInt(x.substr(i,2),16)})},a=h(c),b=h(k);return 'rgb('+a.map(function(v,i){return Math.round(v*p+b[i]*(1-p))}).join(',')+')'}

  // ---- blocks: shapes, boxes and the list of blocks (made once) ----
  function pgeDefs(){
    if(PGE.ready) return;PGE.ready=true;var B=Blockly;
    class Cp extends B.zelos.ConstantProvider{
      constructor(){super(4);this.MIN_BLOCK_HEIGHT=56;this.FIELD_BORDER_RECT_HEIGHT=40;this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT=40;this.CORNER_RADIUS=12;this.FIELD_BORDER_RECT_RADIUS=11;
        this.NOTCH_WIDTH=38;this.NOTCH_HEIGHT=9;this.FIELD_DROPDOWN_COLOURED_DIV=false;this.STATEMENT_INPUT_PADDING_LEFT=16;this.EMPTY_STATEMENT_INPUT_HEIGHT=32;this.BOTTOM_ROW_MIN_HEIGHT=18;this.BOTTOM_ROW_AFTER_STATEMENT_MIN_HEIGHT=22}
      setFontConstants_(t){super.setFontConstants_(t);this.FIELD_BORDER_RECT_HEIGHT=40;this.FIELD_DROPDOWN_BORDER_RECT_HEIGHT=40;this.TOP_ROW_MIN_HEIGHT=9;this.TOP_ROW_PRECEDES_STATEMENT_MIN_HEIGHT=9;this.BOTTOM_ROW_MIN_HEIGHT=9}
      makeNotch(){var w=this.NOTCH_WIDTH,h=this.NOTCH_HEIGHT,p=function(s){return 'c '+s*4+',0 '+s*3+','+h+' '+s*11+','+h+' h '+s*(w-22)+' c '+s*8+',0 '+s*7+','+-h+' '+s*11+','+-h+' '};
        return {type:this.SHAPES.NOTCH,width:w,height:h,pathLeft:p(1),pathRight:p(-1)}}
    }
    class Rd extends B.zelos.Renderer{makeConstants_(){return new Cp()}}
    B.blockRendering.register('mk6pg',Rd);
    // a finger sliding along the list of blocks scrolls it; only a pull out of the list picks a block up
    var G=B.Gesture.prototype,drag0=G.updateIsDragging;
    G.updateIsDragging=function(e){var f=this.flyout,d=this.currentDragDeltaXY;
      if(f&&d&&f.isScrollable()&&(f.horizontalLayout?Math.abs(d.x)>Math.abs(d.y):Math.abs(d.y)>Math.abs(d.x))){this.calledUpdateIsDragging=true;this.updateIsDraggingWorkspace();return}
      return drag0.call(this,e)};
    var cls=function(f,c){var g=f.getSvgRoot();if(g) g.classList.add(c)};
    // a number box shows its unit inside and opens the app's own number sheet
    class Num extends B.FieldNumber{
      constructor(v,a,b,p,u,o){super(v,a,b,p);this.u_=u;this.o_=o}
      initView(){super.initView();cls(this,'fv')}
      getText_(){return this.getValue()+(this.u_||'')}
      showEditor_(){pgeOwn();pgeNum(this)}
    }
    // a list box opens the app's own list; a channel that is not in the model any more is kept as it is
    class Lst extends B.FieldDropdown{
      constructor(o,t){super(o);this.t_=t;this.maxDisplayLength=16}
      initView(){super.initView();cls(this,'fd')}
      getOptions(c){var o=super.getOptions(c),v=this.value_;if(this.t_==='ch'&&v!=null&&!o.some(function(q){return q[1]===v})) o=o.concat([+v>=0&&+v<NMAX?(this.ttl==='Sensor port'?[tagOf(+v),String(v)]:pgeOpt(+v)):[String(v),String(v)]]);return o}
      doClassValidation_(v){return this.t_==='ch'?(/^-?\d+$/.test(v)?String(v):null):super.doClassValidation_(v)}
      showEditor_(){pgeOwn();pgeList(this)}
    }
    var ch=function(f,ttl){var x=new Lst(f,'ch');x.ttl=ttl||'Channel';return x},drop=function(l,ttl){var x=new Lst(l,'');x.ttl=ttl;return x};
    var P=function(lo){return new Num(60,lo==null?-100:lo,100,1,'%',{t:lo===0?'Brightness':'Power',a:lo==null?-100:lo,b:100,s:5,c:lo===0?[0,25,50,75,100]:[-100,-50,0,50,100]})};
    var D=function(v){return new Num(v||2,0.1,600,0.1,' s',{t:'Time',a:0.1,b:10,s:0.1,c:[0.5,1,2,3,5]})};
    var icon=function(n,k){var body=n==='play'?'<path d="M11.5 8.4v15.2a1 1 0 0 0 1.5.86l12.4-7.6a1 1 0 0 0 0-1.72L13 7.54a1 1 0 0 0-1.5.86z" fill="#0f9d58"/>':n==='square'?'<rect x="9" y="9" width="14" height="14" rx="2.4" fill="#d92f2e"/>':
        '<g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="'+PGK[k]+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+PGI[n]+'</g>';
      return new B.FieldImage('data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#fff"/>'+body+'</svg>'),30,30,'')};
    var paint=function(b,k){var g=b.getSvgRoot&&b.getSvgRoot();if(g) g.classList.add('bk','k-'+k)};
    var def=function(t,k,ico,f){B.Blocks[t]={init:function(){this.setStyle('k_'+k);var r=this.appendDummyInput();r.appendField(icon(ico,k));f(this,r);paint(this,k)}}};
    var chain=function(b){b.setPreviousStatement(true);b.setNextStatement(true)};
    var MD=[['on','0'],['blink','1'],['pulse','2'],['off','3']],EZ=[['soft','1'],['slow','2']];
    def('p_start','start','play',function(b,r){r.appendField('when tapped');b.setNextStatement(true)});
    def('p_run','motor','cog',function(b,r){r.appendField(ch(pgeMot),'C').appendField(P(),'P').appendField(D(),'D');chain(b)});
    def('p_runs','motor','cog',function(b,r){r.appendField(ch(pgeMot),'C').appendField(P(),'P').appendField(D(),'D').appendField(drop(EZ,'Start and stop'),'E');chain(b)});
    def('p_set','motor','rotate-cw',function(b,r){r.appendField('keep').appendField(ch(pgeAll),'C').appendField(P(),'P');chain(b)});
    def('p_stop','motor','square',function(b,r){r.appendField('stop').appendField(ch(function(){return [['all motors','-1']].concat(pgeAll())},'Stop'),'C');chain(b)});
    def('p_light','light','lightbulb',function(b,r){r.appendField(ch(pgeLit),'C').appendField(drop(MD,'Light'),'M').appendField(D(),'D');chain(b)});
    def('p_lights','light','lightbulb',function(b,r){r.appendField(ch(pgeLit),'C').appendField(P(0),'P').appendField(drop(MD.slice(0,3),'Light'),'M').appendField(D(),'D').appendField(drop([['even','0']].concat(EZ),'Start and stop'),'E');chain(b)});
    def('p_wait','flow','timer',function(b,r){r.appendField('wait').appendField(D(1),'D');chain(b)});
    def('p_rep','flow','repeat',function(b,r){r.appendField('repeat').appendField(new Num(3,1,99,1,'\u00d7',{t:'Repeat',a:1,b:20,s:1,c:[2,3,5,10]}),'N');b.appendStatementInput('S');chain(b)});
    def('p_for','flow','infinity',function(b,r){r.appendField('repeat until stopped');b.appendStatementInput('S');b.setPreviousStatement(true)});
    def('p_all','flow','layers',function(b,r){r.appendField('at the same time');b.appendStatementInput('S');chain(b)});
    def('p_grp','flow','arrow-down',function(b,r){r.appendField('one by one');b.appendStatementInput('S');chain(b)});
    [['p_if',0],['p_ife',1]].forEach(function(q){B.Blocks[q[0]]={init:function(){this.setStyle('k_flow');this.appendValueInput('B').setCheck('Boolean').appendField(icon('git-branch','flow')).appendField('if');this.appendStatementInput('S');
      if(q[1]){this.appendDummyInput().appendField('else');this.appendStatementInput('E')}chain(this);paint(this,'flow')}}});
    var sen=function(t,ico,f){def(t,'sense',ico,function(b,r){f(r);b.setOutput(true,'Boolean')})};
    sen('p_tilt','smartphone',function(r){r.appendField('tilts').appendField(drop([['left','0'],['right','1'],['forward','2'],['back','3']],'Phone tilts'),'V')});
    sen('p_dist','ruler',function(r){r.appendField(ch(pgeSen,'Sensor port'),'C').appendField('closer than').appendField(new Num(10,1,25,1,' cm',{t:'Distance',a:1,b:25,s:1,c:[5,10,15,20]}),'V')});
    sen('p_col','palette',function(r){r.appendField(ch(pgeSen,'Sensor port'),'C').appendField('sees').appendField(drop([9,7,6,3,8,10,0,1,2,4,5].map(function(i){return [LG_COL[i],String(i)]}),'Colour'),'V')});
    var S={};Object.keys(PGK).forEach(function(k){S['k_'+k]={colourPrimary:PGK[k]}});
    PGE.theme=B.Theme.defineTheme('mk6pg',{base:B.Themes.Zelos,blockStyles:S,startHats:false,fontStyle:{family:'"IBM Plex Sans",sans-serif',weight:'700',size:12.5},
      componentStyles:{workspaceBackgroundColour:'#10141a',toolboxBackgroundColour:'#171b22',flyoutBackgroundColour:'#161b22',flyoutOpacity:1,scrollbarColour:'#4a5363'}});
    B.Scrollbar.scrollbarThickness=7;
    // the raised keys: a gradient in block units, so a tall block shines on its first row only, and a hard edge under it
    var gr='',css='';Object.keys(PGK).forEach(function(k){var c=PGK[k];
      gr+='<linearGradient id="pgg-'+k+'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="56">'+[[0,pgeMix(c,'#ffffff',.72)],[.07,pgeMix(c,'#ffffff',.86)],[.5,c],[1,pgeMix(c,'#000000',.8)]].map(function(q){return '<stop offset="'+q[0]+'" stop-color="'+q[1]+'"/>'}).join('')+'</linearGradient>';
      css+='.pge .k-'+k+'>.blocklyPath:not(.blocklyPathSelected){fill:url(#pgg-'+k+')!important;stroke:'+pgeMix(c,'#000000',.5)+'!important;stroke-width:1.4px!important;filter:drop-shadow(0 3px 0 '+pgeMix(c,'#000000',.38)+')}'});
    var sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('aria-hidden','true');sv.setAttribute('style','position:absolute;width:0;height:0');sv.innerHTML='<defs>'+gr+'</defs>';document.body.appendChild(sv);
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  }

  // ---- program steps <-> blocks on the screen ----
  function pgeJson(pg){
    var mk=function(t,f,inp){var j={type:t,fields:f||{}};if(inp) j.inputs=inp;return j};
    var link=function(l){var a=l.map(one).filter(Boolean);for(var i=a.length-2;i>=0;i--) a[i].next={block:a[i+1]};return a[0]};
    var inp=function(o,k,l){var b=link(l);if(b) o[k]={block:b};return o};
    var cond=function(q){return q.k==='tilt'?mk('p_tilt',{V:String(q.v)}):q.k==='dist'?mk('p_dist',{C:String(q.c),V:q.v}):mk('p_col',{C:String(q.c),V:String(q.v)})};
    var one=function(q){var o,c=String(q.c);
      if(q.t==='run') o=q.e?mk('p_runs',{C:c,P:q.p,D:q.d,E:String(q.e)}):mk('p_run',{C:c,P:q.p,D:q.d});
      else if(q.t==='light') o=(q.p!==100||q.e)&&q.m!==3?mk('p_lights',{C:c,P:q.p,M:String(q.m),D:q.d,E:String(q.e)}):mk('p_light',{C:c,M:String(q.m),D:q.d});
      else if(q.t==='set') o=mk('p_set',{C:c,P:q.p});
      else if(q.t==='stop') o=mk('p_stop',{C:c});
      else if(q.t==='wait') o=mk('p_wait',{D:q.d});
      else if(q.t==='rep') o=mk('p_rep',{N:q.n},inp({},'S',q.s));
      else if(q.t==='for') o=mk('p_for',{},inp({},'S',q.s));
      else if(q.t==='all') o=mk('p_all',{},inp({},'S',q.s));
      else if(q.t==='grp') o=mk('p_grp',{},inp({},'S',q.s));
      else if(q.t==='if'){var i=inp({},'S',q.s);if(q.q) i.B={block:cond(q.q)};if(q.x) inp(i,'E',q.x);o=mk(q.x?'p_ife':'p_if',{},i)}
      if(o&&q.k) o.data=JSON.stringify([q.k[0],q.k[1],q.d]);
      return o};
    return {blocks:{languageVersion:0,blocks:pg.s.map(function(k){var b;if(k.q) b=cond(k.q);else{b=link(k.s);if(k.h){var h=mk('p_start');if(b) h.next={block:b};b=h}}if(!b) return null;b.x=k.x;b.y=k.y;return b}).filter(Boolean)}};
  }
  // reads the blocks back; ids[n] is the block with number n, counted in the same order as the runner counts (pgNew)
  function pgeRead(ws){var ids=[],F=function(b,k){return +b.getFieldValue(k)};
    var cond=function(b){if(!b) return null;ids.push(b.id);return b.type==='p_tilt'?{k:'tilt',v:F(b,'V')}:b.type==='p_dist'?{k:'dist',c:F(b,'C'),v:F(b,'V')}:{k:'col',c:F(b,'C'),v:F(b,'V')}};
    var list=function(b){var o=[];while(b){o.push(one(b));b=b.getNextBlock()}return o};
    var one=function(b){var t=b.type,q;ids.push(b.id);
      if(t==='p_run'||t==='p_runs') q={t:'run',c:F(b,'C'),p:F(b,'P'),d:F(b,'D'),e:t==='p_runs'?F(b,'E'):0};
      else if(t==='p_light') q={t:'light',c:F(b,'C'),p:100,d:F(b,'D'),e:0,m:F(b,'M')};
      else if(t==='p_lights') q={t:'light',c:F(b,'C'),p:F(b,'P'),d:F(b,'D'),e:F(b,'E'),m:F(b,'M')};
      else if(t==='p_set') q={t:'set',c:F(b,'C'),p:F(b,'P')};
      else if(t==='p_stop') q={t:'stop',c:F(b,'C')};
      else if(t==='p_wait') q={t:'wait',d:F(b,'D')};
      else if(t==='p_rep') q={t:'rep',n:F(b,'N'),s:list(b.getInputTargetBlock('S'))};
      else if(t==='p_if'||t==='p_ife'){q={t:'if',q:cond(b.getInputTargetBlock('B')),s:list(b.getInputTargetBlock('S'))};if(t==='p_ife') q.x=list(b.getInputTargetBlock('E'))}
      else q={t:t.slice(2),s:list(b.getInputTargetBlock('S'))};
      if(b.data){try{var k=JSON.parse(b.data);if(k[2]===q.d&&(q.e||q.m)) q.k=[k[0],k[1]]}catch(_){}}
      return q};
    var out=ws.getTopBlocks(true).filter(function(b){return !b.isInsertionMarker()}).map(function(b){var p=b.getRelativeToSurfaceXY(),k={x:Math.round(p.x),y:Math.round(p.y)};
      if(b.outputConnection){k.q=cond(b);return k}
      if(b.type==='p_start'){ids.push(b.id);k.h=1;k.s=list(b.getNextBlock())}else k.s=list(b);return k});
    return {pg:{v:1,s:out},ids:ids}}

  // ---- the page ----
  function pgeOpen(){
    if(store.prefs.kid&&store.prefs.kid.on) return;
    if(!C.seq.length) $('#seqNew').click();
    var q=seqCur();if(!q||PGE.el) return;
    PGE.q=q;PGE.land=innerWidth>innerHeight;
    var el=document.createElement('div');el.className='pge';el.setAttribute('role','dialog');el.setAttribute('aria-label','Program editor');
    el.innerHTML='<div class="pge-top"><button type="button" class="pge-ib" data-a="back" aria-label="Back">'+pgeI('arrow-left')+'</button><input class="pge-nm" type="text" maxlength="24" autocomplete="off" aria-label="Program name">'+
      '<button type="button" class="pge-ib pge-ur" data-a="undo" aria-label="Undo">'+pgeI('undo-2')+'</button><button type="button" class="pge-ib pge-ur" data-a="redo" aria-label="Redo">'+pgeI('redo-2')+'</button>'+
      '<span class="pge-ti"></span><button type="button" class="pge-run" data-a="run"></button></div><div class="pge-ws"><p class="pge-wait">Opening the blocks\u2026</p></div><div class="pge-foot"></div>';
    document.body.appendChild(el);PGE.el=el;document.documentElement.classList.add('pge-open');
    var nm=$('.pge-nm',el);nm.value=q.name||'';
    nm.addEventListener('input',function(){PGE.q.name=nm.value.slice(0,24)});nm.addEventListener('change',function(){save();syncSeq()});
    nm.addEventListener('keydown',function(e){if(e.key==='Enter') nm.blur()});nm.addEventListener('blur',function(){setTimeout(pgeSize,300)});
    el.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b||b.disabled) return;var a=b.getAttribute('data-a');feedback('tap');
      if(a==='back') pgeClose();else if(a==='run') pgeRun();else if(PGE.ws) PGE.ws.undo(a==='redo')});
    window.addEventListener('resize',pgeSize);
    // where the finger is: a tap on a block's row opens the nearest box, a tap on a block in the list adds it to the program
    el.addEventListener('pointerdown',function(e){PGE.dn=[e.clientX,e.clientY,!!(e.target.closest&&e.target.closest('.blocklyFlyout'))];PGE.touch=Date.now();PGE.tap=0;
      // a block touched in the list keeps the focus; hand it back first, or the library refuses to show the next group
      if(PGE.ws&&e.target.closest&&e.target.closest('.blocklyToolbox')) try{var fm=Blockly.getFocusManager(),fl=PGE.ws.getFlyout();if(fl&&fm.getFocusedTree()===fl.getWorkspace()) fm.focusTree(PGE.ws)}catch(_){}},true);
    el.addEventListener('pointerup',function(e){var d=PGE.dn;PGE.up=[e.clientX,e.clientY];PGE.tap=d&&d[2]&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<10?Date.now():0},true);
    PGE.t=setInterval(pgePaint,90);pgePaint();
    var go=function(B){if(PGE.el!==el) return;
      if(!B){pgeClose();toast('The block editor could not open on this phone. Update Android System WebView in the Play Store, then try again.',6000);return}
      try{pgeDefs();pgeBuild(pgOf(q))}catch(e){try{mk6Err('Blocks',String(e&&e.message||e))}catch(_){}pgeClose();toast('The block editor could not open.',5000)}};
    var font=document.fonts&&document.fonts.load?Promise.race([document.fonts.load('700 16px "IBM Plex Sans"'),new Promise(function(r){setTimeout(r,400)})]).catch(function(){}):Promise.resolve();
    font.then(function(){libLoad('vendor/blockly.min.js','Blockly',go)});
  }
  function pgeBuild(pg){
    var el=PGE.el,B=Blockly,land=PGE.land,box=$('.pge-ws',el),lego=pgeLego();box.innerHTML='';el.classList.toggle('land',land);
    var cats=PGCAT.map(function(c){return {kind:'category',name:c[0],colour:PGK[c[1]],contents:c[1]==='sense'&&!lego?[{kind:'block',type:'p_tilt'},{kind:'label',text:'Need a LEGO hub:'},{kind:'block',type:'p_dist',disabledReasons:['NOHUB']},{kind:'block',type:'p_col',disabledReasons:['NOHUB']}]:c[3].map(function(t){return {kind:'block',type:t}})}});
    B.setParentContainer(el);
    var ws=PGE.ws=B.inject(box,{renderer:'mk6pg',theme:PGE.theme,media:'vendor/',sounds:false,horizontalLayout:!land,toolboxPosition:land?'start':'end',trashcan:false,comments:false,collapse:false,disable:false,maxBlocks:380,
      move:{scrollbars:true,drag:true,wheel:true},zoom:{pinch:true,controls:false,wheel:false,startScale:innerWidth<340||land?.8:.86,minScale:.4,maxScale:1.6},toolbox:{kind:'categoryToolbox',contents:cats}});
    ws.configureContextMenu=function(o){o.length=0};
    [].forEach.call(el.querySelectorAll('.blocklyToolboxCategory'),function(r,i){var h=r.querySelector('.blocklyToolboxCategoryIcon,.blocklyTreeIcon'),d=document.createElement('span');d.className='pgec';d.style.setProperty('--c',PGK[PGCAT[i][1]]);d.innerHTML=pgeI(PGCAT[i][2]);if(h) h.replaceWith(d);else r.insertBefore(d,r.firstChild)});
    B.Events.disable();try{B.serialization.workspaces.load(pgeJson(pg),ws,{recordUndo:false})}finally{B.Events.enable()}
    ws.clearUndo();ws.scroll(4,4);
    var r=pgeRead(ws);PGE.ids=r.ids;PGE.last=JSON.stringify(r.pg);PGE.R=null;PGE.lit=[];PGE.key='';
    ws.addChangeListener(pgeEvent);pgePaint();pgeMsg();
  }
  function pgeEvent(e){var ws=PGE.ws;if(!ws) return;
    if(e.type==='drag'){PGE.el.classList.toggle('drag',!!e.isStart);return}
    if(e.type==='click'&&e.targetType==='block'){pgeRow(e.blockId);return}
    // each group of blocks opens at its first block
    if(e.type==='toolbox_item_select'){var fl=ws.getFlyout();if(e.newItem&&fl&&fl.scrollToStart) fl.scrollToStart();pgeMsg();return}
    if(e.isUiEvent) return;
    if(e.type==='create'&&PGE.tap&&Date.now()-PGE.tap<700){PGE.tap=0;pgeAttach(ws.getBlockById(e.blockId),e.group)}
    clearTimeout(PGE.sv);PGE.sv=setTimeout(pgeSave,120)}
  // blocks are saved only after a real change, so a program made from an old sequence stays tied to it until then
  function pgeSave(){clearTimeout(PGE.sv);var ws=PGE.ws,q=PGE.q;if(!ws||!q) return;if(ws.isDragging()){PGE.sv=setTimeout(pgeSave,200);return}
    var r=pgeRead(ws),j=JSON.stringify(r.pg);PGE.ids=r.ids;if(j===PGE.last) return;PGE.last=j;q.pg=cleanPg(r.pg);save();pgePaint();pgtPaint()}
  // a tap anywhere on a block's row opens the box nearest to the finger (the boxes alone are lower than 48 px)
  function pgeRow(id){var b=PGE.ws.getBlockById(id),p=PGE.up;if(!b||!p) return;var best=null,bd=1e9;
    b.inputList.forEach(function(i){i.fieldRow.forEach(function(f){if(!f.EDITABLE||!f.isClickable()||!f.getSvgRoot()) return;var r=f.getSvgRoot().getBoundingClientRect(),dy=Math.max(0,r.top-p[1],p[1]-r.bottom);if(dy>14) return;
      var d=Math.max(0,r.left-p[0],p[0]-r.right);if(d<bd){bd=d;best=f}})});
    if(best) best.showEditor()}
  // a tap (not a drag) on a block in the list puts it at the end of the program; before a last "stop all motors"
  function pgeAttach(b,grp){if(!b||b.getParent()||b.type==='p_start') return;var ws=PGE.ws,E=Blockly.Events,g0=E.getGroup();E.setGroup(grp||true);
    try{
      if(b.outputConnection){var h=ws.getAllBlocks(true).filter(function(x){return (x.type==='p_if'||x.type==='p_ife')&&!x.getInputTargetBlock('B')})[0];if(h) h.getInput('B').connection.connect(b.outputConnection)}
      else{var st=ws.getTopBlocks(true).filter(function(x){return x.type==='p_start'})[0],c=st&&st.nextConnection,x=st;
        while(c&&c.targetBlock()){x=c.targetBlock();if(x.type==='p_stop'&&!x.getNextBlock()&&x.getFieldValue('C')==='-1'&&b.nextConnection&&b.type!=='p_stop') break;c=x.nextConnection||(x.type==='p_for'?x.getInput('S').connection:null)}
        if(c) c.connect(b.previousConnection)}
      pgeShow(b)}finally{E.setGroup(g0)}}
  function pgeShow(b){if(!b||!PGE.ws) return;var r=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),w=$('.pge-ws',PGE.el).getBoundingClientRect(),low=w.bottom-(PGE.land?20:90);
    if(r.top<w.top+4||Math.min(r.bottom,r.top+60)>low){var s=PGE.ws.scrollY+(w.top+(low-w.top)*.4-r.top);PGE.ws.scroll(PGE.ws.scrollX,Math.min(4,s))}}
  function pgeSize(){var el=PGE.el;if(!el||!PGE.ws) return;var a=document.activeElement;
    // the keyboard makes the window low and wide for a moment: that is not a turn of the phone
    if(a&&a.tagName==='INPUT'&&(el.contains(a)||a.closest('.pk-ov'))) return;
    if((innerWidth>innerHeight)!==PGE.land){pgeSave();var pg=pgeRead(PGE.ws).pg;pgeDrop();PGE.land=!PGE.land;pgeBuild(cleanPg(pg));return}
    Blockly.svgResize(PGE.ws);pgeMsg()}
  // build 347: messages stand above the block groups, not on them
  function pgeMsg(){var t=PGE.el&&PGE.ws&&$('.blocklyToolbox',PGE.el),f=t&&PGE.ws.getFlyout();if(f&&f.isVisible()) t=$('.blocklyToolboxFlyout',PGE.el)||t;document.documentElement.style.setProperty('--pge-b',t&&!PGE.land?Math.round(innerHeight-t.getBoundingClientRect().top+10)+'px':'20px')}
  function pgeDrop(){var ws=PGE.ws;PGE.ws=null;clearTimeout(PGE.sv);if(ws) try{ws.dispose()}catch(e){try{mk6Err('Blocks',String(e&&e.message||e))}catch(_){}}}
  function pgeClose(){var el=PGE.el;if(!el) return false;pgeSave();clearInterval(PGE.t);window.removeEventListener('resize',pgeSize);pgeDrop();el.remove();PGE.el=null;PGE.q=null;PGE.lit=[];
    document.documentElement.classList.remove('pge-open');save();syncSeq();return true}
  function pgeBack(){if(!PGE.el) return false;if(PGE.ws&&PGE.ws.getFlyout&&PGE.ws.getFlyout()&&PGE.ws.getFlyout().isVisible()){PGE.ws.getToolbox().clearSelection();return true}return pgeClose()}
  // another model, a deleted program: the editor closes instead of writing into the wrong place
  function pgeSync(){if(PGE&&PGE.el&&PGE.q&&C.seq.indexOf(PGE.q)<0){PGE.ws&&clearTimeout(PGE.sv);var q=PGE.q;PGE.q=null;pgeDrop();pgeClose();q=null}}
  function pgeRun(){var q=PGE.q;if(!q) return;if(S.play&&S.play.seq===q.id){stopPlay(true);pgePaint();return}
    pgeSave();if(PGE.ws) PGE.ws.hideChaff();pgeMsg();if(S.estop){toast('Release E-Stop first.');return}if(S.play||S.rec){toast('Something else is playing.');return}noteInput();runSeq(q.id);pgePaint()}
  function pgePaint(){var el=PGE.el,q=PGE.q;if(!el||!q) return;var on=!!(S.play&&S.play.seq===q.id),n=on?progNow(true):null,ws=PGE.ws;
    var has=pgHas(q),l=has&&!on?pgLen(pgOf(q)):null,s=l?l.s/(q.speed||1):0;
    var t=on?'<b>Running</b> \u00b7 '+tkEsc(n?n.t:'')+(n&&n.rep?', repeat '+n.rep[0]+' of '+n.rep[1]:''):S.estop?'E-Stop is on':!has?'Add a block under \u201cwhen tapped\u201d':l.inf?'Runs until you tap Stop':l.v?'How long it takes depends on the sensor':'Takes '+(s<60?String(r1(s)):fmtTime(s*1000))+(s<60?' s':'');
    var dis=!on&&(!has||S.estop||!!S.play||!!S.rec),k=[on,t,dis,ws?1:0,ws&&ws.getUndoStack().length>0,ws&&ws.getRedoStack().length>0].join('|');
    if(k!==PGE.key){PGE.key=k;el.classList.toggle('on',on);
      var r=$('.pge-run',el);if(r._on!==on){r._on=on;r.innerHTML=pgeI(on?'square':'play')+(on?'Stop':'Play');r.classList.toggle('stop',on)}r.disabled=dis;
      $('.pge-foot',el).innerHTML=pgeI(on?'square':'clock')+'<span>'+t+'</span>';$('.pge-ti',el).innerHTML=t;
      $('[data-a=undo]',el).disabled=!(ws&&ws.getUndoStack().length);$('[data-a=redo]',el).disabled=!(ws&&ws.getRedoStack().length)}
    if(!ws) return;
    // light up what runs now; if the blocks were changed since it started, the old numbers no longer fit and nothing lights up
    if(on&&PGE.R!==S.play.pg){PGE.R=S.play.pg;PGE.map=JSON.stringify(pgOf(q))===PGE.R.sig?PGE.ids.slice():[]}
    var lit=on?n.ids.map(function(i){return PGE.map[i]}).filter(Boolean):[];if(!on) PGE.R=null;
    if(lit.join()!==PGE.lit.join()){PGE.lit.concat(lit).forEach(function(id){var b=ws.getBlockById(id);if(b) b.getSvgRoot().classList.toggle('now',lit.indexOf(id)>=0)});PGE.lit=lit;
      var nw=Date.now();if(lit.length&&nw-(PGE.touch||0)>2500&&nw-(PGE.sc||0)>500){PGE.sc=nw;pgeShow(ws.getBlockById(lit[0]))}}}

  // ---- the two sheets behind the boxes ----
  // build 349: a sheet opens as the finger lifts; the phone then sends the rest of that same tap (mouse down, click) to whatever
  // is now under the finger: the sheet's dark backdrop, which closed it at once, or one of its rows. That leftover is dropped.
  function pgeOwn(){var K=['mousedown','mouseup','click'],tm,eat=function(e){if(e.isTrusted&&e.target.closest&&e.target.closest('.pk-ov')){e.stopPropagation();e.preventDefault()}},
      off=function(){clearTimeout(tm);K.forEach(function(k){window.removeEventListener(k,eat,true)});window.removeEventListener('pointerdown',off,true)};
    K.forEach(function(k){window.addEventListener(k,eat,true)});window.addEventListener('pointerdown',off,true);tm=setTimeout(off,600)}
  function pgeList(f){var s=document.createElement('select');s.setAttribute('aria-label',f.ttl||'Choose');
    f.getOptions(false).forEach(function(q){var o=document.createElement('option'),c=+q[1];o.value=q[1];o.textContent=f.t_==='ch'&&c>=0?tagOf(c)+' \u00b7 '+tkName(c):String(q[0]).charAt(0).toUpperCase()+String(q[0]).slice(1);s.appendChild(o)});
    s.value=f.getValue();s.addEventListener('change',function(){if(PGE.ws) f.setValue(s.value)});feedback('tap');pkOpen(s)}
  function pgeNum(f){var o=f.o_,ws=PGE.ws,E=Blockly.Events,grp='n'+Date.now(),b=f.getSourceBlock(),c=b&&b.getField('C'),ch=c?+c.getValue():-1;if(!ws) return;feedback('tap');pkClose();
    var ov=document.createElement('div');ov.className='pk-ov';ov.innerHTML='<div class="pk-sh pgn" role="dialog" aria-modal="true"><div class="pk-gr" aria-hidden="true"></div><h3></h3><div class="pgn-v"><button type="button" data-d="-1" aria-label="Less">'+pgeI('minus')+'</button><label><input type="text" autocomplete="off"><span></span></label><button type="button" data-d="1" aria-label="More">'+pgeI('plus')+'</button></div><input class="pgn-r" type="range"><div class="pgn-c"></div><button type="button" class="btn pri pgn-ok">Done</button></div>';
    var sh=ov.firstChild,ttl=o.t+(ch>=0&&o.t!=='Distance'?' \u00b7 '+tagOf(ch)+' '+tkName(ch):'');$('h3',sh).textContent=ttl;sh.setAttribute('aria-label',ttl);
    var inp=$('.pgn-v input',sh),rg=$('.pgn-r',sh);$('.pgn-v span',sh).textContent=f.u_.trim();inp.setAttribute('inputmode',o.a<0?'text':'decimal');inp.setAttribute('aria-label',o.t);
    rg.min=o.a;rg.max=o.b;rg.step=o.s;rg.setAttribute('aria-label',o.t);
    var set=function(v,typed){v=parseFloat(String(v).replace(',','.'));if(!isFinite(v)) v=f.getValue();E.setGroup(grp);try{f.setValue(v)}finally{E.setGroup(false)}
      v=f.getValue();if(!typed) inp.value=String(v);rg.value=v;rg.style.setProperty('--f',Math.max(0,Math.min(100,(v-o.a)/(o.b-o.a)*100))+'%');[].forEach.call(sh.querySelectorAll('.pgn-c button'),function(x){x.setAttribute('aria-pressed',String(+x.getAttribute('data-v')===v))})};
    $('.pgn-c',sh).innerHTML=o.c.map(function(v){return '<button type="button" data-v="'+v+'">'+v+f.u_+'</button>'}).join('');
    var close=function(){E.setGroup(false);ov.remove()};
    sh.addEventListener('click',function(e){var x=e.target.closest('button');if(!x) return;if(x.hasAttribute('data-d')){var st=o.s<1?o.s:1;set(Math.round((f.getValue()+x.getAttribute('data-d')*st)*10)/10);feedback('tick')}else if(x.hasAttribute('data-v')){set(x.getAttribute('data-v'));feedback('tick')}else if(x.classList.contains('pgn-ok')) close()});
    rg.addEventListener('input',function(){set(rg.value);feedback('dial')});inp.addEventListener('input',function(){set(inp.value,true)});inp.addEventListener('change',function(){set(inp.value)});inp.addEventListener('focus',function(){inp.select()});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter') close()});ov.addEventListener('click',function(e){if(e.target===ov) close()});
    document.body.appendChild(ov);set(f.getValue());winX(sh,close);winOpen(ov,close)}

  // ---- Program tile on the board (sketch 3): one big key that starts and stops one program ----
  var PGT=[];
  function pgtQ(it){return C.seq.filter(function(x){return x.id===it.q})[0]||null}
  // the first program that has no tile yet (a new one when there is none at all)
  function pgtFree(){if(!C.seq.length) $('#seqNew').click();var q=C.seq.filter(function(x){return !C.board.some(function(o){return o.k==='pg'&&o.q===x.id})})[0]||C.seq[0];return q?q.id:''}
  function pgtPick(it){if(!C.seq.length){toast('No programs yet. Make one in Drive tools \u203a Programs.');return}
    var s=document.createElement('select');s.setAttribute('aria-label','Choose program');C.seq.forEach(function(q){var o=document.createElement('option');o.value=q.id;o.textContent=q.name||'(unnamed)';s.appendChild(o)});s.value=it.q;if(s.selectedIndex<0) s.value='';
    s.addEventListener('change',function(){it.q=s.value;save();syncBoard()});pkOpen(s)}
  function pgtBuild(el,it){
    bdHead(el,'Program',it,false);var hs=el.querySelector('.bdw-h > span');if(hs){hs.insertAdjacentHTML('afterbegin',pgeI('puzzle'));hs.title='Program'}
    var b=document.createElement('button');b.type='button';b.className='pgt';b.innerHTML='<span class="pgt-b"><span class="pgt-k"></span></span><b class="pgt-n"></b><small class="pgt-s"></small><span class="pgt-p"><i></i></span>';el.appendChild(b);
    b.addEventListener('click',function(e){if(bdEditing) return;e.stopPropagation();noteInput();var q=pgtQ(it);
      if(!q){if(!S.play) pgtPick(it);return}
      if(S.play&&S.play.seq===q.id){stopPlay(true);feedback('ok');pgtPaint();return}
      if(S.estop){toast('Release E-Stop first.');return}
      if(S.play||S.rec){toast('Something else is playing.');return}
      if(!pgHas(q)){toast('This program has no blocks yet. Open it in Drive tools \u203a Programs.');return}
      feedback('tap');runSeq(q.id);pgtPaint()});
    var w={el:el,b:b,it:it,k:''};PGT=PGT.filter(function(x){return x.el.isConnected||x.el===el});PGT.push(w);pgtOne(w);return w}
  function pgtOne(w){var q=pgtQ(w.it),on=!!(q&&S.play&&S.play.seq===q.id),n=on?progNow(false):null,has=q&&pgHas(q),busy=!on&&(S.estop||!!S.play||!!S.rec);
    var s=on?n.t+(n.rep?' \u00b7 '+n.rep[0]+' of '+n.rep[1]:''):!q?'Tap to choose':S.estop?'E-Stop is on':!has?'No blocks yet':'Tap to start',nm=q?q.name||'(unnamed)':'No program',k=[on,s,nm,busy,has].join('|');
    if(k!==w.k){w.k=k;w.el.classList.toggle('pgt-on',on);w.b.classList.toggle('on',on);w.b.classList.toggle('dis',!!(busy||(q&&!has)));
      var ic=$('.pgt-k',w.b);if(ic._on!==on){ic._on=on;ic.innerHTML=pgeI(on?'square':'play')}
      $('.pgt-n',w.b).textContent=nm;$('.pgt-s',w.b).textContent=s;w.b.setAttribute('aria-label',(on?'Stop ':'Run ')+nm)}
    var p=$('.pgt-p',w.b),f=on&&n.f>=0?n.f:-1;if(p._f!==f){p._f=f;p.style.visibility=f<0?'hidden':'';p.firstChild.style.transform='scaleX('+Math.max(0,f).toFixed(3)+')'}}
  function pgtPaint(){if(PGT) for(var i=0;i<PGT.length;i++) if(PGT[i].el.isConnected) pgtOne(PGT[i])}

  // ---- a recording becomes a program (one block for each steady stretch on each channel) ----
  function recToTk(rec){
    var b=[],pts=rec.pts;
    for(var c=0;c<NMAX&&b.length<TK_MAXB;c++){
      var st=-1,sum=0,n=0;
      var close=function(endMs){if(st<0) return;var t=r1(st/1000),d=r1(Math.max(0.1,(endMs-st)/1000)),p=Math.round(sum/n/5)*5;if(p&&b.length<TK_MAXB) b.push({c:c,t:t,d:d,p:Math.max(-100,Math.min(100,p)),e:0,m:0});st=-1;sum=0;n=0};
      for(var i=0;i<pts.length;i++){var v=pts[i][c+1]||0,tm=pts[i][0];
        if(Math.abs(v)<5){close(tm);continue}
        if(st>=0&&Math.abs(v-sum/n)>15) close(tm);
        if(st<0) st=tm;sum+=v;n++}
      close(rec.dur);
    }
    var tk=cleanTk({b:b,z:null,mk:[]});
    // blocks shorter than a tenth of a second and rounding can touch: cleanTk keeps them in order without overlap
    return tk;
  }
  (function(){var btn=$('#recToSeq');if(!btn) return;
    btn.addEventListener('click',function(){var r=selectedRec();if(!r){toast('Pick a recording first.');return}
      if(C.seq.length>=MAX_SEQ){toast('Program list is full. Delete one first.');return}
      var tk=recToTk(r);if(!tk.b.length){toast('Nothing moved in this recording.');return}
      var n={id:uid(),name:String(r.name||'Recording').slice(0,24),loop:false,reps:1,speed:1,delay:0,tk:{b:[],l:tk.l,z:null,mk:[]},pg:cleanPg(pgConv({tk:tk,reps:1}))};
      C.seq.push(n);seqCur_=n.id;save();syncSeq();pgeOpen();toast('Program made from '+r.name+'.')})})();
