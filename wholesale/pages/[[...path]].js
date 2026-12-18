import {metadata,alt,discovery} from '../lib/seo'
import dimensions from '../lib/dimensions.json'
import Factory from '../lib/Factory'
import SizePage from '../lib/SizePage'
import {quoteItems} from '../lib/variants'
import Head from 'next/head'
import {useEffect,useState} from 'react'
import {products,member} from '../lib/store.mjs'
const brand='High Doh Group Pty Ltd'
const pages={'':'Home',catalogue:'Catalogue',quote:'Quote list',apply:'Wholesale application',login:'Trade login',about:'About us',terms:'Wholesale terms',faq:'FAQ',contact:'Contact us',privacy:'Privacy policy'}
export async function getServerSideProps({req,res,query,params}){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 const route=(params.path||[]).join('/')
 const origin=new URL(process.env.SITE_URL||'http://127.0.0.1:3198').origin
 if(['robots.txt','sitemap.xml'].includes(route))return discovery(route,res,origin,products())
 const demo=process.env.DEMO_ONLY==='yes'
 const email=demo?null:member(req),items=products(!!email)
 const category=route==='catalogue'&&items.some(p=>p.category===query.category)?query.category:''
 if(!Object.hasOwn(pages,route)&&!items.some(p=>p.sku+'.html'===route))return {notFound:true}
 return {props:{demo,route,email,items,origin,category,address:process.env.CONTACT_EMAIL||'',preview:process.env.PUBLISH!=='yes'}}
}
const key='highdoh.quote.v1'
const money=p=>p.price?'AUD $'+p.price+' ex GST':'Price on request'
async function post(body){
 const r=await fetch('/api/trade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)throw Error(data.message||'Please try again.')
 return data
}
function Request({demo,kind,email,items,clear}){
 const [code,setCode]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false)
 const auth=kind==='login',contact=kind==='contact'
 async function submit(e){
 e.preventDefault()
 if(demo){
   setMessage('Test complete. No information has been sent or saved to a server.')
   setDone(true)
   return
  }
 const body=Object.fromEntries(new FormData(e.currentTarget))
 setBusy(true)
 try{
 const result=await post({...body,kind:code?'verify':kind,items})
 if(result.ok){location.replace('/catalogue');return}
 setMessage(result.message)
 if(auth)setCode(true)
 else{setDone(true);clear?.()}
 }catch(err){setMessage(err.message)}finally{setBusy(false)}
 }
 if(done)return <article role="status">{message} <a href="/catalogue">Back to catalogue</a></article>
 if(demo&&auth)return <p>Trade sign-in is disabled for this public preview. <a href="/catalogue">Browse products</a></p>
 return <form onSubmit={submit} autoComplete={demo?'off':undefined}>
 {demo&&<div className="wide"><strong>Preview only. Use sample details.</strong> Nothing will be sent. Your quote list stays on this device.</div>}
 {!auth&&<><label>Your name<input required name="name" autoComplete="name" maxLength="100"/></label><label>Business name<input required name="business" maxLength="150"/></label></>}
 <label className="wide">Work email<input name="email" required type="email" defaultValue={email||''} readOnly={code}/></label>
 {code&&<label className="wide">Email code<input required name="code" autoComplete="one-time-code"/></label>}
 {!auth&&!contact&&<><label>Australian postcode<input required name="postcode" inputMode="numeric" pattern="[0-9]{4}"/></label><label>ABN (if available)<input name="abn" inputMode="numeric" pattern="[0-9]{11}"/></label></>}
 {!auth&&<label className="wide">{contact?'Message':kind==='quote'?'Styles, delivery date and special requests':'Store, agency or distribution territory'}<textarea required={contact} name="notes" rows="4" maxLength="2000"/></label>}
 <aside className="wide">We use your details to handle this request. <a href="/privacy">Privacy policy</a></aside>
 <button type={demo?"button":"submit"} onClick={demo?e=>{if(e.currentTarget.form.reportValidity())submit(e)}:undefined} disabled={busy||kind==='quote'&&!items.length}>{busy?'Please wait…':demo?'Test this form':auth?code?'Log in':'Email a login code':contact?'Send message':kind==='quote'?'Submit quote request':'Apply for trade access'}</button>
 <div role="status" className="wide">{message}</div></form>
}
const terms=[
 ['Eligibility and pricing','Wholesale access is for verified businesses. Approved accounts see unit prices in Australian dollars, ex GST. We confirm applicable GST, packing and freight in your written quote.'],
 ['Quantities and stock','Minimums and carton quantities depend on the item. Stock can change. A quote request does not reserve goods or create an order.'],
 ['Orders and freight','Check the product codes, units per carton, delivery address and timing in your written offer. Payment arrangements and dispatch dates are agreed separately. There is no online checkout.'],
 ['Fragile goods and returns','Inspect deliveries when safe. Keep the packaging and photograph the outer carton and affected pieces. Contact us with your order reference so we can assess the issue. Nothing here limits rights that cannot be excluded under Australian law.']]
