(function(){
  var DATA=null, IDX=null;
  var FIELDS={guest:6,title:4,org:4,topic:3,keywords:3,summary:2,transcript:1};
  var STOP=new Set(['the','a','an','and','or','of','to','in','on','for','with','is','at','by','from','talks','list','podcast','adam','about']);
  function norm(s){return (s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();}
  function toks(s){return norm(s).split(' ').filter(function(t){return t && !STOP.has(t);});}
  function build(data){
    IDX={docs:[],df:{},N:data.length};
    data.forEach(function(d,i){
      var tf={};
      Object.keys(FIELDS).forEach(function(f){
        var ts=toks(Array.isArray(d[f])?d[f].join(' '):d[f]);
        ts.forEach(function(t){ if(!tf[t]) tf[t]={}; tf[t][f]=(tf[t][f]||0)+1; });
      });
      Object.keys(tf).forEach(function(t){IDX.df[t]=(IDX.df[t]||0)+1;});
      IDX.docs.push({tf:tf,guestNorm:norm(d.guest),all:norm([d.title,d.guest,d.org,d.topic,(d.keywords||[]).join(' ')].join(' '))});
    });
  }
  function score(q){
    var qt=toks(q), qn=norm(q), res=[];
    if(!qt.length) return res;
    IDX.docs.forEach(function(doc,i){
      var s=0, matched=0, metaMatched=0;
      qt.forEach(function(t){
        var e=doc.tf[t], best=0;
        var meta=false;
        if(!e){ // prefix match for partial typing (e.g. "retire" -> "retirement")
          if(t.length>=4){ Object.keys(doc.tf).forEach(function(k){ if(k!==t && k.indexOf(t)===0 && k.length-t.length<=4){ Object.keys(doc.tf[k]).forEach(function(f){ var w=f==='transcript'?0.5:FIELDS[f]; best=Math.max(best,w*0.7*(1+Math.log(doc.tf[k][f]))); if(f!=='transcript') meta=true; }); } }); }
        } else {
          Object.keys(e).forEach(function(f){ var w=f==='transcript'?0.5:FIELDS[f]; best=Math.max(best, w*(1+Math.log(e[f]))); if(f!=='transcript') meta=true; });
        }
        if(best>0){ matched++; if(meta) metaMatched++; var idf=Math.log(1+(IDX.N-(IDX.df[t]||0)+0.5)/((IDX.df[t]||0)+0.5)); s+=best*(idf>0?idf:0.1); }
      });
      if(matched===0) return;
      s*= matched/qt.length;            // prefer docs matching all query terms
      if(matched===qt.length) s*=1.5;
      if(qn && doc.guestNorm.indexOf(qn)>=0) s*=2.5;  // exact guest-name phrase
      else if(qn && doc.all.indexOf(qn)>=0) s*=1.4;
      res.push({i:i,s:s,matched:matched,all:matched===qt.length,metaAll:metaMatched===qt.length});
    });
    res.sort(function(a,b){return b.s-a.s;});
    return res;
  }
  function esc(s){return (s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function card(d){
    return '<article class="ep"><h3><a href="'+d.url+'">'+esc(d.title)+'</a></h3><div class="meta">'+esc(d.date)+' &middot; Guest: '+esc(d.guest)+(d.org?' &middot; '+esc(d.org):'')+' &middot; '+esc(d.duration)+'</div><p>'+esc(d.summary)+'</p><div><span class="tag red">'+esc(d.category)+'</span> '+(d.keywords||[]).slice(0,6).map(function(k){return '<a class="tag" href="/?q='+encodeURIComponent(k)+'">'+esc(k)+'</a>';}).join('')+'</div></article>';
  }
  function render(){
    var q=document.getElementById('q').value, cat=document.getElementById('cat').value, yr=document.getElementById('yr').value;
    var list=document.getElementById('list'), goto=document.getElementById('goto'), count=document.getElementById('count');
    var items;
    if(q.trim()){ items=score(q).map(function(r){var d=Object.assign({},DATA[r.i]); d._r=r; return d;}); }
    else {
      items=DATA.map(function(d,i){return {d:d,i:i};}).sort(function(a,b){
        var c=b.d.date.localeCompare(a.d.date);
        return c || (b.i-a.i);
      }).map(function(x){return x.d;});
    }
    items=items.filter(function(d){return (!cat||d.category===cat)&&(!yr||d.date.indexOf(yr)===0);});
    goto.innerHTML='';
    if(q.trim() && items.length){
      var top=items[0], r=top._r, second=items[1]?items[1]._r.s:0;
      if(r.all && r.metaAll && r.s>=second*1.35){
        goto.innerHTML='<div class="goto"><div class="label">Best match</div><h3>'+esc(top.guest)+': '+esc(top.title)+'</h3><p>'+esc(top.summary)+'</p><a class="btn" href="'+top.url+'">Go to this episode &rarr;</a></div>';
      }
    }
    count.textContent=items.length+(items.length===1?' episode':' episodes')+(q.trim()?' for "'+q+'" (ranked by relevance)':'');
    list.innerHTML=items.map(card).join('')||'<p>No episodes match. Try a guest name or topic.</p>';
    var u=new URL(location.href); if(q.trim()) u.searchParams.set('q',q); else u.searchParams.delete('q'); history.replaceState(null,'',u);
  }
  fetch('/episodes.json').then(function(r){return r.json();}).then(function(data){
    DATA=data; build(DATA);
    var cats=[...new Set(DATA.map(function(d){return d.category;}))].sort(), yrs=[...new Set(DATA.map(function(d){return d.date.slice(0,4);}))].sort();
    document.getElementById('cat').innerHTML='<option value="">All categories</option>'+cats.map(function(c){return '<option>'+esc(c)+'</option>';}).join('');
    document.getElementById('yr').innerHTML='<option value="">All years</option>'+yrs.map(function(c){return '<option>'+c+'</option>';}).join('');
    var p=new URLSearchParams(location.search); if(p.get('q')) document.getElementById('q').value=p.get('q');
    ['q','cat','yr'].forEach(function(id){document.getElementById(id).addEventListener('input',render);});
    document.getElementById('searchform').addEventListener('submit',function(e){e.preventDefault();render();});
    render();
  });
})();
