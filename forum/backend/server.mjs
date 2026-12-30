import {submissions} from './submissions.mjs';
import {profiles} from './profiles.mjs';
import {notifications} from './notifications.mjs';
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,createHash,timingSafeEqual} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const env=process.env;
const base=env.BASE_PATH||'/forum', api='/api/forum';
const frontend=path.resolve(import.meta.dirname,'../frontend');
const file=path.resolve(env.DATABASE_PATH||'data/forum.db');
const addr=env.LISTEN_ADDR||'127.0.0.1:8082';
const mode=env.POST_MODERATION||'pre';
if(!/^([/][\w-]+)+$/.test(base)||!['pre','post'].includes(mode)) throw Error('检查 BASE_PATH 和 POST_MODERATION');
const terms=new Map(JSON.parse(fs.readFileSync(path.join(frontend,'terms.json'),'utf8')).map(t=>[t.id,t]));
const boards=new Map([['notice',[]],['free',[]],['recommend',['面具']],['persona',['面具']],['skill',['技能','特性']],['character',['角色']],['guide',[]]]);
fs.mkdirSync(path.dirname(file),{recursive:true});
const db=new DatabaseSync(file);
db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS players(
 id TEXT PRIMARY KEY,nickname TEXT NOT NULL,token_hash TEXT UNIQUE,recovery_hash TEXT UNIQUE,
 role TEXT DEFAULT 'player',role_since INTEGER,created_at INTEGER,last_seen_at INTEGER,
 banned INTEGER DEFAULT 0,ban_reason TEXT,ban_until INTEGER,avatar TEXT,side TEXT);
 CREATE UNIQUE INDEX IF NOT EXISTS sole_owner ON players(role) WHERE role='owner';
 CREATE UNIQUE INDEX IF NOT EXISTS short_id ON players(substr(id,1,8));
 CREATE TABLE IF NOT EXISTS posts(
 id INTEGER PRIMARY KEY,player_id TEXT REFERENCES players(id),title TEXT,body TEXT,category TEXT,
 created_at INTEGER,updated_at INTEGER,status TEXT,pinned INTEGER DEFAULT 0,ref TEXT);
 CREATE TABLE IF NOT EXISTS replies(
 id INTEGER PRIMARY KEY,post_id INTEGER REFERENCES posts(id),player_id TEXT REFERENCES players(id),
 parent_id INTEGER REFERENCES replies(id),body TEXT,created_at INTEGER,status TEXT);
 CREATE TABLE IF NOT EXISTS reports(
 id INTEGER PRIMARY KEY,target_type TEXT,target_id INTEGER,player_id TEXT REFERENCES players(id),
 reason TEXT,created_at INTEGER,status TEXT);
 CREATE TABLE IF NOT EXISTS mod_logs(
 id INTEGER PRIMARY KEY,actor_id TEXT,action TEXT,target_type TEXT,target_id TEXT,reason TEXT,created_at INTEGER);
 CREATE TABLE IF NOT EXISTS likes(
 target_type TEXT NOT NULL CHECK(target_type IN ('post','reply')),target_id INTEGER NOT NULL,
 player_id TEXT REFERENCES players(id),created_at INTEGER,
 PRIMARY KEY(target_type,target_id,player_id));
 CREATE INDEX IF NOT EXISTS like_target ON likes(target_type,target_id);
 CREATE INDEX IF NOT EXISTS post_feed ON posts(status,category,id);
 CREATE INDEX IF NOT EXISTS thread ON replies(post_id,status,id);
 CREATE INDEX IF NOT EXISTS post_rate ON posts(player_id,created_at);
 CREATE INDEX IF NOT EXISTS reply_rate ON replies(player_id,created_at);
