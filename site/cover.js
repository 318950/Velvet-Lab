const forumEntry=document.querySelector('.forum-entry');

const sections = {
  archive: '人格面具图鉴',
  fusion: '合体计算器',
  skills: '技能与特性图鉴',
  recommended: '推荐面具',
  about: '关于 Velvet Lab'
};
const dialog = document.querySelector('#section');
const letter = document.querySelector('#letter');
const joker = document.querySelector('.joker');
const input = document.querySelector('#q');
const hits = document.querySelector('#hits');
const frame = document.querySelector('.frame');
const skip = document.querySelector('#skip');
const replay = document.querySelector('#replay');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
let active = -1;
let introTimer;

function hideResults() {
  hits.hidden = true;
  input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
  active = -1;
}

function syncSection() {
  if (letter.open) letter.close();
  const key = location.hash.slice(1);
  const lab=['fusion','basic','buildPlanner','dlc'].includes(key);
  if(lab){
    endIntro();hideResults();leaveCatalog();
    if(dialog.open)dialog.close();
    const ready=openFusionLab();
    if(key==='buildPlanner')recommendations.applyPending(ready);
    return;
  }
  closeFusionLab();
  if (key === 'archive') {
    endIntro();hideResults();
    if(dialog.open)dialog.close();
    enterCatalog();
    return;
  }
  leaveCatalog();
  hideResults();
  if (!Object.hasOwn(sections,key)) {
    if (dialog.open) dialog.close();
    hideResults();
    return;
  }
  endIntro();
  dialog.dataset.section = key;
  document.querySelector('#modalText').hidden = key === 'skills' || key === 'recommended';
  document.querySelector('#recommendations').hidden = key !== 'recommended';
  document.querySelector('#skillBook').hidden = key !== 'skills';

  dialog.querySelector('small').textContent = {
    archive: 'COMPENDIUM',
    fusion: 'FUSION LAB',
    skills: 'SKILL INDEX',
    recommended: 'BUILD PICKS',
    about: 'VELVET LAB'
  }[key];
  document.querySelector('#modalTitle').textContent = sections[key];
  document.querySelector('#modalText').textContent = key === 'about'
    ? 'Velvet Lab 是面向 P5R 玩家的非官方工具站。当前开放人格面具图鉴、合体计算器、技能图鉴、推荐面具与怪盗论坛。'
    : '此栏目内容待补充。';
  if (!dialog.open) {
    const source = document.querySelector('.card[href="#' + key + '"]');
    if (source) {
      const bounds = source.getBoundingClientRect();
      dialog.style.setProperty('--from-x', (bounds.left + bounds.width / 2 - innerWidth / 2) + 'px');
      dialog.style.setProperty('--from-y', (bounds.top + bounds.height / 2 - innerHeight / 2) + 'px');
    }
    dialog.showModal();
  }
  if(key==='skills')openSkillBook();
  if(key==='recommended')recommendations.open();
}

function closeSection() {
  location.hash = 'home';
}
document.querySelector('#back').onclick = closeSection;
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeSection();
});
dialog.onclick = event => {
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) closeSection();
};
window.addEventListener('hashchange', syncSection);

function showResults() {
  const term = input.value.trim().toLowerCase();
  const rows = Object.entries({...sections,forum:'怪盗论坛 · 发帖讨论'}).filter(([, name]) => name.toLowerCase().includes(term));
  hits.replaceChildren();
  for (const [id, name] of rows) {
    const link = document.createElement('a');
    link.id = 'result-' + id;
    link.href = id === 'forum' ? forumEntry.href : id === 'archive' ? 'archive.html' : id === 'fusion' ? 'fusion.html' : '#' + id;
    link.setAttribute('role','option');
    link.textContent = name + '　↗';
    hits.append(link);
  }
  if (!rows.length) hits.textContent = '没有匹配的工具入口。';
  hits.hidden = false;
  active = -1;
  input.removeAttribute('aria-activedescendant');
  input.setAttribute('aria-expanded','true');
}
input.oninput = showResults;
input.onfocus = showResults;
input.onclick = showResults;
input.onkeydown = event => {
  if (event.isComposing) return;
  if (event.key === 'Escape') return hideResults();
  if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  if (hits.hidden) showResults();
  const rows = [...hits.children];
  if (!rows.length) return;
  const down = event.key === 'ArrowDown';
  if (active < 0) active = down ? 0 : rows.length - 1;
  else active = (active + (down ? 1 : -1) + rows.length) % rows.length;
  rows.forEach((item, index) => item.setAttribute('aria-selected', String(index === active)));
  input.setAttribute('aria-activedescendant', rows[active].id);
  rows[active].scrollIntoView({ block:'nearest' });
};
const form = document.querySelector('form');
form.onsubmit = event => {
  event.preventDefault();
  if (hits.hidden) showResults();
  if (active >= 0 || hits.children.length === 1) hits.children[Math.max(0, active)].click();
};
form.onfocusout = event => {
  if (!form.contains(event.relatedTarget)) hideResults();
};
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('form')) hideResults();
});
document.addEventListener('keydown', event => {
  if (location.hash==='#archive')return;
  if (event.key === 'Escape') endIntro();
  if (document.body.classList.contains('in-lab'))return;
  if (event.key === '/' && !dialog.open && !letter.open && event.target !== input) {
    event.preventDefault();
    input.focus();
  }
});

