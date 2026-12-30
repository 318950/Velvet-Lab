// A short local clip plays over the ongoing search. It never gates calculation.
window.createFusionCut = (root, onStop) => {
  const allowed = matchMedia('(min-width:951px) and (prefers-reduced-motion:no-preference)');
  const layer = document.createElement('div');
  layer.className = 'fusion-cut';
  layer.hidden = true;
  layer.innerHTML = `<video playsinline preload="auto" aria-hidden="true" disablepictureinpicture></video>
    <div class="cut-caption" aria-hidden="true"><b>合体执行</b><span></span></div>
    <button type="button" class="cut-skip"><kbd>Esc</kbd> 跳过动画</button>`;
  root.append(layer);
  const film = layer.querySelector('video');
  const skip = layer.querySelector('button');
  let timeout, attempt = 0;
  function preload() {
    if (allowed.matches && !film.src) film.src = 'assets/fusion/guillotine.mp4';
  }
  function stop(ended) {
    if (layer.hidden) return;
    ++attempt;
    clearTimeout(timeout);
    root.classList.remove('is-forging');
    layer.hidden = true;
    layer.classList.remove('rolling');
    film.pause();
    film.currentTime = 0;
    document.removeEventListener('keydown', key, true);
    onStop?.(ended === true);
  }
  // Only abandon a stalled clip. Normal playback ends with the media itself.
  function guardPlayback() {
    clearTimeout(timeout);
    if (!layer.hidden) timeout = setTimeout(stop, 2300);
  }
  function key(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      stop();
    }
  }
  function play(name) {
    if (!allowed.matches || document.hidden || !root.getClientRects().length ||
        root.classList.contains('basic-mode') || film.error) return;
    preload();
    const id = ++attempt;
    film.muted = root.querySelector('.lab-fx').getAttribute('aria-pressed') !== 'true';
    film.volume = .48;
    layer.querySelector('span').textContent = name;
    layer.hidden = false;
    root.classList.add('is-forging');
    document.addEventListener('keydown', key, true);
    guardPlayback();
    film.play().catch(error => {
      if (id !== attempt) return;
      if (error.name !== 'NotAllowedError' || film.muted) return stop();
      film.muted = true;
      film.play().catch(() => { if (id === attempt) stop() });
    });
  }
  skip.onclick = stop;
  film.ontimeupdate = guardPlayback;
  film.onwaiting = () => layer.classList.remove('rolling');
  film.onplaying = () => {
    if (layer.hidden || !Number.isFinite(film.duration)) return;
    layer.style.setProperty('--cut-remaining', (film.duration - film.currentTime) + 's');
    layer.classList.add('rolling');
  };
  film.onended = () => stop(true);
  film.onerror = stop;
  for (const event of ['hashchange','pagehide']) window.addEventListener(event, stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() });
  allowed.addEventListener('change', () => allowed.matches ? preload() : stop());
  preload();
  return {play, stop, get active(){return !layer.hidden}};
};

// Keep the cover player alive while switching workspaces.
(() => {
  'use strict';

  const home = document.currentScript.dataset.view === 'index';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let panel, timer;
  function reset() {
    clearTimeout(timer);
    panel?.remove();
    panel = null;
    document.documentElement.classList.remove('lab-arriving');
  }
  function cutIn(phase) {
    panel = document.createElement('div');
    panel.id = 'inspection';
    panel.setAttribute('aria-hidden','true');
    panel.className = phase;
    panel.innerHTML = '<div class="ink-swipe"></div><div class="cut-field"></div>'+
      '<div class="cut-strip"><div class="cut-eye"></div><div class="cut-eye"></div></div>'+
      '<div class="cut-crack"></div><div class="cut-type"></div><div class="cut-streak"></div>';
    document.body.append(panel);
  }
  window.addEventListener('pagehide',reset);
  if (home) {
    // Decode on intent, not on every visit to the cover.
    let ready;
    function warm() {
      if (ready || reduced.matches) return;
      ready = ['assets/fusion/gaze.png','assets/fusion/lettering.svg','assets/fusion/crack.png'].map(src=>{
        const img = new Image();
        img.src = src;
        return img;
      });
    }
    const link = 'a[href="fusion.html"]';
    for (const type of ['pointerover','focusin','pointerdown']) {
      document.addEventListener(type,e=>{if(e.target.closest(link))warm()});
    }
    window.enterFusion = ()=>{
      if(reduced.matches || !matchMedia('(min-width:951px)').matches){location.hash='fusion';return true}
      if(panel) return true;
      warm();
      cutIn('strike');
      timer = setTimeout(()=>{
        location.hash='fusion';
        panel.className='reveal';
        timer=setTimeout(reset,520);
      },610);
      return true;
    };
    document.addEventListener('click',e=>{
      if(e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)return;
      const a=e.target.closest(link);
      if(a && !a.target && !a.hasAttribute('download') && window.enterFusion())e.preventDefault();
    });
  }
})();
