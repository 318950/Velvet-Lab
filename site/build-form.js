'use strict';
window.paintSkillIcon=(()=>{
  const windows={
    辅助:['skills',912,318,468,67,90,32],被动:['skills',912,318,465,121,91,32],
    恢复:['skills',912,318,13,121,94,32],异常:['ailment',1924,1127,80,717,96,31],
    万能:['almighty',1924,1127,80,771,96,31]
  };
  const elements={物理:[225,339,82,57],枪击:[318,333,89,58],火焰:[463,307,86,76],
    冰冻:[558,277,84,66],电击:[650,277,80,57],疾风:[742,255,82,48],念动:[832,225,82,58],
    核热:[927,205,81,62],祝福:[1026,216,82,51],咒怨:[1130,184,74,62]};
  function paint(node,category){
    const rect=windows[category]||(elements[category]&&['affinity',1404,646,...elements[category]]);
    node.hidden=!rect;
    if(!rect)return;
    const [sheet,w,h,x,y,sw,sh]=rect;
    node.style.backgroundImage='url(assets/velvet/'+sheet+'-sheet.png)';
    node.style.backgroundSize=100*w/sw+'% '+100*h/sh+'%';
    node.style.backgroundPosition=100*x/(w-sw)+'% '+100*y/(h-sh)+'%';
    node.style.aspectRatio=sw+'/'+sh;
    node.title=category;
  }
  return paint;
})();
window.bindBuildPlanner=({entries,excluded,displayName,current,previewTarget,view,playFX,paintPlate,voice,unlock})=>{
  const {skills,people,traits,networkSkills,rewardCards,search,modes}=window.BuildPlanner;
  const $=id=>view.getElementById(id);
  const form=$('buildForm'),goal=$('goal'),trait=$('goalTrait'),result=$('buildResult'),progress=$('progress');
  const preference=$('routeMode'),comparison=$('routeComparison');
  const optionsButton=$('toggleOptions');
  optionsButton.onclick=()=>optionsButton.setAttribute('aria-expanded',String(optionsButton.getAttribute('aria-expanded')!=='true'));
  for(const [id,label] of modes)preference.add(new Option(label,id));
  const hints={
    balanced:'优先减少合体与制卡的总次数，次数相同时优先少用技能卡。',
    fusions:'优先减少合体次数，次数相同时优先少用技能卡。',
    training:'优先减少素材和目标面具累计要升的等级，再比较合体与制卡总次数。'
  };
  const name=id=>skills.get(id)?.name;
  const byName=new Map(), targets=new Map();
  const fields=[],pips=[];
  for(let i=1;i<=8;i++){
    const label=document.createElement('label'),input=document.createElement('input');
    input.setAttribute('list','skillNames');
    input.autocomplete='off';
    input.placeholder='选择技能';
    input.setAttribute('aria-label','技能 '+i);
    label.innerHTML='<span>0'+i+'</span><i hidden></i>';
    label.append(input);
    label.style.setProperty('--delay',(114+i*36)+'ms');
    const pip=document.createElement('i');
    pip.style.setProperty('--lag',((i-1)*65)+'ms');
    form.querySelector('.pips').append(pip);
    pips.push(pip);
    $('wantedSkills').append(label);
    fields.push(input);
  }
  for(const s of skills.values()){
    const isTrait=s.category==='特性';
    if(!isTrait)for(const label of [s.name,...s.aliases,s.en])byName.set(label,s.id);
    const option=document.createElement('option');
    option.value=s.name;
    option.label=isTrait?s.en:s.category+' · '+s.en;
    $(isTrait?'traitNames':'skillNames').append(option);
  }
  byName.set('武道诀窍',byName.get('武道的诀窍'));
  // One picker shared by the target, trait and eight skill slots.
  const paint=window.paintSkillIcon;
  const menu=document.createElement('div');
  menu.id='labPicker';
  menu.role='listbox';
  menu.hidden=true;
  (view.body||view).append(menu);
  let editing=null,active=-1;
  function closeMenu(){
    if(editing){
      editing.setAttribute('aria-expanded','false');
      editing.removeAttribute('aria-activedescendant');
    }
    menu.hidden=true;
    editing=null;
  }
  function positionMenu(){
    if(!editing)return;
    const r=editing.parentElement.getBoundingClientRect();
    const width=Math.min(innerWidth-24,Math.max(295,r.width));
    // The software keyboard shrinks the visible area without resizing the layout.
    const viewport=window.visualViewport;
    const top=viewport?.offsetTop||0,bottom=top+(viewport?.height||innerHeight);
    const spaceBelow=bottom-r.bottom,spaceAbove=r.top-top;
    const above=spaceBelow<220 && spaceAbove>spaceBelow;
    Object.assign(menu.style,{width:width+'px',left:Math.max(12,Math.min(innerWidth-width-12,r.left))+'px',
      top:above?'auto':r.bottom+4+'px',bottom:above?innerHeight-r.top+4+'px':'auto',
      maxHeight:Math.max(0,Math.min(260,(above?spaceAbove:spaceBelow)-14))+'px'});
  }
  function pick(row){
    if(!row?.dataset.value||!editing)return;
    const field=editing;
    closeMenu();
    field.value=row.dataset.value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.blur();
  }
  function openMenu(field,list,filter){
    if(editing!==field){
      closeMenu();
      if(field===goal)voice.say('choose');
    }
    editing=field;
    active=-1;
    field.removeAttribute('aria-activedescendant');
    field.setAttribute('aria-expanded','true');
    const query=filter?field.value.trim().toLowerCase():'';
    const used=new Set(fields.filter(f=>f!==field).map(f=>byName.get(f.value.trim())));
    const rows=document.createDocumentFragment();
    const candidates=Array.from(list.options);
    if(query){
      const rank=o=>o.value.toLowerCase()===query?0:o.value.toLowerCase().startsWith(query)?1:o.value.toLowerCase().includes(query)?2:3;
      candidates.sort((a,b)=>rank(a)-rank(b));
    }
    for(const o of candidates){
      const key=byName.get(o.value);
      if(list.id==='skillNames'&&used.has(key))continue;
      if(query&&!(o.value+' '+o.label+' '+(o.dataset.alias||'')).toLowerCase().includes(query))continue;
      const row=document.createElement('div');
      row.dataset.value=o.value;
      row.id='choice-'+rows.childElementCount;
      row.role='option';
      if(list.id==='skillNames')paint(add('i','',row),skills.get(key)?.category);
      add('b',o.value,row);
      add('small',list.id==='skillNames'?skills.get(key)?.category:o.label,row);
      rows.append(row);
    }
    menu.replaceChildren(rows);
    if(!menu.childElementCount)add('small','没有匹配项，请换个关键词',menu);
    menu.scrollTop=0;
    menu.hidden=false;
    positionMenu();
    requestAnimationFrame(positionMenu);
  }
  menu.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault()};
  menu.onclick=e=>pick(e.target.closest('[role=option]'));
  window.addEventListener('resize',positionMenu);
  window.visualViewport?.addEventListener('resize',positionMenu);
  window.visualViewport?.addEventListener('scroll',positionMenu);
  (view.host||window).addEventListener('scroll',positionMenu);
  document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(menu)&&!e.composedPath().includes(editing))closeMenu()});
  for(const field of [goal,trait,...fields]){
    const list=field.list;
    field.removeAttribute('list');
    field.role='combobox';
    field.setAttribute('aria-controls',menu.id);
    field.setAttribute('aria-autocomplete','list');
    field.setAttribute('aria-expanded','false');
    field.onclick=()=>{field.select();openMenu(field,list,false)};
    field.addEventListener('compositionend',()=>openMenu(field,list,true));
    field.onblur=()=>{setTimeout(()=>{if(editing===field&&view.activeElement!==field)closeMenu()},150)};
    field.oninput=e=>{if(e.isTrusted&&!e.isComposing)openMenu(field,list,true)};
    field.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'){closeMenu();return}
      if(e.key==='Enter'&&editing===field){
        e.preventDefault();
        pick(menu.children[Math.max(0,active)]);
        return;
      }
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      if(editing!==field)openMenu(field,list,false);
      const n=menu.childElementCount;
      menu.children[active]?.removeAttribute('aria-selected');
      active=e.key==='ArrowDown'?(active+1)%n:active<=0?n-1:active-1;
      const row=menu.children[active];
      field.setAttribute('aria-activedescendant',row.id);
      row.setAttribute('aria-selected','true');
      row.scrollIntoView({block:'nearest'});
    };
  }
  const targetId=()=>targets.get(goal.value.trim());
  const donorFields=new Map();
  for(const k of networkSkills){
    const label=document.createElement('label'),select=document.createElement('select');
    select.setAttribute('aria-label',name(k)+'素材');
    label.append(name(k),select);
    $('donorChoices').append(label);
    donorFields.set(k,select);
  }
  let previousTarget, previousBook;
  function updateDonors(rebuild=false){
    const target=targetId(),{records}=current();
    const requested=fields.map(f=>byName.get(f.value.trim()));
    const active=networkSkills.filter(k=>requested.includes(k));
    $('networkDonors').hidden=!active.length;
    for(const [k,select] of donorFields){
      const visible=active.includes(k);
      select.parentElement.hidden=!visible;
      select.disabled=!visible;
      if(!visible){select.replaceChildren();continue}
      if(!rebuild && target===previousTarget && records===previousBook && select.length)continue;
      const prev=previousBook===records?select.value:'';
      const options=[];
      for(const e of entries){
        if(e.id===target||excluded.has(e.id)||people.get(e.id).rare)continue;
        const r=records?.get(e.id);
        if(records && !r?.skills.some(s=>s.id===k))continue;
        const both=r && networkSkills.every(key=>r.skills.some(s=>s.id===key));
        const title=displayName(e.id)+' · Lv.'+(r?.level??people.get(e.id).level)+(both?' · 两项都有':'');
        options.push(new Option(title,e.id));
      }
      const hint=records?(options.length?'自动选择（'+options.length+' 个可用）':'全书中无可用素材'):'选择已持有该技能的面具';
      select.replaceChildren(new Option(hint,''),...options);
      if(options.some(o=>o.value===prev))select.value=prev;
    }
    previousTarget=target;
    previousBook=records;
    $('donorHint').textContent=(records?'只列出全书中已学会该技能的素材。可自动查找，也可指定来源。':
      '按所选素材的初始技能加上你指定的技能计算。请确认素材已学会该技能。')+
      (active.length===2?' 两项可以选择同一只面具。':'');
  }
  // The search and film can finish in either order. Only acknowledge a successful pair.
  let filmEnded=false;
  function announceResult(){
    if(filmEnded && result.childElementCount){
      filmEnded=false;
      voice.say('done');
    }
  }
  const cut=window.createFusionCut?.($('fusionLab'),ended=>{
    voice.stop('start');
    filmEnded=ended;
    announceResult();
  });
  let generation=0;
  function invalidate(){
    cut?.stop();
    filmEnded=false;
    generation++;
    comparison.replaceChildren();
    result.replaceChildren();
    progress.textContent='';
    $('cancelBuild').hidden=true;
    $('planBuild').disabled=false;
    $('compareBuild').disabled=false;
  }
  function info(rebuild=false){
    const gallows=$('allowGallows').checked;
    const limits=[$('noAlarm').checked&&'无警报',$('noCards').checked&&'无技能卡',gallows&&'允许绞刑'];
    optionsButton.textContent='路线设置　'+[modes.get(preference.value),...limits].filter(Boolean).join(' · ');
    const hint=gallows&&preference.value==='balanced'?'优先减少合体、制卡和绞刑的总次数，同次数优先少用绞刑。':hints[preference.value];
    $('routeHint').textContent=hint+($('noCards').checked?' 不使用技能卡。':
      $('noAlarm').checked?' 电椅只允许普通制卡。':' 可用普通或警报电椅制卡。')+
      (gallows?' 普通绞刑仅给成品补技能，随机继承，次数不含重试。':'');
    updateDonors(rebuild);
    const chosen=fields.map(f=>byName.get(f.value.trim()));
    const rewards=[...new Set(chosen)].filter(k=>rewardCards.has(k));
    $('rewardOption').hidden=!rewards.length||$('noCards').checked;
    $('rewardHint').textContent=rewards.map(k=>'「'+name(k)+'」可用已有卡，或在'+rewardCards.get(k)+'领取。').join(' ');
    const count=new Set(chosen.filter(Boolean)).size;
    if(count===8 && $('skillCount').textContent!=='8')voice.say('ready');
    $('skillCount').textContent=count;
    pips.forEach((pip,i)=>pip.classList.toggle('lit',i<count));
    fields.forEach((f,i)=>{
      const row=f.parentElement;
      row.classList.toggle('filled',!!chosen[i]);
      row.classList.toggle('invalid',!!f.value&&(!chosen[i]||chosen.indexOf(chosen[i])!==i));
      paint(row.querySelector('i'),skills.get(chosen[i])?.category);
    });
    const id=targetId(),p=people.get(id),r=current().records?.get(id);
    previewTarget(id);
    $('loadBuild').hidden=!r;
    $('natural').textContent=p?'自带 '+p.base.map(name).join('、')+
      (p.up.length?'　升级 '+p.up.map(u=>'Lv.'+u.level+' '+name(u.skill)).join('、'):'')+
      (r?'　全书已登记 Lv.'+r.level+'，规划时排除这只成品。':''):'';
    if(p&&unlock(id))add('strong','合成条件　'+unlock(id),$('natural')).className='unlock-note';
  }
  function refresh(){
    invalidate();
    const options=[];
    targets.clear();
    for(const e of entries){
      if(excluded.has(e.id)||people.get(e.id).rare)continue;
      targets.set(displayName(e.id),e.id);
      targets.set(e.en,e.id);
      const option=document.createElement('option');
      option.value=displayName(e.id);
      if(e.alias){
        option.dataset.alias=e.alias;
        targets.set(e.alias,e.id);
      }
      option.label=e.arc+' · Lv.'+people.get(e.id).level+' · '+e.en+(unlock(e.id)?' · '+unlock(e.id):'');
      options.push(option);
    }
    $('goalNames').replaceChildren(...options);
    const {records}=current();
    $('scope').textContent=records?'使用个人全书 · '+records.size+' 只已登记':'当前使用初始面具';
    info(true);
  }
  function fill(id,traitName,selected){
    invalidate();
    goal.value=displayName(id);
    trait.value=traitName||'';
    fields.forEach((field,i)=>field.value=selected[i]||'');
    info();
  }
  $('exampleBuild').onclick=()=>fill(entries.find(e=>e.en==='Yoshitsune').id,'究极不灭的怒发冲冠',
    ['八艘跳跃','疾风吸收','冰冻吸收','武道的诀窍','建言','瞬间恢复','念动吸收','核热吸收']);
  $('loadBuild').onclick=()=>{
    const id=targetId(),record=current().records?.get(id);
    if(record)fill(id,name(traits.get(record.trait))||record.trait,record.skills.map(s=>name(s.id)||s.name));
  };
  form.oninput=e=>{
    invalidate();
    info();
    if(e.target===trait && !e.isComposing && traits.has(trait.value.trim()))voice.say('trait');
  };
  form.onreset=()=>{invalidate();queueMicrotask(info)};
  $('cancelBuild').onclick=()=>{invalidate();progress.textContent='已停止计算。'};
  function add(tag,text,parent=result){
    const node=document.createElement(tag);
    node.textContent=text;
    parent.append(node);
    return node;
  }
  const operations=plan=>plan.build.count+' 次合体 · '+plan.cards.length+' 张技能卡'+
    (plan.gallows.length?' · '+plan.gallows.length+' 次绞刑':'');
  function render(plan,personal){
    result.replaceChildren();
    const {build,cards,gallows,trait,wanted,natural}=plan;
    const target=people.get(build.id);
    const steps=[],sources=new Map(),networkSources=[];
    // Trace only the skills that actually feed the final build. Other inherited
    // slots still matter to the next fusion's capacity, so show a filler list.
    function walk(p,needed,needsTrait){
      const model=people.get(p.id);
      if(!p.inputs){
        sources.set(p.id,(sources.get(p.id)||0)+1);
        for(const k of needed)if(networkSkills.includes(k))networkSources.push(name(k)+' ← '+displayName(p.id));
        return {p};
      }
      const from=p.inputs.map(()=>[]);
      for(const k of p.inherited.filter(k=>needed.includes(k))){
        let index=p.inputs.findIndex(x=>x.held.includes(k)&&!x.inherited?.includes(k));
        if(index<0)index=p.inputs.findIndex(x=>x.held.includes(k));
        from[index].push(k);
      }
      const pass=needsTrait && model.trait!==trait ? p.inputs.findIndex(x=>x.carries) : -1;
      const refs=p.inputs.map((x,i)=>walk(x,from[i],i===pass));
      const step=steps.push({p,refs,from,pass,needsTrait,needed});
      return {p,step};
    }
    walk(build,wanted,!!trait);
    const chairCards=cards.filter(c=>!c.reward);
    for(const c of [...chairCards,...gallows])sources.set(c.id,(sources.get(c.id)||0)+1);
    for(const c of gallows)if(networkSkills.includes(c.skill))networkSources.push(name(c.skill)+' ← '+displayName(c.id));
    if(!cut?.active)playFX('result');
    const header=add('div','');
    header.className='receipt';
    add('span','FUSION  /  ROUTE',header);
    add('h3',displayName(build.id)+' · '+modes.get(plan.mode)+(plan.restrictions?' · '+plan.restrictions:''),header);
    const summary=add('strong','',header);
    summary.append(operations(plan));
    add('em',' · ',summary);
    summary.append('累计升 '+plan.training+' 级 · '+plan.alarms+' 次警报制卡');
    const face=add('i','',header);
    face.className='arc-art';
    paintPlate(face,build.id);
    const goalTraining=plan.targetLevel-target.level;
    const materialTraining=build.training+plan.donorTraining;
    add('p',(materialTraining?'素材合计升 '+materialTraining+' 级':'素材无需练级')+
      (goalTraining?'，目标升 '+goalTraining+' 级至 Lv.'+plan.targetLevel:'，目标无需练级')+
      (plan.training?'。未扣除合体或强化的经验奖励。':'。'),header).className='note';
    // Summons are already registered. Check only newly fused outputs in personal mode.
    const made=new Set(steps.map(step=>step.p.id));
    const requirements=ids=>[...ids].filter(unlock).map(id=>displayName(id)+' · '+unlock(id)).join('　/　');
    const gates=requirements(made);
    const assumed=personal?'':requirements([...sources.keys()].filter(id=>!made.has(id)));
    if(gates)add('p','合成条件　'+gates).className='unlock-note';
    if(assumed)add('p','若需自行合成素材　'+assumed).className='unlock-note';
    if(networkSources.length)add('strong','公开处刑技能来源　'+networkSources.join('　'));
    for(const c of cards)if(c.reward){
      add('p','需另备「'+name(c.skill)+'」技能卡 × 1。已有可直接使用，否则在'+c.reward+'领取。无需空白卡。').className='unlock-note';
    }
    const prep=add('div','');
    prep.className='supply';
    add('b',personal?'从全书召唤':networkSources.length?'准备素材':'准备初始素材',prep);
    for(const [id,count] of sources)add('span',displayName(id)+(count>1?' × '+count:''),prep);
    add('small','重复素材在用完后再召唤。',prep);
    const map=add('aside','');
    map.className='step-map';
    const tracker=add('b','',map);
    const checkmarks=[];
    const refreshTracker=()=>{
      tracker.textContent='已完成  '+checkmarks.filter(box=>box.checked).length+' / '+(steps.length+gallows.length);
    };
    function jump(text,node){
      const button=add('button',text,map);
      button.type='button';
      button.onclick=()=>{
        if(node===form)voice.say('back');
        node.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        node.tabIndex=-1;node.focus({preventScroll:true});
      };
      return button;
    }
    jump('↑  返回配装',form);
    const body=add('div','');
    body.className='instructions';
    function addStep(id,index,label){
      const block=add('section','',body);
      const print=add('div','',block);
      print.className='step-print';
      print.setAttribute('aria-hidden','true');
      const watermark=add('span','',print);
      watermark.className='arc-art';
      paintPlate(watermark,id);
      const stepLink=jump(String(index+1).padStart(2,'0')+'  '+label,block);
      const done=add('label','',block);
      done.className='step-check';
      const box=add('input','',done);box.type='checkbox';
      box.setAttribute('aria-label','标记第 '+(index+1)+' 步完成');
      checkmarks.push(box);
      done.append('完成');
      box.onchange=()=>{
        block.classList.toggle('checked',box.checked);
        stepLink.classList.toggle('checked',box.checked);
        refreshTracker();
        if(checkmarks.every(mark=>mark.checked))voice.say('praise');
      };
      return block;
    }
    steps.forEach(({p,refs,from,pass,needsTrait,needed},index)=>{
      const block=addStep(p.id,index,displayName(p.id));
      const origin=ref=>displayName(ref.p.id)+(ref.step?'（第 '+ref.step+' 步）':' Lv.'+(current().records?.get(ref.p.id)?.level||people.get(ref.p.id).level));
      const title=add('h4','',block);
      add('em','第 '+(index+1)+' 步',title);
      const formula=add('span','',title);
      refs.forEach((ref,i)=>{
        if(i)add('b',' ＋ ',formula);
        const ingredient=add(ref.step?'button':'span',origin(ref),formula);
        if(ref.step){
          ingredient.type='button';
          ingredient.onclick=()=>result.querySelectorAll('section')[ref.step-1].scrollIntoView({block:'center'});
          ingredient.title='查看第 '+ref.step+' 步';
        }
      });
      add('b',' ＝ ',formula);
      add('span',displayName(p.id),formula).className='output-name';
      if(unlock(p.id))add('p','合成条件　'+unlock(p.id),block).className='unlock-note';
      for(const {p:x} of refs){
        const start=x.inputs?people.get(x.id).level:current().records?.get(x.id)?.level??people.get(x.id).level;
        if(x.level<=start)continue;
        const keep=x.learned.filter(u=>x.held.includes(u.skill));
        add('p','合体前将'+displayName(x.id)+'升至 Lv.'+x.level+
          (keep.length?'，学会并保留'+keep.map(u=>name(u.skill)).join('、'):'')+'。',block);
      }
      if(p.rank){
        const {id,min,max}=p.rank,main=p.inputs.find(x=>x.id===id);
        const range='Lv.'+min+(min===max?'':'–'+max);
        add('strong','宝魔合体　'+displayName(id)+' 按 Lv.'+main.level+' 计算，结果有效范围为 '+range+'。'+
          (main.inputs&&max<99?'请核对合体奖励后的等级，超过上限需重新计算。':''),block);
      }
      add('p','素材技能 '+refs.map(r=>r.p.held.length).join(' + ')+' ＝ '+p.total+
        '　成品自带 '+people.get(p.id).base.length+' 个　继承格上限 '+p.cap+' 个　实际选取 '+p.inherited.length+' 个',block);
      if(needsTrait)add('p','特性选「'+name(trait)+'」'+(pass<0?'（自身特性）':'，来自'+displayName(refs[pass].p.id)),block);
      else add('p','特性任选。',block);
      for(const [i,selected] of from.entries()){
        if(!selected.length)continue;
        const take=add('strong','从'+displayName(refs[i].p.id)+'继承　',block);
        for(const skill of selected){
          const chip=add('span','',take);
          paint(add('i','',chip),skills.get(skill).category);
          chip.append(name(skill));
        }
      }
      const extra=p.inherited.filter(s=>!needed.includes(s));
      if(extra.length)add('p','补位选取　'+extra.map(name).join('、')+'。请按此选满，避免影响下一步继承格数。',block);
    });
    const prepArea=gallows.length?body:result;
    const finish=add('h3',gallows.length?'强化前准备':'完成配装',prepArea);
    finish.className='finish-title';
    if(!gallows.length)jump('最终配装',finish);
    const base=target.base.filter(s=>natural.includes(s));
    if(base.length)add('p','保留自带技能　'+base.map(name).join('、'),prepArea);
    const upgrades=target.up.filter(u=>natural.includes(u.skill));
    for(const u of upgrades)add('p','升至 Lv.'+u.level+'，学会「'+name(u.skill)+'」。',prepArea);
    for(const card of cards)if(card.reward){
      add('p','挑战奖励卡　将「'+name(card.skill)+'」技能卡交给'+displayName(build.id)+'。',prepArea);
    }else add('p',(card.alarm?'警报电椅':'普通电椅')+'　'+displayName(card.id)+' → 「'+name(card.skill)+'」技能卡，交给'+displayName(build.id)+'。',prepArea);
    const drop=build.held.filter(s=>!wanted.includes(s));
    if(drop.length)add('p','需要腾位置时，替换'+drop.map(name).join('、')+'。',prepArea);
    if(gallows.length){
      add('p','先存档，再进行普通绞刑。每次消耗一只素材，随机继承一个可传技能，抽错可读档重试。'+
        (gallows.length>1?'同一只面具通常每天只能强化一次，后续步骤可隔天进行。':''),body);
      const learned=new Set(wanted.filter(k=>!gallows.some(g=>g.skill===k)));
      gallows.forEach((g,i)=>{
        const index=steps.length+i;
        const same=gallows.filter(x=>x.id===g.id&&x.level===g.level);
        const repeated=same.indexOf(g);
        const block=addStep(build.id,index,'绞刑 · '+(same.length>1?displayName(g.id):name(g.skill)));
        const title=add('h4','',block);
        add('em','第 '+(index+1)+' 步',title);
        const formula=add('span','',title);
        add('span',displayName(g.id)+' Lv.'+g.level,formula);
        add('b',' → 绞刑强化 → ',formula);
        add('span',displayName(build.id),formula).className='output-name';
        if(g.training)add('p','先将'+displayName(g.id)+'从 Lv.'+g.start+' 升到 Lv.'+g.level+'，学会并保留「'+name(g.skill)+'」。',block);
        if(same.length>1){
          add('strong',same.map(x=>name(x.skill)).join('、')+'（第 '+(repeated+1)+' / '+same.length+' 次）',block);
          add('p',repeated?'再次召唤同一素材，补尚未学会的技能。':'抽到其中任意一个都保留，顺序不限。',block);
        }else add('strong','要继承　'+name(g.skill),block);
        const others=g.pool.filter(k=>!learned.has(k)&&!same.some(x=>x.skill===k));
        if(others.length)add('p','其他可能传入的技能　'+others.map(name).join('、')+'。以实际保留的技能为准。',block);
        learned.add(g.skill);
      });
      const finalTitle=add('h3','完成配装');
      finalTitle.className='finish-title';
      jump('最终配装',finalTitle);
    }
    refreshTracker();
    const loadout=add('div','');
    loadout.className='finished';
    loadout.setAttribute('aria-label','最终技能');
    for(const k of wanted){
      const item=add('span','',loadout);
      paint(add('i','',item),skills.get(k).category);
      item.append(name(k));
    }
    add('p','按普通合体计算。'+(chairCards.length?'请准备 '+chairCards.length+' 张空白卡。':'')+
      '未读取 COOP 进度、周目或背包库存。结果为搜索范围内的推荐路线，未穷举所有可能。').className='note';
    const edit=add('a','返回配装 ↑');
    edit.className='return-edit';
    edit.href='#buildPlanner';
    edit.onclick=e=>{e.preventDefault();voice.say('back');form.scrollIntoView({block:'start'})};
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    closeMenu();
    invalidate();
    const token=generation;
    const invalid=message=>{
      progress.textContent=message;
      if(progress.getBoundingClientRect().bottom>innerHeight)progress.scrollIntoView({block:'center'});
    };
    const target=targetId(),choice=trait.value.trim();
    if(!target)return invalid('请从列表中选择已启用的目标面具。');
    if(choice&&!traits.has(choice))return invalid('未识别该特性，请从列表中选择或留空。');
    const wanted=fields.map(field=>byName.get(field.value.trim()));
    if(wanted.includes(undefined)){
      const index=wanted.indexOf(undefined);
      invalid('请为技能 '+(index+1)+' 选择有效技能。');
      fields[index].focus({preventScroll:true});
      return;
    }
    const source=current();
    const donors=new Map();
    for(const [k,select] of donorFields)if(wanted.includes(k)&&select.value)donors.set(k,select.value);
    const options={...source,target,trait:traits.get(choice),wanted,donors,excluded,
      allowRewards:$('allowRewards').checked,allowGallows:$('allowGallows').checked,allowCards:!$('noCards').checked,allowAlarm:!$('noAlarm').checked};
    const compare=e.submitter===$('compareBuild');
    const order=[preference.value];
    if(compare)for(const id of modes.keys())if(id!==preference.value)order.push(id);
    $('planBuild').disabled=true;
    $('compareBuild').disabled=true;
    $('cancelBuild').hidden=false;
    progress.textContent='正在核对合体配方和技能来源…';
    try{
      const errors=new Map();
      let started=false;
      for(const mode of order){
        const iter=search({...options,mode});
        const title=modes.get(mode);
        progress.textContent=title+' · 正在核对合体配方和技能来源…';
        let next;
        do{
          await new Promise(resolve=>setTimeout(resolve,0));
          if(token!==generation)return;
          next=iter.next();
          // The first yield or success means the planner accepted the requested build.
          if(!started && (!next.done || !next.value.error)){
            started=true;
            cut?.play(displayName(target));
            if(cut?.active)voice.say('start');
          }
          if(!next.done)progress.textContent=title+' · 正在搜索第 '+next.value+' 层中间素材…';
        }while(!next.done);
        const plan=next.value;
        if(plan.error){
          if(!errors.has(plan.error))errors.set(plan.error,[]);
          errors.get(plan.error).push(title);
          continue;
        }
        if(!compare){render(plan,!!source.records);break}
        const button=add('button','',comparison);
        add('b',title,button);
        add('span',operations(plan),button);
        add('span','升 '+plan.training+' 级 · '+plan.alarms+' 次警报制卡',button);
        button.type='button';
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>{
          for(const b of comparison.children)b.setAttribute('aria-pressed',String(b===button));
          preference.value=mode;
          info();
          render(plan,!!source.records);
        };
        if(comparison.children.length===1)button.onclick();
      }
      if(!result.childElementCount)cut?.stop();
      else announceResult();
      progress.textContent=[...errors].map(([msg,labels])=>(compare?labels.join('、')+' · ':'')+msg).join(' ');
      if(result.childElementCount||progress.textContent){
        const start=progress.textContent?progress:compare?comparison:result;
        if(start.getBoundingClientRect().top>innerHeight*.36)start.scrollIntoView({block:'start'});
      }
    }catch(err){
      cut?.stop();
      console.error(err);
      result.replaceChildren();
      progress.textContent='计算失败，请检查全书记录和技能选择。';
    }finally{
      if(token===generation){$('planBuild').disabled=false;$('compareBuild').disabled=false;$('cancelBuild').hidden=true}
    }
  };
  return {refresh,fill};
};
