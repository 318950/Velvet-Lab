'use strict';
async function screenshot(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)
   throw Error('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片');
 const source=await createImageBitmap(file).catch(()=>{throw Error('无法打开图片，请换一张截图')});
 try{
   const canvas=document.createElement('canvas');
   const ctx=canvas.getContext('2d',{alpha:false});
   let scale=Math.min(1,1920/Math.max(source.width,source.height));
   for(let pass=0;pass<3;pass++,scale*=.75){
     canvas.width=Math.max(1,Math.round(source.width*scale));
     canvas.height=Math.max(1,Math.round(source.height*scale));
     ctx.drawImage(source,0,0,canvas.width,canvas.height);
     for(const quality of [.92,.84,.74]){
       const uri=canvas.toDataURL('image/jpeg',quality);
       if(uri.startsWith('data:image/jpeg;base64,')&&uri.length<698900)return uri;
     }
   }
   throw Error('请裁剪图片后再试');
 }finally{source.close()}
}
function submissionEditor(){
 const categories='物理 枪击 火焰 冰冻 电击 疾风 念动 核热 祝福 咒怨 万能 异常 辅助 恢复 反弹'.split(' ');
 const type=select({'':'配装类型',...Object.fromEntries(categories.map(t=>[t,t]))},'','配装类型');
 const trait=input('输入特性',60),skills=Array.from({length:8},(_,i)=>input('技能 '+(i+1),60));
 function choices(kind,fields){
   const list=txt('datalist');list.id='options-'+kind;
   for(const t of terms.filter(t=>t.kind===kind))list.append(new Option(t.label,t.name));
   for(const el of fields){el.setAttribute('list',list.id);el.autocomplete='off'}
   return list;
 }
 function term(el,kind){
   const value=el.value.trim().toLowerCase();
   const t=terms.find(t=>t.kind===kind&&t.name.toLowerCase()===value)
     ||terms.find(t=>t.kind===kind&&t.aliases.some(s=>s.toLowerCase()===value));
   if(t)return t;
   el.focus();throw Error('请从图鉴选择'+el.placeholder.replace('输入',''));
 }
 const meter=txt('b','目标技能　0 / 8');
 const grid=box('loadout-grid',...skills);
 grid.oninput=()=>meter.textContent='目标技能　'+new Set(skills.map(el=>el.value.trim()).filter(Boolean)).size+' / 8';
 const fields=box('submission-fields',box('loadout-grid',type,trait),meter,grid,choices('特性',[trait]),choices('技能',skills));
 const file=txt('input'),photo=txt('img'),status=txt('small'),hint=txt('small');
 file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;
 photo.alt='截图预览';photo.hidden=true;
 let uri='',busy=false,version=0;
 function reset(){
   version++;file.value='';busy=false;uri='';photo.removeAttribute('src');
   photo.hidden=remove.hidden=true;status.textContent='';
 }
 const add=button('＋ 添加图片',()=>file.click()),remove=button('移除',reset);remove.hidden=true;
 file.onchange=async()=>{
   const item=file.files[0];if(!item)return;
   reset();const n=version;busy=true;status.textContent='正在处理图片…';
   try{
     const data=await screenshot(item);
     if(n!==version)return;
     photo.src=uri=data;photo.hidden=remove.hidden=false;
     status.textContent='已压缩至 '+Math.ceil(uri.length*3/4096)+' KB';
   }catch(e){if(n===version)status.textContent=e.message}
   finally{if(n===version)busy=false}
 };
 const node=box('submission-editor',fields,box('row',file,add,remove,status),photo,hint);
 function mode(rec){
   fields.hidden=!rec;add.textContent=rec?'＋ 上传配装截图（必填）':'＋ 添加图片';
   hint.textContent=rec?'请核对八个技能与截图。版主审核通过后，配装将同步到主页推荐。':'可附一张图片，普通玩家的图片帖审核后公开。';
 }
 async function send(post,ref){
   if(busy)throw Error('正在处理图片，请稍等');
   if(post.category==='recommend'){
     if(!type.value){type.focus();throw Error('请选择配装类型')}
     const feature=term(trait,'特性'),list=skills.map(el=>term(el,'技能'));
     const ids=list.map(t=>t.id);
     if(new Set(ids).size!==8)throw Error('八个技能不能重复');
     post.build={type:type.value,trait:feature.id,skills:ids};
     if(!uri)throw Error('请上传配装截图');
     if(!post.title.trim())post.title=ref.name+' · '+type.value+'配装';
     if(!post.body.trim())post.body='推荐这套'+ref.name+'的'+type.value+'配装。';
   }
   if(!post.body.trim())throw Error('请填写正文');
   const data=uri.split(',')[1],size=49152,n=version;
   if(data)try{
     add.disabled=remove.disabled=true;
     for(let i=0;i<data.length;i+=size){
       if(!node.isConnected||!modal.open||version!==n)throw Error('上传已取消');
       status.textContent='上传中 '+(1+i/size)+' / '+Math.ceil(data.length/size);
       const r=await api('uploads',{upload:post.upload,index:i/size,chunk:data.slice(i,i+size)});
       post.upload=r.upload;
     }
   }finally{add.disabled=remove.disabled=false;status.textContent='已选择图片'}
   if(!node.isConnected||!modal.open||version!==n)throw Error('投稿已取消');
   return api('posts',post);
 }
 return {node,mode,send};
}
function postAttachment(x){
 if(!x.image)return null;
 const wrap=box('post-attachment');
 if(x.build){
   const {type,trait,skills}=x.build;
   const state=x.status==='published'?'已同步主页':x.status==='pending'?'待版主审核':'已下架';
   const title=box('row',txt('strong',type+' · '+byId.get(x.ref).name),termTag(byId.get(trait)),txt('em',state));
   if(x.status==='published')title.append(link('查看主页配装 ↗','/index.html?submission='+x.id+'#recommended','badge'));
   wrap.append(title,box('loadout-grid',...skills.map(s=>termTag(byId.get(s)))));
 }
 const img=txt('img');img.loading='lazy';img.alt='查看'+(byId.get(x.ref)?.name||'帖子')+'截图';
 const a=link('','/api/forum/posts/'+x.id+'/image','post-shot');a.target='_blank';a.rel='noopener';
 img.src=a.href;a.append(img);wrap.append(a);return wrap;
}
function reviewLabel(x,action){
 if(x.category!=='recommend')return action==='approve'?'通过':'隐藏';
 return action==='approve'?'通过并同步主页':x.status==='published'?'从主页下架':'不通过';
}
