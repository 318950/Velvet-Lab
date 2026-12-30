const labMotion=matchMedia('(prefers-reduced-motion: reduce)');
function film(el,prop,cols,total,start,end,ms){
  const frames=[];
  const step=Math.sign(end-start);
  for(let n=start;n!==end+step;n+=step){
    frames.push({[prop]:(n%cols)*100/(cols-1)+'% '+Math.floor(n/cols)*100/(total/cols-1)+'%',easing:'steps(1,end)'});
  }
  return el.animate(frames,{duration:ms,fill:'forwards'});
}

// The menu cursor sample is short. Trigger on selection changes, not mouse pixels.
let soundsOn=false, audioEngine, voice, pendingNote, lastNote=-Infinity;
const clips={};
try{soundsOn=localStorage.getItem('vl.fx')==='1'}catch{}
function unlockFX(){
  if(!soundsOn||!window.AudioContext)return;
  if(!audioEngine){
    audioEngine=new AudioContext();
    for(const [name,str] of Object.entries(actionAudio)){
      const bytes=Uint8Array.from(atob(str),c=>c.charCodeAt(0));
      clips[name]=audioEngine.decodeAudioData(bytes.buffer).catch(()=>null);
    }
  }
  if(audioEngine.state==='suspended')audioEngine.resume().catch(()=>{});
}
document.addEventListener('pointerdown',unlockFX,{passive:true});
document.addEventListener('keydown',unlockFX);
function releaseVoice(){
  if(!voice)return;
  const now=audioEngine.currentTime;
  voice.gain.gain.setTargetAtTime(0,now,.009);
  voice.src.stop(now+.038);
  voice=null;
}
function silenceFX(){
  clearTimeout(pendingNote);
  releaseVoice();
}
function sfx(type){
  if(!soundsOn)return;
  unlockFX();
  if(!audioEngine)return;
  clearTimeout(pendingNote);
  const delay=type==='hover'?Math.max(0,64-(performance.now()-lastNote)):0;
  pendingNote=setTimeout(async()=>{
    const clip=await clips[type];
    if(!clip||!soundsOn||audioEngine.state!=='running')return;
    releaseVoice();
    const src=audioEngine.createBufferSource(), gain=audioEngine.createGain();
    src.buffer=clip;
    gain.gain.value=type==='impact'?.16:.78;
    src.connect(gain).connect(audioEngine.destination);
    voice={src,gain};
    src.onended=()=>{if(voice?.src===src)voice=null};
    src.start();
    lastNote=performance.now();
  },delay);
}

let catalogView, origin, introFX, lastLink, previousTitle=document.title;
function prepareCatalog(){
  return catalogView??=showCatalog(true);
}
function stopPassage(){
  if(!introFX)return;
  for(const anim of introFX.animations)anim.cancel();
  introFX.effect.remove();
  introFX=null;
}
function breakThrough(stage,point){
  const {x,y}=point;
  const w=innerWidth,h=innerHeight;
  const fx=document.createElement('div');
  fx.className='fracture';
  fx.setAttribute('aria-hidden','true');
  const width=Math.max(w*1.18,h*1.68);
  const height=width*9/16;
  Object.assign(fx.style,{width:width+'px',height:height+'px',left:x-width*.308+'px',top:y-height*.35+'px'});
  document.body.append(fx);
  const max=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))*1.35;
  const points=[1,.83,1.45,.78,1.11,.95,1.55,.81,1.05,.86,1.35,.82,1.19,.81,1.6,.8,1.13,.92,1.4,.78];
  function crack(r){
    return 'polygon('+points.map((d,i)=>{
      const a=i*Math.PI/10-.12;
      return (x+Math.cos(a)*d*r)+'px '+(y+Math.sin(a)*d*r)+'px';
    }).join(',')+')';
  }
  const sheet=film(fx,'backgroundPosition',4,20,0,19,440);
  const reveal=stage.animate([
    {clipPath:crack(0)}, {clipPath:crack(0),offset:.28},
    {clipPath:crack(width*.085),offset:.405},
    {clipPath:crack(width*.236),offset:.575},
    {clipPath:crack(max)}
  ],{duration:420,fill:'backwards'});
  const shards=fx.animate([{opacity:1,offset:.6},{opacity:0}],{duration:440,fill:'both'});
  introFX={effect:fx,animations:[sheet,reveal,shards]};
  sheet.finished.then(()=>{
    if(introFX?.effect!==fx)return;
    frame.hidden=true;
    stopPassage();
  },()=>{});
}
function enterCatalog(){
  const {stage,opening,updateTrack,soundLabel}=prepareCatalog();
  if(!stage.hidden)return;
  window.dispatchEvent(new Event('enter-index'));
  const point=origin;
  origin=null;
  document.title='PERSONA 图鉴 · Velvet Lab';
  frame.inert=true;
  soundLabel();
  stage.inert=false;
  stage.hidden=false;
  document.body.classList.add('index-mode');
  updateTrack();
  if(point&&!labMotion.matches){
    breakThrough(stage,point);
    opening(110);
    sfx('impact');
  }else{
    frame.hidden=true;
    opening();
  }
  stage.focus({preventScroll:true});
}
function leaveCatalog(){
  window.dispatchEvent(new Event('leave-index'));
  if(!catalogView||catalogView.stage.hidden)return;
  stopPassage();
  silenceFX();
  document.getElementById('arcDialog').close();
  catalogView.stage.hidden=true;
  catalogView.stage.inert=true;
  document.body.classList.remove('index-mode');
  frame.hidden=false;
  frame.inert=false;
  document.title=previousTitle;
  lastLink?.focus({preventScroll:true});
}
function bindCatalogEntrance(){
  const poster=new Image();
  poster.src='assets/catalog/fracture.webp';
  poster.decode().catch(()=>{});
  const warm=()=>{if(!catalogView)prepareCatalog()};
  if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:1800});
  else setTimeout(warm,1000);
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest('a[href="archive.html"]');
    if(link){
      event.preventDefault();
      const rect=link.getBoundingClientRect();
      lastLink=link;
      origin=event.detail?{x:event.clientX,y:event.clientY}:{x:rect.left+rect.width/2,y:rect.top+rect.height/2};
      history.pushState({fromCover:true},'','#archive');
      syncSection();
    }else if(event.target.closest('#catalog .home-link')){
      event.preventDefault();
      if(history.state?.fromCover)history.back();
      else location.hash='home';
    }
  });
  labMotion.addEventListener('change',()=>{
    if(introFX){frame.hidden=true;stopPassage()}
  });
}
