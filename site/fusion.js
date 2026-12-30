'use strict';
let labHost,labTitle,labReady,labVoice;
function createLabVoice(root,enabled){
  const lines={
    enter:'assets/fusion/voice/enter.mp3',
    welcome:'assets/fusion/voice/welcome.mp3',
    choose:'assets/fusion/voice/choose.mp3',
    trait:'assets/fusion/voice/trait.mp3',
    ready:'assets/fusion/voice/ready.mp3',
    start:'assets/fusion/voice/start.mp3',
    done:'assets/fusion/voice/done.mp3',
    praise:'assets/fusion/voice/praise.mp3',
    back:'assets/fusion/voice/back.mp3'
  };
  const host=root.getRootNode().host;
  const last=new Map();
  let current,pending,alternate=false;
  function stop(key){
    if(key && current?.key!==key)return;
    pending=null;
    if(!current)return;
    current.audio.pause();
    current=null;
    delete root.dataset.speaker;
    window.labMusic.duck(false);
  }
  function say(key){
    if(!enabled()||document.hidden||host?.hidden)return;
    if(root.classList.contains('basic-mode') && !['enter','welcome','choose'].includes(key))return;
    const quiet=['choose','trait','ready'].includes(key);
    if(current?.key===key || (quiet&&current))return;
    if(performance.now()-last.get(key)<(key==='choose'?20000:6000))return;
    stop();
    const audio=new Audio(lines[key]);
    current={audio,key};
    audio.volume=.8;
    audio.onplaying=()=>{
      if(current?.audio!==audio)return;
      last.set(key,performance.now());
      root.dataset.speaker=key==='back'?'justine':['welcome','trait'].includes(key)?'caroline':'both';
      window.labMusic.duck(true);
    };
    audio.onended=audio.onerror=()=>{if(current?.audio===audio)stop()};
    audio.play().catch(error=>{
      if(current?.audio!==audio)return;
      stop();
      if(error.name==='NotAllowedError' && (key==='enter'||key==='welcome'))pending=key;
    });
  }
  function greet(){
    say(alternate?'welcome':'enter');
    alternate=!alternate;
  }
  // Direct file navigation may not have a user gesture yet.
  function unlock(e){
    if(pending && !e.repeat && !e.target.closest('.lab-fx,#back'))say(pending);
  }
  root.addEventListener('pointerdown',unlock);
  root.addEventListener('keydown',unlock);
  root.addEventListener('focusin',e=>{
    if(e.target.matches('#basic input[type=search],#basic .plate'))say('choose');
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',()=>stop());
  return {say,stop,greet};
}
function closeFusionLab(){
  if(!labHost||labHost.hidden)return;
  labVoice.stop();
  labHost.hidden=true;
  document.body.classList.remove('in-lab');
  document.getElementById('home').inert=false;
  document.title=labTitle;
}
function openFusionLab(){
  const standalone=document.getElementById('standaloneLab');
  if(standalone)return createLab(window.mountLab(standalone));
  if(!labHost){
    labHost=document.createElement('div');
    labHost.id='labScreen';
    labHost.tabIndex=-1;
    labHost.hidden=true;
    document.body.append(labHost);
    const shadow=labHost.attachShadow({mode:'open'});
    for(const css of ['fusion.css','fusion-motion.css','chamber.css']){
      const link=document.createElement('link');
      link.rel='stylesheet';link.href=css;
      shadow.append(link);
    }
    const surface=document.createElement('div');
    shadow.append(surface);
    const root=window.mountLab(surface);
    root.querySelector('#back').href='#home';
    labReady=createLab(root);
  }
  if(labHost.hidden){
    labTitle=document.title;
    document.title='合体计算器 · Velvet Lab';
    document.getElementById('home').inert=true;
    document.body.classList.add('in-lab');
    labHost.hidden=false;
    labVoice.greet();
    labHost.focus({preventScroll:true});
  }
  return labReady;
}
async function createLab(root){
  const view=root.getRootNode();
  const sound=root.querySelector('[data-bgm]');
  sound.onclick=window.labMusic.toggle;
  document.addEventListener('bgm-change',e=>sound.setAttribute('aria-pressed',String(e.detail)));
  window.labMusic.refresh();
  const fx=root.querySelector('.lab-fx');
  const clips={
    select:new Audio('assets/catalog/pick.wav'),
    confirm:new Audio('assets/catalog/enter.wav'),
    switch:new Audio('assets/catalog/switch.wav'),
    result:new Audio('assets/catalog/open.wav')
  };
  let enabled=true;
  try{enabled=localStorage.getItem('vl.labfx')!=='0'}catch{}
  const voice=labVoice=createLabVoice(root,()=>enabled);
  if(!view.host)voice.greet();
  function fxState(){
    fx.setAttribute('aria-pressed',String(enabled));
    fx.textContent='音效 '+(enabled?'ON':'OFF');
  }
  function playFX(kind){
    if(!enabled||view.host?.hidden)return;
    const clip=clips[kind];
    clip.volume=kind==='select'?.2:.33;
    clip.currentTime=0;clip.play().catch(()=>{});
  }
  fxState();
  fx.onclick=()=>{
    enabled=!enabled;fxState();
    try{localStorage.setItem('vl.labfx',enabled?'1':'0')}catch{}
    const film=root.querySelector('.fusion-cut video');
    if(film)film.muted=!enabled;
    if(enabled)playFX('select');
    else {
      voice.stop();
      Object.values(clips).forEach(c=>c.pause());
    }
  };
  view.addEventListener('click',e=>{
    const el=e.target.closest('button,a,[role=option]');
    if(!el||el.matches('.lab-fx,[data-bgm]')||!root.contains(el)&&!el.closest('#labPicker'))return;
    if(el.matches('#planBuild,#compareBuild'))playFX('confirm');
    else if(el.matches('nav a,#exampleBuild,[type=reset],#resetFusion'))playFX('switch');
    else if(!el.matches('#runFusion,#specialFusion'))playFX('select');
  });
  root.addEventListener('change',e=>{if(e.target.matches('select,[type=checkbox]'))playFX('select')});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let tick;
    root.addEventListener('pointermove',e=>{
      if(tick)return;
      tick=requestAnimationFrame(()=>{
        tick=0;
        root.style.setProperty('--drift',((e.clientX/innerWidth-.5)*15)+'px');
        root.style.setProperty('--rise',((e.clientY/innerHeight-.5)*11)+'px');
      });
    });
  }
  const {list,dlcGroups,specialCombos,create} = window.RoyalFusion;
  const byId = new Map(list.map(p=>[p.name,p]));
  const entries = sourceCatalog.filter(e=>byId.has(e.id)).sort((a,b)=>byId.get(a.id).level-byId.get(b.id).level);
  const excluded = new Set();
  let calculator = create(), slots, output, status, player, onlyRecorded, lastAction, plannerForm;
  const personal=()=>player && onlyRecorded.checked;
  const unlock=id=>entryView(catalogById.get(id)).unlock;
  function markUnlocks(line,results,materials=[]){
    const notes=[];
    for(const id of results)if(unlock(id))notes.push(displayName(id)+'需'+unlock(id));
    if(!personal())for(const id of materials)if(unlock(id))notes.push('若需合成'+displayName(id)+'，需'+unlock(id));
    if(!notes.length)return;
    const note=document.createElement('small');
    note.className='unlock-note';
    note.textContent=notes.join('　·　');
    line.append(note);
  }
  const label = id => {
    const entry=catalogById.get(id);
    return displayName(id)+' · Lv.'+byId.get(id).level+' '+entry.arc;
  };
  function maskLink(id,text) {
    const a=document.createElement('a');
    a.href='archive.html?id='+encodeURIComponent(id);
    a.target='_blank';a.rel='noopener';
    a.textContent=text;
    return a;
  }
  function show(message,recipes=[]) {
    basicResult=recipes.length===1 ? recipes[0].result : null;
    if(slots){
      const target=slots[2], plate=target.select.parentElement.querySelector('.plate');
      const id=target.select.value||basicResult;
      paintPlate(plate,id);
      plate.classList.toggle('inferred',!!basicResult&&!target.select.value);
      plate.nextElementSibling.textContent=id?displayName(id):'';
    }
    if(message)playFX(recipes.length?'result':'switch');
    status.textContent=message;
    output.replaceChildren();
    const levels=selectedLevels();
    for(const {sources,result} of recipes) {
      const line=document.createElement('div');
      sources.forEach((id,i)=>{
        if(i)line.append(' ＋ ');
        const lv=levels.get(id);
        const text=lv!=null?displayName(id)+'（'+(personal()&&player.records.get(id)?.level===lv?'登记 ':'')+'Lv.'+lv+'）':label(id);
        line.append(maskLink(id,text));
      });
      line.append(' ＝ ',maskLink(result,label(result)));
      markUnlocks(line,[result],sources);
      output.append(line);
    }
    output.scrollTop=0;
  }
  function showAvailable(message,recipes,target='') {
    if(!personal())return show(message,recipes);
    const owned=player.records;
    const direct=recipes.filter(r=>r.sources.every(id=>owned.has(id)));
    const existing=owned.get(target);
    const prefix=existing?displayName(target)+' 已登记 Lv.'+existing.level+'，可直接召唤。重新合成：':'';
    if(direct.length)return show(prefix+'可用全书素材直接合成，共 '+direct.length+' 条配方',direct);
    if(!target)return show('没有可直接合成的配方。选择目标 C 可查多步路线。');
    const plans=window.planPlayerFusions(calculator.query('','',selectedLevels()),recipes,owned,target);
    if(!plans.length)return show(prefix+'按当前全书、DLC 和素材条件找不到合成路线。');
    show(prefix+'从全书出发，最少 '+plans[0].cost+' 次合体。每次使用已登记素材都按重新召唤计算。');
    plans.forEach(({steps,summons,cost},i)=>{
      const route=document.createElement('section');
      const heading=document.createElement('strong');
      heading.textContent='路线 '+(i+1)+' · '+cost+' 次合体';
      const start=document.createElement('p');
      start.textContent='从全书召唤：'+[...summons].map(([id,n])=>
        displayName(id)+' Lv.'+(selectedLevels().get(id)??owned.get(id).level)+(n>1?' × '+n:'')).join('、');
      route.append(heading,start);
      steps.forEach(({inputs,result},j)=>{
        const line=document.createElement('div');
        line.append('第 '+(j+1)+' 步　');
        inputs.forEach(({id,step},k)=>{
          if(k)line.append(' ＋ ');
          line.append(maskLink(id,displayName(id)),step?'（第 '+step+' 步）':'（全书）');
        });
        line.append(' ＝ ',maskLink(result,displayName(result)));
        if(inputs.length===2 && inputs.some(x=>byId.get(x.id).rare)){
          const made=inputs.find(x=>x.step&&!byId.get(x.id).rare);
          if(made)line.append('（按'+displayName(made.id)+'初始等级计算，合体奖励升级后请先复查）');
        }
        markUnlocks(line,[result]);
        route.append(line);
      });
      output.append(route);
    });
  }
  function refresh(slot) {
    const {select,search}=slot, previous=select.value;
    select.replaceChildren(new Option('留空查询',''));
    const term=search.value.trim().toLowerCase();
    for(const entry of entries) {
      const id=entry.id;
      if(excluded.has(id) || (slot.mode && personal() && !player.records.has(id))) continue;
      const view=entryView(entry);
      if(term && !matches(view,term) && !entry.arc.includes(term)) continue;
      const record=personal() && player.records.get(id);
      const gate=view.unlock&&!(record&&slot.mode)?' · '+view.unlock:'';
      select.add(new Option(label(id)+(record?' · 已登记 Lv.'+record.level:'')+(byId.get(id).dlc?' · DLC':'')+gate,id));
    }
    select.value=previous;
    if(!select.value)select.selectedIndex=search.value.trim()&&select.length>1?1:0;
    if(select.length===1)select.options[0].text='无匹配面具';
    syncLevel(slot);
  }
  const arcana='愚者 魔术师 女教皇 女皇 皇帝 教皇 恋人 战车 正义 隐士 命运 力量 倒悬者 死神 节制 恶魔 塔 星星 月亮 太阳 审判 世界'.split(' ');
  const tarotFrames=[
 [85,74,127,248],[275,62,133,260],[466,61,129,260],[652,60,135,262],[846,61,129,262],
 [85,326,127,261],[274,326,133,262],[467,326,129,262],[654,325,130,264],[848,327,129,263],
 [84,595,128,267],[271,595,131,267],[467,595,131,267],[653,598,132,255],[846,597,142,270],
 [80,870,133,272],[268,868,135,278],[469,869,133,276],[652,869,141,282],[848,870,136,278],
 [76,1149,140,271],[268,1147,134,274],[470,1160,138,251]
];
  function paintPlate(plate,id) {
    const arc=catalogById.get(id)?.arc;
    const index=arcana.indexOf(arc);
    const [x,y,w,h]=tarotFrames[index<0?22:index];
    plate.style.backgroundSize=108000/w+'% '+167000/h+'%';
    plate.style.backgroundPosition=100*x/(1080-w)+'% '+100*y/(1670-h)+'%';
    plate.title=arc||'';
    plate.dataset.card=arc==='信念'?'faith':arc==='顾问官'?'councillor':'';
    plate.classList.toggle('rectified',!!plate.dataset.card);
    plate.classList.toggle('dealt',!!arc);
  }
  const summon=root.querySelector('.summon');
  let goalId,basicResult;
  function showSummon(id,replay=false) {
    const persona=byId.get(id);
    if(!persona){summon.hidden=true;return}
    if(!replay && !summon.hidden && summon.dataset.id===id)return;
    summon.dataset.id=id;
    paintPlate(summon.querySelector('.arc-art'),id);
    summon.querySelector('b').textContent=displayName(id);
    summon.classList.toggle('long',displayName(id).length>6);
    summon.querySelector('span').textContent=catalogById.get(id).arc+'  Lv.'+persona.level;
    summon.hidden=false;
    for(const a of summon.getAnimations({subtree:true}))a.currentTime=0;
  }
  function previewTarget(id) {
    goalId=id;
    if(!root.classList.contains('basic-mode'))showSummon(id);
  }
  function syncLevel(slot) {
    const plate=slot.select.parentElement.querySelector('.plate');
    paintPlate(plate,slot.select.value);
    plate.nextElementSibling.textContent=slot.select.value ? displayName(slot.select.value) : '';
    if(!slot.mode)return;
    const level=byId.get(slot.select.value)?.level;
    slot.mode.options[0].text='初始等级'+(level?' Lv.'+level:'');
    slot.actual.hidden=slot.mode.value!=='actual'||!level;
    slot.actual.min=level||1;
    slot.actual.value=(personal()&&player.records.get(slot.select.value)?.level)||level||'';
  }
  function selectedLevels(){
    const levels=new Map();
    if(personal())for(const [id,r] of player.records)levels.set(id,r.level);
    for(const s of slots||[]){
      const id=s.select.value;
      if(!id||!s.mode)continue;
      if(s.mode.value==='actual')levels.set(id,s.actual.valueAsNumber);
      else levels.delete(id);
    }
    return levels;
  }
  function clear() {
    lastAction=null;
    show('');
  }
  function updateRoster() {
    plannerForm.refresh();
    const action=lastAction;
    for(const s of slots) {
      if(s.mode)s.mode.value=personal()?'actual':'base';
      if(s.mode && personal() && s.select.value && !player.records.has(s.select.value)) {
        s.search.value='';s.select.value='';
      }
      refresh(s);
    }
    if(action && (action!==calculate || slots.some(s=>s.select.value)))action();
    else clear();
  }
  function bindCompendium() {
    const get=id=>root.querySelector('#'+id);
    const message=get('bookMessage'), panel=get('playerBook'), select=get('playerEntry');
    const preview=get('playerBuild'), summary=get('bookCount'), load=get('loadBook');
    onlyRecorded=get('onlyRecorded');
    const picker=document.createElement('input');
    picker.type='file';
    picker.hidden=true;
    picker.accept='.json,application/json';
    root.append(picker);
    load.onclick=()=>picker.click();
    function renderBuild() {
      const p=player?.records.get(select.value);
      if (!p) {preview.textContent='';return}
      const stats=p.stats ? ['力','魔','耐','速','运'].map((k,i)=>k+' '+p.stats[i]).join('  ') : '未提供五维';
      preview.replaceChildren(
        '登记等级 Lv.'+p.level+' · '+(p.trait || '未提供特性')+' · '+stats,
        document.createElement('br'),
        p.skills.map(s=>s.name+(s.id?'':'（未匹配）')).join('、') || '没有技能记录'
      );
    }
    select.onchange=renderBuild;
    onlyRecorded.onchange=updateRoster;
    picker.onchange=async()=>{
      const file=picker.files[0];
      if(!file)return;
      picker.value='';
      load.disabled=get('clearBook').disabled=true;
      try {
        if(!/\.json$/i.test(file.name))throw new Error('请选择全书 JSON。');
        if(file.size>4*1024*1024)throw new Error('存档文件大小超过 4 MB。');
        const next=window.readPlayerCompendium(await file.text(),entries,window.velvetSkills.records);
        const options=[new Option('查看登记配装','')];
        for(const e of entries) {
          const p=next.records.get(e.id);
          if(p)options.push(new Option(displayName(e.id)+' · Lv.'+p.level,e.id));
        }
        player=next;
        select.replaceChildren(...options);
        const missing=[...player.records.values()].flatMap(p=>p.skills).filter(s=>!s.id).length;
        summary.textContent='有记录 '+player.records.size+' / '+entries.length+
          (player.marked.size?' · 仅有标记 '+player.marked.size:'')+
          (player.unmatched.length?' · 未匹配面具 '+player.unmatched.length:'')+
          (missing?' · 未匹配技能 '+missing:'');
        panel.hidden=false;
        message.textContent='';
        onlyRecorded.checked=true;
        renderBuild();updateRoster();
      } catch(error) {
        message.textContent=error.message+(player?' 已保留上次导入的全书。':' 未载入个人全书，当前使用全部面具。');
      } finally { load.disabled=get('clearBook').disabled=false }
    };
    get('clearBook').onclick=()=>{
      player=null;
      onlyRecorded.checked=false;
      panel.hidden=true;
      select.replaceChildren();
      summary.textContent=preview.textContent=message.textContent='';
      updateRoster();
    };
  }
  function calculate() {
    lastAction=calculate;
    for(const s of slots){
      if(s.mode?.value==='actual' && s.select.value && (!s.actual.value||!s.actual.validity.valid))
        return show('请为'+displayName(s.select.value)+'输入 '+s.actual.min+' 到 99 之间的整数等级。');
    }
    const levels=selectedLevels();
    if(slots.some(s=>s.search.value.trim()&&!s.select.value))return show('有搜索项未选中面具，请选择或清空关键词。');
    const [a,b,c]=slots.map(s=>s.select.value);
    if(!a&&!b&&!c)return show('请至少选择一个素材或目标。');
    if(a && b) {
      if(a===b)return show('请选择两个不同的素材。');
      const result=calculator.fuse(a,b,levels.get(a),levels.get(b));
      if(!result)return show('不可合体');
      return show((personal()?'使用全书素材 · ':'')+(c&&c!==result?'与指定目标不符，实际计算结果如下':'合体结果'),[{sources:[a,b],result}]);
    }
    const known=a||b;
    let recipes=calculator.query(known,c,levels);
    if(known && c)recipes=recipes.filter(r=>r.sources.length===2);
    recipes=recipes.map(({sources,result})=>{
      if(known && sources.length===2 && sources[a?0:1]!==known)sources=[...sources].reverse();
      return {sources,result};
    });
    showAvailable(recipes.length?'共 '+recipes.length+' 条配方':'没有符合条件的配方',recipes,c);
  }
  function special() {
    lastAction=special;
    const items=specialCombos.filter(c=>![...c.sources,c.result].some(id=>excluded.has(id)));
    showAvailable('特殊配方 · 共 '+items.length+' 条',items);
  }
  function init() {
    root.querySelector('#roster').innerHTML='<div class="source"><button type="button" id="loadBook" title="支持全书 JSON"><svg><use href="#upload"/></svg>导入全书</button>'+
      '<div class="source-info"><div id="scope"></div><span class="note">全书 JSON　仅本页读取，刷新后清除</span></div></div>'+
      '<div id="bookMessage" aria-live="polite"></div>'+
      '<div id="playerBook" hidden><span id="bookCount"></span>　'+
      '<label><input type="checkbox" id="onlyRecorded"> 从我的全书出发</label>　'+
      '<button type="button" id="clearBook">清除名单</button>'+
      '<select id="playerEntry" aria-label="查看登记配装"></select><div id="playerBuild"></div>'+
      '</div>';
    root.querySelector('#basic').innerHTML='<h2>基础配方查询</h2><p>选两张素材牌查看合体结果　·　指定目标牌可反查配方，未知素材留空</p>'+
      '<div class="slots"></div><div class="basic-actions"><button type="button" id="runFusion">计算合体</button><button type="button" id="resetFusion">清空选择</button>'+
      '<button type="button" id="specialFusion">特殊配方</button></div><details id="dlc"><summary>DLC 设置</summary>'+
      '<label><input type="checkbox" checked> 全部 DLC</label><br></details>'+
      '<div role="status"></div><div class="results"></div>'+
      '<div class="note">宝魔升降看另一只面具的当前等级。使用个人全书时默认用登记等级，可手动修改。普通二身合体按初始等级计算。<br>'+
      '计算核心来自 chinhodado/persona5_calculator · <a href="fusion-license.txt" target="_blank" rel="noopener">Apache 2.0</a></div>';
    output=root.querySelector('.results');
    status=root.querySelector('#basic [role=status]');
    bindCompendium();
    plannerForm=window.bindBuildPlanner({entries,excluded,displayName,previewTarget,view,playFX,paintPlate,voice,unlock,
      current:()=>({calculator,records:personal()?player.records:null})});
    slots=['素材 A','素材 B','目标 C'].map((title,i)=>{
      const field=document.createElement('fieldset');
      field.innerHTML='<legend>'+title+'</legend><button type="button" class="plate" aria-label="选择'+title+'"></button><strong class="identity-name"></strong><input type="search" placeholder="名称或阿尔卡那" aria-label="搜索'+title+'">'+
        '<select aria-label="'+title+'"></select>'+(i===2?'':'<div class="levels"><select aria-label="'+title+'等级模式">'+
        '<option value="base">初始等级</option><option value="actual">目前实际等级</option></select>'+
        '<input type="number" hidden max="99" aria-label="'+title+'目前实际等级"></div>');
      root.querySelector('.slots').append(field);
      const slot={search:field.querySelector('input'),select:field.querySelector('select'),
        mode:field.querySelector('.levels select'),actual:field.querySelector('[type=number]')};
      field.dataset.letter='ABC'[i];
      field.querySelector('.plate').onclick=()=>{slot.search.focus();slot.search.select()};
      slot.search.oninput=()=>{refresh(slot);clear()};
      slot.select.onchange=()=>{syncLevel(slot);clear()};
      if(slot.mode)slot.mode.onchange=()=>{syncLevel(slot);clear()};
      if(slot.actual)slot.actual.oninput=clear;
      return slot;
    });
    const settings=root.querySelector('#basic details'), all=settings.querySelector('input');
    const groups=dlcGroups.map(ids=>{
      const line=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox';box.checked=true;
      line.append(box,document.createTextNode(''));
      settings.append(line);
      return {ids,box};
    });
    settings.onchange=e=>{
      if(e.target===all)for(const {box} of groups)box.checked=all.checked;
      excluded.clear();
      for(const {ids,box} of groups)if(!box.checked)for(const id of ids)excluded.add(id);
      all.checked=!excluded.size;
      all.indeterminate=!all.checked && groups.some(g=>g.box.checked);
      calculator=create(excluded);
      for(const slot of slots){
        if(excluded.has(slot.select.value)){slot.search.value='';slot.select.value=''}
      }
      redraw();clear();
    };
    function redraw(){
      plannerForm.refresh();
      for(const {ids,box} of groups)box.nextSibling.textContent=' '+ids.map(displayName).join(' / ');
      settings.querySelector('summary').textContent='DLC 设置（已启用 '+groups.filter(g=>g.box.checked).length+' / '+groups.length+' 组）';
      slots.forEach(refresh);
    }
    root.querySelector('#runFusion').onclick=calculate;
    root.querySelector('#basic').onkeydown=e=>{
      if(e.key==='Enter' && e.target.type==='search' && !e.isComposing){e.preventDefault();calculate()}
    };
    root.querySelector('#resetFusion').onclick=()=>{
      for(const s of slots){s.search.value='';s.select.value='';if(s.mode)s.mode.value=personal()?'actual':'base'}
      redraw();clear();
    };
    root.querySelector('#specialFusion').onclick=special;
    // Switch workspaces without losing the player's roster or either query.
    function navigate(){
      const dlc=location.hash==='#dlc',basic=dlc||location.hash==='#basic';
      if(root.classList.contains('basic-mode')!==basic)voice.stop();
      root.classList.toggle('basic-mode',basic);
      showSummon(basic?null:goalId);
      root.querySelector('#basic').hidden=!basic;
      root.querySelector('#buildPlanner').hidden=basic;
      for(const link of root.querySelectorAll('nav a')){
        if(link.hash===(basic?'#basic':'#buildPlanner'))link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
      }
      if(dlc)settings.open=true;
      requestAnimationFrame(()=>{
        if(dlc)settings.scrollIntoView({block:'center'});
        else (view.host||window).scrollTo(0,0);
      });
    }
    root.querySelector('#dlcLink').onclick=()=>{if(location.hash==='#dlc')navigate()};
    window.addEventListener('hashchange',()=>{if(!view.host?.hidden)navigate()});
    navigate();
    return redraw;
  }
  if(typeof savesReady!=='undefined')await savesReady;
  const draw=init();
  draw();clear();
  return plannerForm.fill;
}
if(document.getElementById('standaloneLab'))openFusionLab();
