'use strict';
(()=>{
const $=id=>document.getElementById(id);
const root=document.createElement('div');
root.id='detail';root.hidden=true;root.tabIndex=-1;
document.body.append(root);
const glyphs={
 back:'M22 10H9l5-6H9L1 12l8 8h5l-5-6h13Z',
 find:'M10 2a8 8 0 1 0 4.5 14.6L20 23l3-3-6.4-5.5A8 8 0 0 0 10 2m0 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10',
 edit:'M2 17 16 3l5 5L7 22H2Zm16-16 5 5-1 1-5-5Z',
 upload:'M1 3h22v18H1Zm3 3v11l5-6 4 4 3-4 4 5V6ZM6 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 download:'M10 2h4v9h5l-7 7-7-7h5ZM2 17h3v3h14v-3h3v6H2Z',
 music:'M8 3 22 1v15a4.5 3.5 0 1 1-3-3.3v-7L11 7v12a4.5 3.5 0 1 1-3-3.4Z',
 star:'M12 0 15 8 24 8 17 14 20 23 12 18 4 23 7 14 0 8 9 8Z',
 cards:'M2 4 8 2l3 18-6 2ZM10 3h6l-3 17Zm8 0 6 3-8 16-2-2Z',
 eye:'M0 12Q12-4 24 12Q12 28 0 12M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+glyphs[k]+'"/></svg>';
// Source rectangles in the supplied skill screenshots, in pixels.
const skillWindows={
 辅助:['skills',912,318,[468,67,90,32]],
 被动:['skills',912,318,[465,121,91,32]],
 恢复:['skills',912,318,[13,121,94,32]],
 异常:['ailment',1924,1127,[80,717,96,31]],
 万能:['almighty',1924,1127,[80,771,96,31]]
};
// Source-pixel windows on the supplied 邪恶霜精 screenshot (1404 × 646).
const iconWindows={
 物理:[225,339,82,57],枪击:[318,333,89,58],火炎:[463,307,86,76],冰冻:[558,277,84,66],
 电击:[650,277,80,57],疾风:[742,255,82,48],念动:[832,225,82,58],核热:[927,205,81,62],
 祝福:[1026,216,82,51],咒怨:[1130,184,74,62]
};
function sprite(file,w,h,[x,y,sw,sh],cls){
 return '<span aria-hidden="true" class="'+cls+'" style="background-image:url(assets/velvet/'+file+');background-size:'+100*w/sw+'% '+100*h/sh+'%;background-position:'+100*x/(w-sw)+'% '+100*y/(h-sh)+'%"></span>';
}
function badge(k){
 const area=iconWindows[k==='火焰'?'火炎':k];
 if(area)return sprite('affinity-sheet.png',1404,646,area,'element game-icon');
 const crop=skillWindows[k];
 if(!crop)return '<span class="element" aria-hidden="true"></span>';
 const [sheet,w,h,rect]=crop;
 return sprite(sheet+'-sheet.png',w,h,rect,'element game-icon skill-'+sheet);
}
const tabNames=['能力一览','技能继承','道具化','档案'];
root.innerHTML=`
<div class="vr-room"><div class="vr-floor"></div><div class="vr-dust"></div></div>
<video id="lavenza" muted playsinline loop preload="none" poster="assets/velvet/first.jpg" src="assets/velvet/room.mp4"></video>
<div class="vr-ink"></div>
<svg class="vr-ribbons" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
<defs>
 <linearGradient id="midnight" x2=".85" y2="1"><stop stop-color="#090d24"/><stop offset=".6" stop-color="#0d1540"/><stop offset="1" stop-color="#172779" stop-opacity=".63"/></linearGradient>
 <linearGradient id="filament"><stop stop-color="#aceaff"/><stop offset=".52" stop-color="#aceaff"/><stop offset="1" stop-color="#e9cbff" stop-opacity=".1"/></linearGradient>
 <path id="vrStar" d="M0-17Q0-1 16 0Q0 1 0 17Q0 1-16 0Q0-1 0-17" fill="#aceaff"/>
</defs>
<path d="M0 0H785Q516 256 825 511Q630 567 475 900H0Z" fill="url(#midnight)"/>
<path d="M0 0H694Q521 257 800 485C440 626 770 799 0 881Z" fill="#020922" opacity=".42"/>
<g fill="none" stroke="url(#filament)">
<path d="M0 52Q806 10 621 250M15 55Q840 4 612 256"/>
<path d="M0 55Q808 8 614 250" stroke-width="13" stroke-dasharray="1 8"/>
<path d="M307 29H804M479 896C701 559 679 779 1313 414M540 898C712 575 750 759 1303 414"/>
<path d="M1585 635Q1127 756 1317 920M1599 644Q1140 765 1329 920" stroke-width="2"/>
</g>
<use href="#vrStar" x="578" y="29"/><use href="#vrStar" x="640" y="154"/>
<use href="#vrStar" x="732" y="707"/><use href="#vrStar" x="1445" y="160"/>
</svg>
<div class="vr-chains" aria-hidden="true"></div>
<div class="vr-top">
 <div class="vr-brand"><svg viewBox="0 0 74 34" aria-hidden="true"><path fill="currentColor" d="M1 33Q32 8 65 1L48 12 73 7 46 18 53 18Q23 20 1 33M4 33 31 22 25 26Z"/></svg>Velvet Lab</div>
 <a id="backToList">${icon('back')} 返回图鉴</a>
 <div class="vr-actions">
 <button id="findMask" title="查找面具 (/)">${icon('find')}<span>查找面具</span></button>
 <button id="detailFx">音效 <small></small></button><span id="musicHere"></span></div>
</div>
<div class="vr-art">
 <button id="examine" aria-label="放大立绘"><img id="art" alt="面具立绘" hidden></button>
</div>
<div class="vr-name">
 <div class="vr-id"><h1 id="title"></h1><div><strong id="roman"></strong><span id="kana"></span></div></div>
 <div class="vr-rank"><b id="levelLabel"></b><div id="arcSeal"></div></div><button id="arcPrint" type="button"></button>
</div>
<div id="affinities" aria-label="属性相性"></div>
<div id="statBlock"><h2>初始五维 <i>STATS</i></h2><div id="statBars"></div></div>
<div id="readout"></div>
<div class="vr-bottom"><div id="pageTabs"></div>
 <div class="vr-step"><button id="prevMask" aria-label="上一个面具">‹</button><span id="position"></span><button id="nextMask" aria-label="下一个面具">›</button></div></div>
<div class="vr-layer" id="searchLayer" hidden>
 
 <button class="vr-close" aria-label="关闭搜索">×</button>
 <div id="lookup"><h2>调阅全书 <i>COMPENDIUM</i></h2><input id="personaSearch" type="search" autocomplete="off" placeholder="输入中文、英文或日文名…" aria-label="查找面具"><div id="bookList"></div></div>
</div>
<div class="vr-layer" id="zoomLayer" hidden><button class="vr-close" aria-label="关闭大图">×</button><img alt="立绘大图"><div id="cardCloseup" hidden></div></div>
<div id="status" role="status"></div>
`;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let record,tables,tab=0,sequence=0,series=[],timer,layer,previousFocus,portrait,saveTitle;
function notify(message){
 clearTimeout(timer);$('status').textContent=message;
 timer=setTimeout(()=>$('status').textContent='',3500);
}
function syncWallpaper(){
 const video=$('lavenza');
 video.hidden=root.hidden;
 if(!video.hidden&&!reduce.matches&&!document.hidden)video.play().catch(()=>{});
 else video.pause();
}
document.addEventListener('visibilitychange',syncWallpaper);
reduce.addEventListener('change',syncWallpaper);
function picture(url){
 portrait=url;
 syncWallpaper();
 $('examine').hidden=!url;
 if(!url){$('art').removeAttribute('src');return}
 $('art').src=url;
}
function showLayer(id){
 const next=$(id);
 previousFocus=document.activeElement;
 layer=next;next.hidden=false;
 for(const child of root.children)child.inert=child!==next&&child.id!=='status';
 if(id==='searchLayer'){
  $('personaSearch').value='';findResults();$('personaSearch').focus();
  syncWallpaper();
 } else next.querySelector('button').focus();
}
function closeLayer(){
 if(!layer)return;
 layer.hidden=true;layer=null;syncWallpaper();
 for(const child of root.children)child.inert=false;
 previousFocus?.focus({preventScroll:true});
}
$('arcPrint').onclick=()=>{
 $('zoomLayer').querySelector('img').hidden=true;
 $('cardCloseup').hidden=false;
 $('cardCloseup').replaceChildren($('arcPrint').firstElementChild.cloneNode(true),el('b','',$('arcPrint').title));
 showLayer('zoomLayer');
};
$('examine').onclick=()=>{$('cardCloseup').hidden=true;$('zoomLayer').querySelector('img').hidden=false;$('zoomLayer').querySelector('img').src=portrait;showLayer('zoomLayer')};
$('zoomLayer').onclick=closeLayer;
$('findMask').onclick=()=>showLayer('searchLayer');
$('searchLayer').querySelector('button').onclick=closeLayer;
$('personaSearch').oninput=findResults;
function findResults(){
 const term=$('personaSearch').value.toLowerCase().trim();
 const list=$('bookList');const fragment=document.createDocumentFragment();
 for(const item of sourceCatalog.map(entryView).filter(x=>matches(x,term))){
  const button=el('button','book-row');button.append(emblem(item.arc),el('b','',item.name),el('span','',item.arc),el('i','','Lv. '+item.level));
  if(item.id===record.id)button.setAttribute('aria-current','true');
  button.onclick=()=>{closeLayer();if(record.id!==item.id)selectRecord(item.id)};
  fragment.append(button);
 }
 if(!fragment.childElementCount)fragment.append(el('p','','没有匹配的面具'));
 list.replaceChildren(fragment);list.scrollTop=0;
}
function data(name){return tables.find(t=>t.title===name)?.rows||[]}
// Hand-cut display glyphs. The text stays selectable and can be renamed.
const lettering={
 皮:'M14 19 31 23 29 49Q26 84 -4 101Q15 78 14 19M19 23 76 22 83 15 98 26 75 40 78 27 20 27ZM44 3 64 1 59 9 57 46 44 47ZM21 45 70 44 77 38 91 47 81 51Q59 87 9 99Q56 75 65 49H26ZM32 48Q53 79 99 83L85 97Q42 85 29 49Z',
 克:'M3 19 77 18 86 9 98 22 6 23ZM40 2 60 1 56 9 55 38 41 38ZM17 31 32 36 31 63 17 66ZM25 36 69 35 76 29 88 38 83 42 82 61 68 65 69 39 26 40ZM22 56 74 55 74 59 22 60ZM30 58 46 58Q42 92 0 100Q29 85 30 58ZM53 59 68 58 67 82Q67 87 81 85L91 65 92 84Q106 97 70 96Q53 96 53 87Z',
 希:'M17 8Q62 10 84 24L72 33Q54 19 17 8ZM66 0 82 9Q56 25 8 30Q47 19 66 0ZM3 36 81 35 89 27 99 39 6 40ZM36 23 51 28Q37 57-3 74Q23 50 36 23ZM25 54 38 56 37 83 23 88ZM32 56 76 55 83 49 94 58 89 63 88 77Q87 85 74 86L65 75 74 76 75 59 31 60ZM47 44 64 43 60 50 59 94 46 102Z',
 亚:'M3 11 78 10 86 2 99 15 7 16ZM29 14 43 13 43 87 28 88ZM54 12 69 12 68 86 54 89ZM3 32Q19 34 27 57L13 66Q12 45 3 32ZM81 29 98 37 68 68ZM0 88 78 86 87 76 101 91 4 93Z',
 森:'M10 15 73 15 82 7 94 19 12 19ZM44 2 60 1 56 8 56 43 44 47ZM32 18 48 18Q31 39 0 47Q24 32 32 18ZM55 18Q73 31 101 33L87 45Q66 37 55 18ZM1 58 36 57 42 50 49 61 5 62ZM21 44 35 43 33 97 21 100ZM13 60 26 61Q16 84-5 94ZM32 63 49 73 42 83ZM50 57 84 56 90 49 100 60 51 61ZM64 43 78 42 76 96 64 101ZM59 61 71 60Q62 84 36 94ZM76 59Q84 76 103 82L92 94Q80 80 76 59Z'
};
function nameGlyph(letter){
 const node=el('span','',letter),path=lettering[letter];
 if(path){
  node.className='letter';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -2 108 106"><path fill="white" d="'+path+'"/></svg>';
  node.style.setProperty('--glyph','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
 }
 return node;
}
// The sheet follows Marseille numbering (VIII Justice, XI Strength). The last three cards are backs.
const tarotNames='愚者 魔术师 女教皇 女皇 皇帝 教皇 恋人 战车 正义 隐士 命运 力量 倒悬者 死神 节制 恶魔 塔 星星 月亮 太阳 审判 世界'.split(' ');
const tarotFrames=[
 [85,74,127,248],[275,62,133,260],[466,61,129,260],[652,60,135,262],[846,61,129,262],
 [85,326,127,261],[274,326,133,262],[467,326,129,262],[654,325,130,264],[848,327,129,263],
 [84,595,128,267],[271,595,131,267],[467,595,131,267],[653,598,132,255],[846,597,142,270],
 [80,870,133,272],[268,868,135,278],[469,869,133,276],[652,869,141,282],[848,870,136,278],
 [76,1149,140,271],[268,1147,134,274],[470,1160,138,251]
];
function paintCard(arc){
 const n=tarotNames.indexOf(arc);
 const special=arc==='信念'?'faith':arc==='顾问官'?'councillor':null;
 const idx=special||(n===-1?22:n);
 const button=$('arcPrint');
 button.title=arc+(idx===22?' · 牌背':'');
 button.setAttribute('aria-label','放大塔罗牌 '+button.title);
 button.innerHTML=special?'<span class="tarot-face rectified" aria-hidden="true"></span>':sprite('arcana-sheet.jpg',1080,1670,tarotFrames[idx],'tarot-face');
 button.firstChild.dataset.card=idx;
}
function paint(records){
 tables=records;
 const info=Object.fromEntries(records[0].rows);
 const arc=info['阿尔卡那']||'';
 $('arcSeal').textContent=arc;paintCard(arc);

 $('levelLabel').replaceChildren(el('i','','Lv.'),String(info['初始等级']||'—').padStart(2,'0'));
 const title=$('title'),name=title.textContent;
 const letters=Array.from(name);
 title.style.setProperty('--letters',Math.max(3.3,letters.length));
 title.setAttribute('aria-label',name);
 title.replaceChildren(...letters.map(nameGlyph));
 $('roman').textContent=info['英文名'];$('roman').toggleAttribute('data-wide',String(info['英文名']).length>14);$('kana').textContent=info['日文名'];
 $('affinities').replaceChildren();
 const words={'弱点':'弱','普通':'–','无效':'无','吸收':'吸','反射':'反','耐性':'耐'};
 const affinity=records[2];
 affinity.headers.forEach((name,i)=>{
  const v=affinity.rows[0]?.[i]||'';
  const item=el('div','vr-type');item.setAttribute('aria-label',name+' · '+v);item.dataset.value=v;
  item.innerHTML=badge(name);item.append(el('span','',name),el('b','',words[v]||v||'—'));

  $('affinities').append(item);
 });
 $('statBars').replaceChildren();
 records[1].headers.forEach((name,i)=>{
  const val=records[1].rows[0]?.[i]||'—';
  const line=el('div');line.append(el('b','',name),el('strong','',val),el('span'));
  line.style.setProperty('--value',Math.min(100,Math.max(0,(Number(val)||0)*100/99))+'%');
  $('statBars').append(line);
 });
 $('pageTabs').replaceChildren();
 [...tabNames,...tables.slice(7).map(t=>t.title)].forEach((label,i)=>{
  const b=el('button','',label);b.onclick=()=>renderTab(i);$('pageTabs').append(b);
 });
 renderTab(tab<$('pageTabs').childElementCount?tab:0);
}
function renderTab(i){
 tab=i;
 Array.from($('pageTabs').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 const box=$('readout'),content=el('div','vr-content');
 box.scrollTop=0;
 box.replaceChildren(content);
 if(i===0){
  const [trait,explain,limit]=data('初始特性')[0]||[];
  const bar=el('div','vr-trait');const cap=el('b','','特性');
  cap.insertAdjacentHTML('afterbegin',icon('star'));
  bar.append(cap,el('strong','',trait||'—'),el('span','',[explain,limit].filter(Boolean).join(' · ')));
  const skills=el('div','vr-skills'),help=el('div','vr-help');
  const head=el('h2','vr-skill-title','技能一览');head.append(el('i','','SKILL LIST'));
  content.append(bar,head,skills,help);
  const all=data('习得技能');
  const follow=()=>{
   const item=skills.querySelector('[aria-pressed=true]');
   if(!item)return;
   const top=item.offsetTop-skills.scrollTop+(item.offsetHeight-help.offsetHeight)/2;
   help.style.top=(skills.offsetTop+Math.max(0,Math.min(top,skills.clientHeight-help.offsetHeight)))+'px';
  };
  skills.onscroll=follow;
  skills.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling;
    next?.focus();
  };
  for(const [lvl,name,kind,cost,effect,note] of all){
   const b=el('button','vr-skill');b.innerHTML=badge(kind);
   b.append(el('strong','',name),el('i','',Number(lvl)?'Lv.'+lvl:lvl));
   b.setAttribute('aria-label',[name,lvl,kind,cost,effect,note].filter(Boolean).join(' '));
   function pick(event){
    if(b.getAttribute('aria-pressed')==='true')return;
    if(event.isTrusted)sfx('hover');
    for(const c of skills.children)c.setAttribute('aria-pressed',String(c===b));
    const label=el('b','',name);
    label.insertAdjacentHTML('afterbegin',badge(kind));
    const meta=el('div','help-header');
    meta.append(label);
    if(cost&&cost!=='—'&&cost!=='-')meta.append(el('strong','',cost));
    const description=el('p','',[effect,note].filter(Boolean).join(' · '));
    description.prepend(el('small','',kind));
    help.replaceChildren(meta,description);
    // On narrow screens the explanation occupies the row below the selected pair.
    help.style.gridRow=4+Math.floor(Array.from(skills.children).indexOf(b)/2);
    help.scrollTop=0;follow();
    if(event.isTrusted && matchMedia('(max-width:950px)').matches){
      help.scrollIntoView({block:'nearest'});
    }
   }
   b.onpointerenter=e=>{if(e.pointerType==='mouse' && !matchMedia('(max-width:950px)').matches)pick(e)};b.onfocus=b.onclick=pick;
   skills.append(b);
  }
  if(all.length){skills.firstChild.click();requestAnimationFrame(follow);}
  else help.textContent='—';
  return;
 }
 const table=tables[i===1?3:i===2?6:i===3?0:i+3];
 const head=el('h2','',table.title);head.append(el('i','',(['','INHERIT','ITEMIZE','PROFILE'][i]||'SPECIAL')));
 content.append(head);
 if(i===1){
  const inheritance=new Map(tables[0].rows).get('继承类型');
  head.append(el('span','',inheritance?'继承类型 · '+inheritance:'继承类型'));
  const group=el('div','inherit');
  table.rows.forEach(([kind,yes])=>{
    const item=el('div');item.innerHTML=badge(kind);
    const allow=yes==='√',known=allow||yes==='×';
    const state=el('b',known?(allow?'positive':'negative'):'',known?(allow?'可继承':'不可继承'):(yes||'—'));
    if(known){
     const path=allow?'M3 12.5 9 18 21 5':'M5 5 19 19 M19 5 5 19';
     state.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    }
    item.append(el('span','',kind),state);group.append(item);
  });
  content.append(group);
 }else{
  const rows=i===2?table.rows.flatMap(row=>row.map((v,j)=>[table.headers[j],v])):table.rows;
  const group=el('div','vr-records');
  if(i>3)group.append(el('b','',table.headers.join('　/　')));
  rows.forEach((row,n)=>{
    const line=el('div');
    row.forEach((v,j)=>{
      let text=v;
      if(j===2&&/合成/.test(table.title)){
        const ref=record.recipeReferences?.find(r=>r.table===table.title && r.row===n)?.materials?.find(m=>m.wikiName===v);
        if(ref)text=(displayName(ref.id)||v)+(ref.excluded?'（素材已排除）':'');
      }
      line.append(el(j===0?'b':'span','',text));
    });group.append(line);
  });
  if(!rows.length)group.append(el('span','','—'));
  content.append(group);
 }
}

window.addEventListener('resize',()=>root.querySelector('.vr-skills')?.onscroll?.());
let originLink;
function direct(){return !!selectedEntry&&!document.querySelector('.frame')}
function closeProfile(){
 ++sequence;
 if(root.hidden)return;
 if(layer)closeLayer();
 root.hidden=true;syncWallpaper();root.classList.remove('revealed');
 document.body.classList.remove('reading');
 if($('catalog')){$('catalog').inert=false;originLink?.focus({preventScroll:true})}
 document.title=saveTitle||'PERSONA 图鉴 · Velvet Lab';
 window.labMusic.theme(null);
}
async function openProfile(id,point){
 const token=++sequence;
 const first=root.hidden;
 if(!catalogById.has(id))return;
 try{
 const entry=publicRecords.get(id);
 if(token!==sequence)return;
 if(first){
  saveTitle=document.title;
  root.hidden=false;document.body.classList.add('reading');
  if($('catalog'))$('catalog').inert=true;
  tab=0;
 }
 record=entry;
 const filter=new URLSearchParams(history.state?.filters??location.search);filter.delete('id');
 $('backToList').href='archive.html?'+filter+'#'+id;
 const order=filter.get('order')||'level',cmp=new Intl.Collator('zh-CN',{numeric:true});
 series=sourceCatalog.map(entryView).filter(e=>(!filter.get('arc')||e.arc===filter.get('arc'))&&matches(e,(filter.get('q')||'').toLowerCase().trim()))
 .sort((a,b)=>(filter.get('desc')==='1'?-1:1)*cmp.compare(a[order],b[order]));
 if(!series.some(e=>e.id===id)||series.length<2)series=sourceCatalog;
 const index=series.findIndex(e=>e.id===id);
 $('position').textContent=String(index+1).padStart(3,'0')+' / '+series.length;
 $('status').textContent='';
 $('title').textContent=entry.entry.name;
 document.title=entry.entry.name+' · 人格面具图鉴 · Velvet Lab';
 $('art').hidden=!entry.entry.picture;picture(entry.entry.picture);paint(entry.tables);
 root.scrollTop=0;root.focus({preventScroll:true});
 syncFX();$('musicHere').append(music);
 window.labMusic.theme(player);
 if(!reduce.matches){
  if(first && point){
   const y=point.y;
   root.animate([{clipPath:'ellipse(65% 0% at 50% '+y+'px)',opacity:.4},{clipPath:'ellipse(105% 130% at 50% '+y+'px)',opacity:1}],{duration:350,easing:'cubic-bezier(.18,.7,.35,1)'});
  }
  for(const [i,selector] of ['.vr-name','.vr-art','#affinities','#readout','#statBlock'].entries()){
   const node=root.querySelector(selector);
   node.animate([{opacity:0,translate:(i===1?'7%':'-5%')+' 0'},{opacity:1,translate:'0 0'}],{duration:first?290:188,delay:first?i*30:0,fill:'backwards',easing:'cubic-bezier(.15,.75,.3,1)'});
  }
 }
 }catch(error){
  console.error(error);
  if(token!==sequence)return;
  if(!direct()&&root.hidden){location.href='archive.html?id='+id;return}
  root.hidden=false;$('backToList').href='archive.html';notify('读取失败，请返回图鉴重试。');
 }
}
function selectRecord(id){
 if(layer)return;
 history.replaceState({...history.state,profile:id},'',direct()?'#view='+id:location.href);
 openProfile(id);
}
function step(delta){if(!record)return;sfx('hover');const index=series.findIndex(e=>e.id===record.id);selectRecord(series[(index+delta+series.length)%series.length].id)}
$('prevMask').onclick=()=>step(-1);$('nextMask').onclick=()=>step(1);
$('backToList').onclick=e=>{
 if(!direct()&&!e.ctrlKey&&!e.metaKey){e.preventDefault();history.back()}
};
document.addEventListener('click',event=>{
 const a=event.target.closest('#entries a');
 if(!a||event.defaultPrevented||event.button||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey)return;
 event.preventDefault();sfx('hover');originLink=a;
 const id=a.parentNode.id;
 const r=a.getBoundingClientRect();
 history.pushState({...history.state,profile:id},'',location.href);
 openProfile(id,{y:r.top+r.height/2});
});
window.addEventListener('popstate',()=>{
 if(direct())return;
 if(history.state?.profile)openProfile(history.state.profile);else closeProfile();
});
document.addEventListener('keydown',e=>{
 if(root.hidden||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){
  e.preventDefault();
if(layer)closeLayer();else $('backToList').click();
  return;
 }
 if(layer===$('searchLayer')){
  const field=$('personaSearch');
  if(e.target===field&&e.key==='Enter'){e.preventDefault();$('bookList').querySelector('button')?.click();}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   (e.target===field?$('bookList').firstElementChild:e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||field)?.focus();
  }
  return;
 }
 if(layer)return;
 if(e.key==='/'){e.preventDefault();$('findMask').click()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();if(!e.repeat)step(e.key==='ArrowLeft'?-1:1)}
},true);
function syncFX(){
 $('detailFx').setAttribute('aria-pressed',soundsOn);
 $('detailFx').querySelector('small').textContent=soundsOn?'ON':'OFF';
}
$('detailFx').onclick=()=>{
 if($('effects'))$('effects').click();
 else{
  soundsOn=!soundsOn;
  try{localStorage.setItem('vl.fx',soundsOn?'1':'0')}catch{}
  if(soundsOn)sfx('hover');else silenceFX();
 }
 syncFX();
};
root.addEventListener('pointerover',e=>{
 const row=e.target.closest('.book-row,#pageTabs button');
 if(row&&!row.contains(e.relatedTarget))sfx('hover');
});
root.addEventListener('click',e=>{
 if(e.target.closest('#findMask,.vr-close,#backToList,#examine,.book-row'))sfx('hover');
},true);
const music=el('button','vr-music');music.innerHTML=icon('music')+'<b>BGM</b>';music.title='背景音乐';music.setAttribute('aria-label','背景音乐');
const player=new Audio();player.loop=true;player.volume=.35;player.preload='none';player.src='assets/velvet/soul.mp3';player.id='velvetMusic';document.body.append(player);window.addEventListener('leave-index',()=>player.pause());
function updateMusic(){
 music.setAttribute('aria-pressed',String(!player.paused));music.title=player.paused?'播放背景音乐':'暂停背景音乐';
}

music.onclick=()=>window.labMusic.toggle();
player.onplay=player.onpause=updateMusic;updateMusic();
document.addEventListener('DOMContentLoaded',async()=>{
 if(!direct()&&!document.querySelector('.frame'))showCatalog();
 if(direct())openProfile(catalogById.has(location.hash.slice(6))&&location.hash.startsWith('#view=')?location.hash.slice(6):wantedId);
 else if(history.state?.profile)openProfile(history.state.profile);

});
})();
