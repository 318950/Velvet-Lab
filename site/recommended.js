'use strict';
const recommendations=(()=>{
  const root=document.getElementById('recommendations');
  const get=s=>root.querySelector(s);
  const query=get('input'),filter=get('select'),list=get('.rc-list'),preview=get('.rc-preview');
  const shot=get('.rc-shot img'),zoom=get('.rc-zoom');
  const skills=new Map(window.velvetSkills.records.map(s=>[s.name,s]));
  const normalize=s=>s.toLowerCase().replace(/[\s·・-]/g,'').replace(/(?:概率|几率)/g,'机率');
  const skillName=s=>s==='圣母的细语'?'圣母的呢喃':s.replace('概率UP','机率UP');
  const types='物理 枪击 火焰 冰冻 电击 疾风 念动 核热 祝福 咒怨 万能 异常 辅助 恢复 反弹'.split(' ');
  function describe(b){
    const entry=catalogById.get(b.id);
    const names=b.skills.map(skillName);
    const terms=[entry.name,b.gameName,entry.en,entry.ja,entry.arc,b.type,b.trait,...b.skills,...names];
    return {...b,names,keywords:normalize(terms.join('|'))};
  }
  const original=window.recommendedBuilds.map(describe).sort((a,b)=>types.indexOf(a.type)-types.indexOf(b.type));
  const records=new Map(window.velvetSkills.records.map(s=>[s.id,s]));
  let builds=original,signature='',fetching=false;
  let requested=Number(new URLSearchParams(location.search).get('submission'));
  const submit=document.createElement('a'),credit=document.createElement('a');
  submit.textContent='＋ 论坛投稿';submit.className='rc-submit';submit.href='/forum/#recommend';
  credit.className='rc-credit';credit.hidden=true;
  if(/^https?:$/.test(location.protocol)){
    get('.rc-count span').replaceWith(credit,submit);
    filter.add(new Option('玩家投稿','community'));
    window.addEventListener('focus',refresh);
    setInterval(refresh,30000);
  }
  async function refresh(){
    if(fetching||document.hidden||location.hash!=='#recommended'||!/^https?:$/.test(location.protocol))return;
    fetching=true;
    try{
      const response=await fetch('/api/forum/recommendations',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});
      if(!response.ok)return;
      const data=await response.json();
      if(!Array.isArray(data)||location.hash!=='#recommended'||signature===JSON.stringify(data))return;
      const extra=[];
      for(const item of data){
        if(!item||!catalogById.has(item.id)||!Number.isSafeInteger(item.postId)||!types.includes(item.type)||
          !Array.isArray(item.skills)||item.skills.length!==8||new Set(item.skills).size!==8)continue;
        const trait=records.get(item.trait)?.name,names=item.skills.map(id=>records.get(id)?.name);
        if(!trait||names.some(name=>!name||!skills.has(skillName(name))))continue;
        extra.push(describe({id:item.id,postId:item.postId,nickname:item.nickname,type:item.type,trait,
          skills:names,gameName:item.nickname,src:'/api/forum/posts/'+item.postId+'/image'}));
      }
      signature=JSON.stringify(data);
      builds=original.concat(extra);
      const wanted=requested||current?.postId;
      if(wanted)current=extra.find(b=>b.postId===wanted);
      requested=0;
      if(zoom.open&&!current)zoom.close();
      draw();
    }catch(e){console.warn('暂时无法读取玩家投稿',e.message)}
    finally{fetching=false}
  }
  for(const type of types)filter.add(new Option(type,type));
  let current,visible=[],pending;
  function select(build,sound=false){
    current=build;
    const index=visible.indexOf(build);
    for(const [i,row] of Array.from(list.children).entries())row.setAttribute('aria-selected',i===index);
    credit.hidden=!build?.postId;
    if(build?.postId){
      credit.href='/forum/#post/'+build.postId;
      credit.textContent='@'+build.nickname+' ↗';
      credit.title='查看 '+build.nickname+' 的原帖';
    }
    preview.hidden=!build;
    get('.rc-empty').hidden=!!build;
    if(!build){
      list.removeAttribute('aria-activedescendant');
      return;
    }
    const row=list.children[index];
    list.setAttribute('aria-activedescendant',row.id);
    row.scrollIntoView({block:'nearest'});
    const title=displayName(build.id);
    get('h3').textContent=title;
    get('.rc-title span').textContent=build.trait;
    get('.rc-title span').title=skills.get(build.trait).effect;
    shot.src=build.src;
    shot.alt=title+' · 游戏配装截图';
    get('.rc-skills').replaceChildren(...build.names.map((name,i)=>{
      const skill=skills.get(name),cell=document.createElement('span'),icon=document.createElement('i');
      window.paintSkillIcon(icon,skill.category);
      cell.append(icon,build.skills[i]);
      cell.title=(name===build.skills[i]?'':name+' · ')+skill.effect;
      return cell;
    }));
    if(sound && typeof sfx==='function')sfx('hover');
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      shot.animate([{transform:'translateX(12px)',opacity:.65},{transform:'none',opacity:1}],{duration:155});
  }
  function draw(){
    const term=normalize(query.value);
    visible=builds.filter(b=>(!filter.value||b.type===filter.value||filter.value==='community'&&b.postId)&&
      (!term||b.keywords.includes(term)||normalize(displayName(b.id)).includes(term)));
    get('.rc-count strong').textContent='配装  '+visible.length+' / '+builds.length;
    list.replaceChildren(...visible.map(b=>{
      const row=document.createElement('div');
      row.role='option';
      row.id='pick-'+(b.postId?'community-'+b.postId:b.id);
      if(b.postId)row.classList.add('community');
      const number=document.createElement('b'),label=document.createElement('strong'),type=document.createElement('span');
      number.textContent=String(builds.indexOf(b)+1).padStart(2,'0');
      label.textContent=displayName(b.id);
      type.textContent=b.type;
      const icon=document.createElement('i');
      window.paintSkillIcon(icon,b.type==='反弹'?'被动':b.type);
      row.append(number,label,icon,type);
      row.onclick=()=>{list.focus({preventScroll:true});select(b,true)};
      return row;
    }));
    select(visible.includes(current)?current:visible[0]);
  }
  query.oninput=filter.onchange=draw;
  get('.rc-empty button').onclick=()=>{query.value=filter.value='';draw();query.focus()};
  root.addEventListener('keydown',event=>{
    if(event.isComposing||zoom.open||event.target===filter||!visible.length)return;
    const step={ArrowDown:1,ArrowUp:-1}[event.key];
    if(!step)return;
    event.preventDefault();
    select(visible[(visible.indexOf(current)+step+visible.length)%visible.length],true);
  });
  get('.rc-shot').onclick=()=>{
    get('.rc-zoom img').src=shot.src;
    get('.rc-zoom img').alt=shot.alt;
    zoom.showModal();
  };
  zoom.onclick=e=>{e.stopPropagation();zoom.close()};
  window.addEventListener('hashchange',()=>{if(zoom.open)zoom.close()});
  get('.rc-title button').onclick=()=>{
    pending=current;
    location.hash='buildPlanner';
  };
  return {
    open(){draw();refresh();list.focus({preventScroll:true})},
    async applyPending(ready){
      if(!pending)return;
      const build=pending;
      pending=null;
      const fill=await ready;
      if(location.hash==='#buildPlanner')fill(build.id,build.trait,build.names);
    }
  };
})();
