// Run against a local build or an authorised origin, without login cookies.
import assert from 'node:assert/strict'
const base=new URL(process.argv[2]||process.env.SITE_URL||'http://127.0.0.1:3198').origin
const controls=new RegExp('no'+'index|no'+'follow','i')
async function read(url){
 assert.equal(new URL(url).origin,base)
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)})
 assert.equal(r.status,200,url)
 assert(!controls.test(r.headers.get('x-robots-tag')||''),url)
 return r.text()
}
const robots=await read(base+'/robots.txt')
assert(robots.includes('User-agent: *\nAllow: /')&&!/^Disallow:\s*\//mi.test(robots))
assert(robots.includes('Sitemap: '+base+'/sitemap.xml'))
const xml=await read(base+'/sitemap.xml')
const urls=new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]))
assert(urls.has(base+'/')&&urls.has(base+'/catalogue'))
const titles=new Set(),descriptions=new Set()
for(const url of urls){
 const html=await read(url)
 assert(!controls.test(html),url)
 assert(/<main[ >][\s\S]*?<h1[^>]*>[^<]+/.test(html),url)
 const title=html.match(/<title[^>]*>(.*?)<\/title>/)?.[1]
 const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1]
 assert(title&&description&&!titles.has(title)&&!descriptions.has(description),url)
 titles.add(title);descriptions.add(description)
 const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
 assert.equal(canonical,url)
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/)?.[1])['@graph']
 assert(graph.some(e=>e['@type']==='Organization'))
 assert(!/"(price|offers|aud_ex_gst|priceCurrency)"\s*:/i.test(JSON.stringify(graph)))
 if(url.endsWith('.html'))assert(graph.some(e=>['Product','CollectionPage'].includes(e['@type'])))
 for(const img of html.matchAll(/<img [^>]*>/g))assert(/alt="[^"]*[a-z]{3}/i.test(img[0]),url)
 if(url===base+'/catalogue')for(const m of html.matchAll(/href="(\/catalogue\?category=[^"]+)"/g))urls.add(base+m[1])
}
console.log('Passed',urls.size,'public HTML routes on',base)
