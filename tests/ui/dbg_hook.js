(function(){
  var _ss=Storage.prototype.setItem,_sg=Storage.prototype.getItem;
  Storage.prototype.setItem=function(k,v){
    try{if(this===localStorage&&k==='mk6v2'){
      var st=(new Error()).stack.split('\n').slice(2,8).map(function(x){return x.trim().replace(/\(?file:[^)]*\/assets\//,'')}).join(' / ');
      var mu='';try{mu=JSON.stringify(JSON.parse(v).profiles[0].cfg.board.filter(function(o){return o.k==='mu'}))}catch(e){mu='?'}
      _ss.call(sessionStorage,'dbgw',(_sg.call(sessionStorage,'dbgw')||'')+'\n'+Math.round(performance.now())+' '+mu+' '+st)}}catch(e){}
    return _ss.call(this,k,v)};
})();
