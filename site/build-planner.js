'use strict';
// A state describes a concrete build. Bits 0..7 are requested skills, bit 8 the trait.
// Only dominated or low-ranked alternatives are pruned, never individual recipe inputs.
window.BuildPlanner=(()=>{
  const skills=new Map(window.velvetSkills.records.map(s=>[s.id,s]));
  // A challenge reward is a finished card. It has no Persona or chair cost.
  const challengeSources=new Map([
    ['Foggy Day ???','天鹅绒房间挑战战斗「FOGGY DAY」Lv.???（番长·鸣上悠），达到 170 万分']
  ]);
  const rewardCards=new Map([...skills.values()].filter(s=>challengeSources.has(s.card))
    .map(s=>[s.id,challengeSources.get(s.card)]));
  const networkSkills=[...skills.values()].filter(s=>['Magic Ability','Almighty Amp'].includes(s.en)).map(s=>s.id);
  const people=new Map(window.RoyalFusion.list.map(p=>[p.name,{
    ...p,id:p.name,...window.plannerRules[p.name],base:[],up:[],traits:[]
  }]));
  const traits=new Map();
  for(const s of skills.values()){
    if(s.category==='特性')for(const name of [s.name,...s.aliases])traits.set(name,s.id);
    for(const {id,level,kind} of s.learners){
      const p=people.get(id);
      if(!p)continue;
      if(s.category==='特性'){
        if(kind==='初始特性')p.trait=s.id;
        p.traits.push(s.id);
      }else if(level===0)p.base.push(s.id);
      else p.up.push({level,skill:s.id});
    }
  }
  traits.set('汲取殆尽的嘴色',traits.get('汲取殆尽的嘴巴'));
  for(const p of people.values())p.up.sort((a,b)=>a.level-b.level);
  function transferable(persona,id){
    const s=skills.get(id);
    return !!s && s.category!=='特性' && !s.unique && !persona.blocked.includes(s.category);
  }
  function capacity(total,initial){
    const slots=total>=32?6:total>=24?5:total>=12?4:total>=9?3:total>=6?2:1;
    return Math.min(slots,8-initial);
  }
  const pop=Array.from({length:512},(_,i)=>i.toString(2).replaceAll('0','').length);
  const modes=new Map([['balanced','综合推荐'],['fusions','最少合体'],['training','最少练级']]);
  function* search({target,wanted,trait='',records=null,calculator,excluded=new Set(),allowAlarm=true,allowCards=true,allowGallows=false,allowRewards=true,mode='balanced',donors=new Map()}){
    const goal=people.get(target);
    const restrictions=!allowCards?'无技能卡':!allowAlarm?'无警报':'';
    const fail=error=>({error:restrictions?'【'+restrictions+'】'+error:error});
    if(!modes.has(mode))return fail('请选择路线偏好。');
    const trainingFirst=mode==='training';
    if(!goal || excluded.has(target))return fail('请选择已启用的目标面具。');
    if(wanted.length!==8 || wanted.some(k=>!skills.has(k)||skills.get(k).category==='特性'))
      return fail('请选齐八个技能。');
    if(new Set(wanted).size!==8)return fail('八个技能不能重复。');
    if(trait && skills.get(trait)?.category!=='特性')return fail('请选择有效特性。');
    if(goal.rare)return fail('宝魔无法通过合体获得。');
    const name=k=>skills.get(k).name;
    const natural=wanted.filter(k=>goal.base.includes(k)||goal.up.some(u=>u.skill===k));
    const missing=wanted.filter(k=>!natural.includes(k));
    const needTrait=trait && goal.trait!==trait;
    if(needTrait && skills.get(trait).unique)return fail(name(trait)+'是专属特性，无法传给目标面具。');
    const exclusive=missing.filter(k=>skills.get(k).unique);
    if(exclusive.length)return fail(exclusive.map(name).join('、')+'是专属技能，目标面具无法习得。');
    const enabled=id=>id!==target && !excluded.has(id);
    const available=id=>enabled(id) && (!records || records.has(id));
    const assigned=new Map();
    for(const k of networkSkills){
      if(!missing.includes(k))continue;
      const id=donors.get(k);
      const eligible=p=>p && available(p.id) && !p.rare &&
        (!records || records.get(p.id).skills.some(s=>s.id===k));
      if(!id){
        if(!records)return fail('请在公开处刑素材中选择已学会「'+name(k)+'」的面具。');
        if(![...people.values()].some(eligible))return fail('全书中没有可用的「'+name(k)+'」素材，已排除目标本身和未启用的 DLC。');
        continue;
      }
      if(!eligible(people.get(id)))return fail('指定的「'+name(k)+'」素材不可用，请重新选择。');
      assigned.set(k,id);
    }
    const upgrades=goal.up.filter(u=>wanted.includes(u.skill));
    // In training mode a skill learned late by the target can instead
    // arrive from a parent or card. Include it in intermediate states.
    const tracked=trainingFirst?missing.concat(upgrades.map(u=>u.skill)):missing;
    const cards=new Map();
    for(const k of missing){
      const reward=rewardCards.get(k);
      if(!reward)continue;
      if(allowCards&&allowRewards)cards.set(k,{skill:k,reward,alarm:false});
      else if(!skills.get(k).learners.length&&![...people.values()].some(p=>available(p.id)&&records?.get(p.id).skills.some(s=>s.id===k))){
        return fail('当前素材没有「'+name(k)+'」。可在'+reward+'获得技能卡。请允许使用挑战奖励卡，或导入已学会该技能的其他面具。');
      }
    }
    if(allowCards)for(const p of people.values())if(available(p.id)){
      for(const [k,alarm] of p.cards){
        if(!tracked.includes(k)||(!allowAlarm && alarm))continue;
        if(!cards.has(k)||(!alarm && cards.get(k).alarm))cards.set(k,{id:p.id,skill:k,alarm});
      }
    }
    // A normal strengthening attempt consumes one summoned donor. Only count
    // skills actually held or learned strictly after the registered level.
    const sacrifices=new Map();
    if(allowGallows)for(const p of people.values()){
      if(!available(p.id))continue;
      const record=records?.get(p.id);
      const start=record?.level??p.level;
      const held=record?record.skills.map(s=>s.id):[...p.base];
      if(!record)for(const [k,id] of assigned)if(id===p.id&&!held.includes(k))held.push(k);
      for(const k of tracked){
        if(cards.has(k)||!transferable(goal,k)||(assigned.has(k)&&assigned.get(k)!==p.id))continue;
        const level=held.includes(k)?start:p.up.find(u=>u.skill===k&&u.level>start)?.level;
        if(!level)continue;
        const learned=p.up.filter(u=>u.level>start&&u.level<=level).map(u=>u.skill);
        const pool=[...new Set([...held,...learned])].filter(s=>transferable(goal,s));
        const option={id:p.id,skill:k,start,level,training:level-start,pool};
        const prev=sacrifices.get(k);
        if(!prev||better([option.training,pool.length,start],[prev.training,prev.pool.length,prev.start]))
          sacrifices.set(k,option);
      }
    }
    // Reserve inheritance slots for mandatory skills, then avoid random
    // transfers (most training first), alarm cards and finally normal cards.
    const forcedSkill=k=>!cards.has(k)&&!sacrifices.has(k);
    const priority=k=>forcedSkill(k)?0:sacrifices.has(k)?1:cards.get(k).alarm?2:3;
    tracked.sort((a,b)=>priority(a)-priority(b)||
      (sacrifices.get(b)?.training??0)-(sacrifices.get(a)?.training??0)||
      (sacrifices.get(b)?.pool.length??0)-(sacrifices.get(a)?.pool.length??0));
    const bits=new Map(tracked.map((s,i)=>[s,1<<i]));
    const traitBit=needTrait?256:0;
    const must=missing.filter(forcedSkill);
    const blocked=must.filter(k=>!transferable(goal,k));
    if(blocked.length)return fail(blocked.map(name).join('、')+'无法由目标继承。'+(allowCards?'当前条件下没有可用的制卡来源。':'可尝试允许制卡。'));
    const all=calculator.ranges();
    const finals=all.filter(r=>r.result===target && r.sources.every(enabled));
    if(!finals.length)return fail('当前 DLC 设置下找不到该面具的合体配方。');
    const maxSlots=Math.max(...finals.map(r=>capacity(r.sources.length*8,goal.base.length)));
    if(must.length>maxSlots)return fail('目标自带 '+goal.base.length+' 个技能，本次最多继承 '+maxSlots+
      ' 个。还有 '+(must.length-maxSlots)+' 个技能需要其他来源。'+(allowCards?'需继承的技能为'+must.map(name).join('、')+'。':'可尝试允许制卡。'));
    const mustMask=must.reduce((a,k)=>a|bits.get(k),traitBit);
    const score=mask=>pop[mask&mustMask]*12+pop[mask&255]*3;
    const maskFor=held=>held.reduce((m,k)=>m|(bits.get(k)||0),0);
    const inheritMask=new Map();
    for(const p of people.values())inheritMask.set(p.id,maskFor(tracked.filter(k=>transferable(p,k)&&!p.base.includes(k))));
    // Try each relevant stopping level, counting the final persona only once.
    const levels=trainingFirst?[...new Set([goal.level,...upgrades.map(u=>u.level)])]:[upgrades.at(-1)?.level??goal.level];
    const finishes=[];
    for(const level of levels){
      const learned=natural.filter(k=>goal.base.includes(k)||upgrades.some(u=>u.skill===k&&u.level<=level));
      const need=tracked.filter(k=>!learned.includes(k));
      const forced=need.filter(forcedSkill);
      if(forced.length>maxSlots||forced.some(k=>!transferable(goal,k)))continue;
      finishes.push({level,learned,need,forced:maskFor(forced)});
    }
    const groups=new Map();
    const minExtra=Math.max(missing.length-maxSlots,missing.filter(k=>!transferable(goal,k)).length);
    const minAlarms=allowGallows?0:Math.max(0,minExtra-missing.filter(k=>cards.get(k)?.alarm===false).length);
    let best=null, closest=null, examined=0, limited=false;
    const weight=p=>(trainingFirst?p.training*10000+p.count:p.count*10000+p.training)+p.baseSum/10000;
    // Lexicographic ordering keeps the chosen priority strict regardless
    // of the number of cards or levels on the other side of a tradeoff.
    function rank(count,cardCount,alarms,training,baseSum,random=0){
      const extra=cardCount+random;
      if(trainingFirst)return [training,count+extra,random,cardCount,alarms,baseSum];
      if(mode==='fusions')return [count,extra,random,alarms,training,baseSum];
      return [count+extra,random,cardCount,alarms,training,baseSum];
    }
    function better(a,b){
      for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i];
      return false;
    }
    const minTraining=finishes[0].level-goal.level;
    function canImprove(count,training){
      if(!best)return true;
      if(trainingFirst && training+minTraining!==best.training)return training+minTraining<best.training;
      if(mode==='fusions')return count<=best.build.count;
      return count+minExtra<=best.build.count+best.cards.length+best.gallows.length;
    }
    // Keep distinct levels until pruning: a cheap high-level summon may
    // already have passed a treasure rank available to a fresh copy.
    const stateKey=(level,mask,slots)=>(level*512+mask)*9+slots;
    function insert(map,p){
      let bucket=map.get(p.id);
      if(!bucket)map.set(p.id,bucket=new Map());
      const key=stateKey(p.level,p.mask,p.held.length), prev=bucket.get(key);
      if(prev && weight(prev)<=weight(p))return;
      bucket.set(key,p);
    }
    function learn(held,skill){
      if(held.includes(skill))return false;
      if(held.length===8){
        if(!bits.has(skill))return false;
        const i=held.findIndex(k=>!bits.has(k));
        if(i<0)return false;
        held.splice(i,1);
      }
      held.push(skill);
      return true;
    }
    function train(p,level){
      const held=[...p.held],learned=[...p.learned];
      for(const u of people.get(p.id).up){
        if(u.level>p.level && u.level<=level && learn(held,u.skill))learned.push(u);
      }
      return {...p,level,held,learned,training:p.training+level-p.level,mask:maskFor(held)|(p.carries?traitBit:0)};
    }
    function grow(p,map){
      const model=people.get(p.id);
      const baseMask=maskFor(p.held)|(p.carries?traitBit:0);
      insert(map,{...p,mask:baseMask});
      if(model.rare || !model.up.length)return;
      const held=[...p.held], learned=[];
      for(const {level,skill} of model.up){
        if(level<=p.level || !learn(held,skill))continue;
        learned.push({level,skill});
        insert(map,{...p,held:[...held],level,learned:[...learned],training:p.training+level-p.level,
          mask:maskFor(held)|(p.carries?traitBit:0)});
      }
    }
    for(const model of people.values()){
      if(!available(model.id))continue;
      const r=records?.get(model.id);
      // A pinned skill can start only on the chosen donor. Other copies still
      // count towards the number of slots, but cannot seed a competing route.
      const held=r?r.skills.map(s=>assigned.has(s.id)&&assigned.get(s.id)!==model.id?null:s.id):[...model.base];
      if(!r)for(const [skill,id] of assigned)if(id===model.id&&!held.includes(skill))held.push(skill);
      if(held.length>8)return fail('指定的公开处刑素材超过八个技能，请调整素材。');
      const carries=!!needTrait && (model.rare?model.traits.includes(trait):
        (r?traits.get(r.trait):model.trait)===trait);
      grow({id:model.id,held,carries,level:r?.level||model.level,learned:[],count:0,training:0,baseSum:0},groups);
    }
    const recipes=all.filter(r=>enabled(r.result)&&r.sources.every(enabled));
    function prune(bucket){
      const states=[...bucket.values()].sort((a,b)=>weight(a)-weight(b)||b.held.length-a.held.length);
      const keep=[];
      for(const p of states){
        if(keep.some(x=>x.level<=p.level && (x.mask|p.mask)===x.mask && x.held.length>=p.held.length))continue;
        keep.push(p);
      }
      if(keep.length<=12)return keep;
      limited=true;
      const cheapest=keep.shift();
      return [cheapest,...keep.sort((a,b)=>score(b.mask)-score(a.mask)||weight(a)-weight(b)).slice(0,11)];
    }
    // Parent pairs with the same transferable skills and capacity share the
    // same finishing choices, even if their trees and training costs differ.
    const finishCache=new Map();
    function finishOptions(possible,cap){
      const key=possible*9+cap;
      if(finishCache.has(key))return finishCache.get(key);
      const options=[];
      for(const finish of finishes){
        if((possible&finish.forced)!==finish.forced||pop[finish.forced]>cap)continue;
        const picks=finish.need.filter(k=>possible&bits.get(k)).slice(0,cap);
        const rest=finish.need.filter(k=>!picks.includes(k));
        const use=rest.filter(k=>cards.has(k)).map(k=>cards.get(k));
        const gallows=rest.filter(k=>!cards.has(k)).map(k=>sacrifices.get(k));
        const donorTraining=gallows.reduce((total,x)=>total+x.training,0);
        options.push({picks,finish,use,gallows,donorTraining});
        // Later stopping levels can save more donor levels than they cost.
        if(!donorTraining)break;
      }
      finishCache.set(key,options);
      return options;
    }
    function combine(recipe,inputs,final,map){
      if(recipe.main){
        const i=inputs[0].id===recipe.main?0:1, main=inputs[i];
        if(main.level>recipe.max)return;
        if(main.level<recipe.min)inputs[i]=train(main,recipe.min);
      }
      const p=people.get(recipe.result);
      let mask=0,total=0,count=1,training=0,baseSum=p.level;
      for(const x of inputs){mask|=x.mask;total+=x.held.length;count+=x.count;training+=x.training;baseSum+=x.baseSum}
      const carries=!!needTrait && (p.trait===trait || !!(mask&traitBit));
      const possible=mask&inheritMask.get(p.id);
      const cap=capacity(total,p.base.length);
      if(final){
        const supplied=possible|(carries?traitBit:0);
        if(!closest || score(supplied)>score(closest))closest=supplied;
        if((supplied&mustMask)!==mustMask || cap<must.length)return;
      }else{
        const native=maskFor(p.base)|(carries?traitBit:0);
        const prev=map.get(p.id);
        const previous=prev?.get(stateKey(p.level,native|possible,p.base.length+cap));
        if(previous && (trainingFirst?previous.training<training:previous.count<count))return;
      }
      const choices=tracked.filter(k=>possible&bits.get(k));
      const selections=final?finishOptions(possible,cap):[];
      function choose(start,list){
        if(list.length===cap || choices.length<=cap){selections.push({picks:choices.length<=cap?choices:list});return}
        for(let j=start;j<=choices.length-cap+list.length;j++){
          choose(j+1,[...list,choices[j]]);
        }
      }
      if(!final)choose(0,[]);
      for(const {picks,finish,use,gallows,donorTraining} of selections){
        const inherited=[...picks];
        for(const input of inputs){
          for(const k of input.held){
            if(inherited.length>=cap)break;
            if(!k||(!final&&bits.has(k))||p.base.includes(k)||inherited.includes(k)||!transferable(p,k))continue;
            inherited.push(k);
          }
        }
        const built={id:p.id,inputs,level:p.level,count,training,baseSum,carries,cap,total,learned:[],
          rank:recipe.main?{id:recipe.main,min:recipe.min,max:recipe.max}:null,
          inherited,held:[...p.base,...inherited]};
        if(!final){grow(built,map);continue}
        const kept=finish.learned.filter(k=>!inherited.includes(k));
        const targetLevel=upgrades.filter(u=>kept.includes(u.skill)).at(-1)?.level??goal.level;
        const totalTraining=training+targetLevel-goal.level+donorTraining;
        const alarms=use.filter(c=>c.alarm).length;
        const order=rank(count,use.length,alarms,totalTraining,baseSum,gallows.length);
        if(!best||better(order,best.order))best={build:built,cards:use,gallows,donorTraining,order,natural:kept,trait,wanted,
          training:totalTraining,targetLevel,alarms,mode,restrictions};
      }
    }
    function visit(recipe,choices,final,map){
      const lists=recipe.sources.map(k=>choices.get(k));
      if(lists.some(x=>!x?.length))return;
      if(lists.length===2){
        for(const a of lists[0])for(const b of lists[1]){
          if(!final && ++examined>1400000){limited=true;return}
          if(!canImprove(a.count+b.count+1,a.training+b.training))continue;
          combine(recipe,[a,b],final,map);
        }
        return;
      }
      // Multiple ingredients: retain the cheapest way to cover each skill
      // combination and number of filled slots, instead of a Cartesian product.
      let partial=[{inputs:[],mask:0,total:0,weight:0}];
      for(const list of lists){
        const next=new Map();
        for(const a of partial)for(const b of list){
          const mask=a.mask|b.mask,total=a.total+b.held.length,key=mask*64+total,w=a.weight+weight(b);
          if(!next.has(key)||next.get(key).weight>w)next.set(key,{inputs:[...a.inputs,b],mask,total,weight:w});
        }
        partial=[...next.values()];
      }
      for(const part of partial)combine(recipe,part.inputs,final,map);
    }
    const depthLimit=5;
    let states=groups;
    for(let round=0;round<depthLimit;round++){
      const choices=new Map([...states].map(([id,b])=>[id,prune(b)]));
      for(const recipe of finals)visit(recipe,choices,true);
      // A newly reachable tree next round has at least round+2 fusions.
      // Ignore the final tie-break on ingredient base levels for this bound.
      if(best&&!better(rank(round+2,minExtra,minAlarms,minTraining,0),best.order))break;
      if(round===depthLimit-1||examined>1400000){limited=true;break}
      const next=new Map();
      for(const list of choices.values())for(const state of list)insert(next,state);
      let tick=performance.now();
      for(const recipe of recipes){
        visit(recipe,choices,false,next);
        if(performance.now()-tick>40){yield round+1;tick=performance.now()}
        if(examined>1400000)break;
      }
      states=next;
    }
    if(best)return {...best,limited};
    const gaps=must.filter(k=>!(closest&bits.get(k))).map(name);
    if(needTrait && !(closest&traitBit))gaps.unshift(name(trait));
    return fail('在当前素材和搜索范围内未找到完整路线。'+(gaps.length?'最接近的配方还缺'+gaps.join('、')+'。':'请检查素材数量和继承格。')+
      (allowGallows?'绞刑仅使用可召唤素材给成品补技能。':'可尝试开启「允许绞刑」。')+'未考虑技能变异或背包里的技能卡。');
  }
  return {skills,people,traits,networkSkills,rewardCards,modes,capacity,transferable,search};
})();