const faq=[
 ['Can I request a quote without an account?','Yes. Add products across categories, set quantities and submit your list. Apply for a trade account to see available wholesale prices.'],
 ['Do you work with agents?','Yes. Include your territory, sales channels and the ranges you represent in your application.'],
 ['Can I mix styles?','List the styles and quantities you want. We will confirm available combinations and carton minimums.'],
 ['How do I request samples or custom work?','Include a sample request, target date and preferred finish in your notes. We confirm feasibility and costs before you commit.'],
 ['What if a glass or crystal item arrives broken?',terms[3][1]]]
function Article({rows}){return rows.map(([h,t])=><article key={h}><h3>{h}</h3><p>{t}</p></article>)}
function Picture({p,priority=false}){
 return p.image?<img src={'/images/'+p.image} alt={alt[p.sku]||p.name} {...dimensions[p.image]} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"}/>:<div className={'art '+p.sku} aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.4">{p.sku==='crystal-gifts'?<path d="M8 37L27 15H73L92 37L50 86Z M8 37H92M27 15L36 37L50 86L64 37L73 15M36 37L50 15L64 37"/>:p.sku==='gifts'?<path d="M18 42H82V84H18ZM13 30H87V42H13ZM44 30V84M56 30V84M50 30C5 30 28 -10 50 30C95 30 72 -10 50 30"/>:p.sku==='handicrafts'?Array.from({length:10},(_,i)=><ellipse key={i} cx="50" cy="30" rx="10" ry="21" transform={'rotate('+i*36+' 50 50)'}/>):<path d="M10 48L50 12L90 48M21 38V85H79V38M38 85V60A12 12 0 0 1 62 60V85"/>}</svg></div>
}
export default function Site({demo,route,items,email,origin,category,address,preview}){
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
 function add(p,qty=1){save({...cart,[p.sku]:Math.min(99999,(cart[p.sku]||0)+qty)});setNotice(p.name+' added.')}
 function price(p){return email?<strong>{money(p)}</strong>:<a href="/login">Login to see wholesale price</a>}
 function grid(list){return <div className="grid">{list.map(p=><div key={p.sku} className="tile"><a className="card" href={'/'+p.sku+'.html'}><Picture p={p} priority={!home&&p===list[0]}/><h3>{p.name} <span>↗</span></h3></a><small>{p.sizes?p.category:'In stock'} · {p.type==='range'?'Collection':'Product'}</small><div>{price(p)}</div>{p.sizes?<a className="btn sizeLink" href={'/'+p.sku+'.html'}>{p.sizes.includes('|')?'Choose options':'View details'} ↗</a>:<button disabled={!ready} onClick={()=>add(p)}>+ Add to quote</button>}</div>)}</div>}
 const seo=metadata(origin,route,title,product,category,brand)
 return <><Head>
 {demo&&<meta name="robots" content="noindex,nofollow"/>}
 <title>{seo.title}</title>
 <meta name="description" content={seo.description}/>
 {!demo&&<link rel="canonical" href={seo.url}/>}
 {!demo&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:seo.json}}/>}
 </Head>
 <div className="bar">{demo?'Test site · No live orders or emails':'Perth, Western Australia · Trade only'+(preview?' · Preview':'')}</div>
 <header><a className="logo" href="/">High Doh Group <b>Pty Ltd</b></a><nav><a href="/catalogue">Catalogue</a><a href="/about">About</a><a href="/apply">Trade account</a>{email?<button className="plain" onClick={async()=>{await post({kind:'logout'});location.replace('/')}}>Log out</button>:<a href="/login">Login</a>}</nav><a className="btn" href="/quote">Quote list ({selected.length})</a></header>
 <main>
 {home?<><div className="hero"><img className="heroPhoto" fetchPriority="high" src="/images/product-storage-jars.webp" alt={alt["storage-jars"]} width="1024" height="1024"/><div><small>Australian wholesale · Perth, WA</small><h1>Gifts, crafts &amp;<br/><i>everyday living.</i></h1><p>Stock your gift shop or build a range for your retail partners. Mix crystal gifts, handcrafted pieces and home essentials in one wholesale quote.</p><a className="btn" href="/catalogue">Browse in-stock ranges　↗</a><a className="link" href="/apply">Apply for access</a></div></div>
 <section id="range"><small>For gift shops, agents &amp; distributors</small><h2>Find your range</h2>{grid(['square-pantry-jars','bubble-vases','pumpkin-teapot','cork-diffusers','petal-cup','acacia-coffee-jars'].map(s=>items.find(p=>p.sku===s)).filter(Boolean))}<a className="btn" href="/catalogue">See the full catalogue ↗</a></section>
 <section id="custom"><small>Trade services</small><h2>From Perth to your shop</h2><p>Planning a seasonal display, wedding or corporate gift order? Tell us the quantity, delivery postcode and date. For custom glassware, include your design requirements.</p><a className="btn" href="/contact">Contact our team ↗</a></section>
 <section id="factory" className="split"><img loading="lazy" src="/images/plant-form.webp" {...dimensions["plant-form.webp"]} alt="Glass forming at our factory in China"/><div><small>Behind the range</small><h2>Our own glassworks</h2><p>Five years in Australian retail inform how we select gifts for local shops. Our glassware range draws on our own factory in China.</p><a href="/about#tour">Watch the factory tour ↗</a></div></section></>:product?.sizes?<SizePage {...{demo,product,price,cart,save,ready,setNotice}}/>:product?<section className="split product"><Picture p={product} priority/><div><a href="/catalogue">← Catalogue</a><h1>{title}</h1><small>In stock · {product.type==='range'?'Collection':product.category}</small><p>{product.description}</p>{price(product)}<h3>For a tailored quote</h3><ul>{product.specs.split('|').map(s=><li key={s}>{s}</li>)}</ul><p>{product.tip}</p><form onSubmit={e=>{e.preventDefault();add(product,Number(e.target.qty.value))}}><label>Quantity<input type="number" name="qty" min="1" max="99999" required defaultValue="1"/></label><button disabled={!ready}>Add to quote</button></form></div></section>:
 <section className={route==='catalogue'?'':'inner'}><small>High Doh Group Pty Ltd　/　Australia</small><h1>{category||title}</h1>
 {route==='catalogue'&&<><div className="filters">{['',...cats].map(c=><a key={c} aria-current={category===c?'page':undefined} href={c?demo?'/range-'+c.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html':'/catalogue?category='+encodeURIComponent(c):'/catalogue'}>{c||'All ranges'}</a>)}</div>{grid(items.filter(p=>!cats.includes(category)||p.category===category))}</>}
 {route==='quote'&&<><p>Enter quantities in units. For a collection, enter the total and describe your preferred mix below. Freight and GST are confirmed separately.</p>
 {selected.map(p=><article className="row" key={p.sku}><div><a href={'/'+(p.parent||p.sku)+'.html'}>{p.name}</a><br/>{price(p)}</div><label>Units<input type="number" min="1" max="99999" value={cart[p.sku]} onChange={e=>save({...cart,[p.sku]:e.target.value===''?'':Number(e.target.value)})}/></label><button className="plain" onClick={()=>{const next={...cart};delete next[p.sku];save(next)}}>Remove</button></article>)}
 {!selected.length&&ready&&<p><a href="/catalogue">Browse the catalogue</a></p>}
 <Request demo={demo} kind="quote" email={email} items={selected.map(p=>({sku:p.sku,qty:cart[p.sku]}))} clear={()=>save({})}/></>}
 {route==='apply'&&<><p>For gift shops, florists, homeware stores, agents, distributors, wedding suppliers and corporate buyers. We review each business before enabling wholesale prices.</p><Request demo={demo} kind="application" email={email}/></>}
 {route==='login'&&<><p>Approved buyers can sign in with a single-use email code. <a href="/apply">Apply for an account</a></p><Request demo={demo} kind="login"/></>}
 {route==='contact'&&<><p>Perth, Western Australia · {address||'Use the form below to reach our wholesale team.'}</p><Request demo={demo} kind="contact" email={email}/></>}
 {route==='about'&&<Factory/>}
 {route==='terms'&&<Article rows={terms}/>}
 {route==='faq'&&<Article rows={faq}/>}
 {route==='privacy'&&<><Article rows={[[ 'Information we collect','High Doh Group Pty Ltd collects the contact and business details, postcode, ABN and requests that you submit to assess trade access, prepare quotes and answer questions. Without these details we may be unable to provide those services.'],['Storage and providers','Your browser stores quote items and a login cookie. We store applications, enquiries and access records on our server. Hosting and email providers process data for us. We use temporary hashed identifiers for rate limiting.'],['Access, correction and complaints','Contact our Perth team to request access or correction, or to raise a privacy concern. Include the relevant email and reference. We will verify your identity, review the issue and respond by email.']]}/><a href="/contact">Contact our privacy team</a></>}
 </section>}
 </main>
 {notice&&<div className="toast" role="status">{notice} <a href="/quote">View quote →</a> <button onClick={()=>setNotice('')} aria-label="Dismiss">×</button></div>}
 <footer><div>{brand}<br/>ABN 12 662 512 174 · Perth, WA</div><div>{['catalogue','about','terms','faq','contact','privacy'].map(k=><a key={k} href={'/'+k}>{pages[k]}</a>)}</div></footer></>
}
