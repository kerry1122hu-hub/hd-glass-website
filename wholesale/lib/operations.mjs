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
let initial
function seed(){
 if(!initial)initial=parse(readFileSync(process.cwd()+'/data/products.example.csv'),{columns:true,bom:true,trim:true,skip_empty_lines:true}).map(({aud_ex_gst,...p})=>({...p,photos:p.photos||p.image,active:true,version:0,price:''}))
 return initial
}
function merge(changes={}){
 const bySku=new Map(seed().map(p=>[p.sku,p]))
 for(const p of Object.values(changes))bySku.set(p.sku,p)
 return [...bySku.values()]
}
export async function catalogue(s,access='guest'){
 const all=merge(await read(s,'catalogue')||{})
 if(access==='admin')return all.map(p=>({...p,options:optionsFor(p)}))
 const full=access==='reader'||access==='buyer'
 return all.filter(p=>p.active).map(p=>{
  const {sku,name,category,image,description,type}=p
  const opts=optionsFor(p)
  const options=opts.slice(0,full?opts.length:Math.ceil(opts.length/3)).map(({sku,spec,model,colour,reference,wholesale})=>({
    sku,spec,model,colour,...(full?{reference}:{}),...(access==='buyer'?{wholesale}:{}),
  }))
  const photos=p.photos.split('|')
  return {sku,name,category,image,description,type,options,count:opts.length,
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
 if(admin)return env.HD_ADMIN_HASH&&user.epoch===digest(env.HD_ADMIN_HASH)?user:null
 const m=await read(s,memberKey(user.email))
 return m?.state==='approved'&&m.epoch===user.epoch?user:null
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
  const sku=o.sku||(!old&&!i?p.sku:p.sku+'-v'+random().slice(0,12))
  need((!o.sku||prior.some(x=>x.sku===sku))&&!ids.has(sku),'选项货号无效或重复')
  ids.add(sku)
  const spec=text(o.spec,120),model=text(o.model,90),colour=text(o.colour,70)
  const label=JSON.stringify([spec,model,colour]).toLowerCase()
  need((p.options.length===1||spec||model||colour)&&!labels.has(label),'请填写不同的规格、型号或颜色，不能有重复组合')
  labels.add(label)
  return {sku,spec,model,colour,reference:amount(o.reference),wholesale:amount(o.wholesale)}
 })
}
async function saveProduct(s,b){
 const p=b.product||{},sku=text(p.sku,75,true)
 need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(sku)&&!['constructor','toString','prototype','admin','api','quote','contact','catalogue','about','terms','apply','login','faq','privacy','index','404','500'].includes(sku),'请使用小写英文、数字和连字符组成的独立货号')
 const price=text(p.price,10)
 need(!price||/^\d{1,7}(\.\d{1,2})?$/.test(price)&&Number(price)>0,'请输入大于零的澳元价格，或留空')
 const fields={}
 for(const [k,max] of Object.entries({name:120,category:60,description:1600,specs:1600,tip:900,pack:1400}))fields[k]=text(p[k],max,['name','category','description','specs'].includes(k))
 let image
 if(p.upload){
  need(typeof p.upload==='string'&&p.upload.startsWith('data:image/webp;base64,'),'图片格式不正确')
  const bytes=Buffer.from(p.upload.split(',')[1],'base64')
  need(bytes.length<1000000&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP','请选择小于 1MB 的 WebP 图片')
  image=digest(bytes)+'.webp'
  await s.set('images/'+image,bytes)
 }
 await update(s,'catalogue',(changes={})=>{
  const all=merge(changes),old=all.find(x=>x.sku===sku)
  need(old?old.version===p.version:p.version===-1,'货号已存在或记录已更新，请刷新',409)
  need(old||image,'新增产品请上传主图')
  need(old||!quoteItems(all).some(x=>x.sku===sku),'与现有规格货号重复')
  const next={type:'product',sizes:'',cols:'',...old,...fields,sku,price:price?Number(price).toFixed(2):'',active:p.active===true,version:p.version+1}
  next.options=validatedOptions({...p,sku},old)
  const used=new Set(all.filter(x=>x.sku!==sku).flatMap(x=>[x.sku,...optionsFor(x).map(o=>o.sku)]))
  need(!next.options.some(o=>used.has(o.sku)),'选项与现有货号冲突')
  if(image){next.image=image;next.photos=[image,...(old?.photos||'').split('|').slice(1)].join('|')}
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
  need(env.HD_ADMIN_HASH&&timingSafeEqual(Buffer.from(digest(text(b.password,150,true))),Buffer.from(env.HD_ADMIN_HASH)),'管理密码不正确或尚未设置',401)
  await issue(s,res,true,'',digest(env.HD_ADMIN_HASH));return {ok:true}
 }
 if(['dashboard','registrations','saveProduct','review','retry','progress','invite'].includes(kind)){
  need(await session(s,req,true),'请登录运营后台',401)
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
   return {requests,total:keys.length,products:await catalogue(s,'admin'),mailReady:mailReady(),forms:env.HD_NOTIFY==='forms',sales:env.SALES_TO||''}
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
 const lines=[]
 if(kind==='quote'){
  const available=quoteItems(await catalogue(s,'reader'))
  need(Array.isArray(b.items)&&b.items.length>0&&b.items.length<=available.length)
  const seen=new Set()
  for(const item of b.items){
   const p=available.find(x=>x.sku===item?.sku)
   need(p&&!seen.has(p.sku)&&Number.isInteger(item.qty)&&item.qty>0&&item.qty<=99999,'Check the products and quantities.')
   seen.add(p.sku);lines.push(p.sku+' • '+p.name+' × '+item.qty)
  }
 }
 const at=Date.now(),id=at+'-'+random().slice(0,12),key='requests/'+id
 await s.setJSON(key,{id,at,kind,name,business,email,notes,postcode,abn,lines,mail:'queued',status:'new'},{onlyIfNew:true})
 if(kind==='application'){
  await update(s,memberKey(email),m=>m?.state==='approved'?m:{id,state:'pending',epoch:random()})
 }
 await deliver(s,key).catch(()=>{})
 return {message:'Your '+(kind==='application'?'application':'enquiry')+' has been received. Reference '+id+'.'}
}
