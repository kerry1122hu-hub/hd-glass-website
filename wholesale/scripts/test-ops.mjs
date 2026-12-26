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
let admin='',buyer='',reader=''
async function post(kind,fields={},cookie='',status=200){
 const r=await fetch(url+'/api/trade',{method:'POST',headers:{origin:url,'Content-Type':'application/json',cookie},body:JSON.stringify({kind,...fields})})
 const json=await r.json()
 assert.equal(r.status,status,kind+' '+JSON.stringify(json).slice(0,100))
 if(kind==='register'&&r.ok)reader=r.headers.get('set-cookie').split(';')[0]
 if(kind==='adminLogin')admin=r.headers.get('set-cookie').split(';')[0]
 if(kind==='verify'&&r.ok)buyer=r.headers.get('set-cookie').split(';')[0]
 return json
}
const dash=()=>post('dashboard',{},admin)
const page=async(cookie='')=>{const r=await fetch(url+'/catalogue',{headers:{cookie}});assert.equal(r.status,200);return r.text()}
try{
 for(let i=0;i<100;i++){try{if((await fetch(url+'/admin')).ok)break}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
 await post('dashboard',{},'',401)
 const http=await import('node:http')
 const live=(path,headers={},body)=>new Promise((resolve,reject)=>{
  const req=http.request(url+path,{method:body?'POST':'GET',headers:{host:'en.houde-glass.com',...headers}},r=>{
   let data='';r.on('data',x=>data+=x);r.on('end',()=>resolve({data,status:r.statusCode,headers:r.headers}))
  });req.on('error',reject);req.end(body)
 })
 const host='https://en.houde-glass.com'
 const front=await live('/catalogue')
 assert.equal(front.status,200)
 assert(!front.headers['x-robots-tag']&&!front.data.includes('content="noindex'))
 assert(front.data.includes('href="'+host+'/catalogue"'))
 assert((await live('/robots.txt')).data.includes('Allow: /'))
 assert((await live('/sitemap.xml')).data.includes(host+'/catalogue</loc>'))
 assert((await (await fetch(url+'/robots.txt')).text()).includes('Disallow: /'))
 const submit=origin=>live('/api/trade',{origin,'Content-Type':'application/json'},'{"kind":"dashboard"}')
 assert.equal((await submit(host)).status,401)
 assert.equal((await submit(url)).status,403)
 await post('adminLogin',{password})
 const about=await post('loadPage',{page:'about'},admin)
 assert.equal(about.blocks.length,14)
 const saved=await post('savePage',{page:'about',version:about.version,blocks:about.blocks},admin)
 assert(saved.draft)
 const published=await post('publishPage',{page:'about',version:saved.version},admin)
 assert(!published.draft)
 const story=await (await fetch(url+'/about')).text()
 for(const needle of ['acacia-pantry-jars-1.webp','product-glass-cups.webp','glass-store-800.webp','Three ways to catch the light','/media/tour-en.vtt','What fits your store?'])assert(story.includes(needle),needle)
 const {products}=await dash()
 assert.equal(products.length,50)
 const arrivals={'graduated-glass-jars':6,'acacia-square-jars':4,'recessed-bamboo-jars':12,'silicone-window-jars':51,'silicone-straw-cups':5}
 const sitemap=(await live('/sitemap.xml')).data
 const newPage=(await live('/catalogue?category=New%20Arrivals')).data
 const shelf=(await live('/')).data.split('id="new-arrivals"')[1].split('</section>')[0]
 const lines=products.flatMap(x=>x.options.map(o=>o.sku))
 assert.equal(new Set(lines).size,lines.length)
 for(const [sku,count] of Object.entries(arrivals)){
  const entry=products.find(x=>x.sku===sku)
  assert(entry.isNew&&entry.active&&entry.options.length===count)
  assert(entry.options.every(o=>!o.wholesale&&!o.reference))
  const path='/'+sku+'.html'
  assert(sitemap.includes(host+path+'</loc>')&&newPage.includes('href="'+path+'"'),sku)
  const detail=await live(path)
  assert.equal(detail.status,200)
  assert(detail.data.includes('href="'+host+path+'"')&&!detail.data.includes('content="noindex'))
  assert(!detail.data.includes(entry.options.at(-1).sku))
  assert(shelf.includes('href="'+path+'"'),sku)
  assert(detail.data.includes('id="design-detail"')&&detail.data.includes('Add to quote')&&detail.data.includes('What to include in your enquiry'))
  assert(!detail.data.includes('Preview quote list')&&!detail.data.includes('Local review'))
  const table=detail.data.split('<tbody>')[1].split('</tbody>')[0]
  assert.equal((table.match(/type="number"/g)||[]).length,Math.ceil(count/3))
  assert.equal(table.includes('Reference price'),false)
  assert.equal(detail.data.includes('Preview capacity'),sku==='silicone-window-jars')
  for(const file of entry.photos.split('|').slice(0,2))assert(detail.data.includes(file.replace('.webp','-400.webp')),file)
 }
 const p=products[0]
 assert.equal(products.flatMap(x=>x.options).length,270)
 const options=p.options.map((v,i)=>({...v,reference:'345.67',model:i===5?'Private-test-model':'',colour:i===5?'Test-colour':'',wholesale:i===5?'122.22':''}))
 await post('saveProduct',{product:{...p,price:'123.45',options}},admin)
 const guest=await page()
 for(const x of ['Private-test-model','Test-colour','345.67','122.22',options[5].sku])assert(!guest.includes(x))
 const props=body=>JSON.parse(body.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]).props.pageProps
 assert(props(guest).items.every(item=>item.options.length===Math.ceil(item.count/3)&&!item.specs&&!item.sizes&&!item.price&&item.options.every(o=>!('reference' in o)&&!('wholesale' in o))))
 await post('application',person,'',403)
 await post('quote',{...person,items:[{sku:options[5].sku,qty:8}]},'',403)
 await post('register',{email:person.email,accept:true,companySite:''})
 for(const [sku,count] of Object.entries(arrivals)){
  const detail=await live('/'+sku+'.html',{cookie:reader})
  const table=detail.data.split('<tbody>')[1].split('</tbody>')[0]
  assert.equal((table.match(/type="number"/g)||[]).length,count)
  assert(table.includes('Reference price on request')&&!table.includes('Wholesale ·'))
 }
 const full=await page(reader)
 assert(full.includes('Private-test-model')&&full.includes('345.67')&&!full.includes('123.45')&&!full.includes('122.22'))
 assert.equal(props(full).items.flatMap(x=>x.options).length,270)
 await post('dashboard',{},reader,401)
 await post('registrations',{},reader,401)
 assert.equal((await post('registrations',{},admin)).records.length,1)
 await post('quote',{...person,items:[{sku:options[5].sku,qty:8}]},reader)
 assert((await dash()).requests[0].lines[0].includes('Test-colour'))
 assert(!('visit' in (await dash()).requests[0]))
 const visit={consent:true,entry:'/catalogue',source:'Google',views:['/vases.html'],added:[options[5].sku],siteQuery:'glass jars',term:'pantry',reported:'visitor-test-glass-storage-4892'}
 await post('quote',{...person,items:[{sku:options[5].sku,qty:2}],visit},reader)
 const record=(await dash()).requests[0].visit
 assert.equal(record.products[0].page,'/'+p.sku+'.html')
 assert.equal(record.products[0].added,true)
 assert.equal(record.reported,'visitor-test-glass-storage-4892')
 assert.equal(record.refQuery,'')
 assert.equal(record.siteQuery,'glass jars')
 assert.equal(record.term,'pantry')
 await post('contact',{...person,notes:'sample',visit:{...visit,consent:false}})
 assert(!('visit' in (await dash()).requests[0]))
 await post('contact',{...person,notes:'sample',visit})
 assert.equal((await dash()).requests[0].visit.entry,'/catalogue')
 assert(!(await page()).includes('visitor-test-glass-storage-4892'))
 assert((await live('/privacy')).data.includes('Optional enquiry information'))
 assert((await live('/contact')).data.includes('Share how I found you'))
 await post('saveProduct',{product:p},admin,409)
 assert(!(await page()).includes('123.45'))
 await post('application',person,reader)
 const {id}=(await dash()).requests[0]
 await post('review',{id,state:'approved'},'',401)
 await post('review',{id,state:'approved'},admin)
 const {code}=await post('invite',{id},admin)
 await post('verify',{email:person.email,code,newPassword:password})
 await post('password',{email:person.email,password})
 await post('verify',{email:person.email,code},'',400)
 assert((await page(buyer)).includes('123.45')&&(await page(buyer)).includes('122.22'))
 await post('dashboard',{},buyer,401)
 await post('review',{id,state:'revoked'},admin)
 assert(!(await page(buyer)).includes('123.45'))
 const items=products.filter(p=>!p.sizes).slice(0,2).map((p,i)=>({sku:p.sku,qty:i+10}))
 await post('quote',{...person,items},reader)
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
 await post('logout',{},reader)
 assert(!(await page(reader)).includes('345.67'))
 await post('adminLogout',{},admin)
 await post('dashboard',{},admin,401)
 console.log('PASS: catalogue, restricted prices, approval, single-use code, revocation, enquiry lines, tracking, image upload, new SKU, delisting, logout')
}finally{child.kill();await blobs.stop()}
