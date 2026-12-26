import {cleanVisit} from './visit.mjs'
import sharp from 'sharp'
import {sections,slideTemplate,isSlide} from './content.mjs'
import {getStore} from '@netlify/blobs'
import {readFileSync} from 'node:fs'
import {promisify} from 'node:util'
import {createHash,randomBytes,timingSafeEqual,scrypt} from 'node:crypto'
import {parse} from 'csv-parse/sync'
import nodemailer from 'nodemailer'
import {quoteItems,optionsFor} from './variants.js'

const env=process.env
const derive=promisify(scrypt)
async function passwordKey(password,salt){
 return (await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('hex')
}
export const digest=x=>createHash('sha256').update(x).digest('hex')
const random=()=>randomBytes(24).toString('hex')
export const origin=()=>env.HD_LOCAL==='1'?'http://127.0.0.1:3381':env.SITE_URL||'https://bucolic-fudge-71bb54.netlify.app'
export const officialOrigin='https://en.houde-glass.com'
export function siteOrigin(req){
 return req.headers.host?.toLowerCase()==='en.houde-glass.com'?officialOrigin:origin()
}
export function store(){
 const local=env.HD_LOCAL==='1'?{siteID:'local',apiURL:'http://127.0.0.1:3382',token:env.HD_LOCAL_TOKEN}:{}
 return getStore({name:'hd-operations-v1',consistency:'strong',...local})
}
function need(ok,message='Please check the required fields.',status=400){
 if(!ok)throw Object.assign(new Error(message),{http:status})
}
const read=(s,key)=>s.get(key,{type:'json'})
async function update(s,key,change){
 for(let n=0;n<4;n++){
  const row=await s.getWithMetadata(key,{type:'json'})
  const data=change(row?.data)
  const result=await s.setJSON(key,data,row?{onlyIfMatch:row.etag}:{onlyIfNew:true})
  if(result.modified)return data
 }
 need(false,'Record changed. Refresh and try again.',409)
}
// Launch assortment. An explicit editor selection always takes precedence.
const launchArrivals=['graduated-glass-jars','acacia-square-jars','recessed-bamboo-jars','silicone-window-jars','silicone-straw-cups','petal-cup','pastel-relief-vases','bamboo-coffee-jars','fluted-bulb-vases']
let initial
function seed(){
 if(!initial)initial=parse(readFileSync(process.cwd()+'/data/products.example.csv'),{columns:true,bom:true,trim:true,skip_empty_lines:true}).map(({aud_ex_gst,...p})=>({...p,isNew:launchArrivals.includes(p.sku),photos:p.photos||p.image,active:true,version:0,price:''}))
 return initial
}
function merge(changes={}){
 const bySku=new Map(seed().map(p=>[p.sku,p]))
 for(const p of Object.values(changes))bySku.set(p.sku,{...p,isNew:p.isNew??launchArrivals.includes(p.sku)})
 return [...bySku.values()]
}
export async function catalogue(s,access='guest',previewRoute=''){
 const all=merge(await read(s,'catalogue')||{})
 if(access==='admin')return all.map(p=>({...p,options:optionsFor(p)}))
 const full=access==='reader'||access==='buyer'
 return all.filter(p=>p.active||p.sku+'.html'===previewRoute).map(p=>{
  const {sku,name,category,image,description,type}=p
  const opts=optionsFor(p)
  const options=opts.slice(0,full?opts.length:Math.ceil(opts.length/3)).map(({sku,spec,model,colour,reference,wholesale})=>({
    sku,spec,model,colour,...(full?{reference}:{}),...(access==='buyer'?{wholesale}:{}),
  }))
  const photos=p.photos.split('|')
  return {sku,name,category,image,description,type,isNew:p.isNew===true,options,count:opts.length,
   photos:full?p.photos:photos.slice(0,Math.ceil(photos.length/3)).join('|'),
   ...(full?{specs:p.specs,tip:p.tip,pack:p.pack}:{}),...(access==='buyer'?{price:p.price}:{})}
 })
}
// A catalogue registration never establishes ownership of a wholesale account.
export async function reader(s,req){
 const token=req.cookies.hdreader
 if(!token)return null
 const r=await read(s,'readers/'+digest(token))
 return r?.until>Date.now()?r.email:null
}
const memberKey=email=>'buyers/'+digest(email)
export async function session(s,req,admin=false){
 const token=req.cookies[admin?'hdops':'trade']
 if(!token)return null
 const user=await read(s,'sessions/'+digest(token))
 if(!user||user.until<=Date.now()||user.admin!==admin)return null
 if(admin){
  const account=await adminAccount(s)
  return account&&user.epoch===account.epoch?{...user,username:account.username,configured:!!account.salt}:null
 }
 const m=await read(s,memberKey(user.email))
 return m?.state==='approved'&&m.epoch===user.epoch?user:null
}
const accountKey='settings/administrator'
async function adminAccount(s){
 const row=await read(s,accountKey)
 if(row)return row
 if(!/^[a-f0-9]{64}$/.test(env.HD_ADMIN_HASH||''))return null
 return {username:'admin',key:env.HD_ADMIN_HASH,epoch:digest(env.HD_ADMIN_HASH)}
}
async function correctPassword(account,value){
 if(!account||typeof value!=='string'||!value||value.length>150)return false
 const key=account.salt?await passwordKey(value,account.salt):digest(value.trim())
 return timingSafeEqual(Buffer.from(key,'hex'),Buffer.from(account.key,'hex'))
}
async function issue(s,res,admin,email,epoch){
 const token=random(),ttl=admin?28800:86400
 await s.setJSON('sessions/'+digest(token),{admin,email,epoch,until:Date.now()+ttl*1000})
 cookie(res,admin,token,ttl)
}
function cookie(res,admin,value,ttl){
 res.setHeader('Set-Cookie',(admin?'hdops':'trade')+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+ttl+(origin().startsWith('https:')?'; Secure':''))
}
async function limit(s,key,max){
 await update(s,'limit/'+digest(key),old=>{
  const v=old?.until>Date.now()?old:{until:Date.now()+600000,n:0}
  need(v.n<max,'Please try again in ten minutes.',429)
  return {...v,n:v.n+1}
 })
}
function text(v,max,required=false){
 const t=typeof v==='string'?v.trim():''
 need(t.length<=max&&(!required||t.length>0))
 return t
}
const mailReady=()=>!!(env.MAIL_FROM&&env.SALES_TO&&(env.RESEND_API_KEY||env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS))
async function send(to,subject,body,replyTo,id){
 need(mailReady(),'尚未配置发信服务',503)
 if(env.RESEND_API_KEY){
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify({from:env.MAIL_FROM,to:[to],subject,text:body,reply_to:replyTo}),signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('Mail provider rejected message')
 }else{
  const port=Number(env.SMTP_PORT||465)
  const transport=nodemailer.createTransport({host:env.SMTP_HOST,port,secure:port===465,requireTLS:true,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:7000,socketTimeout:10000})
  await transport.sendMail({from:env.MAIL_FROM,to,subject,text:body,replyTo})
 }
}
async function deliver(s,key){
 if(!mailReady()&&env.HD_NOTIFY!=='forms')return 'queued'
 const r=await update(s,key,row=>{
  need(row&&row.mail!=='sent'&&!(row.lock>Date.now()),'已发送或发送中',409)
  return {...row,mail:'sending',lock:Date.now()+120000}
 })
 let mail='queued'
 try{
  if(!mailReady()){
   const result=await fetch(origin()+'/__forms.html',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({'form-name':'hd-trade',reference:r.id,type:r.kind,business:r.business,name:r.name,email:r.email,postcode:r.postcode,items:r.lines.join('\n'),message:r.notes}).toString(),redirect:'manual',signal:AbortSignal.timeout(9000)})
   if(![200,201,302,303].includes(result.status))throw Error('Notification unavailable')
   mail='submitted'
  }else{
  await send(env.SALES_TO,'High Doh Group • '+r.kind+' #'+r.id,[r.business,r.name,r.email,r.postcode,r.abn,...r.lines,r.notes,origin()+'/admin'].filter(Boolean).join('\n'),r.email,r.id)
  mail='sent'
  }
 }catch{}
 await update(s,key,x=>({...x,mail,lock:0}))
 return mail
}
async function codeFor(s,email,manual){
 const code=random().slice(0,16)
 const m=await read(s,memberKey(email))
 if(m?.state!=='approved')return
 const hash=digest(email+'|'+code)
 await s.setJSON('codes/'+hash,{epoch:m.epoch,until:Date.now()+600000})
 if(manual)return code
 await send(email,'Your High Doh Group trade sign-in code','Your one-time sign-in code is '+code+'. It expires in 10 minutes. If you did not request this, please ignore this email.',undefined,hash)
}
function validatedOptions(p,old){
 const prior=old?optionsFor(old):[]
 if(!Object.hasOwn(p,'options'))return prior.length?prior:optionsFor({sku:p.sku})
 need(Array.isArray(p.options)&&p.options.length>0&&p.options.length<=250,'请保留 1 到 250 个选项')
 const ids=new Set(),labels=new Set()
 const amount=v=>{
  const raw=text(v,10)
  need(!raw||/^\d{1,7}(\.\d{1,2})?$/.test(raw)&&Number(raw)>0,'价格请填正数，最多两位小数，或留空')
  return raw?Number(raw).toFixed(2):''
 }
 return p.options.map((o,i)=>{
  const custom=text(o.newSku,75)
  need(!custom||!o.sku&&/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(custom)&&!Object.hasOwn(Object.prototype,custom),'请使用字母、数字或连字符填写规格 SKU')
  const sku=o.sku||custom||(!old&&!i?p.sku:p.sku+'-v'+random().slice(0,12))
  need((!o.sku||prior.some(x=>x.sku===sku))&&!ids.has(sku),'选项货号无效或重复')
  ids.add(sku)
  const spec=text(o.spec,120),model=text(o.model,90),colour=text(o.colour,70)
  const label=JSON.stringify([spec,model,colour]).toLowerCase()
  need((p.options.length===1||spec||model||colour)&&!labels.has(label),'请填写不同的规格、型号或颜色，不能有重复组合')
  labels.add(label)
  return {sku,spec,model,colour,reference:amount(o.reference),wholesale:amount(o.wholesale)}
 })
}
async function uploadImage(s,upload){
 let image
 if(upload){
  need(typeof upload==='string'&&/^data:image\/(webp|jpeg|png);base64,/.test(upload),'图片格式不正确')
  let bytes=Buffer.from(upload.split(',')[1],'base64')
  need(bytes.length>0&&bytes.length<=3600000,'请选择不超过 3.6 MB 的图片')
  const source=sharp(bytes,{limitInputPixels:3840*3840})
  const meta=await source.metadata().catch(()=>null)
  need(['webp','jpeg','png'].includes(meta?.format)&&Math.max(meta.width,meta.height)<=3840&&!(meta.pages>1),'请选择有效的静态图片')
  if(meta.format!=='webp')bytes=await source.clone().webp({quality:95,smartSubsample:true}).toBuffer()
  need(bytes.length<=3600000,'高清图片过大，请裁剪后重试')
  image=digest(bytes)+'.webp'
  for(const width of [640,1280,1920]){
   if(meta.width<=width)continue
   const resized=await source.clone().resize({width,withoutEnlargement:true}).webp({quality:91,smartSubsample:true}).toBuffer()
   await s.set('images/'+width+'/'+image,resized)
  }
  await s.set('images/'+image,bytes)
 }
 need(image,'请选择图片')
 return image
}
const contentKey='website-v1'
// The previous About page used a different set of blocks. Preserve stored data.
function pageBlocks(id,blocks){
 if(id!=='about'||!blocks||blocks.some(b=>b.id==='store'))return blocks||sections[id]
 return sections.about
}
export async function getContent(s,route,draft){
 const site=await read(s,contentKey)||{}
 function page(id){
  if(!Object.hasOwn(sections,id))return []
  const row=site[id]
  return pageBlocks(id,(draft===id&&row?.draft)||row?.live)
 }
 return {global:page('global'),blocks:page(route),covers:['home','catalogue'].includes(route)?page('covers'):[]}
}
async function website(s,b){
 const {page,kind}=b
 need(Object.hasOwn(sections,page),'页面不存在')
 const defaults=sections[page]
 const result=row=>({version:row.version,blocks:pageBlocks(page,row.draft||row.live),draft:!!row.draft,local:env.HD_LOCAL==='1'})
 if(kind==='loadPage')return result((await read(s,contentKey))?.[page]||{version:0})
 let blocks
 if(kind==='savePage'){
  need(Array.isArray(b.blocks),'请检查页面内容')
  const home=page==='home'
  const fixed=home?defaults.filter(x=>!isSlide(x)):defaults
  const n=b.blocks.length-fixed.length
  need(home?n>=1:n===0,'请至少保留一张轮播图')
  const products=home?await catalogue(s):[]
  const seen=new Set()
  blocks=await Promise.all(b.blocks.map(async (x,i)=>{
   need(typeof x?.id==='string'&&!seen.has(x.id),'版块不存在或重复')
   seen.add(x.id)
   const slide=i<n
   const d=slide?slideTemplate:fixed.find(v=>v.id===x.id)
   if(slide){
    need(/^slide-[a-z0-9-]{1,60}$/.test(x.id)&&['rose','sand','aqua'].includes(x.tone),'轮播图设置不正确')
    need(!x.sku||products.some(p=>p.sku===x.sku),'轮播商品已下架，请重新选择或取消关联')
    need(x.image||products.some(p=>p.sku===x.sku&&p.image),'轮播图 '+(i+1)+' 需要上传图片或选择带图商品')
    need(x.title?.trim()&&x.cta?.trim()&&x.label?.trim(),'请填写轮播图 '+(i+1)+' 的小标题、标题及按钮文字')
   }else{
    const group=id=>page==='about'?id.split('-')[0]:page==='covers'?'covers':id
    need(d&&group(x.id)===group(fixed[i-n].id),'版块位置不正确')
   }
   const clean={}
   for(const key of Object.keys(d)){
    const value=text(x[key],key==='body'?4000:key==='link'?350:180)
    if(key==='image'&&value!==d.image&&!(slide&&defaults.some(v=>isSlide(v)&&v.image===value))){
     need(/^[a-f0-9]{64}\.webp$/.test(value)&&await s.getMetadata('images/'+value),'图片不存在，请重新上传')
    }
    if(key==='link')need(/^\/(?!\/)[a-zA-Z0-9._~/?&%#=+-]*$/.test(value),'请填写以 / 开头的站内链接')
    if(key==='layout')need(['left','right'].includes(value))
    need(value||!d[key], '请填写必要的英文内容')
    clean[key]=value
   }
   if(slide&&!clean.alt)clean.alt=products.find(p=>p.sku===clean.sku)?.name||clean.label
   need(!clean.image||!('alt' in clean)||clean.alt,'请填写英文图片描述')
   return clean
  }))
 }
 const site=await update(s,contentKey,(site={})=>{
  const row=site[page]||{version:0}
  need(b.version===row.version,'其他窗口已修改此页，请重新加载',409)
  if(kind==='publishPage')need(row.draft,'请先保存草稿')
  return {...site,[page]:{version:row.version+1,live:kind==='publishPage'?row.draft:row.live||defaults,draft:blocks||null}}
 })
 return result(site[page])
}
async function saveProduct(s,b){
 const p=b.product||{},sku=text(p.sku,75,true)
 need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(sku)&&!['constructor','toString','prototype','admin','api','wishlist','quote','contact','catalogue','about','terms','apply','login','faq','privacy','index','404','500'].includes(sku),'请使用小写英文、数字和连字符组成的独立货号')
 const price=text(p.price,10)
 need(!price||/^\d{1,7}(\.\d{1,2})?$/.test(price)&&Number(price)>0,'请输入大于零的澳元价格，或留空')
 const fields={}
 for(const [k,max] of Object.entries({name:120,category:60,description:1600,specs:1600,tip:900,pack:1400}))fields[k]=text(p[k],max,['name','category','description','specs'].includes(k))
 const image=p.upload?await uploadImage(s,p.upload):null
 if(p.gallery!==undefined){
  need(Array.isArray(p.gallery)&&p.gallery.length<=30,'详情图片过多')
  const previous=(await catalogue(s,'admin')).find(x=>x.sku===sku)?.photos.split('|')||[]
  for(const file of p.gallery)need(previous.includes(file)||typeof file==='string'&&/^[a-f0-9]{64}\.webp$/.test(file)&&await s.getMetadata('images/'+file),'请重新上传详情图')
 }
 await update(s,'catalogue',(changes={})=>{
  const all=merge(changes),old=all.find(x=>x.sku===sku)
  need(old?old.version===p.version:p.version===-1,'货号已存在或记录已更新，请刷新',409)
  need(old||image,'新增产品请上传主图')
  need(old||!quoteItems(all).some(x=>x.sku===sku),'与现有规格货号重复')
  const next={type:'product',sizes:'',cols:'',...old,...fields,sku,price:price?Number(price).toFixed(2):'',active:p.active===true,isNew:p.isNew===true,version:p.version+1}
  next.options=validatedOptions({...p,sku},old)
  const used=new Set(all.filter(x=>x.sku!==sku).flatMap(x=>[x.sku,...optionsFor(x).map(o=>o.sku)]))
  need(!next.options.some(o=>used.has(o.sku)),'选项与现有货号冲突')
  if(image){next.image=image;next.photos=[image,...(old?.photos||'').split('|').slice(1)].join('|')}
  if(p.gallery)next.photos=[...new Set([next.image,...p.gallery].filter(Boolean))].join('|')
  return {...changes,[sku]:next}
 })
 return {ok:true}
}
export async function handle(req,res){
 const s=store(),b=req.body||{},kind=b.kind
 need(req.method==='POST'&&req.headers.origin===siteOrigin(req)&&req.headers['content-type']?.split(';')[0]==='application/json','Invalid request.',403)
 const ip=req.headers['x-nf-client-connection-ip']||req.socket.remoteAddress||'local'
 if(kind==='logout'&&req.cookies.hdreader){
  await s.delete('readers/'+digest(req.cookies.hdreader))
  res.setHeader('Set-Cookie',['hdreader=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0','trade=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'])
  if(req.cookies.trade)await s.delete('sessions/'+digest(req.cookies.trade))
  return {ok:true}
 }
 if(kind==='logout'||kind==='adminLogout'){
  const a=kind==='adminLogout'
  await s.delete('sessions/'+digest(req.cookies[a?'hdops':'trade']||''))
  cookie(res,a,'',0);return {ok:true}
 }
 if(kind==='adminLogin'){
  await limit(s,'admin'+ip,10)
  const account=await adminAccount(s)
  const username=text(b.username??(account?.salt?'':'admin'),80)
  need(await correctPassword(account,b.password)&&username===account.username,'管理员账号或密码不正确',401)
  await issue(s,res,true,'',account.epoch);return {ok:true}
 }
 if(kind==='updateAdmin'){
  const user=await session(s,req,true)
  need(user,'请重新登录',401)
  await limit(s,'admin-change'+ip,10)
  const current=await adminAccount(s)
  need(current?.epoch===user.epoch&&await correctPassword(current,b.currentPassword),'当前密码不正确',403)
  const username=text(b.username,80,true)
  need(/^[a-zA-Z0-9][a-zA-Z0-9._@+-]{2,79}$/.test(username),'账号请使用 3 至 80 个英文字母、数字或 . _ @ + -')
  const password=b.newPassword
  need(typeof password==='string'&&password===b.confirmPassword,'两次密码输入不一致')
  need(password||current.salt&&username!==current.username,'请设置新密码或更改账号')
  if(password){
   need(password.trim().length>=15&&password.length<=128,'新密码请使用 15 至 128 个字符')
   need(password!==b.currentPassword,'新密码不能与当前密码相同')
  }
  const salt=password?random():current.salt
  const key=password?await passwordKey(password,salt):current.key
  await update(s,accountKey,old=>{
   need((old?.epoch??(env.HD_ADMIN_HASH&&digest(env.HD_ADMIN_HASH)))===user.epoch,'账号已修改，请重新登录',409)
   return {username,key,salt,epoch:random()}
  })
  cookie(res,true,'',0)
  return {ok:true}
 }
 if(['uploadImage','loadPage','savePage','publishPage','discardPage'].includes(kind)){
  need(await session(s,req,true),'请登录运营后台',401)
  if(kind==='uploadImage')return {image:await uploadImage(s,b.upload)}
  return website(s,b)
 }
 if(['dashboard','registrations','saveProduct','review','retry','progress','invite'].includes(kind)){
  const operator=await session(s,req,true)
  need(operator,'请登录运营后台',401)
  if(kind==='registrations'){
   const {blobs}=await s.list(env.HD_LOCAL==='1'?{}:{prefix:'registrations/'})
   const keys=blobs.map(x=>x.key).filter(k=>k.startsWith('registrations/'))
   const records=[]
   for(let i=0;i<keys.length;i+=15)records.push(...await Promise.all(keys.slice(i,i+15).map(k=>read(s,k))))
   return {records:records.filter(Boolean).sort((a,b)=>b.at-a.at)}
  }
  if(kind==='dashboard'){
   const {blobs}=await s.list(env.HD_LOCAL==='1'?{}:{prefix:'requests/'})
   const keys=blobs.map(x=>x.key).filter(k=>k.startsWith('requests/')).sort().reverse()
   const page=Number.isInteger(b.page)&&b.page>=0?b.page:0
   const requests=await Promise.all(keys.slice(page*30,page*30+30).map(async key=>{
    const r=await read(s,key)
    if(r.kind==='application'){
     const m=await read(s,memberKey(r.email))
     r.state=m?.id===r.id?m.state:m?'superseded':'pending'
    }
    return r
   }))
   return {username:operator.username,configured:operator.configured,local:env.HD_LOCAL==='1',requests,total:keys.length,products:await catalogue(s,'admin'),mailReady:mailReady(),forms:env.HD_NOTIFY==='forms',sales:env.SALES_TO||''}
  }
  if(kind==='saveProduct')return saveProduct(s,b)
  need(/^\d{13}-[a-f0-9]{12}$/.test(b.id))
  const key='requests/'+b.id,r=await read(s,key)
  need(r,'记录不存在',404)
  if(kind==='retry')return {mail:await deliver(s,key)}
  if(kind==='progress'){
   need(['new','working','closed'].includes(b.status))
   await update(s,key,x=>({...x,status:b.status,memo:text(b.memo,1800)}));return {ok:true}
  }
  need(r.kind==='application')
  const mk=memberKey(r.email)
  if(kind==='invite'){
   need((await read(s,mk))?.id===r.id)
   const code=await codeFor(s,r.email,true)
   need(code,'请先批准申请');return {code}
  }
  need(['approved','rejected','revoked'].includes(b.state))
  await update(s,mk,m=>{
   need(!m||m.id===r.id||m.state!=='approved'&&m.id<r.id,'请处理最新申请',409)
   return {id:r.id,state:b.state,epoch:random(),at:Date.now()}
  })
  return {ok:true}
 }
 await limit(s,'form'+ip,60)
 const email=text(b.email,254,true).toLowerCase()
 need(/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))
 await limit(s,kind==='login'?'login'+email:'form'+email,kind==='login'?4:18)
 if(kind==='register'){
  need(b.companySite===''&&b.accept===true,'Please confirm your email registration.')
  const at=Date.now(),ttl=30*86400,token=random()
  await s.setJSON('registrations/'+digest(email),{email,at},{onlyIfNew:true})
  await s.setJSON('readers/'+digest(token),{email,until:at+ttl*1000})
  res.setHeader('Set-Cookie','hdreader='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+ttl+(origin().startsWith('https:')?'; Secure':''))
  return {ok:true}
 }
 if(kind==='login'){
  if(mailReady())try{await codeFor(s,email,false)}catch{}
  return {message:mailReady()?'Approved buyers can use the one-time code sent to their email.':'Please request a one-time code from your trade representative.'}
 }
 if(kind==='password'){
  await limit(s,'password'+email,6)
  const m=await read(s,memberKey(email))
  const value=await passwordKey(text(b.password,128,true),m?.salt||random())
  need(m?.state==='approved'&&m.key&&timingSafeEqual(Buffer.from(value),Buffer.from(m.key)),'Check your email and password, or use an access code.',401)
  await issue(s,res,false,email,m.epoch)
  return {ok:true}
 }
 if(kind==='verify'){
  const password=text(b.newPassword,128)
  need(!password||password.length>=12,'Choose at least 12 characters.')
  const key='codes/'+digest(email+'|'+text(b.code,64,true))
  const m=await read(s,memberKey(email))
  await update(s,key,c=>{
   need(m?.state==='approved'&&c?.epoch===m.epoch&&c.until>Date.now()&&!c.used,'Invalid or expired code.')
   return {...c,used:true}
  })
  if(password){
   const salt=random(),derived=await passwordKey(password,salt)
   const saved=await update(s,memberKey(email),current=>{
    need(current?.state==='approved'&&current.epoch===m.epoch,'Request a new code.')
    return {...current,key:derived,salt,epoch:random()}
   })
   await issue(s,res,false,email,saved.epoch)
  }else await issue(s,res,false,email,m.epoch)
  return {ok:true}
 }
 need(['application','contact','quote'].includes(kind))
 if(kind!=='contact'){
  const registered=(await session(s,req))?.email||await reader(s,req)
  need(registered===email,'Register with this email or log in first.',403)
 }
 const name=text(b.name,100,true),business=text(b.business,150,true),notes=text(b.notes,2000,kind==='contact'),postcode=text(b.postcode,4),abn=text(b.abn,11)
 need(!/[\r\n]/.test(name+business)&&(kind==='contact'||/^\d{4}$/.test(postcode))&&(!abn||/^\d{11}$/.test(abn)))
 const lines=[],quoted=[]
 if(kind==='quote'){
  const available=quoteItems(await catalogue(s,'reader'))
  need(Array.isArray(b.items)&&b.items.length>0&&b.items.length<=available.length)
  const seen=new Set()
  for(const item of b.items){
   const p=available.find(x=>x.sku===item?.sku)
   need(p&&!seen.has(p.sku)&&Number.isInteger(item.qty)&&item.qty>0&&item.qty<=99999,'Check the products and quantities.')
   quoted.push(p);seen.add(p.sku);lines.push(p.sku+' • '+p.name+' × '+item.qty)
  }
 }
 const at=Date.now(),id=at+'-'+random().slice(0,12),key='requests/'+id
 const visit=kind==='quote'||kind==='contact'?cleanVisit(b.visit,quoted):undefined
 await s.setJSON(key,{id,at,kind,name,business,email,notes,postcode,abn,lines,...(visit?{visit}:{}),mail:'queued',status:'new'},{onlyIfNew:true})
 if(kind==='application'){
  await update(s,memberKey(email),m=>m?.state==='approved'?m:{id,state:'pending',epoch:random()})
 }
 await deliver(s,key).catch(()=>{})
 return {message:'Your '+(kind==='application'?'application':'enquiry')+' has been received. Reference '+id+'.'}
}
