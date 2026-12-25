// One tab, no persistent visitor ID. Only send the snapshot on explicit opt-in.
const key='hd.enquiry.visit.v1'
const lifetime=30*60*1000
const productPath=/^\/[a-z0-9][a-z0-9_-]{0,100}\.html$/i
const sources=['Google','Bing','DuckDuckGo','Yahoo','ChatGPT','Facebook','Instagram','Referral','Unknown']
function label(value){
 if(typeof value!=='string')return ''
 const s=value.trim().replace(/\s+/g,' ')
 return s.length<=80 && /^[\p{L}\p{N} &+_.'’()-]+$/u.test(s) && !/\d(?:[ .()-]*\d){6}|www\.|\.[a-z]{2,}\b/i.test(s)?s:''
}
function path(value){
 if(typeof value!=='string'||value.length>300)return ''
 if(productPath.test(value)||/^\/(catalogue|terms|faq|about|privacy|quote|contact|wishlist|apply|login)?$/.test(value))return value
 if(value.startsWith('/catalogue?category=')){
  const category=label(new URLSearchParams(value.slice(11)).get('category'))
  if(category)return '/catalogue?category='+encodeURIComponent(category)
 }
 return ''
}
function visit(){
 const v=JSON.parse(sessionStorage.getItem(key)||'null')
 const age=Date.now()-v?.at
 if(v && age>=0 && age<lifetime)return v
 sessionStorage.removeItem(key)
 return null
}
function store(v){sessionStorage.setItem(key,JSON.stringify({...v,at:Date.now()}))}
export function clearVisit(){try{sessionStorage.removeItem(key)}catch{}}
export function trackEntry(route,category,search){
 try{
  const params=new URLSearchParams(location.search)
  const ref=document.referrer?new URL(document.referrer):null
  const external=ref && ref.origin!==location.origin
  const host=external?ref.hostname:''
  const engine=[
   ['Google',/^(www\.)?google\.(com|com\.au|co\.uk|co\.nz|ca|de|fr|au)$/],
   ['Bing',/^(www\.)?bing\.com$/],['DuckDuckGo',/(^|\.)duckduckgo\.com$/],
   ['Yahoo',/(^|\.)search\.yahoo\.com$/],['ChatGPT',/(^|\.)chatgpt\.com$/],
   ['Facebook',/(^|\.)facebook\.com$/],['Instagram',/(^|\.)instagram\.com$/]
  ].find(([,re])=>re.test(host))?.[0]
  const entry=path('/'+route+(category?'?category='+encodeURIComponent(category):''))
  const previous=visit()
  const campaign=label(params.get('utm_campaign'))
  const sourceTag=label(params.get('utm_source'))
  const medium=label(params.get('utm_medium'))
  const term=label(params.get('utm_term'))
  const paid=params.has('gclid')?'Google Ads':params.has('msclkid')?'Microsoft Ads':''
  const tagged=campaign||sourceTag||medium||term||paid
  const reload=window.performance?.getEntriesByType?.('navigation')?.[0]?.type==='reload'
  const fresh=!previous||(!reload&&(external||(!ref&&tagged)))
  const v=fresh?{
   entry,source:engine||(external?'Referral':'Unknown'),campaign,sourceTag,medium,term,paid,
   refQuery:['Google','Bing','DuckDuckGo','Yahoo'].includes(engine)?label(ref.searchParams.get(engine==='Yahoo'?'p':'q')):'',
   views:[],added:[]
  }:previous
  if(productPath.test(entry)){
   if(!v.first)v.first=entry
   v.views=[...v.views.filter(x=>x!==entry),entry].slice(-10)
  }
  if(search)v.siteQuery=label(search)
  store(v)
 }catch{}
}
export function trackSearch(q){
 try{const v=visit();if(v&&q.trim())store({...v,siteQuery:label(q)})}catch{}
}
export function trackQuoteChange(cart,next,product){
 try{
  const v=visit()
  if(!v)return
  v.added=v.added.filter(s=>Object.hasOwn(next,s))
  if(product)for(const s of Object.keys(next)){
   if(next[s]>(cart[s]||0)&&!v.added.includes(s))v.added.push(s)
  }
  store(v)
 }catch{}
}
export function enquiryVisit(consent,reported){
 if(!consent)return undefined
 let v
 try{v=visit()}catch{}
 const safe=cleanVisit({...v,consent:true,reported})
 return {...safe,added:Array.isArray(v?.added)?v.added.filter(s=>typeof s==='string'&&/^[a-z0-9-]{1,160}$/i.test(s)).slice(0,500):[]}
}
// The browser is untrusted. Rebuild product URLs from the validated quote lines.
export function cleanVisit(v,lines=[]){
 if(v?.consent!==true)return undefined
 const views=Array.isArray(v.views)?v.views.slice(-10).map(path).filter(p=>productPath.test(p)):[]
 const added=new Set(Array.isArray(v.added)?v.added.slice(0,500):[])
 const source=sources.includes(v.source)?v.source:'Unknown'
 return {
  consent:true,version:1,source,entry:path(v.entry),views,
  first:productPath.test(path(v.first))?v.first:'',
  campaign:label(v.campaign),sourceTag:label(v.sourceTag),medium:label(v.medium),
  paid:['Google Ads','Microsoft Ads'].includes(v.paid)?v.paid:'',
  term:label(v.term),refQuery:['Google','Bing','Yahoo','DuckDuckGo'].includes(source)?label(v.refQuery):'',
  siteQuery:label(v.siteQuery),reported:label(v.reported),
  products:lines.map(p=>({sku:p.sku,page:path('/'+p.parent+'.html'),added:added.has(p.sku)}))
 }
}
