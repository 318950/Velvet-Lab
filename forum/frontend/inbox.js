'use strict';
const forumTitle=document.title;
let mailVersion=0,pendingWork;
function showWork(tabs){
 for(const badge of tabs.querySelectorAll('[data-queue]')){
   const count=pendingWork?.[badge.dataset.queue];
   badge.textContent=count?' · 待办 '+count:'';
 }
}
function mailLink(){
 const a=link('消息','#inbox/all','mail-link');
 const count=txt('span','','mail-count');
 count.hidden=true;
 a.append(count);
 return a;
}
function updateMail(data){
 const a=$('.mail-link'),counter=a.querySelector('.mail-count');
 counter.hidden=!data.unread;
 counter.textContent=data.unread>99?'99+':String(data.unread);
 a.setAttribute('aria-label','消息，'+data.unread+' 条未读');
 a.classList.toggle('current',location.hash.startsWith('#inbox'));
 const adminLink=$('#account a[href="#admin"]');
 if(adminLink){
   pendingWork=data.pending;
   const tabs=$('.admin-tabs');
   if(tabs)showWork(tabs);
   adminLink.classList.toggle('has-work',!!data.management);
   adminLink.setAttribute('aria-label','管理，'+data.management+' 条管理提醒未读');
 }
 document.title=(data.unread?'('+data.unread+') ':'')+forumTitle;
}
function mailKey(data){return [data.latest,data.unread,data.replies,data.likes,data.follows,data.management].join('-')}
async function refreshMail(){
 const version=++mailVersion;
 try{
   const data=await api('notifications/summary');
   if(version!==mailVersion)return;
   if(me.player_id!==data.player_id){location.reload();return}
   if(me.role!==data.role||me.banned!==data.banned){
     const current=await api('session');
     if(version!==mailVersion)return;
     me=current;account();updateMail(data);
     if(!modal.open||/^#(inbox|admin)/.test(location.hash))await route();
     return;
   }
   updateMail(data);
   const refresh=$('.mail-refresh');
   if(refresh)refresh.hidden=refresh.dataset.snapshot===mailKey(data);
 }catch(e){
   if(version!==mailVersion)return;
   if(e.status===401){
     if(!$('#account').childElementCount)return;
     ++serial;close();$('#account').replaceChildren();document.title=forumTitle;
     main.replaceChildren(box('sheet',txt('p','身份已失效，请重新进入论坛。'),button('重新进入',()=>location.reload())));
   }
 }
}
function mailDestination(x){
 if(x.kind==='follow')return playerURL(x).slice(1);
 if(x.kind==='report')return 'admin/reports/1/pending/'+x.report_id;
 if(x.kind==='review_post')return 'admin/'+(x.category==='recommend'?'recommend':'posts')+'/1/pending/'+x.post_id;
 if(x.kind==='review_reply')return 'admin/replies/1/pending/'+x.reply_id;
 return 'post/'+x.post_id+(x.reply_id?'/'+x.reply_id:'');
}
function mailRow(x,n){
 const action={
   follow:'关注了你',like:x.reply_id?'赞了你的回复':'赞了你的帖子',reply:'回复了你的留言',comment:'在你的帖子下留言',
   recommend_approved:'通过了你的推荐面具投稿，已同步到主页',new_post:'发布了新帖',review_post:x.category==='recommend'?'投稿了推荐面具':'提交了待审帖子',review_reply:'提交了待审回复',
   report:x.reply_id?'举报了回复':'举报了帖子'
 }[x.kind];
 const isAdmin=['new_post','review_post','review_reply','report'].includes(x.kind);
 const meta=box('mail-meta',txt('strong',x.nickname),txt('small','#'+x.player_id.slice(0,8)),txt('span',action));
 const info=box('mail-info',meta,x.excerpt&&txt('div',x.excerpt,'mail-excerpt'),x.title&&txt('div',x.title,'mail-subject'));
 const row=button('',async()=>{
   if(x.unread){
     const data=await api('notifications/read',{id:x.id});
     if(n!==serial)return;
     ++mailVersion;updateMail(data);
   }
   navigate(mailDestination(x));
 },'mail-open');
 const mark=txt('span',isAdmin?'管理':x.kind==='follow'?'关注':x.kind==='like'?'点赞':'回复','mail-label'+(isAdmin?' staff-label':''));
 row.append(info,box('mail-side',txt('small',date(x)),mark));
 if(x.unread)row.prepend(txt('span','未读','unread-dot'));
 return box('mail-item'+(x.unread?' unread':''),playerFace(x),row);
}
async function inbox(group,page,n){
 const tabs={all:'全部',replies:'留言与回复',likes:'收到的赞',follows:'新粉丝'};
 if(staff()&&!me.banned)tabs.management='管理';
 if(!Object.hasOwn(tabs,group))group='all';
 const result=await api('notifications?'+new URLSearchParams({page,group}));
 if(n!==serial)return;
 updateMail(result);
 main.className='inbox';
 const change=p=>navigate('inbox/'+group+'/'+p);
 const bar=box('mail-tabs');
 for(const [key,title] of Object.entries(tabs)){
   const a=link(title,'#inbox/'+key);
   if(key===group)a.setAttribute('aria-current','page');
   const unread=result[key==='all'?'unread':key];
   if(unread)a.append(txt('span',unread>99?'99+':String(unread)));
   bar.append(a);
 }
 const head=box('line mail-heading',txt('h2','我的消息'));
 if(result[group==='all'?'unread':group])head.append(button(group==='all'?'全部标为已读':'本类标为已读',async()=>{
   await api('notifications/read',{through:result.latest,group});
   if(n===serial)await route();
 },'read-all'));
 const refresh=button('消息有更新，点击刷新',()=>change(1),'mail-refresh');
 refresh.dataset.snapshot=mailKey(result);refresh.hidden=true;
 main.append(head,bar,refresh);
 if(group==='management')main.append(box('mail-note','已读不会处理审核或举报。',link('前往管理 →','#admin')));
 const list=box('mail-list');
 for(const x of result.items)list.append(mailRow(x,n));
 if(!result.items.length)list.append(box('empty',result.page>1?'这一页已没有消息。':({
   management:'暂无管理提醒',follows:'还没有新粉丝',likes:'还没有收到赞',replies:'还没有收到留言或回复',all:'还没有消息，收到点赞或留言时会在这里提醒你。'
 })[group]));
 main.append(list,pager(result,change));
}
