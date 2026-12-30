'use strict';
const playerURL=p=>'#profile/'+p.player_id;
function playerFace(p){
 const face=link('',playerURL(p),'player-face');
 face.setAttribute('aria-label','查看'+p.nickname+'的主页');
 face.append(avatar(p.avatar));
 return face;
}
function followAction(p,n,changed){
 if(p.player_id===me.player_id||me.banned)return null;
 const b=button('',async()=>{
   if(p.following&&!confirm('确定取消关注「'+p.nickname+'」吗？'))return;
   const data=await api('players/'+p.player_id+'/follow',null,p.following?'DELETE':'POST');
   if(n!==serial)return;
   Object.assign(p,data);draw();
   if(changed)changed();
 },'follow-action');
 function draw(){
   b.textContent=p.following?(p.follows_me?'互相关注':'已关注'):(p.follows_me?'＋ 回关':'＋ 关注');
   b.title=p.following?'取消关注':b.textContent;
   b.setAttribute('aria-pressed',String(!!p.following));
   b.setAttribute('aria-label',(p.following?'取消关注':'关注')+p.nickname);
 }
 draw();return b;
}
function profileHead(p,n,tab){
 const own=me.player_id===p.player_id;
 const stats=box('profile-stats');
 function count(){
   stats.replaceChildren(...[['posts','帖子',p.posts],['replies','回复',p.replies],['following','关注',p.following_count],['followers','粉丝',p.followers],['','获赞',p.likes]].map(([key,title,value])=>{
     const item=key?link('',playerURL(p)+'/'+key):txt('span');
     if(key===tab)item.setAttribute('aria-current','page');
     item.append(txt('b',value),txt('span',title));
     return item;
   }));
 }
 count();
 const action=own?button('编辑资料',identity,'edit-profile'):followAction(p,n,()=>{
   count();
   if(tab==='followers')route();
 });
 const identityLine=box('dossier-id',p.side&&txt('b',p.side),roleName[p.role]&&txt('b',roleName[p.role]),txt('span','#'+p.player_id.slice(0,8)));
 const title=box('dossier-title',txt('h2',p.nickname),action);
 const card=box('dossier',box('dossier-picture',avatar(p.avatar)),box('dossier-info',identityLine,title,p.bio&&txt('p',p.bio)));
 return box('profile-head',card,stats);
}
function activity(x,reply){
 const href=reply?'#post/'+x.post_id+'/'+x.id:'#post/'+x.id;
 const title=reply?x.body:x.title||x.body;
 const subtitle=reply?'回复于「'+x.title+'」':x.title?x.body:'';
 const row=link('',href,'activity');
 row.append(box('activity-meta',txt('b',boards[x.category]),txt('small',date(x)),txt('small','♥ '+x.likes+(!reply?'　'+x.replies+' 回复':''))),
   txt('strong',title.slice(0,150)));
 if(subtitle)row.append(txt('p',subtitle.slice(0,150)));
 return row;
}
async function playerPage(id,tab,page,n){
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('无效的玩家主页');
 const labels={posts:'发布的帖子',replies:'发表的回复',following:'关注列表',followers:'粉丝列表'};
 if(!Object.hasOwn(labels,tab))tab='posts';
 const result=await api('players/'+id+'?'+new URLSearchParams({tab,page}));
 if(n!==serial)return;
 const p=result.user,own=id===me.player_id;
 main.className='profile-page';
 main.append(profileHead(p,n,tab));
 main.append(box('line activity-heading',txt('h2',labels[tab]),own&&link('查看关注动态 →','#following')));
 if(!result.items.length){
   const empty={posts:'还没有公开的帖子',replies:'还没有公开的回复',followers:'还没有粉丝',following:'还没有关注其他玩家'};
   main.append(box('sheet empty',result.page>1?'本页暂无内容':empty[tab]));
 }
 for(const item of result.items){
   if(tab==='posts'||tab==='replies')main.append(activity(item,tab==='replies'));
   else{
     const action=followAction(item,n,()=>route());
     const info=box('player-summary',link(item.nickname,playerURL(item),'player-name'),
       txt('small','#'+item.player_id.slice(0,8)+'　'+(item.side||'')+' '+roleName[item.role]),item.bio&&txt('p',item.bio));
     main.append(box('player-line',playerFace(item),info,action));
   }
 }
 main.append(pager(result,page=>navigate(['profile',id,tab,page].join('/'))));
}
