// Read only the already exported p5r-pc-compendium JSON. Never store the source file.
'use strict';
window.readPlayerCompendium = (() => {
  const english = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
  const variants = new Map([
    ['koropokguru','koropokkuru'], ['kushimitama','kusimitama'],
    ['mizanagipicaro','magatsuizanagipicaro'], ['mitra','mithra'], ['caithsith','caitsith']
  ]);
  const skillKey = s => s.normalize('NFKC').replace(/[・·.,\s]/g,'').replace('概率','机率');
  const skillVariants = new Map([
    ['指导','教练'], ['武道诀窍','武道的诀窍'], ['宣战宣言','宣战布告'],
    ['祸津曼陀罗','祸津曼荼罗'], ['圣母的细语','圣母的呢喃'], ['大气气功','大气功']
  ]);
  function check(ok) {
    if (!ok) throw new Error('全书记录不完整或格式有误，请重新选择 DATA.DAT 或全书 JSON。');
  }
  function name(value) {
    check(typeof value === 'string' && value.length <= 120 && value.trim());
    return value.trim();
  }
  const inRange = (v,max=99) => Number.isInteger(v) && v >= 1 && v <= max;
  const statKeys = ['strength','magic','endurance','agility','luck'];
  const registrations = new Set(['both','recordOnly','maskOnly','none']);
  return function readPlayerCompendium(text, catalog, skills) {
    let doc;
    try { doc = JSON.parse(text.replace(/^\uFEFF/,'')); }
    catch { throw new Error('无法读取 JSON，请选择全书导出文件。'); }
    if (doc?.format !== 'p5r-pc-compendium' || doc.formatVersion !== 1)
      throw new Error('仅支持 p5r-pc-compendium 第 1 版全书或摘要 JSON。');
    const rows = doc.compendium?.entries;
    check(Array.isArray(rows) && rows.length > 0 && rows.length <= 512);
    const byEnglish = new Map(catalog.map(p=>[english(p.en),p.id]));
    const skillNames = new Map(), skillEnglish = new Map();
    for (const s of skills) {
      skillEnglish.set(english(s.en),s.id);
      for (const n of [s.name,...s.aliases]) skillNames.set(skillKey(n),s.id);
    }
    function skillInfo(value,i) {
      const short = typeof value === 'string';
      const slot = short ? i+1 : value?.slot;
      check(inRange(slot,8));
      const label = name(short ? value : value?.nameCn);
      const key = skillKey(label);
      const id = skillNames.get(skillVariants.get(key) || key)
        || (!short && value.nameEn && skillEnglish.get(english(name(value.nameEn)))) || null;
      return {slot, name:label, id};
    }
    const records = new Map(), marked = new Set(), seen = new Set(), unmatched = [];
    for (const row of rows) {
      check(inRange(row?.id,65535) && !seen.has(row.id) && registrations.has(row.registration));
      seen.add(row.id);
      const recorded = row.registration === 'both' || row.registration === 'recordOnly';
      check(row.hasRecord === recorded);
      if (row.registration === 'none') continue;
      // Chinese names collide for Kin-Ki / Ongyo-Ki and both Orpheus variants.
      const key = english(name(row.nameEn));
      const id = byEnglish.get(variants.get(key) || key);
      if (!id) { unmatched.push(row.nameEn); continue; }
      // A mask-only alias (e.g. the second Satanael) must never erase a build.
      if (!recorded) { marked.add(id); continue; }
      check(!records.has(id) && inRange(row.level));
      const list = row.skills ?? row.skillsCn;
      check(Array.isArray(list) && list.length <= 8);
      const learned = list.map(skillInfo).sort((a,b)=>a.slot-b.slot);
      check(new Set(learned.map(s=>s.slot)).size === learned.length);
      const stats = row.stats == null ? null : statKeys.map(k=>row.stats[k]);
      check(!stats || stats.every(v=>inRange(v)));
      const trait = row.trait?.nameCn ?? row.traitNameCn;
      records.set(id, {
        id, gameId:row.id, registration:row.registration, level:row.level,
        trait:trait == null ? null : name(trait), stats, skills:learned
      });
    }
    for (const id of records.keys()) marked.delete(id);
    if (!records.size && !marked.size && unmatched.length)
      throw new Error('没有能与本站图鉴匹配的面具。');
    return {records, marked, unmatched};
  };
})();
