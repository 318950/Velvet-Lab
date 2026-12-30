'use strict';
const $=s=>document.querySelector(s),main=$('#main'),modal=$('#popup');
const boards={notice:'版主公告',free:'自由讨论',recommend:'推荐面具',persona:'面具评价',skill:'技能与特性评价',character:'角色评价',guide:'攻略与注意事项'};
const kinds={persona:['面具'],recommend:['面具'],skill:['技能','特性'],character:['角色']};
const roleName={owner:'版主',moderator:'管理员',player:''};
const staff=()=>me.role!=='player', owner=()=>me.role==='owner';
let me,terms,byId,pattern,lookup,recovery,timeout,serial=0;
const txt=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};
function box(cls,...children){const node=txt('div',null,cls);node.append(...children.filter(Boolean));return node}
function button(label,fn,cls=''){
 const b=txt('button',label,cls);b.type='button';b.onclick=()=>task(fn,b);return b;
}
function link(text,href,cls){const a=txt('a',text,cls);a.href=href;return a}
function input(label,max,area=false){
 const el=txt(area?'textarea':'input');el.maxLength=max;el.placeholder=label;el.setAttribute('aria-label',label);return el;
}
function select(options,current,label){
 const el=txt('select');el.setAttribute('aria-label',label);
 for(const [value,name] of Object.entries(options))el.add(new Option(name,value));
 if(Object.hasOwn(options,current))el.value=current;return el;
}
function avatar(id){
 id=byId.get(id)?.retiredTo||id;
 const img=txt('img',null,'avatar');
 if(['char-2','char-3','char-4','char-5','char-7','char-8','char-9','char-10'].includes(id))img.classList.add('red-print');
 img.src=byId.get(id)?.side?'faces/'+id+'.png':'forum.png';img.alt=byId.get(id)?.name||'';return img;
}
function toast(message){
 const node=$('#toast');(modal.open?modal:document.body).append(node);
 node.textContent=message;node.hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>node.hidden=true,4200);
}
async function task(fn,b){
 if(b)b.disabled=true;
 try{await fn()}catch(e){toast(e.message)}finally{if(b)b.disabled=false}
}
async function api(path,data,method=data?'POST':'GET'){
 const res=await fetch('/api/forum/'+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
 const json=await res.json().catch(()=>({error:'论坛服务未连接'}));
 if(!res.ok)throw Object.assign(Error(json.error||'操作失败'),{status:res.status});
 return json;
}
function close(){document.body.append($('#toast'));modal.close();modal.classList.remove('sns')}
function popup(title,...elements){
 close();modal.replaceChildren(box('line',txt('h2',title),button('×',close,'close')),...elements);
 modal.showModal();modal.scrollTop=0;
}
modal.oncancel=e=>{e.preventDefault();close()};
function person(p){
 return box('person',playerFace(p),link(p.nickname,playerURL(p),'player-name'),txt('small','#'+p.player_id.slice(0,8)),roleName[p.role]&&txt('em',roleName[p.role]),p.side&&txt('small',p.side));
}
function account(){
 const profile=link('',playerURL(me),'account-home');profile.append(avatar(me.avatar),txt('b',me.nickname),roleName[me.role]&&txt('em',roleName[me.role])||'');
 profile.setAttribute('aria-label','我的主页 · '+me.nickname);
 $('#account').replaceChildren(mailLink(),...(staff()&&!me.banned?[link('管理','#admin')]:[]),profile);
 $('#write').disabled=me.banned;
 $('#write').onclick=()=>task(compose);
}
function secret(){
 const code=txt('code',recovery);
 const copy=button('复制',async()=>{
    try{await navigator.clipboard.writeText(recovery)}
    catch{const r=document.createRange();r.selectNodeContents(code);getSelection().removeAllRanges();getSelection().addRange(r);if(!document.execCommand('copy'))throw Error('已选中，请手动复制')}
    toast('已复制恢复码');
 });
 return box('secret',txt('b','保存恢复码，换设备用它找回身份'),box('row',code,copy),txt('small','只显示一次。持有码的人可以登录，请勿发帖或分享截图。'));
}
function recover(){
 const value=input('XXXX-XXXX-XXXX-XXXX',19);value.autocomplete='off';
 popup('找回身份',txt('p','找回后，原设备会退出。请先保存当前身份的恢复码。'),value,
 box('row',button('确认找回',async()=>{me=await api('recover',{recovery_code:value.value.trim()});recovery=null;close();account();await route();if(!me.avatar)identity()},'primary'),button('返回',identity)));
}
function identity(){
 let side=me.side||'怪盗',selected=byId.get(me.avatar)?.retiredTo||me.avatar||'char-0';
 const name=input('自定义昵称',20);name.value=me.nickname;name.id='identity-nickname';
 const generated=()=>byId.get(selected).name+'·'+me.nicknameNumber;
 let automatic=me.nickname===generated();
 name.oninput=()=>{automatic=!name.value.trim()||name.value.trim()===generated()};
 name.onfocus=()=>{if(automatic)name.select()};
 const nameHint=txt('label','请自定义您的昵称','badge');nameHint.htmlFor=name.id;
 const bio=input('个人简介（公开，选填，最多 100 字）',100);bio.value=me.bio||'';
 const tabs=box('row'),grid=box('faces');
 function refresh(){
   if(automatic)name.value=generated();
   tabs.replaceChildren(...['怪盗','协助人'].map(s=>button(s,()=>{side=s;selected=terms.find(t=>t.side===s).id;refresh()},s===side?'primary':'')));
   grid.replaceChildren(...terms.filter(t=>t.side===side&&!t.retiredTo).map(t=>{
     const btn=button('',()=>{selected=t.id;refresh()},selected===t.id?'chosen':'');
     btn.append(avatar(t.id),txt('span',t.name.replace(/ *· */,'\n')));btn.setAttribute('aria-pressed',String(selected===t.id));return btn;
   }));
 }
 refresh();
 const save=button(me.avatar?'保存身份':'进入论坛',async()=>{
   me=await api('me/nickname',{nickname:name.value,use_default:automatic,side,avatar:selected,bio:bio.value});recovery=null;close();account();await route();
 },'primary');
 const actions=box('row minor',button('找回身份',recover),button('重置恢复码',async()=>{
   if(!confirm('原恢复码会立即失效，确认重置？'))return;
   recovery=(await api('me/recovery-code',{})).recovery_code;identity();
 }),button('退出身份',async()=>{
   if(!confirm('确认已保存恢复码？退出后需要恢复码才能找回。'))return;
   await api('logout',{});location.replace(location.pathname);location.reload();
 }));
 if(!owner())actions.append(button('绑定版主',()=>{
   const token=input('站长绑定口令',256);token.type='password';token.autocomplete='off';
   popup('绑定站长身份',txt('p','仅供站长首次使用。请在本机或 HTTPS 环境操作。'),token,
    button('绑定版主',async()=>{me=await api('owner/claim',{admin_token:token.value});account();identity()},'primary'),button('返回',identity));
 }));
 popup('选择你的身份',box('line',tabs,txt('small','#'+me.player_id.slice(0,8))),grid,
  bio,nameHint,box('row',name,save),...(recovery?[secret()]:[]),actions);
}
function buildTerms(){
 byId=new Map(terms.map(t=>[t.id,t]));lookup=new Map();
 terms=terms.filter(t=>!t.retiredTo);
 for(const t of terms){
   lookup.set(t.name.toLowerCase(),t);
   for(const alias of t.aliases)if(!lookup.has(alias.toLowerCase()))lookup.set(alias.toLowerCase(),t);
 }
 const escaped=[...lookup.keys()].filter(s=>s.length>=2).sort((a,b)=>b.length-a.length).map(s=>{
   const word=s.replace(/[.*+?^{}$()|[\]\\]/g,'\\$&');
   return /^[a-z]/i.test(s)?'(?<![a-z])'+word+'(?![a-z])':word;
 });
 for(const k of lookup.keys())if(k.length===1)escaped.push('(?<=[「“【"])'+k+'(?=[」”】"])');
 pattern=new RegExp(escaped.join('|'),'giu');
}
function gotoTerm(t){
 if(t.kind==='角色'){close();navigate('ref/'+(t.variantOf||t.retiredTo||t.id));return}
 const target=t.kind==='面具'?'/archive.html?id='+t.id:'/index.html?skill='+t.id+'#skills';
 const a=link('打开图鉴 ↗',target,'primary');a.target='_blank';a.rel='noopener';
 popup(t.name,txt('b',t.kind+' · '+t.label),txt('p',t.effect||'查看完整的属性、技能与合体信息。'),
  box('row',a,button('查看评价',()=>{close();navigate('ref/'+t.id)})));
}
function termTag(t,label){
 const b=button(label||t.name,()=>gotoTerm(t),'term');b.title=t.kind+' · '+t.label;return b;
}
function rich(text,href){
 const part=s=>s&&href?link(s,href):s;
 const p=txt('div',null,'body');let pos=0,count=0;
 for(const m of text.matchAll(pattern)){
   if(++count>160)break;
   p.append(part(text.slice(pos,m.index)),termTag(lookup.get(m[0].toLowerCase()),m[0]));pos=m.index+m[0].length;
 }
 p.append(part(text.slice(pos)));return p;
}
function picker(allowed,fn,placeholder){
 const search=input(placeholder,60),list=box('matches');
 function draw(){
   const query=search.value.trim().toLowerCase();
   const matches=terms.filter(t=>!t.variantOf&&(!allowed||allowed.includes(t.kind))&&[t.name,...t.aliases].some(s=>s.toLowerCase().includes(query)));
   list.replaceChildren(...matches.slice(0,32).map(t=>button(t.name+' · '+t.kind,()=>{search.value='';list.replaceChildren();fn(t)})));
   if(!matches.length)list.append(txt('small','没有匹配的词条'));
 }
 search.oninput=draw;search.onfocus=draw;
 search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click()}if(e.key==='Escape'&&list.childNodes.length){e.preventDefault();list.replaceChildren()}};
 return box('picker',search,list);
}
function editor(max){
 const area=input(max===2000?'写下回复…':'写下你的想法、攻略或评价…',max,true);
 const details=txt('details'),sample=box('sample');
 details.append(txt('summary','＋ 插入图鉴关键词'),picker(null,t=>{
   area.setRangeText('「'+t.name+'」',area.selectionStart,area.selectionEnd,'end');details.open=false;area.focus();area.dispatchEvent(new Event('input'));
 },'输入角色、面具、技能或特性名称'));
 area.oninput=()=>{
   const matches=[...new Set([...area.value.matchAll(pattern)].map(m=>lookup.get(m[0].toLowerCase())))].slice(0,10);
   sample.textContent=matches.length?'识别到　'+matches.map(t=>t.name).join(' · '):'';
 };
 return {area,node:box('editor',area,details,sample)};
}
function snsHeading(){
 const logo=box('sns-mark',txt('i','S'),txt('i','N'),txt('i','S'));
 const banner=box('sns-banner',logo);
 banner.setAttribute('aria-hidden','true');
 return banner;
}
function compose(){
 if(!me.avatar){identity();return}
 const [key,arg]=location.hash.slice(1).split('/');
 let ref=key==='ref'?byId.get(arg):null;
 const allowed=Object.fromEntries(Object.entries(boards).filter(([k])=>staff()||k!=='notice'));
 const category=select(allowed,ref?Object.keys(kinds).find(k=>kinds[k].includes(ref.kind)):Object.hasOwn(allowed,key)?key:'free','发帖版块');
 const title=input('标题（选填，最多 80 字）',80),body=editor(5000),selection=box('sns-selection');
 const submission=submissionEditor();
 let submit;
 function choose(){
   const rec=category.value==='recommend';
   submission.mode(rec);
   body.area.placeholder=rec?'选填 · 说说这套配装的用法和思路':'想和大家聊点什么？';
   if(submit)submit.textContent=rec?'提交审核':'发布';
   const types=kinds[category.value];selection.replaceChildren();
   if(!types)return;
   selection.append(ref?box('row',txt('b',(category.value==='recommend'?'推荐面具　':'评价对象　')+ref.name+' · '+ref.label),button('更换',()=>{ref=null;choose()})):
    picker(types,t=>{ref=t;choose()},'必选 · 搜索并选择'+types.join('或')));
 }
 category.onchange=()=>{ref=null;choose()};choose();
 const count=txt('small','0 / 5000');
 body.area.addEventListener('input',()=>{count.textContent=body.area.value.length+' / 5000'});

 const nameplate=box('sns-author',avatar(me.avatar),txt('b',me.nickname));
 const talk=box('sns-talk',title,body.area);
 const line=box('sns-message',nameplate,box('sns-frame',talk));
 popup('发表新帖',snsHeading(),box('sns-board',txt('b','发往'),category),selection,submission.node,line,body.node,
 box('line sns-send',count,submit=button(category.value==='recommend'?'提交审核':'发布',async()=>{
   if(kinds[category.value]&&!ref)throw Error(category.value==='recommend'?'请先选择推荐面具':'请先选择评价对象');
   const r=await submission.send({title:title.value,body:body.area.value,category:category.value,ref:ref?.id},ref);
   if(!submission.node.isConnected||!modal.open)return;
   close();navigate('post/'+r.id);toast(r.status==='pending'?'已提交，等待审核':'发布成功');
 },'primary')));
 modal.classList.add('sns');
 modal.scrollTop=0;
}