function endIntro() {
  clearTimeout(introTimer);
  document.body.classList.remove('intro');
  skip.hidden = true;
}
function playIntro() {
  if (reduced.matches || dialog.open || letter.open) return;
  endIntro();
  void frame.offsetWidth;
  document.body.classList.add('intro');
  skip.hidden = false;
  introTimer = setTimeout(endIntro, 1380);
}
skip.onclick = endIntro;
replay.onclick = playIntro;
reduced.addEventListener('change', endIntro);
syncSection();
try {
  if (!document.body.classList.contains('in-lab') && location.hash!=='#archive' && !sessionStorage.getItem('vl-cover-entry') && !dialog.open && !reduced.matches) {
    sessionStorage.setItem('vl-cover-entry','seen');
    playIntro();
  }
} catch {
  // On browsers with local storage disabled the replay control remains available.
}

// Only move peripheral artwork. Keep the target areas steady.
let pendingFrame = 0;
function moveLayers(x, y) {
  cancelAnimationFrame(pendingFrame);
  pendingFrame = requestAnimationFrame(() => {
    frame.style.setProperty('--dx', x.toFixed(2) + 'px');
    frame.style.setProperty('--dy', y.toFixed(2) + 'px');
  });
}
frame.addEventListener('pointermove', event => {
  if (!mouse.matches || reduced.matches || dialog.open || letter.open) return;
  moveLayers(14 * (event.clientX / innerWidth - .5), 10 * (event.clientY / innerHeight - .5));
});
frame.addEventListener('pointerleave', () => moveLayers(0, 0));

// Keep the scanner inside the artwork as the pointer crosses the caption.
const skillCard = document.querySelector('.skills');
skillCard.addEventListener('pointermove', event => {
  if (reduced.matches || !mouse.matches) return;
  const bounds = skillCard.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  skillCard.style.setProperty('--scan-x', Math.max(20, Math.min(83, x * 100)) + '%');
  skillCard.style.setProperty('--scan-y', Math.max(22, Math.min(57, y * 100)) + '%');
});
skillCard.addEventListener('pointerleave', () => {
  skillCard.style.removeProperty('--scan-x');
  skillCard.style.removeProperty('--scan-y');
});


joker.addEventListener('click', () => {
  endIntro();
  hideResults();
  setLetterSide(false);
  letter.showModal();
});
const flip = document.querySelector('#flip');
const turn = document.querySelector('#turn');
function setLetterSide(back) {
  flip.classList.toggle('flipped', back);
  flip.setAttribute('aria-label', back ? '预告信背面，点击查看正面' : '预告信正面，点击查看背面');
  flip.querySelector('.front').setAttribute('aria-hidden', String(back));
  flip.querySelector('.reverse').setAttribute('aria-hidden', String(!back));
  turn.textContent = back ? '翻回正面 ↻' : '翻到背面 ↻';
}
function turnLetter() {
  setLetterSide(!flip.classList.contains('flipped'));
}
flip.onclick = turnLetter;
turn.onclick = turnLetter;
letter.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    if (!event.repeat) turnLetter();
  }
});
document.querySelector('#fold').onclick = () => letter.close();
letter.addEventListener('click', event => {
  if (event.target === letter) letter.close();
});

bindCatalogEntrance();
