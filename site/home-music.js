'use strict';
(() => {
  const root = document.getElementById('homeMusic') || document.createElement('section');
  if(!root.isConnected){
    // The stand-alone pages use the compact transport only.
    root.hidden=true;
    root.innerHTML='<audio id="homeAudio" preload="none"></audio>'+
      'Panel Expand Seek Volume Close Tracks Title Now End Mute Mode Prev'.split(' ').map(id=>'<span id="hm'+id+'"></span>').join('');
    document.body.append(root);
  }
  const get = id => document.getElementById('hm'+id);
  const audio = document.getElementById('homeAudio');
  const tracks = [
    ['mask','Beneath the Mask',278],
    ['colors','Colors Flying High',97],
    ['change','Life Will Change',262],
    ['take-over','Take Over',190],
    ['stars','星と僕らと',429]
  ];
  const icons = {
    play:'M5 2L22 12 5 22Z', pause:'M4 3H10V21H4ZM14 3H20V21H14Z',
    next:'M2 3L16 12 2 21ZM17 3H22V21H17Z',
    sound:'M1 9H6L13 3V21L6 15H1ZM15 8Q20 12 15 16L16 18Q23 12 16 6ZM18 4Q26 12 18 20L20 21Q28 12 20 3Z',
    mute:'M1 9H6L13 3V21L6 15H1ZM15 9L17 7 19 10 22 7 24 9 21 12 24 15 22 17 19 14 17 17 15 15 18 12Z'
  };
  const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>';
  const clock = n => Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  const panel=get('Panel'), expand=get('Expand'), seek=get('Seek'), volume=get('Volume');
  const playKeys=root.querySelectorAll('.hm-play');
  let prefs={};
  try { prefs=JSON.parse(localStorage.getItem('vl.homeMusic')) || {}; } catch {}
  let current=Math.max(0,tracks.findIndex(([id])=>id===prefs.track));
  let wanted=true, detail=null;
  const directDetail=location.pathname.endsWith('/archive.html') && new URLSearchParams(location.search).has('id');
  audio.loop=prefs.repeat===true;
  let musicLevel=Number.isFinite(prefs.volume)?Math.max(0,Math.min(1,prefs.volume)):.3;
  let gain=1,fadeFrame;
  audio.volume=musicLevel;
  // Keep the player's volume preference independent of temporary dialogue fades.
  function duck(active){
    cancelAnimationFrame(fadeFrame);
    const start=performance.now(),from=gain,to=active?.28:1;
    function fade(now){
      const part=Math.max(0,Math.min(1,(now-start)/(active?100:320)));
      gain=from+(to-from)*part;
      audio.volume=musicLevel*gain;
      if(part<1)fadeFrame=requestAnimationFrame(fade);
    }
    fadeFrame=requestAnimationFrame(fade);
  }
  audio.muted=prefs.mute===true;
  function save(){
    try {localStorage.setItem('vl.homeMusic', JSON.stringify({track:tracks[current][0],repeat:audio.loop,volume:musicLevel,mute:audio.muted}));}catch{}
  }
  function panelOpen(open){
    panel.hidden=!open;
    expand.setAttribute('aria-expanded',String(open));
    expand.title=open?'收起歌单':'展开歌单';
  }
  expand.onclick=()=>panelOpen(panel.hidden);
  get('Close').onclick=()=>{panelOpen(false);expand.focus()};
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!root.contains(e.target))panelOpen(false)});
  root.addEventListener('focusout',e=>{if(e.relatedTarget&&!root.contains(e.relatedTarget))panelOpen(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)get('Close').click()});

  const rows=tracks.map(([id,name,length],i)=>{
    const row=document.createElement('button');
    row.type='button';
    row.innerHTML='<b>0'+(i+1)+'</b><span>'+name+(id==='colors'?'<small>OP ver.</small>':'')+'</span><time>'+clock(length)+'</time>';
    row.onclick=()=>i===current?toggle():load(i,true);
    get('Tracks').append(row);
    return row;
  });
  function playback(){
    root.classList.toggle('playing',!audio.paused);
    playKeys.forEach(b=>{
      b.innerHTML=icon(audio.paused?'play':'pause');
      b.title=audio.paused?'播放首页音乐':'暂停首页音乐';
      b.setAttribute('aria-label',b.title);
    });
  }
  function progress(){
    const duration=Number.isFinite(audio.duration)?audio.duration:tracks[current][2];
    seek.max=duration;seek.value=audio.currentTime;
    seek.style.setProperty('--fill',100*audio.currentTime/duration+'%');
    get('Now').textContent=clock(audio.currentTime);
    get('End').textContent=clock(Math.round(duration));
    seek.setAttribute('aria-valuetext',clock(audio.currentTime)+' / '+get('End').textContent);
  }
  function settings(){
    const muted=audio.muted||!musicLevel;
    get('Mute').innerHTML=icon(muted?'mute':'sound');
    get('Mute').setAttribute('aria-label',muted?'恢复声音':'静音');
    volume.value=Math.round(musicLevel*100);
    volume.style.setProperty('--fill',(muted?0:volume.value)+'%');
    get('Mode').textContent=audio.loop?'↻  单曲循环':'↻  列表循环';
  }
  async function play(){
    if(!wanted)return;
    if(detail){
      if(!detail.src)return;
      detail.muted=audio.muted;
      detail.volume=musicLevel;
      try{await detail.play()}catch{}
      return;
    }
    get('Title').textContent=tracks[current][1];
    try {await audio.play()}catch(e){
      if(e.name!=='AbortError'&&e.name!=='NotAllowedError')get('Title').textContent='播放失败，点击重试';
      playback();
    }
  }
  function load(index,start){
    current=(index+tracks.length)%tracks.length;
    const [id,name]=tracks[current];
    audio.src='assets/home-bgm/'+id+'.mp3';
    get('Title').textContent=name;
    rows.forEach((row,i)=>row.setAttribute('aria-current',String(i===current)));
    progress();
    if(start){wanted=true;save();play()}
  }
  function toggle(){
    const active=detail||audio;
    wanted=active.paused;
    if(wanted) play();else active.pause();
  }
  playKeys.forEach(b=>b.onclick=toggle);
  root.querySelectorAll('.hm-next').forEach(b=>{b.innerHTML=icon('next');b.onclick=()=>load(current+1,true)});
  get('Prev').innerHTML=icon('next');get('Prev').onclick=()=>load(current-1,true);
  get('Mode').onclick=()=>{audio.loop=!audio.loop;settings();save()};
  get('Mute').onclick=()=>{
    if(!musicLevel){musicLevel=.3;audio.volume=musicLevel*gain;audio.muted=false}else audio.muted=!audio.muted;
    settings();save();
  };
  volume.oninput=()=>{musicLevel=Number(volume.value)/100;audio.volume=musicLevel*gain;audio.muted=false;settings()};
  volume.onchange=save;
  seek.oninput=()=>{audio.currentTime=Number(seek.value);progress()};
  audio.onplay=audio.onpause=playback;
  audio.ontimeupdate=audio.onloadedmetadata=progress;
  audio.onended=()=>load(current+1,true);
  function refresh(){
    document.querySelectorAll('[data-bgm]').forEach(btn=>btn.setAttribute('aria-pressed',String(!audio.paused)));
    document.dispatchEvent(new CustomEvent('bgm-change',{detail:!audio.paused}));
  }
  audio.addEventListener('play',refresh);
  audio.addEventListener('pause',refresh);
  window.labMusic={
    toggle,refresh,duck,
    theme(player){
      if(detail===player)return;
      (detail||audio).pause();
      detail=player;
      panelOpen(false);
      if(wanted)play();
    }
  };
  function unlock(e){
    if(e.type==='keydown' && (e.repeat||e.key==='Shift'||e.key==='Control'))return;
    if(e.composedPath().some(n=>n===root||n instanceof Element&&n.matches('[data-bgm],.vr-music')))return;
    if(wanted && (detail||audio).paused && (detail||!directDetail))play();
  }
  document.addEventListener('click',unlock,true);
  document.addEventListener('keydown',unlock,true);
  window.addEventListener('enter-index',()=>panelOpen(false));
  window.addEventListener('pagehide',()=>{(detail||audio).pause()});
  window.addEventListener('pageshow',e=>{if(e.persisted&&wanted)play()});
  load(current,false);settings();playback();
  if(!directDetail&&!history.state?.profile)play();
})();
