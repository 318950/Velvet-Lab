function showCatalog(embedded=false){
  document.getElementById('catalogRoot').innerHTML=`<div id="catalog" tabindex="-1" hidden>
  <div class="wall" aria-hidden="true"></div>
  <aside class="poster">
    <div class="burst" aria-hidden="true"></div>
    <div class="city-print" aria-hidden="true"></div>
    <div class="ink-star" aria-hidden="true"></div>
    <div class="wings" aria-hidden="true"></div>
    <div class="protagonist" aria-hidden="true">
      <div class="identity">
        <img src="assets/joker.webp" alt="">
      </div>
    </div>
    <img class="phantom" src="assets/cover/joker-complete.png" alt="">
    <div class="rake" aria-hidden="true"></div>
    <div class="headline">
      <h1><img class="wordmark" src="assets/catalog/persona.svg" alt="PERSONA"><span>图</span><span>鉴</span></h1>
      <img src="assets/cover/spark.webp" class="sticker" alt="">
    </div>
  </aside>
  <a class="home-link" href="index.html#home" aria-label="返回 Velvet Lab 首页">
    <svg viewBox="0 0 32 24"><path d="M0 13 16 0l-2 7 18-2-2 9-17 2 2 8Z"/></svg> 返回首页
  </a>
  <section class="ledger" aria-label="面具检索">
    <div class="catalog-tools">
      <label class="finder">
        <svg viewBox="0 0 32 32"><circle cx="13" cy="13" r="9" stroke="currentColor" fill="none" stroke-width="4"/><path d="M18 21 22 17 31 27 27 31Z"/></svg>
        <input type="search" id="query" aria-label="搜索面具中文名、英文名或日文名" placeholder="搜索面具名称…" autocomplete="off">
        <kbd>/</kbd>
      </label>
      <button id="pickArc" aria-haspopup="dialog" aria-expanded="false" aria-controls="arcDialog">
        <svg viewBox="0 0 36 34"><path d="M3 8 11 4 8 26ZM13 3 23 2 14 29 10 28ZM25 4 36 9 27 34 15 29Z"/><path fill="var(--tile)" d="m27 11 1 7-5 6-1-7Z"/></svg>
        <span>全部塔罗牌</span><i></i>
      </button>
    </div>
    <div class="meta-line">
      <button id="layoutMode" type="button"></button>
      <output id="resultCount" aria-live="polite"></output>
      <button id="resetList" hidden>清除筛选 ×</button>
    </div>
    <div class="sort-line line-cols" role="group" aria-label="排序">
      <button data-key="level">等级</button><span class="art-title">插画</span><button data-key="name">中文名</button>
      <button data-key="en">英文名</button><button data-key="ja">日文名</button>
      <button data-key="arc">塔罗牌</button>
    </div>
    <div class="listwrap">
      <div id="cutin" aria-hidden="true"></div>
      <div id="entries" role="list" aria-label="人格面具列表"></div>
      <div class="track" aria-hidden="true"><div></div></div>
      <div id="noResults" hidden><i class="surprise" aria-hidden="true"></i><strong>没有匹配的面具</strong><button id="clearQuery">查看全部</button></div>
    </div>
  </section>
  <footer class="guide">
    <button id="effects" aria-pressed="false"><svg viewBox="0 0 32 26"><path d="M1 9H7L16 2V24L7 17H1Z"/><path class="mute" d="M20 7 30 19M30 7 20 19"/><path class="sound" d="M20 7Q26 13 20 19M24 3Q34 13 24 23"/></svg>音效 <b>OFF</b></button>
    <button class="vr-music" data-bgm aria-label="背景音乐">♫ BGM</button>
    <div class="keys"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 查看详情</span><span><kbd>Esc</kbd> 返回</span></div>
  </footer>
  <dialog id="arcDialog" aria-labelledby="arcTitle">
    <div class="arc-caption"><h2 id="arcTitle">塔罗牌筛选</h2><button aria-label="关闭筛选" id="closeArc">×</button></div>
    <div id="arcana" role="group" aria-label="选择塔罗牌"></div>
  </dialog>
</div>
`;
  const $=id=>document.getElementById(id);
  const stage=$('catalog'), query=$('query'), panel=$('arcDialog'), picker=$('pickArc');
  const list=$('entries'), thumb=stage.querySelector('.track div');
  const musicButton=stage.querySelector('[data-bgm]');
  musicButton.onclick=window.labMusic.toggle;
  window.labMusic.refresh();
  const desktop=matchMedia('(min-width:951px)');
  let gallery=false;
  try{gallery=localStorage.getItem('vl.catalogView')==='gallery'}catch{}
  const across=()=>stage.classList.contains('gallery')?Number(getComputedStyle(list).getPropertyValue('--cols'))||1:1;
  function layout(){
    stage.classList.toggle('gallery',gallery);
    $('layoutMode').textContent=gallery?'切换列表':'切换画廊';
    if(current>=0)choose(current,true);
    updateTrack();
  }
  $('layoutMode').onclick=()=>{
    gallery=!gallery;
    try{localStorage.setItem('vl.catalogView',gallery?'gallery':'list')}catch{}
    layout();shuffle();
  };
  desktop.addEventListener('change',layout);
  const sorts=[...stage.querySelectorAll('[data-key]')];
  const collator=new Intl.Collator('zh-CN',{numeric:true});
  const saved=new URLSearchParams(history.state?.filters??location.search);
  let arc=saved.get('arc')||'', desc=saved.get('desc')==='1';
  let order=sorts.some(b=>b.dataset.key===saved.get('order'))?saved.get('order'):'level';
  let entries=sourceCatalog.map(entryView),current=-1,selected=location.hash.slice(1);
  const arcs=[...new Set([...arcOrder,...entries.map(x=>x.arc)])];
  if(!arcs.includes(arc))arc='';
  query.value=saved.get('q')||'';
  if(!embedded){
    stage.hidden=false;
    document.body.classList.add('index-mode');
  }else stage.inert=true;
  const audio=$('effects');
  function soundLabel(){
    audio.setAttribute('aria-pressed',soundsOn);
    audio.querySelector('b').textContent=soundsOn?'ON':'OFF';
  }
  soundLabel();
  audio.onclick=()=>{
    soundsOn=!soundsOn;
    try{localStorage.setItem('vl.fx',soundsOn?'1':'0')}catch{}
    soundLabel();
    if(soundsOn){unlockFX();sfx('hover')}else silenceFX();
  };
  let mark,dart,emptyFilm,openingTimer;
  const cursor=cell('reticle','');
  cursor.setAttribute('aria-hidden','true');
  function lockOn(row){
    mark?.cancel();
    row.firstChild.append(cursor);
    if(!labMotion.matches)mark=film(cursor,'backgroundPosition',4,16,0,15,264);
  }
  function shuffle(){
    if(labMotion.matches||!list.children.length)return;
    dart?.cancel();
    $('cutin').classList.add('playing');
    dart=film($('cutin'),'backgroundPosition',4,16,0,15,268);
    dart.finished.then(()=>{$('cutin').classList.remove('playing');dart.cancel()},()=>{});
    fan(22);
  }
  function fan(delay){
    if(labMotion.matches)return;
    const first=Math.max(0,Math.floor(list.scrollTop/(list.firstChild?.offsetHeight||1)));
    for(const [i,row] of [...list.children].slice(first*across(),first*across()+Math.max(9,across()*2)).entries()){
      row.getAnimations().forEach(a=>a.cancel());
      row.animate([{transform:'translate3d(22%,0,0) skewX(-14deg)',opacity:0},
        {transform:'translate3d(-1%,0,0)',opacity:1,offset:.76},{transform:'none'}],
        {duration:205,delay:delay+i*21,fill:'backwards',easing:'cubic-bezier(.22,.76,.35,1)'});
    }
  }
  function opening(wait=0){
    clearTimeout(openingTimer);
    stage.classList.remove('opening');
    stage.style.setProperty('--wait',wait+'ms');
    if(labMotion.matches)return;
    stage.classList.add('opening');
    fan(wait+45);
    openingTimer=setTimeout(()=>stage.classList.remove('opening'),wait+850);
  }

  function updateTrack(){
    const {clientHeight:h,scrollHeight:s,scrollTop:y}=list;
    thumb.parentNode.hidden=h>=s;
    const portion=Math.max(.07,h/s);
    thumb.style.height=(100*portion)+'%';
    thumb.style.top=(s>h?100*y/(s-h)*(1-portion):0)+'%';
  }
  list.addEventListener('scroll',updateTrack,{passive:true});
  new ResizeObserver(updateTrack).observe(list);
  const track=thumb.parentNode;
  function drag(e){
    const r=track.getBoundingClientRect();
    list.scrollTop=(e.clientY-r.top-thumb.offsetHeight/2)/(r.height-thumb.offsetHeight)*(list.scrollHeight-list.clientHeight);
  }
  track.onpointerdown=e=>{track.setPointerCapture(e.pointerId);drag(e)};
  track.onpointermove=e=>{if(track.hasPointerCapture(e.pointerId))drag(e)};
  function cell(cls,val){
    const el=document.createElement('span');
    el.className=cls;el.textContent=val;return el;
  };
  function choose(index,reveal=false){
    if(!list.children.length)return;
    const next=Math.max(0,Math.min(list.children.length-1,index));
    const row=list.children[next];
    if(current!==next){
      const moved=current!==-1;
      list.children[current]?.classList.remove('active');
      if(current!==-1)list.children[current].firstChild.tabIndex=-1;
      current=next;
      row.classList.add('active');
      row.firstChild.tabIndex=0;
      lockOn(row);
      if(moved)sfx('hover');
    }
    selected=row.id;
    if(reveal){
      const itemHeight=row.offsetHeight;
      const top=row.offsetTop;
      if(top<list.scrollTop)list.scrollTop=top;
      else if(top+itemHeight>list.scrollTop+list.clientHeight)list.scrollTop=top+itemHeight-list.clientHeight;
    }
  }
  function draw(keep=false){
    const term=query.value.trim().toLowerCase();
    const results=entries.filter(x=>(!arc||x.arc===arc)&&matches(x,term));
    results.sort((a,b)=>(desc?-1:1)*collator.compare(a[order],b[order]));
    const state=new URLSearchParams();
    if(arc)state.set('arc',arc);
    if(query.value)state.set('q',query.value);
    if(order!=='level')state.set('order',order);
    if(desc)state.set('desc','1');
    if(!stage.hidden)history.replaceState({...history.state,filters:state.toString()},'');
    picker.querySelector('span').textContent=arc||'全部塔罗牌';
    picker.classList.toggle('filtered',!!arc);
    for(const button of $('arcana').children)button.setAttribute('aria-pressed',String(button.dataset.arc===arc));
    for(const button of sorts){
      const active=button.dataset.key===order;
      button.dataset.dir=active?(desc?'desc':'asc'):'';
      button.setAttribute('aria-label',button.textContent+(active?(desc?'降序，切换升序':'升序，切换降序'):'排序'));
    }
    $('resultCount').replaceChildren('收录 ',cell('total',results.length),...(arc||term?[' / '+entries.length]:[]),' 体');
    $('resetList').hidden=!arc&&!term;
    const frag=document.createDocumentFragment();
    for(const x of results){
      const row=document.createElement('div');
      row.id=x.id;row.setAttribute('role','listitem');
      const link=document.createElement('a');
      link.className='line-cols';link.tabIndex=-1;
      state.set('id',x.id);
      link.href='archive.html?'+state;
      const art=cell('portrait','');
      art.setAttribute('aria-hidden','true');
      if(x.picture){
        const img=new Image();img.alt='';img.loading='lazy';img.decoding='async';img.src=x.picture;
        img.onerror=()=>img.remove();
        art.append(img);
      }
      const level=cell('level',String(x.level).padStart(2,'0'));
      level.prepend(cell('lv','Lv.'));
      link.append(level,art);
      for(const k of ['name','en','ja','arc']){
        const field=cell(k,x[k]); field.title=x[k];
        if(k==='arc'){
          const card=cell('mini','');
          card.append(emblem(x.arc));
          field.prepend(card);
        }
        if(k==='name'&&x.name.length>5)field.classList.add('long');
        link.append(field);
      }
      link.append(cell('go',''));
      row.append(link);frag.append(row);
    }
    current=-1;
    list.replaceChildren(frag);
    $('noResults').hidden=results.length>0;
    list.scrollTop=0;
    if(!results.length&&!labMotion.matches&&(!emptyFilm||emptyFilm.playState!=='running')){
      emptyFilm?.cancel();
      emptyFilm=film(stage.querySelector('.surprise'),'backgroundPosition',4,16,0,15,360);
    }
    const previous=keep?results.findIndex(x=>x.id===selected):-1;
    if(results.length)choose(Math.max(previous,0),previous>0);
    updateTrack();
  }
  function applyArc(value){
    arc=value;
    panel.close();draw();shuffle();
  }
  for(const key of ['',...arcs]){
    const btn=document.createElement('button');
    btn.dataset.arc=key;
    btn.style.setProperty('--deal',Math.floor($('arcana').childElementCount/5)+$('arcana').childElementCount%5);
    btn.append(emblem(key),cell('',key||'全部'),cell('amount',key?entries.filter(x=>x.arc===key).length:entries.length));
    btn.onclick=()=>applyArc(key);
    $('arcana').append(btn);
  }
  picker.onclick=()=>{
    panel.showModal();picker.setAttribute('aria-expanded','true');
    panel.querySelector('[aria-pressed=true]').focus();
  };
  panel.onclose=()=>picker.setAttribute('aria-expanded','false');
  $('closeArc').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target===panel)panel.close()};
  panel.onkeydown=e=>{
    if(!e.target.closest('#arcana')||!e.key.startsWith('Arrow'))return;
    const step=getComputedStyle($('arcana')).gridTemplateColumns.split(' ').length;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-step,ArrowDown:step}[e.key];
    const buttons=[...$('arcana').children];
    e.preventDefault();
    buttons[buttons.indexOf(e.target)+delta]?.focus();
  };
  query.oninput=()=>draw();
  $('resetList').onclick=$('clearQuery').onclick=()=>{query.value='';arc='';draw();shuffle()};
  for(const b of sorts)b.onclick=()=>{desc=order===b.dataset.key?!desc:false;order=b.dataset.key;draw();shuffle()};
  function fromTarget(target){
    const row=target.closest('[role=listitem]');
    if(row&&list.contains(row))choose(Array.prototype.indexOf.call(list.children,row));
  }
  list.onpointermove=e=>{if(e.pointerType==='mouse'&&(e.movementX||e.movementY))fromTarget(e.target)};
  list.onfocusin=e=>fromTarget(e.target);

  window.addEventListener('keydown',e=>{
    if(stage.hidden||stage.inert||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||panel.open)return;
    if(e.key==='Escape'){
      e.preventDefault();
      if(query.value||arc){$('resetList').click();return}
      if(document.activeElement===query){query.blur();return}
      stage.querySelector('.home-link').click();
    }
    if(e.key==='/'&&e.target!==query){e.preventDefault();query.focus();query.select();return}
    if(current<0)return;
    if(across()>1 && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){
      if(e.target===query && ['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      choose(current+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-across(),ArrowDown:across()})[e.key],true);
      list.children[current].firstChild.focus({preventScroll:true});
      return;
    }
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();
      const height=list.children[0].offsetHeight;
      const first=Math.round(list.scrollTop/height),last=first+Math.floor(list.clientHeight/height)-1;
      const target=current<first||current>last?(e.key==='ArrowUp'?last:first):current+(e.key==='ArrowUp'?-1:1);
      choose(target,true);
      list.children[current].firstChild.focus({preventScroll:true});
    }
    if(e.key==='Enter'&&(e.target===document.body||e.target===stage||e.target===query)){
      e.preventDefault();list.children[current].firstChild.click();
    }
  });
  layout();
  draw(true);
  if(!embedded)opening();
  const hero=stage.querySelector('.protagonist');
  const poster=hero.parentElement;
  hero.onpointermove=e=>{
    if(e.pointerType==='mouse'&&(e.movementX||e.movementY))poster.classList.add('masked');
  };
  hero.onpointerdown=()=>poster.classList.add('masked');
  hero.onpointerleave=hero.onpointercancel=()=>poster.classList.remove('masked');
  stage.onpointermove=e=>{
    if(labMotion.matches||e.pointerType!=='mouse')return;
    poster.style.setProperty('--mx',((e.clientX/innerWidth-.5)*14)+'px');
    poster.style.setProperty('--my',((e.clientY/innerHeight-.5)*10)+'px');
  };
  return {stage,opening,updateTrack,soundLabel};
}
