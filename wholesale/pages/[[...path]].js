import {metadata,alt,discovery} from '../lib/seo'
import dimensions from '../lib/dimensions.json'
import Factory from '../lib/Factory'
import SizePage from '../lib/SizePage'
import {quoteItems} from '../lib/variants'
import Head from 'next/head'
import {useEffect,useState} from 'react'
import {catalogue,reader,session,store,siteOrigin,officialOrigin} from '../lib/operations.mjs'
const brand='High Doh Group Pty Ltd'
const pages={'':'Home',catalogue:'Catalogue',quote:'Quote list',apply:'Wholesale application',login:'Trade login',about:'About us',terms:'Wholesale terms',faq:'FAQ',contact:'Contact us',privacy:'Privacy policy'}
export async function getServerSideProps({req,res,query,params}){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 const route=(params.path||[]).join('/')
 const origin=siteOrigin(req)
 const preview=origin!==officialOrigin
 const noindex=preview||['login','quote'].includes(route)
 if(noindex)res.setHeader('X-Robots-Tag','noindex, nofollow')
 const s=store()
 const buyer=await session(s,req)
 const email=buyer?.email||await reader(s,req)
 const approved=!!buyer
 const items=await catalogue(s,approved?'buyer':email?'reader':'guest')
 if(['robots.txt','sitemap.xml'].includes(route))return discovery(route,res,origin,items,preview)
 if(route.startsWith('range-')){
  const cat=items.find(p=>'range-'+p.category.toLowerCase().replace(/[^a-z0-9]+/g,'-')===route.replace(/\.html$/,''))?.category
  if(cat)return {redirect:{destination:'/catalogue?category='+encodeURIComponent(cat),permanent:false}}
 }
 const category=route==='catalogue'&&items.some(p=>p.category===query.category)?query.category:''
 if(!Object.hasOwn(pages,route)&&!items.some(p=>p.sku+'.html'===route))return {notFound:true}
 return {props:{route,email,approved,items,origin,category,address:'',preview,noindex,automatic:!!(process.env.MAIL_FROM&&process.env.SALES_TO&&(process.env.RESEND_API_KEY||process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS))}}
}
const key='highdoh.quote.v1'
async function post(body){
 const r=await fetch('/api/trade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await r.json().catch(()=>({message:'Please try again.'}))
 if(!r.ok)throw Error(data.message||'Please try again.')
 return data
}
function Registration(){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 async function register(e){
  e.preventDefault()
  const form=new FormData(e.currentTarget)
  setBusy(true);setError('')
  try{
   await post({kind:'register',email:form.get('email'),companySite:form.get('companySite'),accept:form.get('accept')==='on'})
   location.reload()
  }catch(error){setError(error.message);setBusy(false)}
 }
 return <form className="registerBox" onSubmit={register}>
  <h3>See the full range</h3>
  <p>Register your email to see all sizes, models, colours and available reference prices, or to send a trade enquiry.</p>
  <label>Work email<input type="email" name="email" autoComplete="email" required maxLength="254" placeholder="you@business.com.au"/></label>
  <input type="text" hidden tabIndex="-1" name="companySite" autoComplete="off"/>
  <label className="accept"><input type="checkbox" required name="accept"/><span>Register my email for catalogue access on this device. <a href="/privacy">Privacy policy</a></span></label>
  <button disabled={busy}>{busy?'Registering…':'Register & continue →'}</button>
  {error&&<p role="alert">{error}</p>}
  <p>Already approved? <a href="/login">Trade login</a></p>
 </form>
}
function Request({automatic,kind,email,items,clear}){
 const [code,setCode]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false)
 const [usePassword,toggle]=useState(true)
 const auth=kind==='login',contact=kind==='contact'
 async function submit(e){
 e.preventDefault()
 const body=Object.fromEntries(new FormData(e.currentTarget))
 setBusy(true)
 try{
 const result=await post({...body,kind:code?'verify':auth&&usePassword?'password':kind,items})
 if(result.ok){location.replace('/catalogue');return}
 setMessage(result.message)
 if(auth)setCode(true)
 else{setDone(true);clear?.()}
 }catch(err){setMessage(err.message)}finally{setBusy(false)}
 }
 if(done)return <article role="status">{message} <a href="/catalogue">Back to catalogue</a></article>
 return <form onSubmit={submit}>
 {!auth&&<><label>Your name<input required name="name" autoComplete="name" maxLength="100"/></label><label>Business name<input required name="business" maxLength="150"/></label></>}
 <label className="wide">Work email<input name="email" required type="email" defaultValue={email||''} readOnly={code||!!email&&!contact}/></label>
 {auth&&!code&&<><button type="button" className="plain wide" onClick={()=>{toggle(!usePassword);setMessage('')}}>{usePassword?'First sign-in or forgot password? Use an access code':'Use my password'}</button>
 {usePassword&&<label className="wide">Password<input type="password" required name="password" autoComplete="current-password" maxLength="128"/></label>}</>}
 {code&&<label className="wide">Access code<input required name="code" autoComplete="one-time-code"/></label>}
 {code&&<label className="wide">Set a password for future visits (optional, 12–128 characters)<input type="password" minLength="12" maxLength="128" name="newPassword" autoComplete="new-password"/></label>}
 {!auth&&!contact&&<><label>Australian postcode<input required name="postcode" inputMode="numeric" pattern="[0-9]{4}"/></label><label>ABN (if available)<input name="abn" inputMode="numeric" pattern="[0-9]{11}"/></label></>}
 {!auth&&<label className="wide">{contact?'Message':kind==='quote'?'Styles, delivery date and special requests':'Store, agency or distribution territory'}<textarea required={contact} name="notes" rows="4" maxLength="2000"/></label>}
 <aside className="wide">We use your details to handle this request. <a href="/privacy">Privacy policy</a></aside>
 <button type="submit" disabled={busy||kind==='quote'&&!items.length}>{busy?'Please wait…':auth?code||usePassword?'Log in':(automatic?'Email a login code':'Continue'):contact?'Send message':kind==='quote'?'Submit quote request':'Apply for trade access'}</button>
 <div role="status" className="wide">{message}</div></form>
}
const terms=[
 ['Eligibility and pricing','Wholesale access is for verified businesses. Approved accounts see unit prices in Australian dollars, ex GST. We confirm applicable GST, packing and freight in your written quote.'],
 ['Quantities and stock','Minimums and carton quantities depend on the item. Stock can change. A quote request does not reserve goods or create an order.'],
 ['Orders and freight','Check the product codes, units per carton, delivery address and timing in your written offer. Payment arrangements and dispatch dates are agreed separately. There is no online checkout.'],
 ['Fragile goods and returns','Inspect deliveries when safe. Keep the packaging and photograph the outer carton and affected pieces. Contact us with your order reference so we can assess the issue. Nothing here limits rights that cannot be excluded under Australian law.']]
