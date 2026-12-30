'use strict';

// Each leaf is a summon from this player's compendium. Each internal node
// consumes its inputs once. Repeated ingredients need separate copies.
window.planPlayerFusions = function(recipes, finals, records, target, limit=3) {
  const best=new Map();
  for (const id of records.keys()) {
    // Even if the goal is registered, a recipe for rebuilding it cannot use it.
    if(id!==target) best.set(id,{id,cost:0});
  }
  function costOf(sources) {
    let cost=1;
    for(const id of sources) {
      const ingredient=best.get(id);
      if(!ingredient)return Infinity;
      cost+=ingredient.cost;
    }
    return cost;
  }
  // Positive step costs imply a cycle can never improve a route. Keep the
  // exact winning subtrees so later improvements cannot invalidate a plan.
  let changed=true;
  while(changed) {
    changed=false;
    for(const {sources,result} of recipes) {
      if(result===target || best.get(result)?.cost===0)continue;
      const cost=costOf(sources);
      if(cost < (best.get(result)?.cost ?? Infinity)) {
        best.set(result,{id:result,cost,inputs:sources.map(id=>best.get(id))});
        changed=true;
      }
    }
  }
  return finals.filter(r=>r.result===target)
    .map(r=>({cost:costOf(r.sources),sources:r.sources}))
    .filter(p=>Number.isFinite(p.cost))
    .sort((a,b)=>a.cost-b.cost)
    .slice(0,limit)
    .map(({cost,sources})=>{
      const steps=[], summons=new Map();
      function append(node) {
        if(!node.inputs) {
          summons.set(node.id,(summons.get(node.id)||0)+1);
          return {id:node.id};
        }
        const inputs=node.inputs.map(append);
        const step=steps.push({inputs,result:node.id});
        return {id:node.id,step};
      }
      append({id:target,inputs:sources.map(id=>best.get(id))});
      return {cost,steps,summons};
    });
};
