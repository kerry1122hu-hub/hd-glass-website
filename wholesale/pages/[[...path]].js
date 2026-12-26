import {trackEntry,trackQuoteChange,enquiryVisit,clearVisit} from '../lib/visit.mjs'
import {responsive} from '../lib/responsive'
import {collections} from '../lib/collections'
import {Home,ShopHeader,ShopFooter,Catalogue,Icon,Dialog} from '../lib/Shop'
import {buyingGuides,metadata,alt,discovery} from '../lib/seo'
import dimensions from '../lib/dimensions.json'
import {getContent} from '../lib/operations.mjs'
import Factory from '../lib/Factory'
import SizePage from '../lib/SizePage'
import {quoteItems} from '../lib/variants'
import Head from 'next/head'
import {useEffect,useState} from 'react'
import {catalogue,reader,session,store,siteOrigin,officialOrigin} from '../lib/operations.mjs'
const brand='High Doh Group Pty Ltd'
const pages={'':'Home',catalogue:'Catalogue',wishlist:'Wishlist',quote:'Quote list',apply:'Wholesale application',login:'Trade login',about:'About us',terms:'Wholesale terms',faq:'FAQ',contact:'Contact us',privacy:'Privacy policy'}
export async function getServerSideProps({req,res,query,params}){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 const route=(params.path||[]).join('/')
 const origin=siteOrigin(req)
 const preview=origin!==officialOrigin
 const noindex=query.draft!==undefined||preview||['login','quote','wishlist'].includes(route)||!!query.q
 if(noindex)res.setHeader('X-Robots-Tag','noindex, nofollow')
 const s=store()
 const buyer=await session(s,req)
 const email=buyer?.email||await reader(s,req)
 const approved=!!buyer
 const draft=typeof query.draft==='string'&&query.draft&&await session(s,req,true)?query.draft:''
 const productPreview=draft==='product'&&route.endsWith('.html')
 const items=await catalogue(s,approved?'buyer':email||productPreview?'reader':'guest',productPreview?route:'')
 if(['robots.txt','sitemap.xml'].includes(route))return discovery(route,res,origin,items,preview)
 if(route.startsWith('range-')){
  const cat=items.find(p=>'range-'+p.category.toLowerCase().replace(/[^a-z0-9]+/g,'-')===route.replace(/\.html$/,''))?.category
  if(cat)return {redirect:{destination:'/catalogue?category='+encodeURIComponent(cat),permanent:false}}
 }
 const category=route==='catalogue'&&collections(items).includes(query.category)?query.category:''
 if(!Object.hasOwn(pages,route)&&!items.some(p=>p.sku+'.html'===route))return {notFound:true}
 const {global,blocks,covers}=await getContent(s,route||'home',draft)
 return {props:{global,blocks,covers,draft,search:route==='catalogue'&&typeof query.q==='string'?query.q.slice(0,100):'',route,email,approved,items,origin,category,address:'',preview,noindex,automatic:!!(process.env.MAIL_FROM&&process.env.SALES_TO&&(process.env.RESEND_API_KEY||process.env.SMTP_HOST&&process.env.SMTP_USER&&process.env.SMTP_PASS))}}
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
 const enquiry=contact||kind==='quote'
 const [share,setShare]=useState(false),[reported,setReported]=useState('')
 async function submit(e){
 e.preventDefault()
 const body=Object.fromEntries(new FormData(e.currentTarget))
 setBusy(true)
 try{
 const result=await post({...body,visit:enquiry?enquiryVisit(share,reported):undefined,kind:code?'verify':auth&&usePassword?'password':kind,items})
 if(result.ok){location.replace('/catalogue');return}
 setMessage(result.message)
 if(auth)setCode(true)
 else{if(enquiry)clearVisit();setDone(true);clear?.()}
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
 {enquiry&&<div className="wide enquirySource">
 <label><input type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)}/>Share how I found you, including my entry page, product visits, quote activity and available search or campaign terms, to help improve the range (optional).</label>
 {share&&<label>What did you search for? (optional)<input type="text" maxLength={80} autoComplete="off" value={reported} onChange={e=>setReported(e.target.value)} placeholder="e.g. wholesale glass vases Australia"/></label>}
 </div>}
 <aside className="wide">We use your details to handle this request. <a href="/privacy">Privacy policy</a></aside>
 <button type="submit" disabled={busy||kind==='quote'&&!items.length}>{busy?'Please wait…':auth?code||usePassword?'Log in':(automatic?'Email a login code':'Continue'):contact?'Send message':kind==='quote'?'Submit quote request':'Apply for trade access'}</button>
 <div role="status" className="wide">{message}</div></form>
}
function Article({rows}){return rows.map(([h,t])=><article key={h}><h3>{h}</h3><p>{t}</p></article>)}
function Picture({p,priority=false}){
 return p.image?<img src={'/images/'+p.image} {...responsive(p.image,'(max-width: 760px) 50vw, 32vw')} alt={alt[p.sku]||p.name} {...dimensions[p.image]} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"}/>:<div className={'art '+p.sku} aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.4">{p.sku==='crystal-gifts'?<path d="M8 37L27 15H73L92 37L50 86Z M8 37H92M27 15L36 37L50 86L64 37L73 15M36 37L50 15L64 37"/>:p.sku==='gifts'?<path d="M18 42H82V84H18ZM13 30H87V42H13ZM44 30V84M56 30V84M50 30C5 30 28 -10 50 30C95 30 72 -10 50 30"/>:p.sku==='handicrafts'?Array.from({length:10},(_,i)=><ellipse key={i} cx="50" cy="30" rx="10" ry="21" transform={'rotate('+i*36+' 50 50)'}/>):<path d="M10 48L50 12L90 48M21 38V85H79V38M38 85V60A12 12 0 0 1 62 60V85"/>}</svg></div>
}
export default function Site({global,blocks,covers,draft,search,route,items,email,approved,origin,category,address,preview,noindex,automatic}){
 const choices=quoteItems(items)
 const [saved,setSaved]=useState([]),[recent,remember]=useState([]),[quick,view]=useState(null),[zoom,enlarge]=useState(null)
 const wishlistKey='hd.wishlist.v1',recentKey='hd.recent.v1'
 const logout=async()=>{await post({kind:'logout'});clearVisit();location.replace('/')}
 function toggle(p){
  const next=saved.includes(p.sku)?saved.filter(s=>s!==p.sku):[p.sku,...saved]
  setSaved(next)
  try{localStorage.setItem(wishlistKey,JSON.stringify(next))}catch{setNotice('Allow browser storage to save your wishlist.')}
 }
 function heart(p){
  const active=saved.includes(p.sku)
  return <button className="ic heart" aria-label={(active?'Remove from wishlist: ':'Save to wishlist: ')+p.name} aria-pressed={active} onClick={()=>toggle(p)}><Icon name="heart" fill={active}/></button>
 }
 const resolve=ids=>ids.map(id=>items.find(p=>p.sku===id)).filter(Boolean)
 const [cart,setCart]=useState({}),[notice,setNotice]=useState(''),[ready,setReady]=useState(false)
 useEffect(()=>{
 try{
  if(!draft)trackEntry(route,category,search)
  const ids=k=>resolve(JSON.parse(localStorage.getItem(k)||'[]')).map(p=>p.sku)
  setSaved(ids(wishlistKey))
  const previous=ids(recentKey).filter(id=>id!==product?.sku).slice(0,4)
  remember(previous)
  if(product)localStorage.setItem(recentKey,JSON.stringify([product.sku,...previous]))
 }catch{}
 try{const stored=JSON.parse(localStorage.getItem(key)||'{}');setCart(Object.fromEntries(choices.filter(p=>Number.isInteger(stored[p.sku])&&stored[p.sku]>0).map(p=>[p.sku,stored[p.sku]])))}catch{}
 setReady(true)
 const refresh=e=>{if(e.persisted)location.reload()}
 window.addEventListener('pageshow',refresh);return()=>window.removeEventListener('pageshow',refresh)
 },[])
 const product=items.find(p=>p.sku+'.html'===route)
 const home=route==='',title=product?.name||pages[route]
 const selected=choices.filter(p=>cart[p.sku]!=null)
 const cats=collections(items)
 function save(next,fromProduct=false){if(!draft)trackQuoteChange(cart,next,fromProduct);setCart(next);try{localStorage.setItem(key,JSON.stringify(next))}catch{setNotice('Allow browser storage to keep your quote list across pages.')}}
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
 const siblings=product?items.filter(p=>p.category===product.category):[]
 const position=siblings.findIndex(p=>p.sku===product?.sku)
 const related=position<0?[]:siblings.slice(position+1).concat(siblings.slice(0,position)).slice(0,4)
 function grid(list){return <div className="grid">{list.map(p=><div key={p.sku} className="tile">
  <a className="card" href={'/'+p.sku+'.html'}><Picture p={p} priority={!home&&p===list[0]}/><h3>{p.name}</h3></a>
  {heart(p)}
  <small>{p.category} · {p.count>1?p.count+' options':p.type==='range'?'Collection':'In stock'}</small>
  {price(p)}
  <button type="button" className="previewLink" onClick={()=>view(p)}><Icon name="plus"/> Quick view</button>
 </div>)}</div>}
 const guide=category?buyingGuides[category]:null
 const seo=metadata(origin,route,title,product,category,brand)
 return <><Head>
 {noindex&&<meta name="robots" content="noindex,nofollow"/>}
 <title>{seo.title}</title>
 <meta name="description" content={seo.description}/>
 <link rel="canonical" href={seo.url}/>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:seo.json}}/>
 </Head>
 <div className="storefront">
 {draft&&<div className="draftFlag">{draft==='product'?'管理员详情预览 · 完整规格':'草稿预览 · 未发布'}</div>}
 <ShopHeader {...{global,items,cats,email,approved,logout,saved,selected,cart,save}}/>
 <main>
 {home?<Home {...{blocks,covers,items,grid,cats}}/>:product?<><SizePage key={product.sku} preview={draft==='product'} packing={global[4]} {...{product,approved,cart,save,ready,setNotice,enlarge}} heart={heart(product)} registered={!!email||draft==='product'} gate={<Registration/>} fallback={<Picture p={product} priority/>}/>
 {related.length>0&&<section className="recommend"><h2>You may also like</h2>{grid(related)}</section>}
 {recent.length>0&&<section className="recommend"><h2>Recently viewed</h2>{grid(resolve(recent))}</section>}</>:
 route==='about'?<Factory blocks={blocks}/>:<section className={['catalogue','wishlist'].includes(route)?'listing':'inner'}><small>High Doh Group　/　Wholesale</small><h1>{guide?.heading||category||blocks[0]?.title||title}</h1>
 {guide&&<div className="buyingGuide"><p>{guide.intro}</p><div>{guide.picks.filter(([id])=>items.some(p=>p.sku===id&&p.category===category)).map(([id,text])=><a key={id} href={'/'+id+'.html'}>{text}</a>)}</div></div>}
 {route==='catalogue'&&!category&&!search&&<div className="buyingGuide"><p>Compare styles across our collections and add quantities to one quote list. Include your delivery postcode so our Perth team can check freight and carton sizes.</p><div>
 <a href="/catalogue?category=Vases">Wholesale glass vases</a><a href="/catalogue?category=Pantry%20Storage">Glass food storage jars</a><a href="/apply">Apply for a trade account</a>
 {['Handicrafts','Gifts','Coffee & Tea','Home Fragrance','Cups & Drinkware'].filter(c=>cats.includes(c)).map(c=><a key={c} href={'/catalogue?category='+encodeURIComponent(c)}>{c}</a>)}
 <a href="/terms">Trade terms and freight</a></div></div>}
 {route==='terms'&&<div className="buyingGuide"><p>For a freight estimate, include the quantities you need and your Australian delivery postcode. If you need stock for an event, tell us your required delivery date.</p><div><a href="/catalogue">Choose products for a quote</a><a href="/contact">Ask about delivery</a></div></div>}
 {route==='apply'&&<a className="underline" href="/catalogue">Browse the wholesale catalogue ↗</a>}
 {blocks[0]?.image&&<img className="contentBanner" src={'/images/'+blocks[0].image} {...responsive(blocks[0].image,'100vw')} alt={blocks[0].alt}/>}
 {blocks[0]?.body&&<p style={{whiteSpace:'pre-line'}}>{blocks[0].body}</p>}
 {route==='catalogue'&&<Catalogue jewel={blocks[1]} cover={covers.find(x=>x.id===category)} {...{items,category,cats,grid,search,approved}} registered={!!email}/>}
 {route==='wishlist'&&<><p>Saved in this browser. Open a product to choose quantities for your quote.</p>{saved.length?grid(resolve(saved)):<a className="btn" href="/catalogue">Browse products →</a>}</>}
 {route==='quote'&&<><p>Enter quantities in units. For a collection, enter the total and describe your preferred mix below. Freight and GST are confirmed separately.</p>
 {selected.map(p=><article className="row" key={p.sku}><div><a href={'/'+(p.parent||p.sku)+'.html'}>{p.name}</a><br/>{price(p)}</div><label>Units<input type="number" min="1" max="99999" value={cart[p.sku]} onChange={e=>save({...cart,[p.sku]:e.target.value===''?'':Number(e.target.value)})}/></label><button className="plain" onClick={()=>{const next={...cart};delete next[p.sku];save(next)}}>Remove</button></article>)}
 {!selected.length&&ready&&<p><a href="/catalogue">Browse the catalogue</a></p>}
 {!email?<Registration/>:<Request kind="quote" email={email} items={selected.map(p=>({sku:p.sku,qty:cart[p.sku]}))} clear={()=>save({})}/>}</>}
 {route==='apply'&&<>{!email?<Registration/>:<Request kind="application" email={email}/>}</>}
 {route==='login'&&<><p>{automatic?'Approved buyers can sign in with a single-use email code.':'Approved buyers can request a single-use access code from our Perth team. Choose access code below for your first sign-in.'} <a href="/apply">Apply for an account</a></p><Request automatic={automatic} kind="login"/></>}
 {route==='contact'&&<><Request kind="contact" email={email}/></>}
 {['terms','faq','privacy'].includes(route)&&<Article rows={blocks.slice(1).map(x=>[x.title,x.body])}/>}
 {route==='privacy'&&<Article rows={[[ 'Optional enquiry information', 'This tab temporarily remembers the entry page, referral service, campaign labels, available search terms, product pages and items added to your quote. The visit expires after 30 minutes of inactivity. We clear it on sign-out or a successful enquiry. Only if you tick the optional box do we attach these details and any search phrase you supply to your enquiry in our admin system. We use this information to understand which pages lead to enquiries. You can request a quote or contact us without sharing it. Please leave personal details out of search phrases.' ]]}/>}
 {route==='privacy'&&<a href="/contact">Contact our privacy team</a>}
 </section>}
 </main>
 {notice&&<div className="toast" role="status">{notice} <a href="/quote">View quote →</a> <button onClick={()=>setNotice('')} aria-label="Dismiss">×</button></div>}
 <ShopFooter {...{global,email,logout}}/>
 {quick&&<Dialog title={quick.name} close={()=>view(null)} styleName="peek">
 <div className="quickArt"><Picture p={quick} priority/></div>
 <div><small>{quick.category}</small><h2>{quick.name}</h2><p>{quick.description}</p>
 <small>SKU · {quick.sku}</small>
 <div className="quickSpecs">{quick.options.slice(0,4).map(o=><span key={o.sku}>{[o.spec,o.model,o.colour].filter(Boolean).join(' · ')||'Standard'}</span>)}{quick.count>Math.min(quick.options.length,4)&&<span>+ {quick.count-Math.min(quick.options.length,4)} more</span>}</div>
 {price(quick)}
 <div className="quickActions"><a className="btn" href={'/'+quick.sku+'.html'}>View details <Icon name="next"/></a>{heart(quick)}</div></div></Dialog>}
 {zoom&&<Dialog title={zoom.text} close={()=>enlarge(null)} styleName="zoom"><img src={'/images/'+zoom.src} alt={zoom.text}/></Dialog>}
 </div></>
}
