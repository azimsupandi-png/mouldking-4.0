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
    'pause':'<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'alert':'<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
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
    'car':'<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    'hourglass':'<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
    'pointer':'<path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    'trend':'<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
    'zap':'<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    'hash':'<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="m16 3-2 18"/>',
    'flag':'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    'shuffle':'<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
    'lock':'<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'note':'<path d="M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z"/><path d="M15 3v5a1 1 0 0 0 1 1h5"/>',
    'chev':'<path d="m9 18 6-6-6-6"/>',
    'servo':'<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/><circle cx="12" cy="18" r="1.6"/>',
    'lean':'<path d="M3 20h18"/><path d="m5 16 11-7 3 5-11 5z"/>',
    'calc':'<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8"/><path d="M16 14v4"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
    'vari':'<path d="M8 21s-4-3-4-9 4-9 4-9"/><path d="M16 3s4 3 4 9-4 9-4 9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    'blocks':'<path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2"/><rect x="14" y="2" width="8" height="8" rx="1"/>',
    'radio':'<path d="M16.247 7.761a6 6 0 0 1 0 8.478"/><path d="M19.075 4.933a10 10 0 0 1 0 14.134"/><path d="M4.925 19.067a10 10 0 0 1 0-14.134"/><path d="M7.753 16.239a6 6 0 0 1 0-8.478"/><circle cx="12" cy="12" r="2"/>',
    'ask':'<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',
    'say':'<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>',
    'alarm':'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.38 18.7 4 21"/><path d="M17.64 18.67 20 21"/>',
    'pencil':'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    'trash':'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    'clock':'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'plus':'<path d="M5 12h14"/><path d="M12 5v14"/>',
    'minus':'<path d="M5 12h14"/>'
  };
  function pgeI(k){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+PGI[k]+'</svg>'}
  // colour of each kind of block, and the groups along the bottom (sideways: on the left)
  var PGK={note:'#5b6473',start:'#b98a00',motor:'#2f7fd0',light:'#c06a10',flow:'#8a55cf',sense:'#17906a',math:'#5c8a1c',data:'#c4482a',list:'#a8435a',mine:'#b83a86'};
  var PGCAT=[['Start','start','play',['p_start','p_when','p_note']],['Motors','motor','cog',['p_drive','p_run','p_runs','p_set','p_servo','p_stop','p_ramp','p_turn','p_fol']],['Lights','light','lightbulb',['p_light','p_lights']],['Flow','flow','repeat',['p_wait','p_wrnd','p_until','p_untl','p_tap','p_prog','p_end','p_rep','p_ru','p_for','p_all','p_grp','p_if','p_ife','p_if2','p_cadd','p_cset']],['Sensors','sense','smartphone',['p_tilt','p_lean','p_dist','p_col','p_stk','p_cnt']],['Math','math','calc',[]],['Data','data','vari',[]],['Mine','mine','blocks',[]]];
  // the channels a box can pick; whatever the block already holds stays in the list, also when its hub is not in the model
  function pgeOpt(c){return [tagOf(c)+' '+tkName(c),String(c)]}
  function pgeMot(){var a=activeIdx(),m=a.filter(function(i){return !tkLight(i)});m=m.length?m:a;return (m.length?m:[0]).map(pgeOpt)}
  function pgeLit(){var a=activeIdx(),m=a.filter(tkLight);m=m.length?m:a;return (m.length?m:[0]).map(pgeOpt)}
  function pgeAll(){return pgeMot().concat(activeIdx().filter(tkLight).map(pgeOpt)).filter(function(q,i,l){return l.findIndex(function(x){return x[1]===q[1]})===i})}
  function pgeSen(){var p=lgSenPorts();if(!p.length) p=activeIdx().filter(function(i){return isLego((i/PER)|0)});return (p.length?p:[3]).map(function(i){return [tagOf(i),String(i)]})}
  function pgeSrv(){var m=activeIdx().filter(function(i){return !!pgSvR(i)});return m.length?m.map(pgeOpt):[['no servo','-1']]}
  // build 350: the joysticks of the board for the drive block, and the programs a "run" block can choose (never one that leads back here)
  function pgeJoy(){return pgDrives().map(function(j){return [pgDriveTx(j),JSON.stringify(j)]})}
  function pgeJoyTx(v){try{return pgDriveTx(JSON.parse(v))}catch(_){return 'motors'}}
  function pgeProgs(){var me=PGE.q&&PGE.q.id,back=function(id,seen){if(id===me) return true;if(seen[id]) return false;seen[id]=1;var u=pgBy(id),r=false;if(u) pgMain(pgOf(u)).forEach(function(k){pgEach(k.s,function(q){if(q.t==='prog'&&q.id&&back(q.id,seen)) r=true})});return r};
    var l=C.seq.filter(function(x){return !back(x.id,{})}).map(function(x){return [x.name||'(unnamed)',x.id]});return l.length?l:[['no other program','-']]}
  function pgeProgTx(v){var u=pgBy(v);return v==='example'&&!u?'Dig and dump':u?u.name||'(unnamed)':'choose'}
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
    // build 354: a folded block has a straight side, not the library's torn edge
    Cp.prototype.makeJaggedTeeth=function(){return {height:0,width:0,path:''}};B.zelos.Drawer.prototype.drawJaggedEdge_=function(r){this.drawRightSideRow_(r)};
    class Rd extends B.zelos.Renderer{makeConstants_(){return new Cp()}}
    B.blockRendering.register('mk6pg',Rd);
    // build 371: the library locks itself while the focus moves; an error in that moment left it locked for good, and no program opened any more.
    // Now the lock always comes off, and a list of blocks that opens in that moment no longer asks for the focus (that was the error).
    var FM=Object.getPrototypeOf(B.getFocusManager());['activelyFocusNode','passivelyFocusNode'].forEach(function(k){var o=FM[k];FM[k]=function(){var ok=false;try{var r=o.apply(this,arguments);ok=true;return r}finally{if(!ok) this.lockFocusStateChanges=false}}});
    var fn0=FM.focusNode;FM.focusNode=function(){var was=this.isUpdatingFocusedNode,ok=false;try{fn0.apply(this,arguments);ok=true}finally{if(!ok) this.isUpdatingFocusedNode=was}};
    var fs0=B.Flyout.prototype.show;B.Flyout.prototype.show=function(){var m=B.getFocusManager();if(m.lockFocusStateChanges) m.focusedNode=null;return fs0.apply(this,arguments)};
    // a finger sliding along the list of blocks scrolls it; only a pull out of the list picks a block up
    // build 354: the greyed servo block cannot be taken; a tap says what it needs
    var G=B.Gesture.prototype,drag0=G.updateIsDragging,click0=G.doBlockClick,noSv=function(g){var b=g.flyout&&g.targetBlock;return !!b&&(b.type==='p_servo'||b.type==='q_srv')&&b.hasDisabledReason('NOHUB')};
    G.doBlockClick=function(){if(!noSv(this)) return click0.call(this);toast('This model has no servo. A servo block needs a Mi hub with a servo, or a LEGO motor set to Servo in Channels & motors. Mould King 6.0 only takes power, not a position.',7000)};
    G.updateIsDragging=function(e){var f=this.flyout,d=this.currentDragDeltaXY;
      if(f&&d&&f.isScrollable()&&(noSv(this)||(f.horizontalLayout?Math.abs(d.x)>Math.abs(d.y):Math.abs(d.y)>Math.abs(d.x)))){this.calledUpdateIsDragging=true;this.updateIsDraggingWorkspace();return}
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
      getOptions(c){var o=super.getOptions(c),v=this.value_;if(this.un){if(v!=null&&!o.some(function(q){return q[1]===v})) o=o.concat([[this.un(v),v]]);return o}
        if(this.t_==='ch'&&v!=null&&!o.some(function(q){return q[1]===v})) o=o.concat([+v>=0&&+v<NMAX?(this.ttl==='Sensor port'?[tagOf(+v),String(v)]:pgeOpt(+v)):[String(v),String(v)]]);return o}
      doClassValidation_(v){return this.un?(typeof v==='string'&&v?v:null):this.t_==='ch'?(/^-?\d+$/.test(v)?String(v):null):super.doClassValidation_(v)}
      showEditor_(){pgeOwn();pgeList(this)}
    }
    // a message box opens a sheet to type in
    class Txt extends B.FieldTextInput{
      constructor(v){super(v);this.maxDisplayLength=18}
      initView(){super.initView();cls(this,'fv')}
      showEditor_(){pgeOwn();pgeTxt(this)}
    }
    var own=function(f,ttl,un){class Own extends Lst{constructor(){super(f,'');this.un=un}}Own.prototype.un=un;var x=new Own();x.ttl=ttl;return x};
    var PP=function(v){return new Num(v||60,1,100,1,'%',{t:'Power',a:5,b:100,s:5,c:[25,50,75,100]})};
    var ch=function(f,ttl){var x=new Lst(f,'ch');x.ttl=ttl||'Channel';return x},drop=function(l,ttl){var x=new Lst(l,'');x.ttl=ttl;return x};
    var P=function(lo){return new Num(60,lo==null?-100:lo,100,1,'%',{t:lo===0?'Brightness':'Power',a:lo==null?-100:lo,b:100,s:5,c:lo===0?[0,25,50,75,100]:[-100,-50,0,50,100]})};
    var D=function(v){return new Num(v||2,0.1,600,0.1,' s',{t:'Time',a:0.1,b:10,s:0.1,c:[0.5,1,2,3,5]})};
    var icon=function(n,k){var body=n==='play'?'<path d="M11.5 8.4v15.2a1 1 0 0 0 1.5.86l12.4-7.6a1 1 0 0 0 0-1.72L13 7.54a1 1 0 0 0-1.5.86z" fill="#0f9d58"/>':n==='square'?'<rect x="9" y="9" width="14" height="14" rx="2.4" fill="#d92f2e"/>':
        '<g transform="translate(6.4 6.4) scale(.8)" fill="none" stroke="'+PGK[k]+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+PGI[n]+'</g>';
      var im=new B.FieldImage('data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#fff"/>'+body+'</svg>'),30,30,'');im.ic_=n;return im};
    PGE.icon=icon;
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
    // build 350 (Azim: "Bina semua"): drive, ramp, turn, tap, run a program, until, when
    def('p_drive','motor','car',function(b,r){r.appendField(own(pgeJoy,'Which joystick',pgeJoyTx),'J').appendField(drop([['forward','0'],['back','1'],['turn left','2'],['turn right','3']],'Drive'),'M').appendField(PP(),'P').appendField(D(),'D');chain(b)});
    def('p_ramp','motor','trend',function(b,r){var a=P(),z=P();a.setValue(0);z.setValue(80);r.appendField(ch(pgeMot),'C').appendField(a,'P').appendField('to').appendField(z,'Q').appendField(D(4),'D');chain(b)});
    def('p_turn','motor','rotate-cw',function(b,r){r.appendField('turn').appendField(ch(pgeMot),'C').appendField(new Num(90,-3600,3600,1,'\u00b0',{t:'Turn',a:-360,b:360,s:5,c:[45,90,180,360]}),'V').appendField(PP(40),'P');chain(b)});
    def('p_tap','flow','pointer',function(b,r){r.appendField('wait for tap').appendField(new Txt('Tap to go on'),'T');chain(b)});
    def('p_prog','flow','puzzle',function(b,r){r.appendField('run').appendField(own(pgeProgs,'Program',pgeProgTx),'Q');chain(b)});
    [['p_until','flow','hourglass','until'],['p_when','start','zap','when']].forEach(function(q){B.Blocks[q[0]]={init:function(){this.setStyle('k_'+q[1]);this.appendValueInput('B').setCheck('Boolean').appendField(icon(q[2],q[1])).appendField(q[3]);
      if(q[0]==='p_until') this.setPreviousStatement(true);this.setNextStatement(true);paint(this,q[1])}}});
    // build 351 (Azim: "Bina semua"): repeat until, two conditions, a counter
    var CN=function(v,lo){return new Num(v,lo,999,1,'',{t:'Count',a:lo,b:20,s:1,c:lo?[1,3,5,10]:[0,1,5,10]})};
    B.Blocks.p_ru={init:function(){this.setStyle('k_flow');this.appendDummyInput().appendField(icon('repeat','flow')).appendField('repeat');this.appendStatementInput('S');this.appendValueInput('B').setCheck('Boolean').appendField('until');chain(this);paint(this,'flow')}};
    B.Blocks.p_if2={init:function(){this.setStyle('k_flow');this.setInputsInline(false);this.appendValueInput('B').setCheck('Boolean').appendField(icon('git-branch','flow')).appendField('if');
      this.appendValueInput('C').setCheck('Boolean').appendField(drop([['and','0'],['or','1']],'Both or one of them'),'O');this.appendStatementInput('S');chain(this);paint(this,'flow')}};
    def('p_cadd','flow','hash',function(b,r){r.appendField('count').appendField(drop([['+1','1'],['\u22121','-1']],'Count'),'V');chain(b)});
    def('p_cset','flow','hash',function(b,r){r.appendField('set count to').appendField(CN(0,0),'V');chain(b)});
    // build 352 (Azim: "Bina semua"): until with a time limit, end, a wait that differs, a motor that follows the phone
    B.Blocks.p_untl={init:function(){this.setStyle('k_flow');this.setInputsInline(false);this.appendValueInput('B').setCheck('Boolean').appendField(icon('hourglass','flow')).appendField('until');this.appendDummyInput().appendField('or after').appendField(D(5),'D');chain(this);paint(this,'flow')}};
    def('p_end','flow','flag',function(b,r){r.appendField('end the program');b.setPreviousStatement(true)});
    def('p_wrnd','flow','shuffle',function(b,r){r.appendField('wait').appendField(D(1),'D').appendField('to').appendField(D(4),'E');chain(b)});
    B.Blocks.p_fol={init:function(){this.setStyle('k_motor');this.setInputsInline(false);this.appendDummyInput().appendField(icon('smartphone','motor')).appendField(ch(pgeMot),'C').appendField('follows the phone');this.appendDummyInput().appendField('tilt').appendField(drop([['left/right','0'],['forward/back','1']],'Phone tilt'),'A').appendField('up to').appendField(PP(),'P');chain(this);paint(this,'motor')}};
    // build 354 (Azim: "Buat 2,3,6,7"): a note, a servo in degrees, the model leans, and Fold in the menu of a block with others inside
    B.Blocks.p_note={init:function(){this.setStyle('k_note');this.appendDummyInput().appendField(icon('note','note')).appendField(new Txt('Note'),'T');chain(this);paint(this,'note')}};
    def('p_servo','motor','servo',function(b,r){r.appendField('servo').appendField(ch(pgeSrv,'Servo'),'C').appendField('to').appendField(new Num(45,-3600,3600,1,'\u00b0',{t:'Servo position',a:-90,b:90,s:5,c:[-90,-45,0,45,90],sv:1}),'V');chain(b)});
    B.ContextMenuRegistry.registry.register({id:'pgf',weight:2.5,scopeType:B.ContextMenuRegistry.ScopeType.BLOCK,displayText:function(s){return s.block.isCollapsed()?'Unfold':'Fold'},
      preconditionFn:function(s){var b=s.block;return !b||b.isInFlyout||!PGFOLD.test(b.type)?'hidden':b.isCollapsed()||pgeIn(b)?'enabled':'disabled'},callback:function(s){pgeFold(s.block,!s.block.isCollapsed())}});
    // hold a block: turn it off without deleting it. What is inside it goes with it; from in there the outer one is turned back on.
    var offOf=function(b){for(var x=b,o=null;x;x=x.getSurroundParent()) if(x.hasDisabledReason('OFF')) o=x;return o};
    B.ContextMenuRegistry.registry.register({id:'pgo',weight:3,scopeType:B.ContextMenuRegistry.ScopeType.BLOCK,displayText:function(s){var o=offOf(s.block);return !o?'Turn off this block':o===s.block?'Turn on this block':'Turn on the block around it'},
      preconditionFn:function(s){var b=s.block;return !b||b.isInFlyout||b.outputConnection||b.type==='p_start'||b.type==='p_note'||b.type==='q_def'?'hidden':'enabled'},callback:function(s){var o=offOf(s.block);(o||s.block).setDisabledReason(!o,'OFF');feedback('tap')}});
    // hold a block: what it is and how it works. The library's own Inline Inputs would pull a block out of shape, so it goes.
    if(B.ContextMenuRegistry.registry.getItem('blockInline')) B.ContextMenuRegistry.registry.unregister('blockInline');
    B.ContextMenuRegistry.registry.register({id:'pgi',weight:99,scopeType:B.ContextMenuRegistry.ScopeType.BLOCK,displayText:function(){return 'Info'},preconditionFn:function(s){return s.block&&PGI_INFO[s.block.type]?'enabled':'hidden'},callback:function(s){pgeOwn();pgeInfo(s.block)}});
    // build 372: hold the first block: another port for every block at once (a program without "when tapped" has it on its other first blocks)
    B.ContextMenuRegistry.registry.register({id:'pgc',weight:-1,scopeType:B.ContextMenuRegistry.ScopeType.BLOCK,displayText:function(){return 'Change ports'},
      preconditionFn:function(s){var b=s.block;return !b||b.isInFlyout||!(b.type==='p_start'||/^(p_when|q_recv)$/.test(b.type)&&!b.workspace.getTopBlocks(false).some(function(x){return x.type==='p_start'}))?'hidden':ppList().length?'enabled':'disabled'},callback:function(){ppOpen()}});
    // hold a block: try it alone, or start the program from it
    [['Run this block only',0],['Run from here',1]].forEach(function(q){B.ContextMenuRegistry.registry.register({id:'pgt'+q[1],weight:q[1]*.1,scopeType:B.ContextMenuRegistry.ScopeType.BLOCK,displayText:function(){return q[0]},
      preconditionFn:function(s){var b=s.block;return !b||b.isInFlyout||b.outputConnection||b.type==='p_start'||b.type==='p_when'||b.type==='q_recv'||b.type==='q_def'||b.type==='p_end'||(b.type==='p_note'&&!q[1])?'hidden':offOf(b)||S.play||S.rec||S.estop||CL.q?'disabled':'enabled'},callback:function(s){pgeTry(s.block,q[1])}})});
    [['p_if',0],['p_ife',1]].forEach(function(q){B.Blocks[q[0]]={init:function(){this.setStyle('k_flow');this.appendValueInput('B').setCheck('Boolean').appendField(icon('git-branch','flow')).appendField('if');this.appendStatementInput('S');
      if(q[1]){this.appendDummyInput().appendField('else');this.appendStatementInput('E')}chain(this);paint(this,'flow')}}});
    var sen=function(t,ico,f){def(t,'sense',ico,function(b,r){f(r);b.setOutput(true,'Boolean')})};
    sen('p_tilt','smartphone',function(r){r.appendField('tilts').appendField(drop([['left','0'],['right','1'],['forward','2'],['back','3']],'Phone tilts'),'V')});
    sen('p_lean','lean',function(r){r.appendField('model leans').appendField(drop([['left','0'],['right','1'],['forward','2'],['back','3'],['any way','4']],'Model leans'),'V')});
    sen('p_dist','ruler',function(r){r.appendField(ch(pgeSen,'Sensor port'),'C').appendField(drop([['under','0'],['over','1']],'Distance'),'O').appendField(new Num(10,1,25,1,' cm',{t:'Distance',a:1,b:25,s:1,c:[5,10,15,20]}),'V')});
    sen('p_col','palette',function(r){r.appendField(ch(pgeSen,'Sensor port'),'C').appendField('sees').appendField(drop([9,7,6,3,8,10,0,1,2,4,5].map(function(i){return [LG_COL[i],String(i)]}),'Colour'),'V')});
    sen('p_stk','lock',function(r){r.appendField(ch(pgeMot),'C').appendField('is stuck')});
    sen('p_cnt','hash',function(r){r.appendField('count reaches').appendField(CN(5,1),'V')});
    qDefs({B:B,icon:icon,paint:paint,chain:chain,ch:ch,drop:drop,own:own,Num:Num,Txt:Txt,PP:PP});
    Object.keys(B.Blocks).forEach(function(k){if(PGFOLD.test(k)) B.Blocks[k].toString=pgeFoldStr});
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
    var cond=function(q){return qK(q.k)?qXJ(q,cond):q.k==='tilt'?mk('p_tilt',{V:String(q.v)}):q.k==='dist'?mk('p_dist',{C:String(q.c),O:q.o?'1':'0',V:q.v}):q.k==='cnt'?mk('p_cnt',{V:q.v}):q.k==='stk'?mk('p_stk',{C:String(q.c)}):q.k==='lean'?mk('p_lean',{V:String(q.v)}):mk('p_col',{C:String(q.c),V:String(q.v)})};
    var one=function(q){var o,c=String(q.c);
      if(q.t==='run') o=q.e?mk('p_runs',{C:c,P:q.p,D:q.d,E:String(q.e)}):mk('p_run',{C:c,P:q.p,D:q.d});
      else if(q.t==='light') o=(q.p!==100||q.e)&&q.m!==3?mk('p_lights',{C:c,P:q.p,M:String(q.m),D:q.d,E:String(q.e)}):mk('p_light',{C:c,M:String(q.m),D:q.d});
      else if(q.t==='set') o=mk('p_set',{C:c,P:q.p});
      else if(q.t==='stop') o=mk('p_stop',{C:c});
      else if(q.t==='wait') o=mk('p_wait',{D:q.d});
      else if(q.t==='drive') o=mk('p_drive',{J:JSON.stringify(q.j),M:String(q.m),P:q.p,D:q.d});
      else if(q.t==='until') o=mk(q.u?'p_untl':'p_until',q.u?{D:q.u}:{},q.q?{B:{block:cond(q.q)}}:{});
      else if(q.t==='end') o=mk('p_end');
      else if(q.t==='note') o=mk('p_note',{T:q.tx||'Note'});
      else if(q.t==='servo') o=mk('p_servo',{C:c,V:q.v});
      else if(q.t==='rnd') o=mk('p_wrnd',{D:q.d,E:q.u});
      else if(q.t==='fol') o=mk('p_fol',{C:c,A:String(q.a),P:q.p});
      else if(q.t==='tap') o=mk('p_tap',{T:q.tx||'Tap to go on'});
      else if(q.t==='ramp') o=mk('p_ramp',{C:c,P:q.p,Q:q.z,D:q.d});
      else if(q.t==='prog') o=mk('p_prog',{Q:q.id||'-'});
      else if(q.t==='turn') o=mk('p_turn',{C:c,V:q.v,P:q.p});
      else if(q.t==='ru') o=mk('p_ru',{},inp(q.q?{B:{block:cond(q.q)}}:{},'S',q.s));
      else if(q.t==='if2'){var i2=inp({},'S',q.s);if(q.q) i2.B={block:cond(q.q)};if(q.r) i2.C={block:cond(q.r)};o=mk('p_if2',{O:String(q.o)},i2)}
      else if(q.t==='cset') o=mk('p_cset',{V:q.v});
      else if(q.t==='cadd') o=mk('p_cadd',{V:String(q.v)});
      else if(q.t==='rep') o=mk('p_rep',{N:q.n},inp({},'S',q.s));
      else if(q.t==='for') o=mk('p_for',{},inp({},'S',q.s));
      else if(q.t==='all') o=mk('p_all',{},inp({},'S',q.s));
      else if(q.t==='grp') o=mk('p_grp',{},inp({},'S',q.s));
      else if(q.t==='if'){var i=inp({},'S',q.s);if(q.q) i.B={block:cond(q.q)};if(q.x) inp(i,'E',q.x);o=mk(q.x?'p_ife':'p_if',{},i)}
      else if(q.t==='call') o=qCallJ(q,cond);
      else if(qS(q.t)){o=qRowJ(qS(q.t),q,q.w,cond);if(q.s) o.inputs=inp(o.inputs||{},'S',q.s)}
      if(o&&q.off) o.disabledReasons=['OFF'];
      if(o&&q.k) o.data=JSON.stringify([q.k[0],q.k[1],q.d]);
      return o};
    return {blocks:{languageVersion:0,blocks:pg.s.map(function(k){var b;if(k.h===2){b=mk('p_when',{},k.q?{B:{block:cond(k.q)}}:{});if(k.off) b.disabledReasons=['OFF'];var w=link(k.s);if(w) b.next={block:w}}else if(k.h===3||k.h===4){b=k.h===3?mk('q_recv',{N:k.m}):{type:'q_def',extraState:{id:k.id,n:k.n,a:k.a}};if(k.off) b.disabledReasons=['OFF'];var w2=link(k.s);if(w2) b.next={block:w2}}else if(k.q) b=cond(k.q);else{b=link(k.s);if(k.h){var h=mk('p_start');if(b) h.next={block:b};b=h}}if(!b) return null;b.x=k.x;b.y=k.y;return b}).filter(Boolean)}};
  }
  // a sensor block as a condition
  function pgeCq(b,at){if(qT()[b.type]) return qRead(b,at);var F=function(b,k){return +b.getFieldValue(k)};return b.type==='p_tilt'?{k:'tilt',v:F(b,'V')}:b.type==='p_dist'?(F(b,'O')?{k:'dist',c:F(b,'C'),v:F(b,'V'),o:1}:{k:'dist',c:F(b,'C'),v:F(b,'V')}):b.type==='p_cnt'?{k:'cnt',v:F(b,'V')}:b.type==='p_stk'?{k:'stk',c:F(b,'C')}:b.type==='p_lean'?{k:'lean',v:F(b,'V')}:{k:'col',c:F(b,'C'),v:F(b,'V')}}
  // reads the blocks back; ids[n] is the block with number n, counted in the same order as the runner counts (pgNew)
  function pgeRead(ws){var ids=[],at={},F=function(b,k){return +b.getFieldValue(k)};
    var cond=function(b){if(!b) return null;ids.push(b.id);return at[b.id]=pgeCq(b,at)};
    var list=function(b){var o=[];while(b){o.push(one(b));b=b.getNextBlock()}return o};
    var one=function(b){var q=one1(b);if(b.hasDisabledReason('OFF')) q.off=1;if(b.isCollapsed()&&q.s) q.fo=1;return q};
    var one1=function(b){var t=b.type,q;ids.push(b.id);
      if(t.charAt(0)==='q'){q=qReadRow(b,at);if(b.getInput('S')) q.s=list(b.getInputTargetBlock('S'));return at[b.id]=q}
      if(t==='p_until') return at[b.id]={t:'until',q:cond(b.getInputTargetBlock('B'))};
      if(t==='p_untl') return at[b.id]={t:'until',q:cond(b.getInputTargetBlock('B')),u:F(b,'D')};
      if(t==='p_run'||t==='p_runs') q={t:'run',c:F(b,'C'),p:F(b,'P'),d:F(b,'D'),e:t==='p_runs'?F(b,'E'):0};
      else if(t==='p_light') q={t:'light',c:F(b,'C'),p:100,d:F(b,'D'),e:0,m:F(b,'M')};
      else if(t==='p_lights') q={t:'light',c:F(b,'C'),p:F(b,'P'),d:F(b,'D'),e:F(b,'E'),m:F(b,'M')};
      else if(t==='p_set') q={t:'set',c:F(b,'C'),p:F(b,'P')};
      else if(t==='p_stop') q={t:'stop',c:F(b,'C')};
      else if(t==='p_wait') q={t:'wait',d:F(b,'D')};
      else if(t==='p_drive'){var J=null;try{J=JSON.parse(b.getFieldValue('J'))}catch(_){}q={t:'drive',j:J||pgDrives()[0],m:F(b,'M'),p:F(b,'P'),d:F(b,'D')}}
      else if(t==='p_end') q={t:'end'};
      else if(t==='p_note') q={t:'note',tx:pgText(b.getFieldValue('T'))||'Note'};
      else if(t==='p_servo') q={t:'servo',c:F(b,'C'),v:F(b,'V')};
      else if(t==='p_wrnd') q={t:'rnd',d:F(b,'D'),u:F(b,'E')};
      else if(t==='p_fol') q={t:'fol',c:F(b,'C'),a:F(b,'A'),p:F(b,'P')};
      else if(t==='p_tap') q={t:'tap',tx:pgText(b.getFieldValue('T'))};
      else if(t==='p_ramp') q={t:'ramp',c:F(b,'C'),p:F(b,'P'),z:F(b,'Q'),d:F(b,'D')};
      else if(t==='p_prog'){var pi=b.getFieldValue('Q');q={t:'prog',id:pi==='-'?'':pi}}
      else if(t==='p_turn') q={t:'turn',c:F(b,'C'),v:F(b,'V'),p:F(b,'P')};
      // the until row is under the blocks, but it is counted right after its own block, as the runner does
      else if(t==='p_ru'){var uq=cond(b.getInputTargetBlock('B'));q={t:'ru',s:list(b.getInputTargetBlock('S')),q:uq}}
      else if(t==='p_if2'){var c1=cond(b.getInputTargetBlock('B')),c2=cond(b.getInputTargetBlock('C'));q={t:'if2',q:c1,r:c2,o:F(b,'O'),s:list(b.getInputTargetBlock('S'))}}
      else if(t==='p_cset'||t==='p_cadd') q={t:t.slice(2),v:F(b,'V')};
      else if(t==='p_rep') q={t:'rep',n:F(b,'N'),s:list(b.getInputTargetBlock('S'))};
      else if(t==='p_if'||t==='p_ife'){q={t:'if',q:cond(b.getInputTargetBlock('B')),s:list(b.getInputTargetBlock('S'))};if(t==='p_ife') q.x=list(b.getInputTargetBlock('E'))}
      else q={t:t.slice(2),s:list(b.getInputTargetBlock('S'))};
      if(b.data){try{var k=JSON.parse(b.data);if(k[2]===q.d&&(q.e||q.m)) q.k=[k[0],k[1]]}catch(_){}}
      return at[b.id]=q};
    var out=ws.getTopBlocks(true).filter(function(b){return !b.isInsertionMarker()}).map(function(b){var p=b.getRelativeToSurfaceXY(),k={x:Math.round(p.x),y:Math.round(p.y)};
      if(b.outputConnection){k.q=cond(b);return k}
      if(b.type==='p_when'){ids.push(b.id);k.h=2;if(b.hasDisabledReason('OFF')) k.off=1;k.q=cond(b.getInputTargetBlock('B'));k.s=list(b.getNextBlock());return k}
      if(b.type==='q_recv'||b.type==='q_def'){ids.push(b.id);at[b.id]=k;if(b.hasDisabledReason('OFF')) k.off=1;if(b.type==='q_recv'){k.h=3;k.m=b.getFieldValue('N')}else{k.h=4;k.id=b.d_.id;k.n=b.d_.n;k.a=b.d_.a}k.s=list(b.getNextBlock());return k}
      if(b.type==='p_start'){ids.push(b.id);k.h=1;k.s=list(b.getNextBlock())}else k.s=list(b);return k});
    var pg={v:1,s:out},va=qUsed('va'),li=qUsed('li');if(va.length) pg.va=va;if(li.length) pg.li=li;var hv=(PGE.hv||[]).filter(function(n){return va.indexOf(n)>=0});if(hv.length) pg.hv=hv;return {pg:pg,ids:ids,at:at}}

  // ---- the page ----
  function pgeOpen(){
    if(store.prefs.kid&&store.prefs.kid.on) return;
    if(!C.seq.length&&!CL.q) seqAdd();
    var q=CL.q||seqCur();if(!q||PGE.el) return;
    PGE.q=q;PGE.land=innerWidth>innerHeight;
    var el=document.createElement('div');el.className='pge';el.setAttribute('role','dialog');el.setAttribute('aria-label','Program editor');
    el.innerHTML='<div class="pge-top"><button type="button" class="pge-ib" data-a="back" aria-label="Back">'+pgeI('arrow-left')+'</button><input class="pge-nm" type="text" maxlength="24" autocomplete="off" aria-label="Program name">'+
      '<button type="button" class="pge-ib pge-ur" data-a="undo" aria-label="Undo">'+pgeI('undo-2')+'</button><button type="button" class="pge-ib pge-ur" data-a="redo" aria-label="Redo">'+pgeI('redo-2')+'</button>'+
      '<span class="pge-ti"></span><button type="button" class="pge-pa" data-a="pa" hidden></button><button type="button" class="pge-run" data-a="run"></button></div><div class="pge-ws"><p class="pge-wait">Opening the blocks\u2026</p></div><div class="pge-foot"></div>';
    document.body.appendChild(el);PGE.el=el;document.documentElement.classList.add('pge-open');
    var nm=$('.pge-nm',el);nm.value=q.name||'';
    nm.addEventListener('input',function(){PGE.q.name=nm.value.slice(0,24)});nm.addEventListener('change',function(){save();syncSeq()});
    nm.addEventListener('keydown',function(e){if(e.key==='Enter') nm.blur()});nm.addEventListener('blur',function(){setTimeout(pgeSize,300)});
    el.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b||b.disabled) return;var a=b.getAttribute('data-a');feedback('tap');
      if(a==='back') pgeClose();else if(a==='run') pgeRun();else if(a==='pa'){noteInput();pgPauseTog();pgePaint();pgtPaint()}else if(PGE.ws) PGE.ws.undo(a==='redo')});
    window.addEventListener('resize',pgeSize);['pointerdown','mousedown','mouseup','click'].forEach(function(k){window.addEventListener(k,pgeRest,true)});
    // where the finger is: a tap on a block's row opens the nearest box, a tap on a block in the list adds it to the program
    el.addEventListener('pointerdown',function(e){PGE.dn=[e.clientX,e.clientY,!!(e.target.closest&&e.target.closest('.blocklyFlyout'))];PGE.touch=Date.now();PGE.tap=0;
      // a block touched in the list keeps the focus; hand it back first, or the library refuses to show the next group
      if(PGE.ws&&e.target.closest&&e.target.closest('.blocklyToolbox')) try{var fm=Blockly.getFocusManager(),fl=PGE.ws.getFlyout();if(fl&&fm.getFocusedTree()===fl.getWorkspace()) fm.focusTree(PGE.ws)}catch(_){}},true);
    ['pointerdown','pointerup','pointercancel'].forEach(function(k){el.addEventListener(k,pgeDbl,true)});
    el.addEventListener('pointerup',function(e){var d=PGE.dn;PGE.up=[e.clientX,e.clientY];PGE.tap=d&&d[2]&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<10?Date.now():0},true);
    fdBtn(el);PGE.t=setInterval(pgePaint,90);pgePaint();
    var go=function(B){if(PGE.el!==el) return;
      if(!B){pgeClose();toast('The block editor could not open on this phone. Update Android System WebView in the Play Store, then try again.',6000);return}
      // build 371: an error left behind by an editor before this one is cleared away, and the blocks are tried once more
      try{pgeDefs();pgeFree();try{pgeBuild(pgOf(q))}catch(e){mk6Err('Blocks',String(e&&e.message||e));pgeDrop();pgeBuild(pgOf(q))}}catch(e){try{mk6Err('Blocks',String(e&&e.message||e))}catch(_){}pgeClose();toast('The block editor could not open.',5000)}};
    var font=document.fonts&&document.fonts.load?Promise.race([document.fonts.load(PGF),new Promise(function(r){setTimeout(r,400)})]).catch(function(){}):Promise.resolve();
    font.then(function(){libLoad('vendor/blockly.min.js','Blockly',go)});
  }
  // build 371: a menu closes as the finger lifts; the phone then sends the rest of that same tap (mouse down, click) to what is under it now, such as
  // a group of blocks, which then took the focus. In the editor that rest counts only where the finger itself went down.
  function pgeRest(e){if(e.type==='pointerdown'){var x=e.target;PGE.at=e.pointerType==='touch'?x.closest&&x.closest('.blocklyWidgetDiv,.blocklyDropDownDiv,.blocklyToolbox,.pk-ov,button')||x:null;return}var a=PGE.at;if(!a||!e.isTrusted||!PGE.el||!PGE.el.contains(e.target)) return;
    var tb=function(x){return x.closest&&x.closest('.blocklyToolbox')};if(a.isConnected&&a.getClientRects().length&&tb(a)===tb(e.target)) return;e.preventDefault();e.stopPropagation()}
  function pgeBuild(pg){
    var el=PGE.el,B=Blockly,land=PGE.land,box=$('.pge-ws',el),lego=pgeLego(),srv=activeIdx().some(function(i){return !!pgSvR(i)}),yes=function(t){return {kind:'block',type:t}},no=function(t){return {kind:'block',type:t,disabledReasons:['NOHUB']}};box.innerHTML='';el.classList.toggle('land',land);
    var cats=PGCAT.map(function(c){return {kind:'category',name:c[0],colour:PGK[c[1]],contents:c[1]==='sense'&&!lego?[{kind:'block',type:'p_tilt'},{kind:'label',text:'Need a LEGO hub:'}].concat(['p_lean','p_dist','p_col','p_stk'].map(no)):c[1]==='motor'&&!srv?c[3].filter(function(t){return t!=='p_servo'}).map(yes).concat([{kind:'label',text:'Needs a servo:'},no('p_servo')]):c[3].map(yes)}});
    qOpen(pg);cats=qCats(cats,lego,srv);B.setParentContainer(el);pgeRule();
    var ws=PGE.ws=B.inject(box,{renderer:'mk6pg',theme:PGE.theme,media:'vendor/',sounds:false,horizontalLayout:!land,toolboxPosition:land?'start':'end',trashcan:false,comments:false,collapse:false,disable:false,maxBlocks:380,
      move:{scrollbars:true,drag:true,wheel:true},zoom:{pinch:true,controls:false,wheel:false,startScale:innerWidth<340||land?.8:.86,minScale:.4,maxScale:1.6},toolbox:{kind:'categoryToolbox',contents:cats}});
    ws.configureContextMenu=function(o){o.length=0};pgeMenuFit();qWs(ws);
    [].forEach.call(el.querySelectorAll('.blocklyToolboxCategory'),function(r,i){var h=r.querySelector('.blocklyToolboxCategoryIcon,.blocklyTreeIcon'),d=document.createElement('span');d.className='pgec';d.style.setProperty('--c',PGK[PGCAT[i][1]]);d.innerHTML=pgeI(PGCAT[i][2]);if(h) h.replaceWith(d);else r.insertBefore(d,r.firstChild)});
    B.Events.disable();try{B.serialization.workspaces.load(pgeJson(pg),ws,{recordUndo:false})}finally{B.Events.enable()}
    pgeFoldAll(pg);ws.clearUndo();ws.scroll(4,4);pgeFont(ws);
    var r=pgeRead(ws);PGE.ids=r.ids;PGE.last=JSON.stringify(r.pg);PGE.R=null;PGE.lit=[];PGE.key='';PGE.ran=0;pgeBadOff();pgeOff();pgeFolds();
    ws.addChangeListener(pgeEvent);pgePaint();pgeMsg();pgeWatch(box);fdPut();
  }
  // build 371: the words on the blocks are drawn at one size, but with Text size Small or Large the phone tells the library another size, and it cut the
  // blocks to that: words ran out of their block. The library's ruler is set right here: what the phone draws against what the library is told.
  var PGF='700 16px "IBM Plex Sans"';
  function pgeRule(){var B=Blockly,sv=document.createElementNS('http://www.w3.org/2000/svg','svg'),t=document.createElementNS('http://www.w3.org/2000/svg','text');t.textContent='when tapped follows the phone';t.setAttribute('class','blocklyText');t.style.fontSize='40px';
    sv.style.cssText='position:absolute;left:0;top:0;width:10px;height:10px;visibility:hidden';sv.appendChild(t);PGE.el.appendChild(sv);
    try{PGE.rk=1;var a=t.getComputedTextLength(),b=B.utils.dom.getTextWidth(t),c=document.querySelector('.blocklyComputeCanvas').getContext('2d');
      if(!c._mk6){c._mk6=1;var d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'font');Object.defineProperty(c,'font',{configurable:true,get:function(){return d.get.call(c)},set:function(v){d.set.call(c,PGE.rk===1?v:String(v).replace(/([\d.]+)px/,function(_,n){return n*PGE.rk+'px'}))}})}
      // the size the library is told against the size that was asked; it counts only when the drawn words say so too
      var k=40/parseFloat(getComputedStyle(t).fontSize);if(a>0&&b>0&&Math.abs(k-1)>.02&&Math.abs(a/b-k)<Math.abs(a/b-1)) PGE.rk=k}catch(e){mk6Err('Blocks',e)}finally{sv.remove()}}
  // the blocks opened before their own letters were there: cut them again as soon as they are
  function pgeFont(ws){var F=document.fonts;if(!F||!F.load||F.check(PGF)) return;F.load(PGF).then(function re(l){if(!l||!l.length||PGE.ws!==ws) return;if(ws.isDragging()){setTimeout(function(){re(l)},200);return}
      var f=ws.getFlyout(),w=f&&f.getWorkspace();[ws,w].forEach(function(x){if(x) x.getAllBlocks(false).forEach(function(b){b.markDirty();b.queueRender()})});
      Blockly.renderManagement.finishQueuedRenders().then(function(){if(PGE.ws===ws&&f&&f.isVisible()) f.reflow()})}).catch(function(){})}
  // build 369: the room for the blocks also changes without the window changing, when the phone shows or hides its own bars; the library hears only the window
  function pgeWatch(box){if(PGE.ro) PGE.ro.disconnect();if(!window.ResizeObserver) return;
    PGE.ro=new ResizeObserver(function(){var ws=PGE.ws,i=ws&&ws.getParentSvg().parentElement,z=ws&&ws.getCachedParentSvgSize();if(i&&i.offsetHeight&&(z.width!==i.offsetWidth||z.height!==i.offsetHeight)){Blockly.svgResize(ws);pgeMsg();fdSoon()}});PGE.ro.observe(box)}
  // build 351: sideways the library cuts the menu of a held block off above the finger; here it always shows whole, beside the finger
  function pgeMenuFit(){var d=PGE.el&&$('.blocklyWidgetDiv',PGE.el);if(PGE.mo) PGE.mo.disconnect();if(!d||!window.MutationObserver) return;
    PGE.mo=new MutationObserver(function(){var m=$('.blocklyContextMenu',d);if(!m||m._fit) return;var h=m.scrollHeight+2,r=d.getBoundingClientRect();if(!h||!r.width&&!m.offsetWidth) return;if(parseFloat(d.style.height)>=h-3) return;m._fit=1;
      h=Math.min(h,innerHeight-8);var w=m.offsetWidth,x=parseFloat(d.style.left)||0;d.style.height=h+'px';d.style.top=Math.max(4,Math.min(innerHeight-h-4,(parseFloat(d.style.top)||0)))+'px';d.style.left=Math.max(4,Math.min(innerWidth-w-4,x+30))+'px'});
    PGE.mo.observe(d,{attributes:true,attributeFilter:['style'],childList:true,subtree:true})}
  // build 352: a block that is turned off, or stands inside one, is drawn grey with a dashed edge
  function pgeOff(){if(PGE.ws) PGE.ws.getAllBlocks(false).forEach(function(b){b.getSvgRoot().classList.toggle('off',b.hasDisabledReason('OFF')||b.getInheritedDisabled())})}
  // ---- build 354: fold: a block with others inside shown as one row. Only the picture changes: the program holds the same steps. ----
  var PGFOLD=/^(p_(rep|ru|for|all|grp|if|ife|if2)|q_rep)$/;
  function pgeCt(q){return !q?'\u2026':qK(q.k)?qW(q).replace(/^\((.*)\)$/,'$1'):q.k==='tilt'?'tilts '+['left','right','forward','back'][q.v]:q.k==='lean'?'model leans '+['left','right','forward','back','any way'][q.v]:q.k==='stk'?tagOf(q.c)+' is stuck':q.k==='cnt'?'count reaches '+q.v:tagOf(q.c)+(q.k==='dist'?(q.o?' over ':' under ')+q.v+' cm':' sees '+LG_COL[q.v].toLowerCase())}
  // how many blocks are inside, at every depth (sensor blocks not counted)
  function pgeIn(b){var n=0,go=function(x){for(;x;x=x.getNextBlock()){n++;kids(x)}},kids=function(x){['S','E'].forEach(function(k){if(x.getInput(k)) go(x.getInputTargetBlock(k))})};kids(b);return n}
  function pgeFold(b,on){if(!PGE.ws||!b||b.isCollapsed()===on) return;var E=Blockly.Events,g=E.getGroup();E.setGroup(true);try{b.setCollapsed(on)}finally{E.setGroup(g)}pgeFolds();pgeMark();feedback('tap');pgeShow(b)}
  function pgeFoldAll(pg){var r=pgeRead(PGE.ws),p=pgNum(JSON.parse(JSON.stringify(pg))),E=Blockly.Events;E.disable();try{p.s.forEach(function(k){pgEach(k.s,function(q){if(!q.fo) return;var b=PGE.ws.getBlockById(r.ids[q._n]);if(b&&PGFOLD.test(b.type)&&pgeIn(b)) b.setCollapsed(true)})})}finally{E.enable()}}
  // what a folded block is: "repeat 3\u00d7", "if tilts left"
  function pgeFoldTx(b){var q=function(k){var x=b.getInputTargetBlock(k);return pgeCt(x&&x.outputConnection&&pgeCq(x))},y=b.type.slice(2),
      t=b.type==='q_rep'?'repeat '+qW(qReadRow(b,{}).w.a)+' times':y==='rep'?'repeat '+b.getFieldValue('N')+'\u00d7':y==='ru'?'repeat until '+q('B'):y==='for'?'repeat until stopped':y==='all'?'at the same time':y==='grp'?'one by one':'if '+q('B')+(y==='if2'?(b.getFieldValue('O')==='1'?' or ':' and ')+q('C'):'');
    var m=innerWidth<340?20:25;return t.length>m?t.slice(0,m-1).trim()+'\u2026':t}
  // the library writes a folded block's words again each time it draws the block (from toString); so it gets ours, and never sees a change
  function pgeFoldStr(n){if(!this.isCollapsed()) return Blockly.Block.prototype.toString.call(this,n);var E=Blockly.Events,t=pgeFoldTx(this),f=this.getField(Blockly.COLLAPSED_FIELD_NAME);
    if(f&&f.getValue()!==t){E.disable();try{f.setValue(t)}finally{E.enable()}}return t}
  // the picture, the number of blocks and the arrow on every folded block
  function pgeFolds(){var ws=PGE.ws,E=Blockly.Events;if(ws) ws.getAllBlocks(false).forEach(function(b){if(!b.isCollapsed()) return;var n=pgeIn(b),i=b.getInput(Blockly.COLLAPSED_INPUT_NAME);if(!i) return;n+=n===1?' block':' blocks';
      E.disable();try{if(!b.getField('_n')){i.insertFieldAt(0,PGE.icon({p_if:'git-branch',p_ife:'git-branch',p_if2:'git-branch',p_for:'infinity',p_all:'layers',p_grp:'arrow-down'}[b.type]||'repeat','flow'));i.appendField(new Blockly.FieldLabel(n),'_n').appendField(PGE.icon('chev','flow'))}
        else if(b.getField('_n').getValue()!==n) b.getField('_n').setValue(n)}finally{E.enable()}})}
  // the block that shows for b: b itself, or the outermost folded block it is in
  function pgeVis(b){var o=b;for(var x=b;x;x=x.getSurroundParent()) if(x.isCollapsed()) o=x;return o}
  function pgeEvent(e){var ws=PGE.ws;if(!ws) return;fdSoon();
    if(e.type==='create'&&e.recordUndo&&e.json&&!(ws.getBlockById(e.blockId)||{isShadow:function(){}}).isShadow()) fdUsed(fdKey(e.json));
    if(e.type==='drag'){PGE.el.classList.toggle('drag',!!e.isStart);return}
    if(e.type==='click'&&e.targetType==='block'){var cb=ws.getBlockById(e.blockId);if(cb&&cb.isShadow()&&cb.type==='x_a') cb=cb.getParent();if(cb) PGE.cur=cb.id;if(cb&&cb.isCollapsed()) pgeFold(cb,false);else if(cb&&cb.type==='q_def'){pgeOwn();qDefEd(cb)}else pgeRow(e.blockId);return}
    // each group of blocks opens at its first block
    if(e.type==='toolbox_item_select'){var fl=ws.getFlyout();if(e.newItem&&fl&&fl.scrollToStart) fl.scrollToStart();pgeMsg();return}
    if(e.isUiEvent) return;
    // folding is no change to the program: the red edge stays, on the block that shows
    if(e.type==='change'&&e.element==='collapsed') pgeMark();else pgeBadOff();pgeOff();pgeFolds();
    if(e.type==='create'&&PGE.tap&&Date.now()-PGE.tap<2500){PGE.tap=0;pgeAttach(ws.getBlockById(e.blockId),e.group)}
    PGE.va0=null;clearTimeout(PGE.sv);PGE.sv=setTimeout(pgeSave,120)}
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
      if(b.outputConnection){var hl=qHole(b);if(hl) hl.connect(b.outputConnection);else if(b.outputConnection.getCheck()&&b.outputConnection.getCheck().indexOf('Boolean')<0) toast('Drag it into a number or text box of another block.',3000)}
      else if(!b.previousConnection){var low=0;ws.getTopBlocks(false).forEach(function(x){if(x!==b){var p=x.getRelativeToSurfaceXY();low=Math.max(low,p.y+x.getHeightWidth().height)}});var me=b.getRelativeToSurfaceXY();b.moveBy(10-me.x,low+34-me.y)}
      else{var st=ws.getTopBlocks(true).filter(function(x){return x.type==='p_start'})[0],c=st&&st.nextConnection,x=st;
        while(c&&c.targetBlock()){x=c.targetBlock();if(x.type==='p_for'&&x.isCollapsed()) x.setCollapsed(false);if(x.type==='p_end'&&b.nextConnection) break;if(x.type==='p_stop'&&!x.getNextBlock()&&x.getFieldValue('C')==='-1'&&b.nextConnection&&b.type!=='p_stop') break;c=x.nextConnection||(x.type==='p_for'?x.getInput('S').connection:null)}
        if(c) c.connect(b.previousConnection)}
      PGE.cur=b.id;pgeShow(b)}finally{E.setGroup(g0)}}
  // build 371 (Azim: "Tambah option, double tap untuk zoom & unzoom"): two quick taps on the canvas show the whole program, two more go in where the finger is.
  // Only taps that do nothing else count: on an empty spot, or on a block with no box to open. So no single tap has to wait.
  function pgeDblAt(e){var ws=PGE.ws,t=e.target;if(!ws||!t.closest||!t.closest('.pge-ws')||t.closest('.blocklyFlyout,.blocklyToolbox,.blocklyWidgetDiv,.blocklyDropDownDiv,.blocklyScrollbarHandle')||document.querySelector('.pk-ov')) return false;
    var f=ws.getFlyout();if(f&&f.isVisible()) return false;var g=t.closest('.blocklyDraggable');if(!g) return !!t.closest('.blocklySvg');
    var b=ws.getBlockById(g.getAttribute('data-id'));return !!b&&!b.isCollapsed()&&b.type!=='q_def'&&!b.inputList.some(function(i){return i.fieldRow.some(function(f){return f.isClickable()})})}
  function pgeDbl(e){var D=PGE.db||(PGE.db={}),now=e.timeStamp;
    if(e.type==='pointerdown'){if(!e.isPrimary||!pgeDblAt(e)){D.d=D.l=null;return}D.d=[e.clientX,e.clientY,now];return}
    var d=D.d;D.d=null;if(e.type!=='pointerup'||!e.isPrimary||!d||now-d[2]>300||Math.hypot(e.clientX-d[0],e.clientY-d[1])>=10){D.l=null;return}
    var l=D.l;D.l=[d[0],d[1],now];if(!l||d[2]-l[2]>300||Math.hypot(d[0]-l[0],d[1]-l[1])>40) return;D.l=null;var ws=PGE.ws;setTimeout(function(){if(PGE.ws===ws&&!ws.isDragging()) pgeZoom(d[0],d[1])},0)}
  function pgeZoom(x,y){var ws=PGE.ws,o=ws.options.zoomOptions,m=ws.getMetrics(),q=ws.getBlocksBoundingBox(),w=Math.max(1,q.right-q.left),h=Math.max(1,q.bottom-q.top),s0=o.startScale,k=ws.scale,
      all=Math.max(o.minScale,Math.min(s0,(m.viewWidth-24)/w,(m.viewHeight-24)/h)),go=k<=all*1.03?(all<s0*.85?s0:Math.min(o.maxScale,s0*1.5)):all,an=!rmOn(),r=ws.getParentSvg().getBoundingClientRect();
    PGE.sc=Date.now();if(an){clearTimeout(PGE.zt);ws.beginCanvasTransition();PGE.zt=setTimeout(function(){ws.endCanvasTransition()},240)}
    // going in: the row under the finger stays under it; a program that fits from side to side keeps its left edge in view
    var fx=x-r.left-m.absoluteLeft,fy=y-r.top-m.absoluteTop,nx=w*go<=m.viewWidth-24?12-q.left*go:fx-(fx-ws.scrollX)/k*go,ny=fy-(fy-ws.scrollY)/k*go;
    ws.setScale(go);if(go===all) ws.scroll(12-q.left*all,12-q.top*all);else ws.scroll(nx,ny)}
  function pgeShow(b){if(!b||!PGE.ws) return;b=pgeVis(b);var r=b.getSvgRoot().querySelector('.blocklyPath').getBoundingClientRect(),w=$('.pge-ws',PGE.el).getBoundingClientRect(),low=w.bottom-(PGE.land?20:90);
    if(r.top<w.top+4||Math.min(r.bottom,r.top+60)>low){var s=PGE.ws.scrollY+(w.top+(low-w.top)*.4-r.top);PGE.ws.scroll(PGE.ws.scrollX,Math.min(4,s))}}
  function pgeSize(){var el=PGE.el;if(!el||!PGE.ws) return;var a=document.activeElement;
    // the keyboard makes the window low and wide for a moment: that is not a turn of the phone
    if(a&&a.tagName==='INPUT'&&(el.contains(a)||a.closest('.pk-ov')||a.closest('#pgBar'))) return;
    if((innerWidth>innerHeight)!==PGE.land){pgeSave();var pg=pgeRead(PGE.ws).pg;pgeDrop();PGE.land=!PGE.land;pgeBuild(cleanPg(pg));return}
    Blockly.svgResize(PGE.ws);pgeMsg();fdSoon()}
  // build 347: messages stand above the block groups, not on them
  function pgeMsg(){var t=PGE.el&&PGE.ws&&$('.blocklyToolbox',PGE.el),f=t&&PGE.ws.getFlyout();if(f&&f.isVisible()) t=$('.blocklyToolboxFlyout',PGE.el)||t;document.documentElement.style.setProperty('--pge-b',t&&!PGE.land?Math.round(innerHeight-t.getBoundingClientRect().top+10)+'px':'20px')}
  function pgeDrop(){var ws=PGE.ws;if(PGE.ro){PGE.ro.disconnect();PGE.ro=null}if(PGE.mo){PGE.mo.disconnect();PGE.mo=null}PGE.ws=null;clearTimeout(PGE.sv);var fm=ws&&Blockly.getFocusManager();
    // build 371: a menu or box that is still open is closed first, so it does not keep the focus of the next editor
    if(ws) try{ws.hideChaff()}catch(_){}
    // build 354: a held block's menu belongs to the block the library has the focus on. Let go of it first: a block of a closed editor kept the
    // focus, and in the next one every menu had only Info.
    if(fm) try{fm.focusTree(ws)}catch(_){}
    if(ws) try{ws.dispose()}catch(e){try{mk6Err('Blocks',String(e&&e.message||e))}catch(_){}}
    pgeFree()}
  function pgeFree(){var fm=window.Blockly&&Blockly.getFocusManager();if(fm){fm.focusedNode=null;fm.previouslyFocusedNode=null;fm.isUpdatingFocusedNode=fm.lockFocusStateChanges=fm.currentlyHoldsEphemeralFocus=false;fm.registeredTrees=[]}}
  function pgeClose(){var el=PGE.el,cq=CL.q;if(!el) return false;pgeSave();clearInterval(PGE.t);window.removeEventListener('resize',pgeSize);['pointerdown','mousedown','mouseup','click'].forEach(function(k){window.removeEventListener(k,pgeRest,true)});pgeDrop();pgeBadOff();el.remove();PGE.el=null;PGE.q=null;PGE.lit=[];if(PGE.see&&PGE.see.tilt){PGE.see=null;tiltNative()}PGE.see=null;PGE.tz=null;
    document.documentElement.classList.remove('pge-open');save();syncSeq();if(cq) clLeft(cq);return true}
  function pgeBack(){if(!PGE.el) return false;if(PGE.ws&&PGE.ws.getFlyout&&PGE.ws.getFlyout()&&PGE.ws.getFlyout().isVisible()){PGE.ws.getToolbox().clearSelection();return true}return pgeClose()}
  // another model, a deleted program: the editor closes instead of writing into the wrong place
  function pgeSync(){if(PGE&&PGE.el&&PGE.q&&C.seq.indexOf(PGE.q)<0&&!(PGE.q===CL.q&&CL.m===store.active)){PGE.ws&&clearTimeout(PGE.sv);var q=PGE.q;PGE.q=null;pgeDrop();pgeClose();q=null}}
  function pgeRun(){var q=PGE.q;if(!q||q===CL.q) return;if(S.play&&S.play.seq===q.id){stopPlay(true,['you','you tapped Stop']);pgePaint();return}
    pgeSave();pgeRunAs()}
  // build 350: hold a block: "Run this block only", or "Run from here": what is left of its row of blocks, then what follows the block around it
  function pgeTry(b,rest){var ws=PGE.ws,q=PGE.q;if(!b||!ws||!q) return;pgeSave();var r=pgeRead(ws),ids=[],out=[];
    var take=function(x){return r.at[x.id]},after=function(x){for(var o=[];x;x=x.getNextBlock()) o.push(x);return o};
    if(!rest){out=[take(b)];if(/^(p_(set|stop|cset|cadd|fol|servo)|q_(set|srv|vset|vadd|ladd|ldel|lclr|lins|lrep|msg|sayk|led))$/.test(b.type)) out.push({t:'wait',d:b.type==='p_fol'?5:1})}
    else for(var c=b;c;){var top=c;while(top.getPreviousBlock()&&top.getPreviousBlock().getNextBlock()===top) top=top.getPreviousBlock();
      var up=top.getPreviousBlock(),end=!up||/^(p_start|p_when|q_recv|q_def)$/.test(up.type);
      if(c===b) out.push(take(b));
      // the other rows of "at the same time" are not what follows
      if(end||up.type!=='p_all') after(c.getNextBlock()).forEach(function(x){out.push(take(x))});
      if(end) break;
      if(up.type==='p_for'){out.push(take(up));break}
      // the round is finished first, then its question decides: enough, or all of it again
      if(up.type==='p_ru') out.push({t:'if',q:take(up).q,s:[],x:[take(up)],_of:up.id});
      if(up.type==='p_rep'&&take(up).n>1){var o=Object.assign({},take(up));o.n--;o._of=up.id;out.push(o)}
      if(up.type==='q_rep'){var o2=Object.assign({},take(up));o2.w={a:{k:'op',o:1,a:o2.w.a,b:1}};o2._of=up.id;out.push(o2)}
      c=up}
    out=out.filter(Boolean);if(!out.length) return;if(!pgOnly(out).length){toast('No block to run after this note.');return}
    // which block on the screen each step is (the same count as pgNew)
    var id=function(s){for(var k in r.at) if(r.at[k]===s) return k;return s._of||''},cnt=function(s,orig){ids.push(id(orig));if(s.q) ids.push(id(s.q));if(s.r) ids.push(id(s.r));[['s',orig],['x',orig]].forEach(function(p){(s[p[0]]||[]).forEach(function(z,i){cnt(z,(orig&&orig[p[0]]||[])[i]||z)})})};
    ids.push('');out.forEach(function(s){cnt(s,s)});
    // build 359: the own blocks and the \u201cwhen I receive\u201d scripts come along, in case it uses them
    var ex=r.pg.s.filter(function(k){return k.h===3||k.h===4});ex.forEach(function(k){ids.push(id(k));k.s.forEach(function(s){cnt(s,s)})});
    pgeRunAs({pg:cleanPg({v:1,s:[{x:0,y:0,h:1,s:out}].concat(ex),va:r.pg.va,li:r.pg.li}),ids:ids,t:pgeSay(b)+(rest?', from here':', this block only')})}
  function pgeSay(b){var f=function(k){var x=b.getField(k);return x?x.getText():''};return f('C')||(b.type.charAt(0)==='q'?qSay(b):b.type==='p_drive'?f('J')+' '+f('M'):b.type==='p_prog'?f('Q'):b.type==='p_note'?f('T'):b.inputList[0].fieldRow.filter(function(x){return x instanceof Blockly.FieldLabel}).map(function(x){return x.getText()}).join(' '))}
  function pgeRunAs(test){if(CL.q) return;pgeBadOff();if(PGE.ws) PGE.ws.hideChaff();pgeMsg();if(S.estop){toast('Release E-Stop first.');return}if(S.play||S.rec){toast('Something else is playing.');return}noteInput();runSeq(PGE.q.id,test);pgePaint()}
  // ---- build 351: a block that keeps the program from starting, or that stops it, gets a red edge until something changes ----
  function pgeIds(id,test,R){if(!PGE||!PGE.el||!PGE.ws||!PGE.q||PGE.q.id!==id) return null;return test?test.ids:R&&R===PGE.R?PGE.map:PGE.ids}
  function pgeBadOff(){clearTimeout(PGE.badT);document.documentElement.classList.remove('pge-bad');if(!PGE.bad) return;PGE.bad='';pgeMark()}
  function pgeMark(){var w=PGE.ws,b=w&&PGE.bad&&w.getBlockById(PGE.bad),v=b&&pgeVis(b);if(w) w.getAllBlocks(false).forEach(function(x){x.getSvgRoot().classList.toggle('bad',x===v)})}
  function pgeBad(ids,n){if(!PGE||!PGE.ws) return;pgeBadOff();var b=ids&&n!=null&&ids[n]&&PGE.ws.getBlockById(ids[n]);if(!b) return;PGE.bad=b.id;pgeMark();
    document.documentElement.classList.add('pge-bad');PGE.badT=setTimeout(function(){document.documentElement.classList.remove('pge-bad')},6000);pgeShow(b)}
  // what the sensors of this program see now: {tilt, sen [ports], q [conditions]}; null without a sensor block
  function pgeSee(){var q=PGE.q,pg=pgOf(q);if(PGE.see&&PGE.see.pg===pg) return PGE.see.q.length||PGE.see.pad?PGE.see:null;
    var o={pg:pg,q:[],sen:[],stk:[],pos:[],tilt:false},add=function(c){if(!c||c.k==='cnt') return;if(qK(c.k)){qSee(c,o);return}o.q.push(c);if(c.k==='lean') o.lean=true;else if(c.k==='stk'){if(o.stk.indexOf(c.c)<0) o.stk.push(c.c)}else if(c.k!=='tilt'&&o.sen.indexOf(c.c)<0) o.sen.push(c.c)};
    // a motor that follows the phone shows the phone too; k f is no condition
    pg.s.forEach(function(k){if(k.off) return;pgXd(k.q,add);pgEach(pgOnly(k.s||[]),function(s){pgXs(s,add);if(s.t==='fol') o.q.push({k:'f'})})});o.tilt=o.q.length>0;var was=!!(PGE.see&&PGE.see.tilt);PGE.see=o;if(was!==o.tilt) tiltNative();if(o.sen.length||o.stk.length||o.lean||o.pos.length) LG.nextAt=0;return o.q.length||o.pad?o:null}
  function pgeChips(){return pgeChips1()+qVaChips()}
  function pgeChips1(){var s=pgeSee();if(!s) return '';var R=S.play&&S.play.pg&&S.play.seq===PGE.q.id?S.play.pg:null,out='',chip=function(n,v,on,no){out+='<span class="pge-c'+(on?' y':no?' no':'')+'"><i>'+tkEsc(n)+'</i>'+tkEsc(v)+'</span>'},yes=function(k,c){return s.q.some(function(q){return q.k===k&&(c==null||q.c===c)&&pgTrue(R||{cnt:0},q)})};
    s.sen.forEach(function(c){var A=tagOf(c),d=lgFresh(c),ty=d&&Array.isArray(d.dev)?d.dev[c%PER]|0:0,k=ty===61?'col':ty===62?'dist':s.q.some(function(q){return q.k==='dist'&&q.c===c})?'dist':'col';
      if(pgSenWhy([[k,c]])){chip(A,'no reading',false,true);return}var v=lgSen(c);if(!v) return;
      if(ty!==61) chip(A,v.d>=0?r1(v.d/10)+' cm':'far',yes('dist',c));
      if(ty!==62) chip(s.sen.length>1||ty===61?A+' colour':'Colour',v.c>=0&&v.c<LG_COL.length?LG_COL[v.c].toLowerCase():'none',yes('col',c))});
    s.stk.forEach(function(c){var A=tagOf(c),no=!!pgStkWhy(c);chip(A,no?'no reading':pgStuck(R||{},c)?'stuck':'not stuck',!no&&pgStuck(R||{},c),no)});
    s.pos.forEach(function(c){var no=!!pgPosWhy(c);chip(tagOf(c),no?'no reading':lgFresh(c).pos[c%PER]+'\u00b0',false,no)});
    // the model: the LEGO hub's own tilt
    if(s.lean){var h=lgLean(),hw=!h?'':h.x<-PG_TILT?'left':h.x>PG_TILT?'right':h.y<-PG_TILT?'forward':h.y>PG_TILT?'back':'level';chip('Model',hw||'no reading',!!h&&yes('lean'),!h)}
    if(s.pad){var pw=padWhy(),pd=pw?[]:QKEYS.filter(function(q){return +q[1]<99&&qKeyDn(+q[1])}).map(function(q){return q[0]});chip('Gamepad',pw?'not connected':pd.join(', ')||'no button',pd.length>0,!!pw)}
    if(!s.q.length) return out;
    // the phone: against how it was held when the program started, or when the first reading came
    var g=null;if(TILT.has){if(R&&R.tilt) g=pgTilt(R);else{var m=micGrav();if(!PGE.tz) PGE.tz=m;g=[m[0]-PGE.tz[0],m[1]-PGE.tz[1]]}}
    var w=!g?'':g[0]<-PG_TILT?'left':g[0]>PG_TILT?'right':g[1]>PG_TILT?'forward':g[1]<-PG_TILT?'back':'level';
    if(s.shk&&qShaken()){chip('Phone','shaken',true,false);return out}
    chip('Phone',w||'no reading',!!w&&s.q.some(function(q){return q.k==='tilt'&&(q.v===0?g[0]<-PG_TILT:q.v===1?g[0]>PG_TILT:q.v===2?g[1]>PG_TILT:g[1]<-PG_TILT)}),!w);return out}
  function pgePaint(){var el=PGE.el,q=PGE.q;if(!el||!q) return;var on=!!(S.play&&S.play.seq===q.id),n=on?progNow(true):null,ws=PGE.ws;
    var has=pgHas(q),l=has&&!on?pgLen(pgOf(q),{_sp:q.speed||1}):null,s=l?l.s/(q.speed||1):0;
    // build 357: paused, and how the last run of these same blocks ended when it was not the end or your own Stop
    var pz=on&&!!S.play.paused,lr=!on&&has&&!S.estop?runLast(q.id):null;if(lr&&(lr.k!=='fault'||lr.sg!==runSig(pgOf(q)))) lr=null;
    var vc=!S.estop&&!!qVaChips(),t=on&&!pz&&!S.play.test&&vc?'<b>Running</b>':pz?'<b>Paused</b> \u00b7 '+runSec(n?n.s:0)+' in, motors at 0':lr?'<b class="bad">'+(lr.no?'Did not start':'Stopped after '+runSec(lr.s))+'</b> \u00b7 '+tkEsc(lr.w):on&&S.play.test?'<b>Testing</b> \u00b7 '+tkEsc(S.play.test.t):on?'<b>Running</b> \u00b7 '+tkEsc(n?n.t:'')+(n&&n.rep?', repeat '+n.rep[0]+' of '+n.rep[1]:''):S.estop?'E-Stop is on':!has?'Add a block under \u201cwhen tapped\u201d':l.w==='end'?'Runs until a block ends it':l.w==='when'?'Listens until you tap Stop':l.inf?'Runs until you tap Stop':l.v?(l.w==='tap'?'Waits for your tap':l.w==='rnd'?'A different time each run':l.w==='answer'?'Waits for your answer':l.w==='model'?'Measure your model first: tap Play':'How long it takes depends on the '+(l.w||'sensor')):'Takes '+(s<60?String(r1(s)):fmtTime(s*1000))+(s<60?' s':'');
    var of=on||S.estop?0:pgOffs(pgOf(q)),ch=has&&!S.estop?pgeChips():'';if(of){if(ch) ch+='<span class="pge-c"><i>Off</i>'+of+'</span>';else t+=' \u00b7 '+of+(of>1?' blocks off':' block off')}
    var dis=!on&&(!has||S.estop||!!S.play||!!S.rec),k=[on,pz,t,ch,dis,ws?1:0,ws&&ws.getUndoStack().length>0,ws&&ws.getRedoStack().length>0].join('|');
    if(k!==PGE.key){PGE.key=k;el.classList.toggle('on',on);el.classList.toggle('pz',pz);el.classList.toggle('flt',!!lr);el.classList.toggle('va',vc);fdSoon();
      var r=$('.pge-run',el);if(r._on!==on){r._on=on;r.innerHTML=pgeI(on?'square':'play')+(on?'<span class="b7-vh">Stop</span>':'Play');r.setAttribute('aria-label',on?'Stop':'Play');r.classList.toggle('stop',on)}r.disabled=dis;
      var pa=$('.pge-pa',el);if(pa.hidden===on) pa.hidden=!on;if(on&&pa._z!==pz){pa._z=pz;pa.innerHTML=pgeI(pz?'play':'pause')+(pz?'Go on':'Pause')}
      var ft=ch&&!on&&!lr?ch:pgeI(pz?'pause':on?'square':lr?'alert':'clock')+'<span>'+t+'</span>'+ch;$('.pge-foot',el).innerHTML=ft;$('.pge-ti',el).innerHTML=ch&&!on&&!lr?ch:(pz||lr?ft:'<span>'+t+'</span>'+ch);
      $('[data-a=undo]',el).disabled=!(ws&&ws.getUndoStack().length);$('[data-a=redo]',el).disabled=!(ws&&ws.getRedoStack().length)}
    if(!ws) return;
    // the block it stopped on keeps a red edge until something changes
    if(lr&&PGE.ran!==lr.at){PGE.ran=lr.at;if(!PGE.bad&&lr.n!=null&&PGE.ids[lr.n]&&ws.getBlockById(PGE.ids[lr.n])){PGE.bad=PGE.ids[lr.n];pgeMark()}}
    // light up what runs now; if the blocks were changed since it started, the old numbers no longer fit and nothing lights up
    if(on&&PGE.R!==S.play.pg){PGE.R=S.play.pg;PGE.map=S.play.test?S.play.test.ids:JSON.stringify(pgOf(q))===PGE.R.sig?PGE.ids.slice():[]}
    var lit=on?n.ids.map(function(i){var b=PGE.map[i]&&ws.getBlockById(PGE.map[i]);return b?pgeVis(b).id:''}).filter(function(x,i,l){return x&&l.indexOf(x)===i}):[];if(!on) PGE.R=null;
    if(lit.join()!==PGE.lit.join()){PGE.lit.concat(lit).forEach(function(id){var b=ws.getBlockById(id);if(b) b.getSvgRoot().classList.toggle('now',lit.indexOf(id)>=0)});PGE.lit=lit;
      var nw=Date.now();if(lit.length&&nw-(PGE.touch||0)>2500&&nw-(PGE.sc||0)>500){PGE.sc=nw;pgeShow(ws.getBlockById(lit[0]))}}}

  // ---- the two sheets behind the boxes ----
  // build 349: a sheet opens as the finger lifts; the phone then sends the rest of that same tap (mouse down, click) to whatever
  // is now under the finger: the sheet's dark backdrop, which closed it at once, or one of its rows. That leftover is dropped.
  function pgeOwn(){var K=['mousedown','mouseup','click'],tm,eat=function(e){if(e.isTrusted&&e.target.closest&&e.target.closest('.pk-ov')){e.stopPropagation();e.preventDefault()}},
      off=function(){clearTimeout(tm);K.forEach(function(k){window.removeEventListener(k,eat,true)});window.removeEventListener('pointerdown',off,true)};
    K.forEach(function(k){window.addEventListener(k,eat,true)});window.addEventListener('pointerdown',off,true);tm=setTimeout(off,600)}
  function pgeList(f){var s=document.createElement('select');s.setAttribute('aria-label',f.ttl||'Choose');
    f.getOptions(false).forEach(function(q){var o=document.createElement('option'),c=+q[1];o.value=q[1];o.textContent=f.t_==='ch'&&c>=0?tagOf(c)+' \u00b7 '+tkName(c):f.un?q[0]+(f.name==='J'?pgeKind(q[1]):''):String(q[0]).charAt(0).toUpperCase()+String(q[0]).slice(1);s.appendChild(o)});
    if(f.nm) qCmdRows(f,s);s.value=f.getValue();s.addEventListener('change',function(){if(PGE.ws&&!(f.nm&&qCmd(f,s.value))) f.setValue(s.value)});feedback('tap');pkOpen(s)}
  function pgeKind(v){try{return JSON.parse(v).some(function(e){return e[5]})?' \u00b7 Car':' \u00b7 Tank'}catch(_){return ''}}
  function pgeTxt(f){if(!PGE.ws) return;var st=f.getSourceBlock()?f.getSourceBlock().type:'',nt=st==='p_note',xt=st==='x_t',ttl=nt?'Note':xt?'Text or number':'Message';feedback('tap');pkClose();var ov=document.createElement('div');ov.className='pk-ov';
    ov.innerHTML='<div class="pk-sh pgn" role="dialog" aria-modal="true" aria-label="'+ttl+'"><div class="pk-gr" aria-hidden="true"></div><h3>'+ttl+'</h3><input class="pgn-t" type="text" maxlength="30" autocomplete="off" aria-label="'+ttl+'"><button type="button" class="btn pri pgn-ok">Done</button></div>';
    var sh=ov.firstChild,inp=$('.pgn-t',sh);inp.value=f.getValue();var close=function(){ov.remove()};
    inp.addEventListener('input',function(){if(PGE.ws) f.setValue(xt?inp.value.slice(0,30):pgText(inp.value)||(nt?'Note':'Tap to go on'))});inp.addEventListener('focus',function(){inp.select()});inp.addEventListener('keydown',function(e){if(e.key==='Enter') close()});
    ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.pgn-ok')) close()});document.body.appendChild(ov);winX(sh,close);winOpen(ov,close)}
  // build 354: a servo's sheet goes over its own range, with the ends, the middle and halfway as quick values
  function pgeSvO(o,c){var r=pgSvR(c);if(!r) return o;var R=Math.round;return {t:o.t,sv:1,a:R(r.lo),b:R(r.hi),s:r.hi-r.lo>400?10:r.hi-r.lo>40?5:1,c:[r.lo,(r.lo+r.mid)/2,r.mid,(r.mid+r.hi)/2,r.hi].map(R).filter(function(v,i,l){return l.indexOf(v)===i})}}
  function pgeNum(f){var o=f.o_,ws=PGE.ws,E=Blockly.Events,grp='n'+Date.now(),b=f.getSourceBlock(),c=b&&b.getField('C'),ch=c?+c.getValue():-1;if(!ws) return;if(o.sv) o=pgeSvO(o,ch);feedback('tap');pkClose();
    var ov=document.createElement('div');ov.className='pk-ov';ov.innerHTML='<div class="pk-sh pgn" role="dialog" aria-modal="true"><div class="pk-gr" aria-hidden="true"></div><h3></h3><div class="pgn-v"><button type="button" data-d="-1" aria-label="Less">'+pgeI('minus')+'</button><label><input type="text" autocomplete="off"><span></span></label><button type="button" data-d="1" aria-label="More">'+pgeI('plus')+'</button></div><input class="pgn-r" type="range"><div class="pgn-c"></div><button type="button" class="btn pri pgn-ok">Done</button></div>';
    var sh=ov.firstChild,ttl=o.t+(ch>=0&&o.t!=='Distance'?' \u00b7 '+tagOf(ch)+' '+tkName(ch):'');$('h3',sh).textContent=ttl;sh.setAttribute('aria-label',ttl);
    var inp=$('.pgn-v input',sh),rg=$('.pgn-r',sh);$('.pgn-v span',sh).textContent=f.u_.trim();inp.setAttribute('inputmode',o.a<0?'text':'decimal');inp.setAttribute('aria-label',o.t);
    rg.min=o.a;rg.max=o.b;rg.step=o.s;rg.setAttribute('aria-label',o.t);
    var set=function(v,typed){v=parseFloat(String(v).replace(',','.'));if(!isFinite(v)) v=f.getValue();if(o.sv) v=Math.max(o.a,Math.min(o.b,v));E.setGroup(grp);try{f.setValue(v)}finally{E.setGroup(false)}
      v=f.getValue();if(!typed) inp.value=String(v);rg.value=v;rg.style.setProperty('--f',Math.max(0,Math.min(100,(v-o.a)/(o.b-o.a)*100))+'%');[].forEach.call(sh.querySelectorAll('.pgn-c button'),function(x){x.setAttribute('aria-pressed',String(+x.getAttribute('data-v')===v))})};
    $('.pgn-c',sh).innerHTML=o.c.map(function(v){return '<button type="button" data-v="'+v+'">'+v+f.u_+'</button>'}).join('');
    var close=function(){E.setGroup(false);ov.remove()};
    sh.addEventListener('click',function(e){var x=e.target.closest('button');if(!x) return;if(x.hasAttribute('data-d')){var st=o.s<1?o.s:1;set(Math.round((f.getValue()+x.getAttribute('data-d')*st)*10)/10);feedback('tick')}else if(x.hasAttribute('data-v')){set(x.getAttribute('data-v'));feedback('tick')}else if(x.classList.contains('pgn-ok')) close()});
    rg.addEventListener('input',function(){set(rg.value);feedback('dial')});inp.addEventListener('input',function(){set(inp.value,true)});inp.addEventListener('change',function(){set(inp.value)});inp.addEventListener('focus',function(){inp.select()});
    inp.addEventListener('keydown',function(e){if(e.key==='Enter') close()});ov.addEventListener('click',function(e){if(e.target===ov) close()});
    document.body.appendChild(ov);set(f.getValue());winX(sh,close);winOpen(ov,close)}

  // ---- build 351: Info, in the menu of a held block (Azim: "popup info tentang block tersebut berserta jalan kerja") ----
  // Every kind of block has an entry; a UI test fails when one is missing. Steps use the values set on the held block.
  // v: field texts · A channel in words · q the step as saved · C1, C2 its conditions in words. Each entry gives
  // n name, w what it does, h how it works, e an example, d what it needs.
  var PGI_ANY='Any hub.',PGI_LN='A LEGO Technic Hub or Move Hub: its own tilt sensor.',PGI_LG='A LEGO hub with a colour and distance sensor.',PGI_SK='A LEGO hub and a LEGO motor that knows its angle.',PGI_TL='The phone\'s own tilt sensor. Works with any hub.';
  function pgiCond(q){if(!q) return '';return qK(q.k)?qW(q).replace(/^\((.*)\)$/,'$1'):q.k==='tilt'?'the phone tilts '+['left','right','forward','back'][q.v]:q.k==='lean'?'the model leans '+['left','right','forward','back','any way'][q.v]:q.k==='stk'?tagOf(q.c)+' is stuck':q.k==='dist'?tagOf(q.c)+' reads '+(q.o?'over ':'under ')+q.v+' cm':q.k==='col'?tagOf(q.c)+' sees '+LG_COL[q.v].toLowerCase():'the count is '+q.v+' or more'}
  function pgiNeed(l){var k=[],o=[];l.forEach(function(x){pgXd(x,function(q){k.push({ptl:'tilt',shk:'tilt',sd:'dist',sc:'col',ang:'stk',mtl:'lean'}[q.k]||q.k)})});if(k.indexOf('dist')>=0||k.indexOf('col')>=0) o.push(PGI_LG);if(k.indexOf('stk')>=0) o.push(PGI_SK);if(k.indexOf('lean')>=0) o.push(PGI_LN);if(k.indexOf('tilt')>=0) o.push(PGI_TL);if(k.indexOf('key')>=0) o.push('A gamepad.');if(!k.length) return 'A sensor block inside it.';return o.join(' ')||PGI_ANY}
  function pgiDir(p){return p<0?'backward at '+(-p)+'%':p>0?'forward at '+p+'%':'at 0%, so it stands still'}
  var PGI_LAST='If another block uses the same channel meanwhile, the newest one wins.';
  var PGI_INFO={
    p_start:function(){return {n:'when tapped',w:'The start of a program.',h:['You tap Play, a Program button on the board, or a quick action.','The blocks under it run one by one, from top to bottom.','With two of these, both rows start together.','While it runs, Pause holds everything: the motors go to 0, a servo keeps its place and a light stays as it is. Go on carries on from the same moment.','With \u201cOther controls: Awake\u201d in the program\u2019s settings, you can still use every control whose channel is not in the program.','After the last block the program ends and its motors stop.'],e:'when tapped, then A1 60% 2 s: the motor runs for 2 seconds each time you tap Play.',d:PGI_ANY}},
    p_when:function(v,A,q,c){return {n:'when',w:'Starts its own blocks by itself when something happens.',h:['Tap Play first. It listens only while the program runs.',c?'As soon as '+c+', the blocks under it run once.':'Put a sensor block in it. As soon as that is true, the blocks under it run once.','It starts again only after that has stopped being true, and its blocks have finished.','The program keeps listening until you tap Stop.'],e:'when tilts left, then C1 40% 1 s: the arm lifts each time you tilt the phone.',d:pgiNeed([q&&q.q])}},
    p_drive:function(v,A,q){return {n:'drive',w:'Drives the wheels with one block.',h:['It takes the motors of the joystick you chose: '+v.J+'.','They go '+v.M+' at '+v.P+' for '+v.D+'.','Then they stop, and the next block starts.','If you change the joystick later, choose it again here.'],e:'drive forward 60% 2 s, then drive turn left 50% 0.8 s.',d:'Any hub with the motors of that joystick.'}},
    p_run:function(v,A,q){return {n:'motor for a time',w:'Runs one motor for a set time.',h:[A+' runs '+pgiDir(q.p)+'.','It keeps going for '+v.D+'.','Then it stops, and the next block starts.',PGI_LAST],e:'A1 60% 2 s, then A1 -60% 2 s: there and back.',d:PGI_ANY}},
    p_runs:function(v,A,q){return {n:'motor with a soft start',w:'Runs one motor and starts and stops it gently.',h:[A+' speeds up over '+(q.e===2?'1 s':'0.3 s')+' to '+pgiDir(q.p)+'.','It slows down the same way at the end.','All of it takes '+v.D+'. Then the next block starts.','In a short block the speeding up and slowing down take half of the time each at most.'],e:'A1 60% 2 s soft: good for a heavy model that jumps at the start.',d:PGI_ANY}},
    p_set:function(v,A,q){return {n:'keep',w:'Turns a channel on and leaves it on.',h:[A+' goes to '+v.P+' at once.','The next block starts straight away.','It stays on until a stop block, another block for the same channel, or the end of the program.'],e:'keep A1 60%, until D1 under 10 cm, stop all motors.',d:PGI_ANY}},
    p_note:function(){return {n:'note',w:'A heading for you, to see which part of the program does what.',h:['Tap it to type your own words, up to 30 letters.','Put it above the blocks it is about.','The program skips it: it takes no time and moves nothing.'],e:'Go to the bricks, above the drive blocks. Lift and drop, above the arm blocks.',d:'Nothing. Works with every hub.'}},
    p_servo:function(v,A,q){var r=pgSvR(q.c),n=r?Math.max(r.lo,Math.min(r.hi,q.v)):q.v;return {n:'servo',w:'Turns a servo to a place and holds it there.',h:[r?A+' turns to '+n+'\u00b0'+(n!==q.v?', the end of its range ('+r.lo+'\u00b0 to '+r.hi+'\u00b0).':'. Its range is '+r.lo+'\u00b0 to '+r.hi+'\u00b0.'):'It cannot run now. '+pgSvWhy(q.c),'The next block starts straight away. Put a wait after it to give the servo time to get there.','It holds until another block for the same servo, or \u201cstop all motors\u201d.',r&&!r.ac?'On Stop, E-Stop and at the end of the program it stays where it is, because \u201cback to the middle\u201d is off for this servo.':'On Stop, E-Stop, \u201cstop all motors\u201d and at the end of the program it goes back to the middle'+(r?' ('+Math.round(r.mid)+'\u00b0).':'.'),'Speed limits do not change the place.'],e:'servo to 45\u00b0, drive forward 60% 2 s, servo to 0\u00b0.',d:'A Mi hub with a servo, or a LEGO motor set to Servo in Channels & motors. Not Mould King 6.0: that hub only takes power, not a position.'}},
    p_lean:function(v,A,q){return {n:'model leans',w:'Is true while the model itself leans.',h:['The LEGO hub in the model measures how it leans.','It is true at more than '+PG_TILT+'\u00b0 '+['to the left','to the right','forward (front down)','back (front up)','any way'][q.v]+', from level.','Level is what you set with \u201cLevel here\u201d in the tilt meter, or the hub\u2019s own level.','Put it in if, until, repeat or when.','Without a reading the program does not start, or stops.'],e:'when model leans back: stop all motors, drive back 50% 1 s.',d:PGI_LN+' Check the direction once: lean the model by hand and read Model under the blocks.'}},
    p_stop:function(v,A,q){return {n:'stop',w:q.c<0?'Stops every motor.':'Stops one channel.',h:[q.c<0?'Every motor of the model goes to 0. Lights stay on. With \u201cOther controls: Awake\u201d only the motors this program uses stop; what you drive yourself goes on.':A+' goes to 0.','The next block starts straight away.','The program itself goes on. To end it, use \u201cend the program\u201d or tap Stop.'],e:'wait 2 s, then stop all motors.',d:PGI_ANY}},
    p_ramp:function(v,A,q){return {n:'changing power',w:'Changes the power of a motor little by little.',h:[A+' starts at '+v.P+'.','Over '+v.D+' it moves evenly to '+v.Q+'.','Then it goes to 0 and the next block starts. Use a keep or motor block next to hold the power.'],e:'A1 0% to 80% 4 s, then A1 80% 5 s.',d:PGI_ANY}},
    p_turn:function(v,A,q){return {n:'turn by degrees',w:'Turns a motor by an angle, not by time.',h:[q.v?A+' turns '+Math.abs(q.v)+'\u00b0 '+(q.v<0?'backward':'forward')+' from where it is now, at up to '+v.P+'.':'The angle is 0\u00b0, so nothing happens. Set another one.','The LEGO hub measures the angle itself and stops there.','Then the next block starts.','Pause stops it on the way, and Go on turns only the degrees that are left.','If the motor is stuck, the program stops and says so.'],e:'turn A1 90\u00b0 40%, wait 1 s, turn A1 -90\u00b0 40%.',d:'A LEGO hub and a LEGO motor that knows its angle. Not Mould King or Mi motors.'}},
    p_light:function(v,A,q){return {n:'light',w:'Turns a light on, off, or makes it blink or pulse.',h:pgiLight(A,q,v),e:'F1 blink 2 s.',d:'Any hub with a light. On a channel with a motor, the motor runs instead.'}},
    p_lights:function(v,A,q){return {n:'light with brightness',w:'A light with its own brightness and a gentle start.',h:pgiLight(A,q,v),e:'F1 60% on 2 s soft.',d:'Any hub with a light. On a channel with a motor, the motor runs instead.'}},
    p_wait:function(v){return {n:'wait',w:'Waits before the next block.',h:['The program waits '+v.D+' here.','What a keep block turned on stays on.','Then the next block starts.'],e:'keep A1 60%, wait 2 s, stop all motors.',d:PGI_ANY}},
    p_until:function(v,A,q,c){return {n:'until',w:'Waits until something happens.',h:[c?'The program waits here until '+c+'.':'Put a sensor block in it first. Without one the program does not start.','It looks about 20 times a second. What a keep block turned on stays on.','As soon as it is true, the next block starts.','If it is true already, the program goes straight on.'],e:'keep A1 60%, until D1 under 10 cm, stop all motors.',d:pgiNeed([q.q])}},
    p_untl:function(v,A,q,c){return {n:'until, or after a time',w:'Waits until something happens, but not for ever.',h:[c?'The program waits here until '+c+'.':'Put a sensor block in it first. Without one the program does not start.','If that has not happened after '+v.D+', it stops waiting.','What a keep block turned on stays on while it waits.','Either way, the next block starts.'],e:'keep A1 60%, until D1 under 10 cm or after 5 s, stop all motors.',d:pgiNeed([q.q])}},
    p_end:function(){return {n:'end the program',w:'Ends the whole program at once.',h:['Every motor stops and every light goes off.','All other rows and \u201cwhen\u201d blocks end too.','In a program that another one runs, both programs end.','No block can follow it.'],e:'when tilts back, end the program.',d:PGI_ANY}},
    p_wrnd:function(v,A,q){return {n:'random wait',w:'Waits a different time each time.',h:['The app picks a time between '+Math.min(q.d,q.u)+' s and '+Math.max(q.d,q.u)+' s, new every time.','The program waits that long. What a keep block turned on stays on.','You see the time under the blocks while no motor runs.','Then the next block starts.'],e:'repeat until stopped: F1 blink 1 s, wait 1 s to 5 s.',d:PGI_ANY}},
    p_fol:function(v,A,q){return {n:'follow the phone',w:'You steer one motor by tilting the phone.',h:['How you hold the phone when you tap Play counts as level: '+A+' stands still.',(q.a?'Tilt forward and it runs forward. Tilt back and it runs backward.':'Tilt right and it runs forward. Tilt left and it runs backward.')+' The more you tilt, the faster, up to '+v.P+'.','Full speed comes at '+MIC_FULL+'\u00b0. The next block starts straight away.','It goes on until a stop block, another block for '+A.split(' ')[0]+', or the end of the program. As the last block it goes on until you tap Stop.','If the tilt reading is lost, the program stops.'],e:'C1 follows the phone, wait for tap, stop all motors.',d:PGI_TL}},
    p_tap:function(v){return {n:'wait for tap',w:'Waits until you tap Continue.',h:['A bar shows \u201c'+v.T+'\u201d with Continue and a red Stop.','The program waits as long as you like. What a keep block turned on stays on.','Tap Continue and the next block starts.'],e:'drive to the bricks, wait for tap, lift the arm.',d:PGI_ANY}},
    p_prog:function(v,A,q){return {n:'run a program',w:'Runs another of your programs as one block.',h:[q.id&&pgBy(q.id)?'It runs all of \u201c'+v.Q+'\u201d, at that program\'s own speed.':'Choose a program in it first. Without one this program does not start.','When that program is finished, the next block starts.','Its \u201cwhen\u201d blocks listen only while it runs.','An \u201cend the program\u201d in it ends this program too.','A program cannot run itself.'],e:'run Dig and dump, F1 blink 2 s, run Dig and dump.',d:'What the chosen program needs.'}},
    p_rep:function(v,A,q){return {n:'repeat',w:'Repeats the blocks inside it a set number of times.',h:['The blocks inside run from top to bottom.','They do that '+q.n+(q.n===1?' time.':' times.'),'Then the block under it starts.'],e:'repeat 3 times: A1 60% 2 s, A1 -60% 2 s.',d:PGI_ANY}},
    p_ru:function(v,A,q,c){return {n:'repeat until',w:'Repeats the blocks inside it until something happens.',h:['The blocks inside run once, from top to bottom.',c?'Then it checks: is it true that '+c+'?':'Then it checks the sensor block in \u201cuntil\u201d. Put one in first, or the program does not start.','If not, the blocks run again. If so, the block under it starts.','It checks only after a full round. Keep the round short for a quick stop.'],e:'repeat A1 60% 1 s, until D1 under 10 cm.',d:pgiNeed([q.q])}},
    p_for:function(){return {n:'repeat until stopped',w:'Repeats the blocks inside it without an end.',h:['The blocks inside run from top to bottom, again and again.','It goes on until you tap Stop.','No block can follow it, because it never finishes.'],e:'repeat until stopped: F1 blink 1 s, wait 1 s.',d:PGI_ANY}},
    p_all:function(){return {n:'at the same time',w:'Starts all the blocks inside it together.',h:['Every block inside starts at the same moment.','It waits until the longest one is finished.','Then the block under it starts.','To run a few blocks in order inside it, put them in \u201cone by one\u201d.'],e:'at the same time: A1 60% 2 s, B1 60% 2 s.',d:PGI_ANY}},
    p_grp:function(){return {n:'one by one',w:'Keeps a few blocks in order, inside \u201cat the same time\u201d.',h:['The blocks inside run from top to bottom.','The other blocks around it run at the same time.','It is finished after its last block.'],e:'at the same time: A1 60% 4 s, and one by one: C1 40% 1 s, wait 1 s, C1 -40% 1 s.',d:PGI_ANY}},
    p_if:function(v,A,q,c){return {n:'if',w:'Runs the blocks inside it only when something is true.',h:[c?'It checks once: is it true that '+c+'?':'It checks its sensor block once. Without one the blocks inside never run.','If so, the blocks inside run.','If not, they are skipped.','To keep checking, put it in \u201crepeat until stopped\u201d.'],e:'if D1 sees red: stop all motors.',d:pgiNeed([q.q])}},
    p_ife:function(v,A,q,c){return {n:'if and else',w:'Does one thing or another.',h:[c?'It checks once: is it true that '+c+'?':'It checks its sensor block once. Without one the \u201celse\u201d blocks run.','If so, the first blocks run.','If not, the blocks under \u201celse\u201d run.','To keep checking, put it in \u201crepeat until stopped\u201d.'],e:'if D1 under 10 cm: stop all motors, else: keep A1 60%.',d:pgiNeed([q.q])}},
    p_if2:function(v,A,q,c,c2){return {n:'if with two sensors',w:q.o?'Runs the blocks inside it when one of two things is true.':'Runs the blocks inside it only when two things are true together.',h:[c&&c2?'It checks once: is it true that '+c+(q.o?', or ':', and ')+c2+'?':'Put a sensor block in both rows first. Without them the program does not start.',q.o?'With \u201cor\u201d one of them is enough.':'With \u201cand\u201d both must be true.','If so, the blocks inside run. If not, they are skipped.','To keep checking, put it in \u201crepeat until stopped\u201d.'],e:'if D1 under 10 cm and tilts left: C1 40% 1 s.',d:pgiNeed([q.q,q.r])}},
    p_cadd:function(v,A,q){return {n:q.v<0?'count \u22121':'count +1',w:q.v<0?'Takes 1 off the count.':'Adds 1 to the count.',h:['The count goes '+(q.v<0?'down by 1, never below 0.':'up by 1.'),'The next block starts straight away.','The count is 0 each time you tap Play. You see it under the blocks while the program runs.','A program has one count. Programs it runs use the same one.'],e:'when D1 sees red, count +1.',d:PGI_ANY}},
    p_cset:function(v,A,q){return {n:'set count',w:'Puts the count at a number you choose.',h:['The count becomes '+q.v+'.','The next block starts straight away.','The count is 0 each time you tap Play, so use this to start again halfway.'],e:'set count to 0, until count reaches 5.',d:PGI_ANY}},
    p_tilt:function(v,A,q){return {n:'phone tilts',w:'Is true while you tilt the phone.',h:['How you hold the phone when you tap Play counts as level.','It is true while the phone tilts more than '+PG_TILT+'\u00b0 '+['left','right','forward','back'][q.v]+' from there.','Put it in if, until, repeat or when.','Without a tilt reading the program stops.'],e:'when tilts left, C1 40% 1 s.',d:PGI_TL}},
    p_dist:function(v,A,q){return {n:'distance',w:'Is true when something is '+(q.o?'far enough from':'close to')+' the sensor.',h:['The sensor on '+tagOf(q.c)+' measures the distance in front of it.',q.o?'It is true at '+q.v+' cm or more, and also when the sensor sees nothing in front.':'It is true under '+q.v+' cm. Seeing nothing in front counts as far.','Put it in if, until, repeat or when.','Without a reading the program does not start, or stops.'],e:'until D1 under 10 cm.',d:'A LEGO hub with a distance sensor on '+tagOf(q.c)+'.'}},
    p_col:function(v,A,q){return {n:'colour',w:'Is true while the sensor sees one colour.',h:['The sensor on '+tagOf(q.c)+' looks at the colour in front of it.','It is true while that is '+LG_COL[q.v].toLowerCase()+'.','Put it in if, until, repeat or when.','Without a reading the program does not start, or stops.'],e:'if D1 sees red: stop all motors.',d:'A LEGO hub with a colour sensor on '+tagOf(q.c)+'.'}},
    p_stk:function(v,A,q){return {n:'motor is stuck',w:'Is true when a motor has power but does not turn.',h:['The app watches the angle the LEGO hub reports. If '+A+' has power but does not turn, the power is cut. That takes about '+((C.lg&&C.lg.gt||1000)/1000)+' s.','Then this is true, until a block stops the motor or turns it the other way.','The motor needs at least 25% power for this.','In \u201cuntil\u201d without a time, the program stops after '+PG_STK+' s if the motor never gets stuck.','Without a reading the program does not start, or stops.'],e:'keep C1 40%, until C1 is stuck, stop C1.',d:PGI_SK+' The stuck motor guard must be on.'}},
    p_cnt:function(v,A,q){return {n:'count reaches',w:'Is true once the count is high enough.',h:['The count starts at 0 when you tap Play.','\u201ccount +1\u201d and \u201cset count\u201d change it.','It is true when the count is '+q.v+' or more.','Put it in if, until, repeat or when.'],e:'until count reaches 5.',d:PGI_ANY}}
  };
  function pgiLight(A,q,v){var b=q.p==null?100:q.p,h=[];if(q.m===3) return [A+' goes off at once.','The next block starts after '+v.D+'.'];
    h.push(A+(q.m===1?' blinks at '+b+'%: half a second on, half a second off.':q.m===2?' gets brighter and dimmer, up to '+b+'%, every 1.2 s.':' lights up at '+b+'%.'));
    if(q.e) h.push('It fades in and out over '+(q.e===2?'1 s':'0.3 s')+' at the start and the end.');h.push('It lasts '+v.D+'.','Then it goes off, and the next block starts.');return h}
  // the entry for a block on the screen, with its own values
  function pgiOf(b){var f=PGI_INFO[b.type],v={},q=pgeRead(b.workspace).at[b.id]||{};if(!f) return null;
    b.inputList.forEach(function(i){i.fieldRow.forEach(function(x){if(x.name&&x.EDITABLE) v[x.name]=x.getText()})});
    var c=function(i){var t=b.getInput&&b.getInput(i)&&b.getInputTargetBlock(i);return t?pgeRead(b.workspace).at[t.id]:null};if(b.type==='p_when') q={q:c('B')};
    var A=b.getField('C')?+b.getFieldValue('C')<0?'Every motor':tagOf(+b.getFieldValue('C'))+' '+tkName(+b.getFieldValue('C')):'';
    var o=f(v,A,q,pgiCond(q.q),pgiCond(q.r));if(b.hasDisabledReason('OFF')||b.getInheritedDisabled()) o.w='Turned off now, so the program skips it. '+o.w;if(b.isCollapsed()) o.w='Folded now: it runs just the same. Tap the block to open it. '+o.w;return o}
  function pgeInfoAll(){return Object.keys(PGI_INFO)}
  Object.assign(PGI_INFO,qInfo());
  function pgeInfo(b){if(!PGE.ws) return;var o=pgiOf(b);if(!o) return;feedback('tap');pkClose();
    var ov=document.createElement('div');ov.className='pk-ov';ov.innerHTML='<div class="pk-sh pgn pgi" role="dialog" aria-modal="true"><div class="pk-gr" aria-hidden="true"></div><h3></h3><div class="pgi-b" tabindex="0"><div class="pgi-p pge" aria-hidden="true"></div><p></p><h4>How it works</h4><ol></ol><h4>Example</h4><p></p><div class="pgi-x pge" aria-hidden="true"></div><h4>Needs</h4><p></p></div><button type="button" class="btn pri pgn-ok">Done</button></div>';
    var sh=ov.firstChild,ps=sh.querySelectorAll('.pgi-b > p');$('h3',sh).textContent=o.n;sh.setAttribute('aria-label','Info: '+o.n);ps[0].textContent=o.w;ps[2].textContent=o.d;
    o.h.forEach(function(t){var li=document.createElement('li');li.textContent=t;$('ol',sh).appendChild(li)});
    var close=function(){ov.remove()};ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.pgn-ok')) close()});document.body.appendChild(ov);winX(sh,close);winOpen(ov,close);
    var ex=pgxOf(b.type,b,pgeRead(b.workspace).at[b.id]);ps[1].textContent=ex?ex.t:o.e;
    try{if(ex) pgxPic(ex.pg,$('.pgi-x',sh));else $('.pgi-x',sh).remove()}catch(e){$('.pgi-x',sh).remove();ps[1].textContent=o.e;try{mk6Err('Example',String(e&&e.message||e))}catch(_){}}
    try{pgiPic(b,$('.pgi-p',sh))}catch(e){$('.pgi-p',sh).remove();try{mk6Err('Info',String(e&&e.message||e))}catch(_){}}}
  function pgiCopy(b){var g=b.getSvgRoot().cloneNode(true);
    [g].concat([].slice.call(g.querySelectorAll('*'))).forEach(function(e){e.removeAttribute('id');e.removeAttribute('data-id');e.removeAttribute('tabindex');e.classList.remove('now','bad','blocklySelected','blocklyActiveFocus','blocklyPassiveFocus')});
    [].forEach.call(g.querySelectorAll('.blocklyPathSelected'),function(e){e.remove()});g.removeAttribute('transform');g.removeAttribute('style');return g}
  // the held block itself as a picture: a copy without the blocks under it
  function pgiPic(b,box){var nx=b.getNextBlock(),m=nx&&nx.getSvgRoot();if(m) m.setAttribute('data-nx','1');var g=pgiCopy(b);if(m) m.removeAttribute('data-nx');var r=g.querySelector('[data-nx]');if(r) r.remove();
    var ij=document.createElement('div');ij.className=($('.injectionDiv',PGE.el)||{className:'injectionDiv'}).className;var sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('class','blocklySvg');sv.appendChild(g);ij.appendChild(sv);box.appendChild(ij);
    var q=g.getBBox(),w=q.width+8,h=q.height+12,k=Math.min(1,(box.clientWidth-26)/w,155/h);sv.setAttribute('viewBox',[q.x-4,q.y-4,w,h].join(' '));sv.setAttribute('width',Math.round(w*k));sv.setAttribute('height',Math.round(h*k))}

  // ---- build 351: + New: a blank program, or a ready one to change ----
  var PGX=[['Blank program'],['Drive and stop at a wall',1,'Stop at a wall'],['Patrol back and forth',0,'Patrol'],['Lift, wait, lower',0,'Lift and lower'],['Tilt left to raise the arm',0,'Tilt to lift'],['Count 5 laps',1,'Count 5 laps']];
  function pgxOpen(){if(C.seq.length>=MAX_SEQ) return;var s=document.createElement('select'),lego=pgeLego();s.setAttribute('aria-label','New program');
    PGX.forEach(function(x,i){var o=document.createElement('option');o.value=String(i);o.textContent=x[0]+(x[1]?' \u00b7 LEGO sensor':'');o.disabled=!!x[1]&&!lego;s.appendChild(o);
      if(!i){var a=document.createElement('option');a.value='c';a.textContent='Ask Claude';s.appendChild(a);var r=document.createElement('option');r.value='r';r.textContent='Draw a route';s.appendChild(r)}});s.selectedIndex=-1;
    s.addEventListener('change',function(){if(s.value==='r') rtOpen();else if(s.value==='c') clOpen();else pgxNew(+s.value)});pkOpen(s)}
  function pgxNew(i){var q=seqAdd();if(!q) return;if(i){q.name=PGX[i][2];q.pg=cleanPg(pgxPg(i));save();syncSeq()}pgeOpen()}
  function pgxPg(i){var j=pgDrives()[0],mot=activeIdx().filter(function(c){return !tkLight(c)}),lit=activeIdx().filter(tkLight),used=j.map(function(e){return e[0]}),free=mot.filter(function(c){return used.indexOf(c)<0}),arm=free.length?free[0]:mot.length?mot[0]:0,sp=+pgeSen()[0][1];
    // a wheel cannot be on the sensor's port
    var go=j.filter(function(e){return !e[5]&&e[0]!==sp}).map(function(e){return {t:'set',c:e[0],p:Math.round(e[1]*.6)}}),run=function(c,p,d){return {t:'run',c:c,p:p,d:d,e:0}},drv=function(m,p,d){return {t:'drive',j:j,m:m,p:p,d:d}},end={t:'stop',c:-1};
    var one=function(s){return [{x:10,y:10,h:1,s:s}]};
    return {v:1,s:i===1?one(go.concat([{t:'until',q:{k:'dist',c:sp,v:10}},end,drv(1,50,1),end])):
      i===2?one([{t:'for',s:[drv(0,60,2),{t:'wait',d:.5},drv(1,60,2),{t:'wait',d:.5}]}]):
      i===3?one([run(arm,40,1.5),{t:'wait',d:2},run(arm,-40,1.5),end]):
      i===4?[{x:10,y:10,h:2,q:{k:'tilt',v:0},s:[run(arm,40,1)]},{x:10,y:190,h:2,q:{k:'tilt',v:1},s:[run(arm,-40,1)]}]:
      one([{t:'cset',v:0}].concat(go,[{t:'until',q:{k:'cnt',v:5}},end],lit.length?[{t:'light',c:lit[0],p:100,d:2,e:0,m:1}]:[])).concat([{x:10,y:470,h:2,q:{k:'col',c:sp,v:9},s:[{t:'cadd',v:1}]}])}}

  // ---- Program tile on the board (sketch 3): one big key that starts and stops one program ----
  var PGT=[];
  function pgtQ(it){return C.seq.filter(function(x){return x.id===it.q})[0]||null}
  // the first program that has no tile yet (a new one when there is none at all)
  function pgtFree(){if(!C.seq.length) seqAdd();var q=C.seq.filter(function(x){return !C.board.some(function(o){return o.k==='pg'&&o.q===x.id})})[0]||C.seq[0];return q?q.id:''}
  function pgtPick(it){if(!C.seq.length){toast('No programs yet. Make one in Drive tools \u203a Programs.');return}
    var s=document.createElement('select');s.setAttribute('aria-label','Choose program');C.seq.forEach(function(q){var o=document.createElement('option');o.value=q.id;o.textContent=q.name||'(unnamed)';s.appendChild(o)});s.value=it.q;if(s.selectedIndex<0) s.value='';
    s.addEventListener('change',function(){it.q=s.value;save();syncBoard()});pkOpen(s)}
  function pgtBuild(el,it){
    bdHead(el,'Program',it,false);var hs=el.querySelector('.bdw-h > span');if(hs){hs.insertAdjacentHTML('afterbegin',pgeI('puzzle'));hs.title='Program'}
    var b=document.createElement('button');b.type='button';b.className='pgt';b.innerHTML='<span class="pgt-b"><span class="pgt-pa" role="button"></span><span class="pgt-k"></span></span><b class="pgt-n"></b><small class="pgt-s"></small><span class="pgt-p"><i></i></span>';el.appendChild(b);
    b.addEventListener('click',function(e){if(bdEditing) return;e.stopPropagation();noteInput();var q=pgtQ(it);
      if(!q){if(!S.play) pgtPick(it);return}
      // build 357: the left key pauses and goes on; the right one, and the rest of the tile, stops
      if(S.play&&S.play.seq===q.id&&e.target.closest&&e.target.closest('.pgt-pa')){pgPauseTog();feedback('tap');pgtPaint();return}
      if(S.play&&S.play.seq===q.id){stopPlay(true,['you','you tapped Stop']);feedback('ok');pgtPaint();return}
      if(S.estop){toast('Release E-Stop first.');return}
      if(S.play||S.rec){toast('Something else is playing.');return}
      if(!pgHas(q)){toast('This program has no blocks yet. Open it in Drive tools \u203a Programs.');return}
      feedback('tap');runSeq(q.id);pgtPaint()});
    var w={el:el,b:b,it:it,k:''};PGT=PGT.filter(function(x){return x.el.isConnected||x.el===el});PGT.push(w);pgtOne(w);return w}
  function pgtOne(w){var q=pgtQ(w.it),on=!!(q&&S.play&&S.play.seq===q.id),n=on?progNow(false):null,has=q&&pgHas(q),busy=!on&&(S.estop||!!S.play||!!S.rec);
    var s=on?n.t+(n.rep?' \u00b7 '+n.rep[0]+' of '+n.rep[1]:''):!q?'Tap to choose':S.estop?'E-Stop is on':!has?'No blocks yet':'Tap to start',nm=q?q.name||'(unnamed)':'No program',pz=on&&!!S.play.paused,k=[on,pz,s,nm,busy,has].join('|');
    if(k!==w.k){w.k=k;w.el.classList.toggle('pgt-on',on);w.b.classList.toggle('on',on);w.b.classList.toggle('dis',!!(busy||(q&&!has)));
      var ic=$('.pgt-k',w.b);if(ic._on!==on){ic._on=on;ic.innerHTML=pgeI(on?'square':'play')}
      var pa=$('.pgt-pa',w.b),pt=on?(pz?'play':'pause'):'';if(pa._t!==pt){pa._t=pt;pa.innerHTML=pt?pgeI(pt):'';pa.setAttribute('aria-label',pz?'Go on':'Pause')}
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