const faq=[
 ['Do I need an account to browse?','You can preview products without signing in. Register your email to see the full selection, reference prices and request a quote. Wholesale prices require separate trade approval.'],
 ['Do you work with agents?','Yes. Include your territory, sales channels and the ranges you represent in your application.'],
 ['Can I mix styles?','List the styles and quantities you want. We will confirm available combinations and carton minimums.'],
 ['How do I request samples or custom work?','Include a sample request, target date and preferred finish in your notes. We confirm feasibility and costs before you commit.'],
 ['What if a glass or crystal item arrives broken?',terms[3][1]]]
function Article({rows}){return rows.map(([h,t])=><article key={h}><h3>{h}</h3><p>{t}</p></article>)}
function Picture({p,priority=false}){
 return p.image?<img src={'/images/'+p.image} alt={alt[p.sku]||p.name} {...dimensions[p.image]} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"}/>:<div className={'art '+p.sku} aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.4">{p.sku==='crystal-gifts'?<path d="M8 37L27 15H73L92 37L50 86Z M8 37H92M27 15L36 37L50 86L64 37L73 15M36 37L50 15L64 37"/>:p.sku==='gifts'?<path d="M18 42H82V84H18ZM13 30H87V42H13ZM44 30V84M56 30V84M50 30C5 30 28 -10 50 30C95 30 72 -10 50 30"/>:p.sku==='handicrafts'?Array.from({length:10},(_,i)=><ellipse key={i} cx="50" cy="30" rx="10" ry="21" transform={'rotate('+i*36+' 50 50)'}/>):<path d="M10 48L50 12L90 48M21 38V85H79V38M38 85V60A12 12 0 0 1 62 60V85"/>}</svg></div>
}
export default function Site({route,items,email,approved,origin,category,address,preview,noindex,automatic}){
 const choices=quoteItems(items)
 const [cart,setCart]=useState({}),[notice,setNotice]=useState(''),[ready,setReady]=useState(false)
 useEffect(()=>{
 try{const stored=JSON.parse(localStorage.getItem(key)||'{}');setCart(Object.fromEntries(choices.filter(p=>Number.isInteger(stored[p.sku])&&stored[p.sku]>0).map(p=>[p.sku,stored[p.sku]])))}catch{}
 setReady(true)
 const refresh=e=>{if(e.persisted)location.reload()}
 window.addEventListener('pageshow',refresh);return()=>window.removeEventListener('pageshow',refresh)
 },[])
 const product=items.find(p=>p.sku+'.html'===route)
 const home=route==='',title=product?.name||pages[route]
 const selected=choices.filter(p=>cart[p.sku]!=null)
 const cats=[...new Set(items.map(p=>p.category))]
 function save(next){setCart(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{setNotice('Allow browser storage to keep your quote list across pages.')}}
 function price(p){
  if(!email)return null
  const rows=p.options||[p]
  const refs=rows.map(v=>v.reference).filter(Boolean).map(Number)
  const rates=rows.map(v=>v.wholesale||p.price).filter(Boolean).map(Number)
  function display(values){
   const from=values.length<rows.length||new Set(values).size>1
   return (from?'from ':'')+'AUD $'+Math.min(...values).toFixed(2)+' ex GST'
  }
  return <div className="prices">
   {refs.length>0&&<span>Reference price · {display(refs)}</span>}
   {approved?<strong>Wholesale · {rates.length?display(rates):'Price on request'}</strong>:<a href="/login">Login to see wholesale price</a>}
  </div>
 }
 function grid(list){return <div className="grid">{list.map(p=><div key={p.sku} className="tile">
  <a className="card" href={'/'+p.sku+'.html'}><Picture p={p} priority={!home&&p===list[0]}/><h3>{p.name} <span>↗</span></h3></a>
  <small>{p.category} · {p.count>1?p.count+' options':p.type==='range'?'Collection':'Product'}</small>
  {price(p)}
  <a className="btn sizeLink" href={'/'+p.sku+'.html'}>View details ↗</a>
 </div>)}</div>}
 const seo=metadata(origin,route,title,product,category,brand)
 return <><Head>
 {noindex&&<meta name="robots" content="noindex,nofollow"/>}
 <title>{seo.title}</title>
 <meta name="description" content={seo.description}/>
 <link rel="canonical" href={seo.url}/>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:seo.json}}/>
 </Head>
 <div className="bar">{'Perth, Western Australia · Trade only'+(preview?' · Live enquiries':'')}</div>
 <header><a className="logo" href="/">High Doh Group <b>Pty Ltd</b></a><nav><a href="/catalogue">Catalogue</a><a href="/about">About</a><a href="/apply">Trade account</a>{email&&!approved&&<a href="/login">Trade login</a>}{email?<button className="plain" onClick={async()=>{await post({kind:'logout'});location.replace('/')}}>Log out</button>:<a href="/login">Login</a>}</nav><a className="btn" href="/quote">Quote list ({selected.length})</a></header>
 <main>
 {home?<><div className="hero"><img className="heroPhoto" fetchPriority="high" src="/images/product-storage-jars.webp" alt={alt["storage-jars"]} width="1024" height="1024"/><div><small>Australian wholesale · Perth, WA</small><h1>Gifts, crafts &amp;<br/><i>everyday living.</i></h1><p>Stock your gift shop or build a range for your retail partners. Mix crystal gifts, handcrafted pieces and home essentials in one wholesale quote.</p><a className="btn" href="/catalogue">Browse in-stock ranges　↗</a><a className="link" href="/apply">Apply for access</a></div></div>
 <section id="range"><small>For gift shops, agents &amp; distributors</small><h2>Find your range</h2>{grid(['square-pantry-jars','bubble-vases','pumpkin-teapot','cork-diffusers','petal-cup','acacia-coffee-jars'].map(s=>items.find(p=>p.sku===s)).filter(Boolean))}<a className="btn" href="/catalogue">See the full catalogue ↗</a></section>
 <section id="custom"><small>Trade services</small><h2>From Perth to your shop</h2><p>Planning a seasonal display, wedding or corporate gift order? Tell us the quantity, delivery postcode and date. For custom glassware, include your design requirements.</p><a className="btn" href="/contact">Contact our team ↗</a></section>
 <section id="factory" className="split"><img loading="lazy" src="/images/plant-form.webp" {...dimensions["plant-form.webp"]} alt="Glass forming at our factory in China"/><div><small>Behind the range</small><h2>Our own glassworks</h2><p>Five years in Australian retail inform how we select gifts for local shops. Our glassware range draws on our own factory in China.</p><a href="/about#tour">Watch the factory tour ↗</a></div></section></>:product?<SizePage {...{product,approved,cart,save,ready,setNotice}} registered={!!email} gate={<Registration/>} fallback={<Picture p={product} priority/>}/>:
 <section className={route==='catalogue'?'':'inner'}><small>High Doh Group Pty Ltd　/　Australia</small><h1>{category||title}</h1>
 {route==='catalogue'&&<><div className="filters">{['',...cats].map(c=><a key={c} aria-current={category===c?'page':undefined} href={c?'/catalogue?category='+encodeURIComponent(c):'/catalogue'}>{c||'All ranges'}</a>)}</div>{grid(items.filter(p=>!cats.includes(category)||p.category===category))}</>}
 {route==='quote'&&<><p>Enter quantities in units. For a collection, enter the total and describe your preferred mix below. Freight and GST are confirmed separately.</p>
 {selected.map(p=><article className="row" key={p.sku}><div><a href={'/'+(p.parent||p.sku)+'.html'}>{p.name}</a><br/>{price(p)}</div><label>Units<input type="number" min="1" max="99999" value={cart[p.sku]} onChange={e=>save({...cart,[p.sku]:e.target.value===''?'':Number(e.target.value)})}/></label><button className="plain" onClick={()=>{const next={...cart};delete next[p.sku];save(next)}}>Remove</button></article>)}
 {!selected.length&&ready&&<p><a href="/catalogue">Browse the catalogue</a></p>}
 {!email?<Registration/>:<Request kind="quote" email={email} items={selected.map(p=>({sku:p.sku,qty:cart[p.sku]}))} clear={()=>save({})}/>}</>}
 {route==='apply'&&<><p>For gift shops, florists, homeware stores, agents, distributors, wedding suppliers and corporate buyers. We review each business before enabling wholesale prices.</p>{!email?<Registration/>:<Request kind="application" email={email}/>}</>}
 {route==='login'&&<><p>{automatic?'Approved buyers can sign in with a single-use email code.':'Approved buyers can request a single-use access code from our Perth team. Choose access code below for your first sign-in.'} <a href="/apply">Apply for an account</a></p><Request automatic={automatic} kind="login"/></>}
 {route==='contact'&&<><p>Perth, Western Australia · {address||'Use the form below to reach our wholesale team.'}</p><Request kind="contact" email={email}/></>}
 {route==='about'&&<Factory/>}
 {route==='terms'&&<Article rows={terms}/>}
 {route==='faq'&&<Article rows={faq}/>}
 {route==='privacy'&&<><Article rows={[[ 'Information we collect','High Doh Group Pty Ltd collects the contact and business details, postcode, ABN and requests that you submit to assess trade access, prepare quotes and answer questions. Without these details we may be unable to provide those services.'],['Catalogue registration','We save your email and registration date for catalogue access. This does not subscribe you to marketing or verify trade eligibility. Catalogue access lasts 30 days on this device.'],['Storage and providers','Your browser stores quote items and login cookies. We use Netlify to store applications, enquiries and access records. These records may be processed in the United States. Hosting and email providers process data for us. We use temporary hashed identifiers for rate limiting.'],['Access, correction and complaints','Contact our Perth team to request access or correction, or to raise a privacy concern. Include the relevant email and reference. We will verify your identity, review the issue and respond by email.']]}/><a href="/contact">Contact our privacy team</a></>}
 </section>}
 </main>
 {notice&&<div className="toast" role="status">{notice} <a href="/quote">View quote →</a> <button onClick={()=>setNotice('')} aria-label="Dismiss">×</button></div>}
 <footer><div>{brand}<br/>ABN 12 662 512 174 · Perth, WA</div><div>{email&&<button className="plain" onClick={async()=>{await post({kind:'logout'});location.reload()}}>Log out</button>}{['catalogue','login','apply','about','terms','faq','contact','privacy'].map(k=><a key={k} href={'/'+k}>{pages[k]}</a>)}</div></footer></>
}
