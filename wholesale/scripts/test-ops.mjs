import {BlobsServer} from '@netlify/blobs/server'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const password=randomBytes(20).toString('hex'),token=randomBytes(12).toString('hex')
const blobs=new BlobsServer({port:3382,token,directory:mkdtempSync(tmpdir()+'/hd-ops-'),logger:()=>{}})
await blobs.start()
const url='http://127.0.0.1:3381'
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3381'],{stdio:'inherit',env:{PATH:process.env.PATH,HOME:process.env.HOME,NEXT_TELEMETRY_DISABLED:'1',HD_LOCAL:'1',HD_LOCAL_TOKEN:token,HD_ADMIN_HASH:createHash('sha256').update(password).digest('hex')}})
const person={name:'Buyer',email:'buyer@example.invalid',business:'Test business',postcode:'6000'}
let admin='',buyer=''
async function post(kind,fields={},cookie='',status=200){
 const r=await fetch(url+'/api/trade',{method:'POST',headers:{origin:url,'Content-Type':'application/json',cookie},body:JSON.stringify({kind,...fields})})
 const json=await r.json()
 assert.equal(r.status,status,kind+' '+JSON.stringify(json).slice(0,100))
 if(kind==='adminLogin')admin=r.headers.get('set-cookie').split(';')[0]
 if(kind==='verify'&&r.ok)buyer=r.headers.get('set-cookie').split(';')[0]
 return json
}
const dash=()=>post('dashboard',{},admin)
const page=async(cookie='')=>{const r=await fetch(url+'/catalogue',{headers:{cookie}});assert.equal(r.status,200);return r.text()}
try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/admin')).ok)break}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
 await post('dashboard',{},'',401)
 await post('adminLogin',{password})
 const {products}=await dash()
 assert.equal(products.length,45)
 const p=products[0]
 await post('saveProduct',{product:{...p,price:'123.45'}},admin)
 await post('saveProduct',{product:p},admin,409)
 assert(!(await page()).includes('123.45'))
 await post('application',person)
 const {id}=(await dash()).requests[0]
 await post('review',{id,state:'approved'},'',401)
 await post('review',{id,state:'approved'},admin)
 const {code}=await post('invite',{id},admin)
 await post('verify',{email:person.email,code,newPassword:password})
 await post('password',{email:person.email,password})
 await post('verify',{email:person.email,code},'',400)
 assert((await page(buyer)).includes('123.45'))
 await post('dashboard',{},buyer,401)
 await post('review',{id,state:'revoked'},admin)
 assert(!(await page(buyer)).includes('123.45'))
 const items=products.filter(p=>!p.sizes).slice(0,2).map((p,i)=>({sku:p.sku,qty:i+10}))
 await post('quote',{...person,items})
 const quote=(await dash()).requests.find(r=>r.kind==='quote')
 assert.equal(quote.lines.length,2);assert.equal(quote.mail,'queued')
 await post('progress',{id:quote.id,status:'working',memo:'follow up'},admin)
 await post('saveProduct',{product:{...products[1],active:false}},admin)
 assert(!(await page()).includes('"sku":"'+products[1].sku+'"'))
 const upload='data:image/webp;base64,'+(await import('node:fs')).readFileSync('public/images/square-pantry.webp').toString('base64')
 await post('saveProduct',{product:{sku:'new-testing',version:-1,active:true,name:'New sample',category:'Gifts',specs:'Sample',description:'Test item',upload}},admin)
 const added=(await dash()).products.find(x=>x.sku==='new-testing')
 assert.equal((await fetch(url+'/images/'+added.image)).headers.get('content-type'),'image/webp')
 assert((await (await fetch(url+'/new-testing.html')).text()).includes('New sample'))
 await post('adminLogout',{},admin)
 await post('dashboard',{},admin,401)
 console.log('PASS: catalogue, restricted prices, approval, single-use code, revocation, enquiry lines, tracking, image upload, new SKU, delisting, logout')
}finally{child.kill();await blobs.stop()}