`);
const events=notifications(db),social=profiles(db);
const one=(sql,...args)=>db.prepare(sql).get(...args);
const all=(sql,...args)=>db.prepare(sql).all(...args);
const run=(sql,...args)=>db.prepare(sql).run(...args);
const now=()=>Math.floor(Date.now()/1000);
function check(ok,message='无权操作',status=403){
 if(!ok)throw Object.assign(new Error(message),{status});
}
const valid=(ok,msg='参数不正确')=>check(ok,msg,400);
const media=submissions({db,one,all,run,terms,check,valid});
function field(v,max,required=true){
 valid(typeof v==='string'&&(!required||v.trim())&&[...v.trim()].length<=max&&!v.includes('\0'),'请检查内容，最多 '+max+' 字');
 return v.trim();
}
const hash=s=>createHash('sha256').update(s).digest('hex');
const code=()=>Array.from(randomBytes(16),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('').match(/..../g).join('-');
function transaction(fn){
 db.exec('BEGIN IMMEDIATE');
 try{const result=fn();db.exec('COMMIT');return result}
 catch(e){db.exec('ROLLBACK');throw e}
}
function defaultName(avatar,number){
 const current=terms.get(avatar)?.retiredTo||avatar;
 return (terms.get(current)?.name||terms.get('char-0').name)+'·'+String(number).padStart(6,'0');
}
// Keep the number independent of the selected portrait and the public short ID.
transaction(()=>{
 if(!all('PRAGMA table_info(players)').some(c=>c.name==='nickname_no')){
   db.exec('ALTER TABLE players ADD COLUMN nickname_no INTEGER');
   db.exec('UPDATE players SET nickname_no=rowid');
   db.exec('CREATE UNIQUE INDEX nickname_number ON players(nickname_no)');
   for(const p of all("SELECT id,avatar,nickname_no FROM players WHERE nickname='黑猫'||substr(id,1,4)")){
     run('UPDATE players SET nickname=? WHERE id=?',defaultName(p.avatar,p.nickname_no),p.id);
   }
 }
});
const player=id=>one('SELECT * FROM players WHERE id=?',id);
const publicFields='p.nickname,p.avatar,p.side,p.role';
const blocked=p=>!!(p.banned&&(!p.ban_until||p.ban_until>now()));
function profile(p){
 return {player_id:p.id,nickname:p.nickname,nicknameNumber:String(p.nickname_no).padStart(6,'0'),avatar:p.avatar,side:p.side,bio:p.bio,role:p.role,banned:blocked(p),
  ban_reason:blocked(p)?p.ban_reason:null,ban_until:p.ban_until,role_since:p.role_since};
}
const rates=new Map();
function limit(key,n){
 const t=now();
 let row=rates.get(key);
 if(!row||row.until<=t)rates.set(key,row={count:0,until:t+60});
 check(++row.count<=n,'请求太频繁，请稍后再试',429);
}
setInterval(()=>{for(const [k,v] of rates)if(v.until<=now())rates.delete(k)},60000).unref();
function route(req,res,url,data){
 const get=req.method==='GET', post=req.method==='POST', del=req.method==='DELETE';
 const key=url.pathname.slice(api.length), q=url.searchParams;
 if(get&&key==='/health')return one('SELECT 1 as ok');
 const ip=env.TRUST_PROXY==='1'&&req.headers['x-forwarded-for']?
   req.headers['x-forwarded-for'].split(',').at(-1).trim():req.socket.remoteAddress;
 limit(ip,180);
 if(!get)limit(ip+'write',60);
 if(key==='/recover'||key==='/owner/claim')limit(ip+'auth',10);
 const token=req.headers.cookie?.match(/(?:^|;\s*)vl_forum=([a-f0-9]{64})(?:;|$)/)?.[1];
 let me=token&&one('SELECT * FROM players WHERE token_hash=?',hash(token));
 const cookie=t=>res.setHeader('Set-Cookie','vl_forum='+t+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+(t?31536000:0)+(env.COOKIE_SECURE==='1'?'; Secure':''));
 const issue=id=>{
   const t=randomBytes(32).toString('hex');
   run('UPDATE players SET token_hash=?,last_seen_at=? WHERE id=?',hash(t),now(),id);
   cookie(t);return profile(player(id));
 };
 if(get&&key==='/me'){
   if(me)return {...profile(me),created:false};
   limit(ip+'new',20);
   const id=randomUUID(),recovery=code();
   const number=one('SELECT coalesce(max(nickname_no),0)+1 AS value FROM players').value;
   run('INSERT INTO players(id,nickname,nickname_no,recovery_hash,created_at,last_seen_at) VALUES(?,?,?,?,?,?)',
     id,defaultName(null,number),number,hash(recovery),now(),now());
   return {...issue(id),created:true,recovery_code:recovery};
 }
 if(post&&key==='/recover'){
   const value=field(data.recovery_code,32).toUpperCase();
   const found=one('SELECT id FROM players WHERE recovery_hash=?',hash(value));
   check(found,'恢复码无效',400);
   if(me&&me.id!==found.id)run('UPDATE players SET token_hash=NULL WHERE id=?',me.id);
   return issue(found.id);
 }
 if(post&&key==='/logout'){
   if(me)run('UPDATE players SET token_hash=NULL WHERE id=?',me.id);
   cookie('');return {ok:true};
 }
 if(get&&key==='/recommendations')return media.published();
 const imageId=get&&key.match(/^\/posts\/(\d+)\/image$/);
 if(imageId)return media.image(imageId[1],me);
 check(me,'身份已失效，请重新进入论坛',401);
 if(get&&key==='/session')return profile(me);
 const uid=me.id,owner=me.role==='owner',staff=owner||me.role==='moderator';
 const log=(action,type,id,reason='')=>run('INSERT INTO mod_logs(actor_id,action,target_type,target_id,reason,created_at) VALUES(?,?,?,?,?,?)',uid,action,type,String(id),reason,now());
 function attachLikes(type,rows){
  for(const r of rows){
   r.likes=one('SELECT count(*) AS n FROM likes WHERE target_type=? AND target_id=?',type,r.id).n;
   r.liked=!!one('SELECT 1 FROM likes WHERE target_type=? AND target_id=? AND player_id=?',type,r.id,uid);
  }
  return rows;
 }
 const manageable=id=>{const p=player(id);check(p,'玩家不存在',404);check(uid!==id&&(owner||staff&&p.role==='player'));return p};
 const size=Math.max(1,Math.min(50,parseInt(q.get('page_size'))||20));
 const page=Math.max(1,Math.min(1000000,parseInt(q.get('page'))||1));
 function list(sql,...args){
   const items=all(sql+' LIMIT ? OFFSET ?',...args,size+1,(page-1)*size);
   return {page,more:items.length>size,items:items.slice(0,size)};
 }
 if(key==='/notifications'||key==='/notifications/summary'||key==='/notifications/read'){
   const manage=staff&&!blocked(me);
   const inbox=events.inbox(uid,manage,owner);
   const group=(get?q.get('group'):data.group)||'all';
   valid(['all','likes','replies','management','follows'].includes(group));
   if(group==='management')check(manage);
   if(get&&key==='/notifications/summary')return {...inbox.summary(),player_id:uid,role:me.role,banned:blocked(me)};
   if(get&&key==='/notifications')return inbox.list(list,group);
   if(post&&key==='/notifications/read'){
     const {id,through}=data;
     valid(id===undefined?Number.isSafeInteger(through)&&through>=0:Number.isSafeInteger(id)&&id>0&&through===undefined);
     return inbox.mark(group,id,through);
   }
 }
 if(post&&key==='/me/recovery-code'){
   const recovery=code();
   run('UPDATE players SET recovery_hash=? WHERE id=?',hash(recovery),uid);
   return {recovery_code:recovery};
 }
 if(!get||key.startsWith('/admin/'))check(!blocked(me),'已被封禁，暂时只能浏览。'+(me.ban_reason||''));
 const member=key.match(/^\/players\/([a-f0-9-]{36})(\/follow)?$/);
 if(member){
   const id=member[1];
   if(get&&!member[2]){
     const tab=q.get('tab')||'posts';
     valid(['posts','replies','following','followers'].includes(tab));
     const result=social.load(uid,id,tab,list);
     check(result,'找不到该玩家',404);
     return result;
   }
   if((post||del)&&member[2]){
     valid(id!==uid,'不能关注自己');
     const target=player(id);
     check(target,'找不到该玩家',404);
     if(post)check(!blocked(target),'暂时无法关注该玩家');
     return social.follow(uid,id,post,events);
   }
 }
 if(post&&key==='/me/nickname'){
   const requested=data.avatar??me.avatar;
   const avatar=terms.get(requested)?.retiredTo||requested;
   const keepDefault=me.nickname===defaultName(me.avatar,me.nickname_no)&&
     (data.nickname===me.nickname||data.nickname==='黑猫'+uid.slice(0,4));
   const nickname=data.use_default===true||keepDefault?defaultName(avatar,me.nickname_no):field(data.nickname,20);
   valid(!/[\r\n]/.test(nickname)&&(!avatar||terms.get(avatar)?.side),'请检查昵称和头像');
   const side=terms.get(avatar)?.side||null;
   valid(!data.side||side===data.side,'头像和身份不匹配');
   const bio=field(data.bio??me.bio,100,false);
   run('UPDATE players SET nickname=?,avatar=?,side=?,bio=? WHERE id=?',nickname,avatar,side,bio,uid);
   return profile(player(uid));
 }
 if(post&&key==='/owner/claim'){
   check(env.ADMIN_TOKEN&&typeof data.admin_token==='string'&&timingSafeEqual(Buffer.from(hash(data.admin_token)),Buffer.from(hash(env.ADMIN_TOKEN))),'绑定口令无效或尚未配置');
   check(!one("SELECT 1 FROM players WHERE role='owner'"),'已有版主，请由原版主转让',409);
   run("UPDATE players SET role='owner',role_since=?,last_seen_at=?,nickname=? WHERE id=?",now(),now(),env.OWNER_NAME?field(env.OWNER_NAME,20):me.nickname,uid);
   log('claim','player',uid);return profile(player(uid));
 }
 let match;
 if(post&&(match=key.match(/^\/owner\/players\/([\w-]+)\/role$/))){
   check(owner);
   const p=manageable(match[1]),role=data.role;
   valid(['player','moderator','owner'].includes(role)&&(!blocked(p)||role==='player'),'请检查角色或先解除封禁');
   const change=(id,r)=>{run('UPDATE players SET role=?,role_since=?,last_seen_at=? WHERE id=?',r,now(),now(),id);log('role:'+r,'player',id)};
   if(role==='owner')change(uid,'player');
   change(p.id,role);return profile(player(p.id));
 }
 if(post&&key==='/uploads')return media.upload(uid,data);
 const postSql='SELECT x.*,'+publicFields+' FROM posts x JOIN players p ON p.id=x.player_id';
 const replySql='SELECT x.*,'+publicFields+' FROM replies x JOIN players p ON p.id=x.player_id';
 function find(table,id){
   const row=one('SELECT * FROM '+table+" WHERE id=? AND status!='deleted'",id);
   check(row,'内容不存在',404);return row;
 }
 function visible(row){
   check(row.status==='published'||owner||staff&&row.category!=='recommend'||row.status==='pending'&&row.player_id===uid,'内容暂不可见',404);
 }
 if(get&&key==='/posts'){
   let sql=" WHERE (x.status='published' OR (x.status='pending' AND x.player_id=?))";
   const args=[uid];
   if(q.get('following')==='1'){
     sql+=" AND x.status='published' AND x.player_id IN (SELECT target FROM follows WHERE follower=?)";
     args.push(uid);
   }
   for(const col of ['category','ref'])if(q.get(col)){sql+=' AND x.'+col+'=?';args.push(q.get(col))}
   if(q.get('q')){sql+=' AND (instr(x.body,?) OR instr(x.title,?))';args.push(q.get('q'),q.get('q'))}
   const result=list(postSql.replace('x.*,',`x.*,(SELECT count(*) FROM replies WHERE post_id=x.id AND status='published') AS replies,`)+sql+" ORDER BY (x.category='notice') DESC,x.pinned DESC,x.id DESC",...args);
   attachLikes('post',result.items);return result;
 }
 if(get&&(match=key.match(/^\/posts\/(\d+)$/))){
   const id=match[1];visible(find('posts',id));
   const post=one(postSql+' WHERE x.id=?',id);
   media.attach(post);
   post.replies=all(replySql+" WHERE x.post_id=? AND (x.status='published' OR x.status='pending' AND (x.player_id=? OR ?)) ORDER BY x.id",id,uid,+staff);
   attachLikes('post',[post]);attachLikes('reply',post.replies);
   return post;
 }
 const defaultStatus=staff||mode==='post'?'published':'pending';
 function cooldown(table,seconds){
   const last=one('SELECT created_at FROM '+table+' WHERE player_id=? ORDER BY created_at DESC LIMIT 1',uid);
   if(last)check(now()-last.created_at>=seconds,'请等 '+(last.created_at+seconds-now())+' 秒后再发送',429);
 }
 if(post&&key==='/posts'){
   const category=data.category??'free',types=boards.get(category);
   const term=terms.get(data.ref);
   const ref=term?.variantOf||term?.retiredTo||data.ref||null;
   valid(types,'未知版块');
   check(category!=='notice'||staff,'仅版主和管理员可发公告');
   valid(types.length?types.includes(terms.get(ref)?.kind):!ref||terms.has(ref),'请引用该版块对应的图鉴条目');
   const title=field(data.title??'',80,false),body=field(data.body,5000);
   cooldown('posts',30);
   const save=media.prepare(uid,data);
   const status=category==='recommend'||(save&&!staff)?'pending':defaultStatus;
   const id=run('INSERT INTO posts(player_id,title,body,category,ref,created_at,updated_at,status) VALUES(?,?,?,?,?,?,?,?)',uid,title,body,category,ref,now(),now(),status).lastInsertRowid;
   if(save)save(id);
   events.send('staff',uid,status==='pending'?'review_post':'new_post',id);
   return {id,status};
 }
 if(post&&(match=key.match(/^\/posts\/(\d+)\/replies$/))){
   const status=defaultStatus;
   const thread=find('posts',match[1]),parent=data.parent_id??null;
   check(thread.status==='published','帖子尚未公开');
   if(parent!==null){
     valid(Number.isSafeInteger(parent));
     const r=find('replies',parent);valid(r.post_id===thread.id&&r.status==='published','不可回复这条内容');
   }
   const body=field(data.body,2000);cooldown('replies',10);
   const id=run('INSERT INTO replies(post_id,player_id,parent_id,body,created_at,status) VALUES(?,?,?,?,?,?)',thread.id,uid,parent,body,now(),status).lastInsertRowid;
   if(status==='pending')events.send('staff',uid,'review_reply',thread.id,id);
   else events.publishedReply(id);
   return {id,status};
 }
 if(post&&(match=key.match(/^\/(posts|replies)\/(\d+)\/like$/))){
   const table=match[1],type=table==='posts'?'post':'reply',id=match[2],row=find(table,id);
   visible(row);
   if(type==='reply')visible(find('posts',row.post_id));
   const liked=!!one('SELECT 1 FROM likes WHERE target_type=? AND target_id=? AND player_id=?',type,id,uid);
   if(liked)run('DELETE FROM likes WHERE target_type=? AND target_id=? AND player_id=?',type,id,uid);
   else run('INSERT INTO likes(target_type,target_id,player_id,created_at) VALUES(?,?,?,?)',type,id,uid,now());
   events.like(type,row,uid,liked);
   return {liked:!liked,likes:one('SELECT count(*) AS n FROM likes WHERE target_type=? AND target_id=?',type,id).n};
  }
  if(post&&key==='/reports'){
   const {target_type:type,target_id:id}=data;
   valid(['post','reply'].includes(type)&&Number.isSafeInteger(id));
   const row=find(type==='post'?'posts':'replies',id);
   valid(row.status==='published'&&row.player_id!==uid,'不能举报该内容');
   if(type==='reply')visible(find('posts',row.post_id));
   check(!one("SELECT id FROM reports WHERE target_type=? AND target_id=? AND player_id=? AND status='pending'",type,id,uid),'已提交举报',409);
   const report=run("INSERT INTO reports(target_type,target_id,player_id,reason,created_at,status) VALUES(?,?,?,?,?,'pending')",type,id,uid,field(data.reason,300),now()).lastInsertRowid;
   events.send('staff',uid,'report',type==='post'?id:row.post_id,type==='reply'?id:null,report);
   return {ok:true};
 }
 if(key.startsWith('/admin/'))check(staff);
 const direct=del&&key.match(/^\/(posts|replies)\/(\d+)$/);
 if((match=direct||post&&key.match(/^\/admin\/(posts|replies)\/(\d+)\/(moderate|pin)$/))){
   const [,table,id,op]=match,row=find(table,id);
   if(!direct||uid!==row.player_id){
     check(staff);
     if(uid!==row.player_id)manageable(row.player_id);
   }
   if(row.category==='recommend')check(owner||direct&&uid===row.player_id,'推荐面具由版主审核');
   if(op==='pin'){
     valid(table==='posts'&&[0,1].includes(data.pinned)&&row.status==='published');
     run('UPDATE posts SET pinned=? WHERE id=?',data.pinned,id);
     log(data.pinned?'pin':'unpin',table,id);
   }else{
     const action=direct?'delete':data.action;
     valid(['approve','hide','delete'].includes(action));
     const next={approve:'published',hide:'hidden',delete:'deleted'}[action];
     run('UPDATE '+table+' SET status=? WHERE id=?',next,id);
     events.moderate(table,row,next);
     if(table==='posts'&&next==='deleted')run('DELETE FROM post_media WHERE post_id=?',id);
     if(row.category==='recommend'&&next==='published'&&row.status!=='published')events.send(row.player_id,uid,'recommend_approved',row.id);
     log(action,table,id,field(data.reason??'',300,false));
   }
   return {ok:true};
 }
 if(get&&key==='/admin/logs'){
   check(owner);return list('SELECT l.*,p.nickname FROM mod_logs l JOIN players p ON l.actor_id=p.id ORDER BY l.id DESC');
 }
 if(get&&key==='/admin/players'){
   const needle=(q.get('q')||'').replace(/^#/,'').toLowerCase();
   const result=list('SELECT * FROM players WHERE instr(lower(nickname),?) OR instr(id,?) ORDER BY last_seen_at DESC,id',needle,needle);
   result.items=result.items.map(profile);return result;
 }
 if(post&&(match=key.match(/^\/admin\/players\/([\w-]+)\/(ban|unban)$/))){
   const id=manageable(match[1]).id,ban=match[2]==='ban';
   const reason=ban?field(data.reason,300):'',until=ban?data.until??null:null;
   valid(until===null||Number.isSafeInteger(until)&&until>now());
   run('UPDATE players SET banned=?,ban_reason=?,ban_until=?,last_seen_at=? WHERE id=?',+ban,reason,until,now(),id);
   log(match[2],'player',id,reason);return profile(player(id));
 }
 if(get&&(key==='/admin/posts'||key==='/admin/replies')){
   const focus=q.get('focus');
   const posts=key.endsWith('posts'),recommend=posts&&q.get('category')==='recommend';
   if(recommend)check(owner);
   const categoryFilter=!posts?'':recommend?" AND x.category='recommend'":" AND x.category!='recommend'";
   const result=list((posts?postSql:replySql)+' WHERE x.status=?'+categoryFilter+(focus?' AND x.id=?':'')+' ORDER BY x.id DESC',q.get('status')||'pending',...(focus?[focus]:[]));
   if(posts)result.items.forEach(media.attach);
   attachLikes(key.endsWith('posts')?'post':'reply',result.items);return result;
 }
 if(get&&key==='/admin/reports'){
   return list(`SELECT r.*,p.nickname,coalesce(x.body,y.body) AS content,coalesce(x.id,y.post_id) AS thread
    FROM reports r JOIN players p ON r.player_id=p.id LEFT JOIN posts x ON r.target_type='post' AND x.id=r.target_id
    LEFT JOIN replies y ON r.target_type='reply' AND y.id=r.target_id WHERE r.status=? ${q.get('focus')?'AND r.id=?':''} ORDER BY r.id DESC`,q.get('status')||'pending',...(q.get('focus')?[q.get('focus')]:[]));
 }
 if(post&&(match=key.match(/^\/admin\/reports\/(\d+)\/resolve$/))){
   check(run("UPDATE reports SET status='resolved' WHERE id=? AND status='pending'",match[1]).changes,'举报不存在或已处理',404);
   events.resolve(match[1]);
   log('resolve','reports',match[1],field(data.reason??'',300,false));return {ok:true};
 }
 check(false,'接口不存在',404);
}

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.wav':'audio/wav','.woff2':'font/woff2','.txt':'text/plain'};
function serve(res,dir,relative){
 const full=path.resolve(dir,relative||'index.html'),mime=types[path.extname(full)];
 check(mime&&full.startsWith(path.resolve(dir)+path.sep)&&fs.statSync(full,{throwIfNoEntry:false})?.isFile(),'未找到文件',404);
 res.setHeader('Content-Type',mime);
 fs.createReadStream(full).on('error',()=>res.destroy()).pipe(res);
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','same-origin');
 res.setHeader('Cache-Control','no-store');
 try{
   const url=new URL(req.url,'http://local.invalid');
   if(url.pathname.startsWith(api+'/')){
     res.setHeader('Content-Type','application/json; charset=utf-8');
     check(!req.headers['sec-fetch-site']||['none','same-origin'].includes(req.headers['sec-fetch-site']));
     if(req.headers.origin){
       check(/^https?:[/][/]/.test(req.headers.origin));
       check(new URL(req.headers.origin).host===req.headers.host);
     }
     let data={};
     if(req.method!=='GET'){
       check(['POST','DELETE'].includes(req.method),'方法不支持',405);
       const parts=[];let bytes=0;
       for await(const chunk of req){bytes+=chunk.length;check(bytes<=65536,'内容过长',413);parts.push(chunk)}
       if(bytes){
         valid(req.headers['content-type']?.split(';')[0]==='application/json','请使用 JSON');
         try{data=JSON.parse(Buffer.concat(parts).toString())}catch{valid(false,'无效的 JSON')}
         valid(data&&typeof data==='object'&&!Array.isArray(data));
       }else if(req.method==='POST')check(req.headers['content-type']==='application/json'||req.headers['sec-fetch-site']==='same-origin'||!req.headers.origin);
     }
     const execute=()=>route(req,res,url,data);
     const result=req.method==='GET'&&url.pathname!==api+'/me'?execute():transaction(execute);
     if(Buffer.isBuffer(result)){
       res.setHeader('Content-Type','image/jpeg');
       res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
       res.end(result);return;
     }
     res.end(JSON.stringify(result));return;
   }
   check(['GET','HEAD'].includes(req.method),'方法不支持',405);
   if(url.pathname===base){res.writeHead(308,{Location:base+'/'});res.end();return}
   if(url.pathname.startsWith(base+'/')){
     res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'");
     return serve(res,frontend,url.pathname.slice(base.length+1));
   }
   if(env.SITE_DIR)return serve(res,env.SITE_DIR,url.pathname.slice(1));
   if(url.pathname==='/'){res.writeHead(302,{Location:base+'/'});res.end();return}
   check(false,'未找到文件',404);
 }catch(e){
   if(!e.status)console.error(e.message);
   res.removeHeader('Set-Cookie');
   res.writeHead(e.status||500,{'Content-Type':'application/json; charset=utf-8'});
   res.end(JSON.stringify({error:e.status?e.message:'服务暂时不可用'}));
 }
});
const port=Number(addr.slice(addr.lastIndexOf(':')+1));
server.listen(port,addr.slice(0,addr.lastIndexOf(':')),()=>console.log('Velvet Lab '+addr+base+'/'));
