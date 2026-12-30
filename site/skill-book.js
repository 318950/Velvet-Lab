'use strict';
const openSkillBook=(()=>{
  const root=document.getElementById('skillBook');
  const {records,upstream}=window.velvetSkills;
  const categories='物理 枪击 火焰 冰冻 电击 疾风 念动 核热 祝福 咒怨 万能 异常 恢复 辅助 被动'.split(' ');
  const rows=[...records].sort((a,b)=>(+a.wikiNumber||999)-(+b.wikiNumber||999)||a.en.localeCompare(b.en));
  const groups={
    全部:r=>true,技能:r=>r.category!=='特性',特性:r=>r.category==='特性'
  };
  const filters={
    全部条目:r=>true,专属标记:r=>r.unique||r.note.includes('专属'),初始自带:r=>r.learners.some(l=>l.kind==='自带'),
    升级习得:r=>r.learners.some(l=>l.kind==='升级'),宝魔蕴藏:r=>r.learners.some(l=>l.kind==='宝魔蕴藏'),
    电刑来源:r=>r.fuse.length,交涉来源:r=>r.talk,来源差异:r=>r.issues.length
  };
  const make=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el};
  const find=s=>root.querySelector(s);
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s·'’-]/g,'');
  let group='全部',selected,search,category,filter,results,detail;
  const index=new Map();
  function buildIndex(){
    const names=new Map(sourceCatalog.map(entry=>{
      const v=entryView(entry);
      return [v.id,[v.name,v.original,v.en,v.ja].join(' ')];
    }));
    for(const r of rows)index.set(r.id,normalize([r.name,r.en,...r.aliases,r.category,r.effect,r.englishEffect,r.unique,r.equipment,
      ...r.learners.map(l=>names.get(l.id)),...r.fuse.map(id=>names.get(id))].join('|')));
  }
  function icon(type){
    const node=make('i');
    node.className='sb-icon';
    node.setAttribute('aria-hidden','true');
    if(type==='特性')node.textContent='✦';
    else window.paintSkillIcon(node,type);
    return node;
  }
  function show(r){
    selected=r?.id;
    for(const b of results.querySelectorAll('[aria-pressed=true]')){b.setAttribute('aria-pressed','false');b.tabIndex=-1}
    detail.replaceChildren();
    detail.scrollTop=0;
    root.classList.toggle('sb-empty',!r);
    const pose=(r?.category || group)==='特性'?'inverted':'upright';
    if(root.dataset.pose && root.dataset.pose!==pose && !labMotion.matches){
      find('.sb-art').animate([{transform:'translateY(-12%) rotate(8deg)',opacity:.1},{transform:'none',opacity:1}],{duration:290,easing:'ease-out'});
    }
    root.dataset.pose=pose;
    const scope=find('.sb-scope');
    scope.replaceChildren(icon(r?.category||'特性'));
    if(!labMotion.matches)scope.animate([{transform:'scale(.7) rotate(-12deg)'},{transform:'scale(1.08)'},{transform:'none'}],{duration:230});
    if(!r){
      detail.append(make('h3','没有找到匹配项'),make('p','试试技能别名、效果或面具名称，也可以重置筛选。'));
      return;
    }
    const active=results.querySelector('[data-id="'+r.id+'"]');
    active.setAttribute('aria-pressed','true');active.tabIndex=0;
    const line=(title,text)=>{
      const p=make('div');p.append(make('b',title+'　'),text);detail.append(p);return p;
    };
    const link=(id,label)=>{
      const a=make('a',label);a.href='archive.html?id='+encodeURIComponent(id);
      a.target='_blank';a.rel='noopener';return a;
    };
    const head=make('div'),identity=make('div'),meta=make('div');
    head.className='sb-name';
    identity.style.setProperty('--chars',Math.max(1,r.name.length));
    identity.append(make('h3',r.name),make('span',r.en));
    meta.append(make('b',r.category),make('strong',r.cost==='Auto'?'自动生效':r.cost||'未给出消耗'));
    head.append(identity,meta);
    detail.append(head,make('p',r.effect));
    if(r.aliases.length)line('别名',r.aliases.join(' / '));
    if(r.issues.length)line('来源差异',r.issues.join('，'));
    if(r.equipment)line('饰品追加技能',r.equipment);
    else if(r.unique)line('专属标记',r.owner?link(r.owner,displayName(r.owner)):r.unique==='Enemies'?'敌方':r.unique);
    if(r.note)line('备注',r.note);
    function sources(title,entries){
      const box=make('section'),heading=make('h4',title);
      heading.append(make('span',entries.length));
      box.append(heading);
      for(const {id,level,kind} of entries){
        const entry=entryView(catalogById.get(id)),a=link(id,'');
        if(entry.picture){
          const img=new Image();img.src=entry.picture;img.alt='';a.append(img);
        }else a.append(emblem(entry.arc));
        a.title=displayName(id)+' · '+entry.arc+' · 查看图鉴';
        const label=make('strong',displayName(id));
        if(label.textContent.length>=7)label.className='sb-long';
        a.append(label,make('span',level?'Lv.'+level:kind));
        box.append(a);
      }
      detail.append(box);
    }
    if(r.learners.length)sources(r.category==='特性'?'关联面具':'习得面具',[...r.learners].sort((a,b)=>a.level-b.level));
    if(r.fuse.length)sources('电刑来源',r.fuse.map(id=>({id,kind:'电刑'})));
    if(r.card&&!r.equipment)line('技能卡与其他来源',window.BuildPlanner?.rewardCards?.get(r.id)||r.card.replaceAll('???','（原库未注明）'));
    if(r.talk)line('交涉',r.talk);
    const more=make('details');more.append(make('summary','原文与来源'));
    if(r.englishEffect)more.append(make('div',r.englishEffect));
    const source=(label,url)=>{
      const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';more.append(a,'　');
    };
    if(r.en){source('Royal 数据库',upstream);source('Apache 2.0','fusion-license.txt')}
    if(r.source)source('BWiki'+(r.wikiNumber?' #'+r.wikiNumber:''),r.source);
    more.append(make('div','中文来源 · '+(r.match==='暂译'?'英文资料翻译':r.match)));
    if(r.verified)more.append(make('div','属性与消耗已按游戏截图核对'));
    detail.append(more);
  }
  function draw(){
    const terms=search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
    const visible=rows.filter(r=>groups[group](r)&&(!category.value||category.value===r.category)
      &&filters[filter.value](r)&&terms.every(t=>index.get(r.id).includes(t)));
    for(const button of root.querySelectorAll('[data-group]'))button.setAttribute('aria-pressed',String(button.dataset.group===group));
    find('output').textContent='检索结果  '+visible.length+' 条';
    for(const b of root.querySelectorAll('.sb-types [data-type]'))b.setAttribute('aria-pressed',String(b.dataset.type===category.value));
    const fragment=document.createDocumentFragment();
    for(const r of visible){
      const button=make('button');button.type='button';button.dataset.id=r.id;button.setAttribute('aria-pressed','false');
      const cost=make('span',r.cost==='Auto'?'自动':r.cost||'—');
      cost.className=r.cost?.includes('HP')?'hp':r.cost?.includes('SP')?'sp':'';
      button.tabIndex=-1;
      button.title=[r.name,r.en,r.category,r.cost==='Auto'?'自动':r.cost].filter(Boolean).join(' · ');
      button.append(icon(r.category),make('span',r.category),make('strong',r.name+(r.issues.length?' ※':'')),make('span',r.en),cost);
      fragment.append(button);
    }
    results.replaceChildren(fragment);results.scrollTop=0;
    show(visible.find(r=>r.id===selected)||visible[0]);
    const active=results.querySelector('[aria-pressed=true]');
    if(active)results.scrollTop=Math.max(0,active.offsetTop-results.clientHeight/2);
  }
  function switchGroup(next){
    group=next;category.replaceChildren(new Option('全部类别',''));
    const items=rows.filter(groups[group]);
    for(const c of [...categories,'特性']){
      const count=items.filter(r=>r.category===c).length;
      if(count)category.add(new Option(c+' · '+count,c));
    }
    root.dataset.group=group;
    category.hidden=category.length<=2;
    const types=find('.sb-types');
    types.hidden=category.hidden;
    types.replaceChildren();
    for(const option of category.options){
      const b=make('button');b.type='button';b.dataset.type=option.value;
      b.title=option.text;b.setAttribute('aria-label',option.value||'全部类别');
      b.append(option.value?icon(option.value):'ALL');
      b.onclick=()=>{category.value=option.value;draw();sfx('hover')};
      types.append(b);
    }
    draw();
  }
  function init(){
    root.innerHTML=`
      <div class="sb-world" aria-hidden="true">
        <div class="sb-band"></div><div class="sb-band"></div>
        <div class="sb-code"></div><div class="sb-code"></div><div class="sb-code"></div>
        <div class="sb-code"></div><div class="sb-code"></div>
      </div>
      <div class="sb-deck">
      <div class="sb-badge" aria-hidden="true"><b>技</b><b>能</b><b>图</b><b>鉴</b><span>SKILL INDEX</span><i></i></div>
      <div class="sb-tabs"></div>
      <div class="sb-tools">
        <label><input type="search" placeholder="搜索技能、效果或面具…" aria-label="搜索技能与特性" autocomplete="off"><kbd>/</kbd></label>
        <select aria-label="技能类别"></select><select aria-label="筛选来源"></select><button type="button">重置</button>
      </div>
      <div class="sb-types" role="group" aria-label="快速选择类别"></div>
      <div class="sb-cols"><output aria-live="polite"></output><span></span><b>消耗</b></div>
      <div class="sb-list" aria-label="技能与特性列表"></div>
      </div>
      <div class="sb-art" aria-hidden="true">
        <svg class="sb-navi" viewBox="0 84 650 485">
          <defs>
            <path id="sb-silhouette" d="M36 324 Q19 237 139 265 Q218 288 255 246 L257 228 Q250 203 270 184 L280 181 L288 158 Q320 108 391 121 Q433 97 353 92 Q408 83 421 119 L399 125 Q488 164 471 270 Q475 370 573 354 Q617 338 650 355 V569 H67 L44 456 L66 452 L90 461 L64 422 L82 424 L113 449 L107 404 L117 404 L131 423 L135 404 L148 403 L154 451 L166 459 L135 482 L128 503 L184 506 Q150 456 218 428 L220 358 L170 368 L137 374 L137 368 L160 361 L169 352 L158 338 L140 343 L139 331 L126 343 L111 347 L126 339 L129 325 L155 313 L178 323 L225 323 L254 348 L301 358 L305 337 L293 303 L255 290 L255 279 Q213 297 150 275 Q58 252 54 308 L45 302 Z"/>
            <clipPath id="sb-cut"><use href="#sb-silhouette"/></clipPath>
          </defs>
          <use href="#sb-silhouette" stroke="#090b0c" stroke-width="16" stroke-linejoin="round"/>
          <use href="#sb-silhouette" stroke="#fffdf3" stroke-width="8" stroke-linejoin="round"/>
          <image href="assets/skills/navigator.jpeg" x="0" y="0" width="650" height="925" clip-path="url(#sb-cut)"/>
        </svg>
        <svg class="sb-royal" viewBox="0 163 655 357">
          <defs>
            <path id="sb-hood" fill-rule="evenodd" clip-rule="evenodd" d="M18 291 Q40 236 196 283 Q99 247 42 320 Q105 205 250 295 Q149 224 65 276 Q147 184 283 284 Q135 150 93 231 Q96 164 259 250 Q231 194 247 177 Q230 216 295 280 L311 292 L304 273 Q312 197 326 194 Q339 189 401 206 L420 201 L431 207 L459 195 Q479 166 504 211 L527 225 Q548 228 550 253 L540 275 L552 288 L576 302 L617 328 Q621 357 550 404 L505 452 L505 506 L472 516 L469 507 L333 510 L343 472 L319 500 L258 519 L156 519 Q211 391 322 422 L331 376 Q239 389 226 355 Q240 380 301 370 Q247 373 214 310 Q39 237 18 291 Z M378 293 L398 262 L390 248 L363 248 Z M504 326 L535 317 L554 339 L530 361 L510 340 Z"/>
            <clipPath id="sb-hood-cut"><use href="#sb-hood"/></clipPath>
          </defs>
          <use href="#sb-hood" fill="none" stroke="#0b0b0b" stroke-width="16" stroke-linejoin="round"/>
          <use href="#sb-hood" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
          <image href="assets/skills/royal.png" x="0" y="0" width="655" height="927" clip-path="url(#sb-hood-cut)"/>
        </svg>
        <div class="sb-scope"></div>
        <svg class="sb-orbit" viewBox="0 0 200 200" fill="none" stroke="currentColor">
          <circle cx="100" cy="100" r="88" stroke-width="8" stroke-dasharray="1 6"/>
          <circle cx="100" cy="100" r="81" stroke-width="2" stroke-dasharray="83 44"/>
          <path stroke-width="4" d="M2 100H22 M178 100H198 M100 2V22 M100 178V198"/>
        </svg>

      </div>
      <article tabindex="0" aria-label="条目详情"></article>
      <button type="button" class="sb-dismiss">← 返回技能列表</button>
      <div class="sb-base">
        <button type="button" class="sb-fx">音效 <b></b></button>
        <button type="button" data-bgm>♫ BGM</button>
        <span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span><span><kbd>/</kbd> 搜索</span><span><kbd>Esc</kbd> 返回</span>
      </div>`;
    // Decorative data streams use the same skill names as the local index.
    const names=rows.filter(r=>r.en).map(r=>r.en.toUpperCase());
    for(const [i,el] of root.querySelectorAll('.sb-code').entries()){
      const lines=Array.from({length:18},(_,j)=>{
        const n=i*33+j;
        return n.toString(16).padStart(4,'0')+'  '+names[n]+' / '+names[n+1]+'  > '+names[n+2];
      });
      el.append(make('span',[...lines,...lines].join('\n')));
    }
    search=find('input');category=find('select');filter=find('select:last-of-type');
    results=find('.sb-list');detail=find('article');
    for(const [key,test] of Object.entries(groups)){
      const b=make('button',key);b.append(make('span',rows.filter(test).length));b.type='button';b.dataset.group=key;
      b.onclick=()=>{filter.selectedIndex=0;switchGroup(key);sfx('hover')};
      find('.sb-tabs').append(b);
    }
    for(const key of Object.keys(filters))filter.add(new Option(key,key));
    search.oninput=category.onchange=filter.onchange=draw;
    find('.sb-tools button').onclick=()=>{search.value='';filter.selectedIndex=0;selected=null;switchGroup('全部')};
    const compact=matchMedia('(max-width:950px)');
    const dismiss=()=>{
      root.classList.remove('sb-reading');
      results.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    };
    find('.sb-dismiss').onclick=dismiss;
    compact.addEventListener('change',()=>root.classList.remove('sb-reading'));
    results.onclick=e=>{
      const b=e.target.closest('[data-id]');
      if(!b)return;
      show(rows.find(r=>r.id===b.dataset.id));
      sfx('hover');
      if(compact.matches){
        root.classList.add('sb-reading');
        detail.focus({preventScroll:true});
      }
    };
    const audio=find('.sb-fx');
    audio.onclick=()=>{
      soundsOn=!soundsOn;
      try{localStorage.setItem('vl.fx',soundsOn?'1':'0')}catch{}
      syncAudio();
      if(soundsOn)sfx('hover');else silenceFX();
    };
    find('[data-bgm]').onclick=window.labMusic.toggle;
    root.onkeydown=e=>{
      if(root.classList.contains('sb-reading')){
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}
        return;
      }
      if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key==='/'&&e.target!==search){e.preventDefault();search.focus();search.select();return}
      if(e.target.closest('select,article'))return;
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const active=results.querySelector('[aria-pressed=true]');
      if(!active)return;
      const b=e.target===search?active:e.key==='ArrowUp'?active.previousElementSibling:active.nextElementSibling;
      if(b){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'});b.click()}
    };
  }
  function syncAudio(){
    find('.sb-fx').setAttribute('aria-pressed',String(soundsOn));
    find('.sb-fx b').textContent=soundsOn?'ON':'OFF';
    window.labMusic.refresh();
  }
  return async function(){
    if(typeof savesReady!=='undefined')await savesReady;
    if(root.hidden)return;
    root.classList.remove('sb-reading');
    if(!search){init();buildIndex();switchGroup(group)}
    else {buildIndex();draw()}
    syncAudio();
    const target=new URLSearchParams(location.search).get('skill');
    const linked=rows.find(r=>r.id===target);
    if(linked){
      search.value=linked.name;selected=linked.id;filter.selectedIndex=0;switchGroup('全部');
      if(matchMedia('(max-width:950px)').matches)root.classList.add('sb-reading');
      const clean=new URL(location.href);
      clean.searchParams.delete('skill');
      history.replaceState(history.state,'',clean);
    }
    // No overlay takes focus while the index enters.
    results.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  };
})();
