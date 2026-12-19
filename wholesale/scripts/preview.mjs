import fs from 'node:fs'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {parse} from 'csv-parse/sync'
const port=3285, base='http://127.0.0.1:'+port
const rows=parse(fs.readFileSync('data/products.example.csv'),{columns:true})
assert(!rows.some(p=>p.aud_ex_gst),'Remove all prices from demo data')
const dir='preview-out'
assert(!fs.existsSync(dir),'Use an empty preview output directory')
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{stdio:'inherit',env:{...process.env,SITE_URL:base,DB_PATH:':memory:',DEMO_ONLY:'yes',PUBLISH:'no',CONTACT_EMAIL:''}})
try{
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw Error('Preview failed to start')
  try{if((await fetch(base+'/robots.txt')).ok)break}catch{}
  await new Promise(ok=>setTimeout(ok,100))
 }
 const xml=await(await fetch(base+'/sitemap.xml')).text()
 const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
 assert.equal(urls.length,rows.length+10)
 for(const category of new Set(rows.map(p=>p.category)))urls.push(base+'/catalogue?category='+encodeURIComponent(category))
 fs.mkdirSync(dir)
 for(const url of urls){
  const res=await fetch(url);assert(res.ok,url)
  const html=await res.text()
  assert(html.includes('Test site')&&html.includes('noindex')&&!html.includes('aud_ex_gst'),url)
  const u=new URL(url),cat=u.searchParams.get('category')
  const path=cat?'/range-'+cat.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html':u.pathname==='/'?'/index.html':u.pathname.endsWith('.html')?u.pathname:u.pathname+'.html'
  fs.writeFileSync(dir+path,html)
 }
 fs.cpSync('.next/static',dir+'/_next/static',{recursive:true})
 for(const asset of ['images','media'])fs.cpSync('public/'+asset,dir+'/'+asset,{recursive:true})
 fs.writeFileSync(dir+'/robots.txt','User-agent: *\nDisallow: /\n')
 fs.writeFileSync(dir+'/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n')
 const revision=process.env.COMMIT_REF
 if(revision && /^[0-9a-f]{40}$/.test(revision))fs.writeFileSync(dir+'/revision.txt',revision+'\n')
 console.log('Generated',urls.length,'preview pages')
}finally{server.kill()}
