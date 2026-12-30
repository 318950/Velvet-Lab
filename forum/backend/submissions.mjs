import {randomUUID} from 'node:crypto';
import decode from './jpeg-js/decoder.cjs';

const types=new Set('物理 枪击 火焰 冰冻 电击 疾风 念动 核热 祝福 咒怨 万能 异常 辅助 恢复 反弹'.split(' '));
const maxBytes=512*1024,chunkSize=49152;

function jpeg(bytes,valid){
 // Accept only a single baseline JPEG from canvas. Discard metadata before storing.
 const parts=[bytes.subarray(0,2)];
 let frame=false;
 try{
   if(bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)throw Error();
   let pos=2;
   while(pos<bytes.length){
     const marker=bytes.readUInt16BE(pos),len=bytes.readUInt16BE(pos+2),end=pos+len+2;
     if(len<2||end>bytes.length)throw Error();
     if(marker===0xffc0){
       const h=bytes.readUInt16BE(pos+5),w=bytes.readUInt16BE(pos+7);
       if(frame||len!==17||bytes[pos+4]!==8||bytes[pos+9]!==3||!w||!h||Math.max(h,w)>1920)throw Error();
       frame=true;
     }else if(marker===0xffda){
       if(!frame||len!==12)throw Error();
       for(let i=end;i<bytes.length-2;i++){
         if(bytes[i]===255&&bytes[i+1]!==0&&(bytes[i+1]<208||bytes[i+1]>215))throw Error();
       }
       parts.push(bytes.subarray(pos));
       const clean=Buffer.concat(parts);
       decode(clean,{maxResolutionInMP:4,maxMemoryUsageInMB:64,tolerantDecoding:false,formatAsRGBA:false});
       return clean;
     }else if((marker>=0xffe0&&marker<=0xffef)||marker===0xfffe){pos=end;continue}
     else if(![0xffdb,0xffc4,0xffdd].includes(marker))throw Error();
     parts.push(bytes.subarray(pos,end));
     pos=end;
   }
 }catch{}
 valid(false,'图片格式无效，请重新选择游戏截图');
}

export function submissions({db,one,all,run,terms,check,valid}){
 db.exec('CREATE TABLE IF NOT EXISTS post_media(post_id INTEGER PRIMARY KEY REFERENCES posts(id), image BLOB NOT NULL, build TEXT)');
 const active=new Map();
 setInterval(()=>{for(const [uid,t] of active)if(t.until<Date.now())active.delete(uid)},30000).unref();
 function upload(uid,{upload,index,chunk}){
   valid(typeof chunk==='string'&&chunk.length>0&&chunk.length<=chunkSize&&chunk.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(chunk),'图片分段无效');
   if(index===0){
     check(active.size<64||active.has(uid),'上传繁忙，请稍后重试',429);
     check(one("SELECT count(*) AS n FROM posts p JOIN post_media m ON p.id=m.post_id WHERE p.player_id=? AND p.status='pending'",uid).n<5,'已有 5 张待审图片，请等待审核',429);
     upload=randomUUID();
     active.set(uid,{upload,until:Date.now()+300000,parts:[],size:0});
   }
   const t=active.get(uid);
   valid(t&&t.upload===upload&&t.until>Date.now()&&t.parts.length===index&&t.size===index*chunkSize*3/4,'上传已失效，请重试');
   const bytes=Buffer.from(chunk,'base64');
   check(t.size+bytes.length<=maxBytes,'图片过大',413);
   t.size+=bytes.length;t.parts.push(bytes);
   return {upload};
 }
 function prepare(uid,data){
   const rec=data.category==='recommend';
   let build=null;
   if(rec){
     const {trait,skills,type}=data.build||{};
     valid(types.has(type)&&terms.get(trait)?.kind==='特性','请填写配装类型和特性');
     valid(Array.isArray(skills)&&skills.length===8&&new Set(skills).size===8&&skills.every(id=>terms.get(id)?.kind==='技能'),'请选择八个不同的技能');
     build=JSON.stringify({trait,skills,type});
   }else valid(data.build==null,'配装请发到推荐面具版块');
   if(!rec&&data.upload==null)return null;
   const t=active.get(uid);
   valid(t&&t.upload===data.upload&&t.until>Date.now(),'请重新上传截图');
   active.delete(uid);
   const used=one('SELECT coalesce(sum(length(image)),0) AS bytes FROM post_media').bytes;
   check(used+t.size<=1024**3,'论坛图片存储已满，请联系版主',507);
   const bytes=jpeg(Buffer.concat(t.parts),valid);
   return id=>run('INSERT INTO post_media(post_id,image,build) VALUES(?,?,?)',id,bytes,build);
 }
 function image(id,me){
   const post=one("SELECT status,category,player_id FROM posts WHERE id=? AND status!='deleted'",id);
   check(post&&(post.status==='published'||me&&(me.role==='owner'||me.role==='moderator'&&post.category!=='recommend'||post.status==='pending'&&post.player_id===me.id)),'图片不存在',404);
   const row=one('SELECT image FROM post_media WHERE post_id=?',id);
   check(row,'图片不存在',404);
   return Buffer.from(row.image);
 }
 function published(){
   return all(`SELECT p.id AS postId,p.ref AS id,u.nickname,m.build FROM posts p
     JOIN players u ON u.id=p.player_id JOIN post_media m ON m.post_id=p.id
     WHERE p.category='recommend' AND p.status='published' ORDER BY p.id DESC`)
     .map(({build,...row})=>({...row,...JSON.parse(build)}));
 }
 function attach(row){
   const media=one('SELECT build FROM post_media WHERE post_id=?',row.id);
   if(media){row.image=true;if(media.build)row.build=JSON.parse(media.build)}
 }
 return {upload,prepare,image,published,attach};
}