function navigate(hash){if(location.hash==='#'+hash)route();else location.hash=hash}
const date=x=>new Date(x.created_at*1000).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
function stamp(x){
 return box('row',x.category&&link(boards[x.category],'#'+x.category,'badge'),x.pinned&&txt('em','置顶'),
 x.status==='pending'&&txt('em','待审核'),x.ref&&termTag(byId.get(x.ref)),txt('small',date(x)));
}
function pager(result,change){
 const el=box('pages');
 if(result.page>1)el.append(button('上一页',()=>change(result.page-1)));
 if(result.page>1||result.more)el.append(txt('b','第 '+result.page+' 页'));
 if(result.more)el.append(button('下一页',()=>change(result.page+1)));
 return el;
}
function controls(x,type){
 const mine=x.player_id===me.player_id,can=staff()&&(owner()||x.category!=='recommend'&&(mine||x.role==='player')),post=type==='posts';
 const line=box('row controls'),path=type+'/'+x.id;
 if(me.banned)return line;
 if(mine||can)line.append(button('删除',async()=>{
   if(!confirm('确定删除这条内容？'))return;
   await api(path,null,'DELETE');if(post)navigate(x.category);else await route();
 }));
 if(can){
   if(post&&x.status==='published')line.append(button(x.pinned?'取消置顶':'置顶',async()=>{await api('admin/'+path+'/pin',{pinned:x.pinned?0:1});await route()}));
   line.append(button(reviewLabel(x,x.status==='published'?'hide':'approve'),async()=>{
     await api('admin/'+path+'/moderate',{action:x.status==='published'?'hide':'approve'});await route();
   }));
 }
 if(!mine&&x.status==='published')line.append(button('举报',()=>{
   const reason=input('说明举报原因',300,true);
   popup('举报内容',reason,button('提交举报',async()=>{
     await api('reports',{target_type:post?'post':'reply',target_id:x.id,reason:reason.value});close();toast('已提交举报');
   },'primary'));
 }));
 return line;
}
function authorMeta(x){
 const meta=person(x);meta.firstChild.remove();
 meta.classList.add('byline');
 meta.append(txt('small',date(x)));
 if(x.status==='pending')meta.append(txt('em','待审核'));
 return meta;
}
function postFlags(x,back=false){
 return box('post-flags',link((back?'← ':'')+boards[x.category],'#'+x.category,'badge'),x.pinned&&txt('em','置顶'),x.ref&&termTag(byId.get(x.ref)));
}
function moreActions(x,type){
 const ops=controls(x,type);
 if(!ops.childElementCount)return null;
 const b=button('•••',()=>popup(type==='posts'?'帖子操作':'回复操作',ops),'more');
 b.setAttribute('aria-label',type==='posts'?'帖子操作':'回复操作');
 return b;
}
function likeButton(item,type){
 const label=()=>(item.liked?'♥ 赞 ':'♡ 赞 ')+(item.likes??0);
 const b=button('',async()=>{
  const r=await api(type+'/'+item.id+'/like',{});
  item.liked=r.liked;item.likes=r.likes;
  b.textContent=label();b.classList.toggle('liked',!!r.liked);
  b.setAttribute('aria-pressed',String(!!r.liked));
 },'like'+(item.liked?' liked':''));
 b.textContent=label();b.setAttribute('aria-pressed',String(!!item.liked));
 return b;
}
async function thread(id,n,focus){
 const x=await api('posts/'+id);
 if(n!==serial)return;
 main.className='thread';
 document.querySelector('body').classList.add('reading');
 $('#boards .active')?.classList.remove('active');
 $('#boards .'+x.category)?.classList.add('active');
 const heading=box('thread-title',postFlags(x,true),x.title&&box('headline',rich(x.title)),moreActions(x,'posts'));
 const article=box('lead'+(x.category==='notice'?' announcement':''),heading,
   box('message',playerFace(x),box('message-text',authorMeta(x),rich(x.body))),
   postAttachment(x),x.status==='published'&&box('post-like',likeButton(x,'posts')));
 main.append(article,box('responses',txt('b','回复'),txt('strong',String(x.replies.length))));
 let parent=null;
 const canReply=x.status==='published'&&!me.banned;
 const reply=editor(2000),quote=box('quote');
 reply.area.rows=1;
 reply.area.addEventListener('input',()=>{
   reply.area.style.height='auto';
   reply.area.style.height=Math.min(204,reply.area.scrollHeight+4)+'px';
 });
 const replies=new Map(x.replies.map(r=>[r.id,r]));
 for(const r of x.replies){
   const target=replies.get(r.parent_id);
   const content=box('message-text',authorMeta(r),r.parent_id&&txt('small',target?'回复 @'+target.nickname:'原回复不可见','responding'),rich(r.body));
   const ops=box('quick-actions',moreActions(r,'replies'));
   if(r.status==='published')ops.prepend(likeButton(r,'replies'));
   if(canReply&&r.status==='published')ops.prepend(button('回复',()=>{
     parent=r.id;quote.replaceChildren(txt('b','回复 @'+r.nickname),button('取消',()=>{parent=null;quote.replaceChildren()}));reply.area.focus();
   },'respond'));
   const row=box('message response',playerFace(r),content,ops);
   main.append(row);
   if(String(r.id)===focus){
     row.classList.add('reply-target');
     requestAnimationFrame(()=>{if(row.isConnected)row.scrollIntoView({block:'center'})});
   }
 }
 if(canReply){
   main.append(box('reply-compose',quote,reply.node,button('发送回复',async()=>{
     if(!me.avatar){identity();return}
     const result=await api('posts/'+id+'/replies',{body:reply.area.value,parent_id:parent});
     await route();main.lastChild.scrollIntoView({block:'end'});toast(result.status==='pending'?'回复已提交审核':'已回复');
   },'primary')));
 }
}
async function feed(key,arg,page,query,n){
 const term=key==='ref'?byId.get(arg):null;
 if(term?.variantOf||term?.retiredTo){navigate('ref/'+(term.variantOf||term.retiredTo));return}
 const params=new URLSearchParams({page,q:query});
 if(key==='following')params.set('following','1');
 if(term)params.set('ref',term.id);
 if(Object.hasOwn(boards,key))params.set('category',key);
 const result=await api('posts?'+params);
 if(n!==serial)return;
 const q=input('搜索帖子',80);q.value=query;
 const change=p=>navigate([key,arg,p,encodeURIComponent(q.value)].join('/'));
 q.onkeydown=e=>{if(e.key==='Enter')change(1)};
 main.append(box('line heading',txt('h2',term?'相关评价':key==='following'?'关注动态':boards[key]||'最新讨论'),box('row',q,button('搜索',()=>change(1)))));
 if(key==='recommend'){
   main.append(box('recommend-intro',box('',txt('strong','分享你的面具配装'),txt('div','上传截图，选好特性和八个技能。版主通过后，大家就能在主页一键带入计算器。')),
     link('主页推荐 ↗','/index.html#recommended'),!me.banned&&button('＋ 我要投稿',compose,'primary')));
   if(!result.items.length&&!query)return;
 }
 if(term)main.append(box('sheet row',term.side&&avatar(term.id),txt('b',term.name),txt('small',term.label),button('写评价',compose,'primary')));
 if(!result.items.length){
   main.append(box('sheet empty',txt('h2',query?'没有匹配的帖子':key==='following'?'关注玩家后，可以在这里看到他们的公开帖子。':key==='notice'?'暂无公告':'这里还没有帖子'),
   !query&&key!=='following'&&(key!=='notice'||staff())&&!me.banned&&button('发表第一帖',compose,'primary')));
 }
 for(const x of result.items){
   const href='#post/'+x.id;
   const topic=rich(x.title||x.body.slice(0,100),href);topic.className='topic';
   const meta=authorMeta(x);
   const count=link(x.replies+' 回复',href,'count');
   const author=playerFace(x);
   const open=link('',href,'open-topic');open.setAttribute('aria-label','打开帖子 '+(x.title||x.body.slice(0,36)));
   main.append(box('discussion'+(x.category==='notice'?' announcement':''),
    open,author,box('summary',box('subject',postFlags(x),topic),meta),count));
 }
 main.append(pager(result,change));
}
async function admin(section='posts',page=1,query='',n,focus){
 if(!staff())throw Error('需要管理员身份');
 const options={posts:'帖子',replies:'回复',reports:'举报',players:'玩家'};
 if(owner()){options.recommend='推荐面具';options.logs='审计日志'}
 if(!Object.hasOwn(options,section))section='posts';
 const path='admin/'+(section==='recommend'?'posts':section);
 const redraw=(p=1,q=query)=>navigate([ 'admin',section,p,encodeURIComponent(q)].join('/'));
 const params=new URLSearchParams({page});
 if(section==='recommend')params.set('category','recommend');
 const tabs=box('row admin-tabs',...Object.entries(options).map(([id,name])=>{
   const a=link(name,'#admin/'+id,id===section?'primary':'badge');
   const badge=txt('span');badge.dataset.queue=id;a.append(badge);return a;
 }));
 const filters=box('row');
 if(section==='players'){
   const search=input('昵称、短号或完整 ID',60);search.value=query;params.set('q',query);
   search.onkeydown=e=>{if(e.key==='Enter')redraw(1,search.value)};
   filters.append(search,button('查询',()=>redraw(1,search.value)));
 }else if(section!=='logs'){
   const status=select(section==='reports'?{pending:'待处理',resolved:'已处理'}:{pending:'待审核',published:'已发布',hidden:'已隐藏'},query,'状态');
   status.onchange=()=>redraw(1,status.value);params.set('status',status.value);filters.append(status);
 }
 if(focus&&['posts','recommend','replies','reports'].includes(section)){
   params.set('focus',focus);
   filters.append(link('查看全部'+options[section],'#admin/'+section,'badge'));
 }
 const result=await api(path+'?'+params);
 if(n!==serial)return;
 showWork(tabs);
 main.append(txt('h2','社区管理'),tabs,filters);
 if(!result.items.length)main.append(box('sheet empty',focus?'这条事项已经处理或不再可见。':'暂无记录'));
 function action(label,url,data,confirmText){
   return button(label,async()=>{
     if(confirmText&&!confirm(confirmText))return;
     const args=typeof data==='function'?data():data;
     if(!args)return;
     await api(url,args);
     if(args.role==='owner'){me=await api('me');account();navigate('all');return}
     if(focus)redraw();else await route();toast('已处理');
   });
 }
 for(const x of result.items){
   const row=box('sheet'),ops=box('row controls');
   const url=path+'/'+x.id;
   if(section==='players'){
     row.append(person(x),txt('small',x.player_id));
     if(x.banned)row.append(txt('p','封禁中 · '+x.ban_reason));
     const id=x.player_id;
     if(id!==me.player_id&&(owner()||x.role==='player')){
       ops.append(x.banned?action('解封',path+'/'+id+'/unban',{}):action('封禁',path+'/'+id+'/ban',()=>{
         const reason=prompt('请输入封禁原因');return reason&&{reason};
       }));
       if(owner()){
         const mod=x.role==='moderator',change='owner/players/'+id+'/role';
         ops.append(action(mod?'撤销管理员':'任命管理员',change,{role:mod?'player':'moderator'},'确认修改 '+x.nickname+' 的权限？'),
          action('转让版主',change,{role:'owner'},'转让给 '+x.nickname+' #'+id.slice(0,8)+' 后你将成为普通玩家，确认转让？'));
       }
     }
   }else if(section==='logs'){
     row.append(txt('b',date(x)+' · '+x.nickname+' · '+x.action),txt('p',x.target_type+' #'+x.target_id+' '+x.reason));
   }else if(section==='reports'){
     row.append(txt('b',x.nickname+' 举报 '+(x.target_type==='post'?'帖子':'回复')+' #'+x.target_id),txt('p',x.reason),txt('p',x.content),link('查看原帖','#post/'+x.thread,'badge'));
     if(x.status==='pending')ops.append(action('标记已处理',url+'/resolve',{}));
   }else{
     row.append(person(x),stamp(x),link(x.title||'查看原帖','#post/'+(x.post_id||x.id),'topic'),rich(x.body));
     if(x.image)row.append(postAttachment(x));
     if(owner()||x.category!=='recommend'&&(x.role==='player'||me.player_id===x.player_id)){
       for(const [act,name] of Object.entries({approve:reviewLabel(x,'approve'),hide:reviewLabel(x,'hide'),delete:'删除'})){
         if(act==='approve'&&x.status==='published'||act==='hide'&&x.status==='hidden')continue;
         ops.append(action(name,url+'/moderate',{action:act},act==='delete'?'确认删除？':''));
       }
     }
   }
   row.append(ops);main.append(row);
 }
 main.append(pager(result,redraw));
}
async function route(){
 const n=++serial;
 close();main.className='';document.body.classList.toggle('reading',/^#(post\/|profile\/|inbox)/.test(location.hash));main.replaceChildren();window.scrollTo(0,0);
 try{
   const [key='all',arg='',page,encoded='',focus]=location.hash.slice(1).split('/');
   const p=page||'1';
   refreshMail();
   const query=decodeURIComponent(encoded);
   const current=Object.hasOwn(boards,key)||key==='following'?key:'all';
   $('#write').textContent=key==='recommend'?'＋ 投稿':'＋ 发帖';
   $('#boards').replaceChildren(...Object.entries({notice:boards.notice,all:'全部帖子',following:'关注动态',...boards}).map(([id,title])=>link(title,'#'+id,(current===id&&key!=='profile'&&key!=='inbox'&&key!=='admin'?'active ':'')+id)));
   if(me.banned)main.append(box('sheet','当前仅可浏览。'+me.ban_reason));
   if(key==='profile')await playerPage(arg==='me'?me.player_id:arg,page||'posts',query||1,n);
   else if(key==='inbox')await inbox(arg,p,n);
   else if(key==='post')await thread(arg,n,page);
   else if(key==='admin')await admin(arg,p,query,n,focus);
   else await feed(key==='ref'?'ref':current,key==='ref'?arg:'',p,query,n);
 }catch(e){if(n===serial)main.append(box('sheet',txt('p',e.message),button('重新加载',()=>location.reload()),link('返回论坛','#all')))}
}
async function start(){
 const res=await fetch('terms.json');terms=await res.json();buildTerms();
 me=await api('me');recovery=me.recovery_code;delete me.recovery_code;
 account();window.addEventListener('hashchange',route);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshMail()});
 setInterval(()=>{if(!document.hidden)refreshMail()},20000);
 await route();if(!me.avatar||recovery)identity();
}
start().catch(e=>main.replaceChildren(box('sheet',txt('h2','暂时无法连接论坛'),txt('p',e.message),button('重试',()=>location.reload()))));
