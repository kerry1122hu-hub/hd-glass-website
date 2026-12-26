import {trackSearch} from './visit.mjs'
import {responsive} from './responsive'
import {useState,useEffect,useRef} from 'react'
import dimensions from './dimensions.json'

const paths={
 pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8Z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0a7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
 heart:'M12 21S2 14.3 2 8.1C2 2.7 8.4 1.1 12 6c3.6-4.9 10-3.3 10 2.1C22 14.3 12 21 12 21Z',
 bag:'M4.5 7h15L21 21H3L4.5 7ZM8 9V6a4 4 0 0 1 8 0v3',
 next:'M3 12h17m-7-7 7 7-7 7',prev:'M21 12H4m7 7-7-7 7-7',down:'m6 9 6 6 6-6',close:'M5 5l14 14M5 19 19 5',menu:'M2 6h20M2 12h20M2 18h20',
 plus:'M4 12h16M12 4v16',expand:'M3 10V3h7M14 3h7v7M3 14v7h7M14 21h7v-7'
}
export function Icon({name,fill=false}){return <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill={fill?'currentColor':'none'}><path d={paths[name]}/></svg>}
export function Wordmark({logo}){return logo.image?<a href="/"><img className="customLogo" src={'/images/'+logo.image} {...responsive(logo.image,'180px')} alt={logo.alt}/></a>: <a href="/" className="wordmark" aria-label="High Doh Group home">High Doh<span>G R O U P</span></a>}
const href=p=>'/'+p.sku+'.html'
import {arrivals,jewellery} from './collections'
const categoryURL=c=>c?'/catalogue?category='+encodeURIComponent(c):'/catalogue'
const searchText=t=>t.trim().toLowerCase().replace(/[^a-z0-9]+/g,' ')
function matches(p,q){
 const haystack=searchText([p.name,p.category,p.sku,...p.options.flatMap(o=>[o.sku,o.spec,o.model,o.colour])].join(' '))
 return searchText(q).split(' ').every(t=>haystack.includes(t))
}
export function Dialog({title,close,children,styleName=''}){
 const ref=useRef()
 useEffect(()=>{
  const d=ref.current,overflow=document.body.style.overflow
  d.showModal();document.body.style.overflow='hidden'
  d.querySelector('input[type=search]')?.focus()
  return ()=>{d.close();document.body.style.overflow=overflow}
 },[])
 return <dialog ref={ref} className={'shopDialog '+styleName} aria-label={title} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="dialogBody"><button className="ic dismiss" aria-label="Close" onClick={close}><Icon name="close"/></button>{children}</div></dialog>
}
export function ShopHeader({global,items,cats,email,approved,logout,saved,selected,cart,save}){
 const [panel,set]=useState(''),[q,query]=useState('')
 const results=items.filter(p=>matches(p,q))
 const categories=<div className="catLinks"><a href="/catalogue">All products</a>{cats.map(c=><a key={c} href={categoryURL(c)}>{c}</a>)}</div>
 function toggle(name){set(panel===name?'':name)}
 return <>
 <div className="ribbon"><span>{global[0].label}</span><a href="/apply">{global[0].title} <Icon name="next"/></a><a href="/contact">{global[0].cta}</a></div>
 <header className="mast" onKeyDown={e=>{if(e.key==='Escape')set('')}} onBlur={e=>{if(panel==='categories'&&!e.currentTarget.contains(e.relatedTarget))set('')}}>
 <button className="ic mobileOnly" aria-label="Open menu" onClick={()=>set('menu')}><Icon name="menu"/></button>
 <Wordmark logo={global[0]}/>
 <nav aria-label="Main"><button className="ic" aria-expanded={panel==='categories'} onClick={()=>toggle('categories')}>Shop by category <Icon name="down"/></button><a href="/catalogue">All products</a>{cats.includes(arrivals)?<a href={categoryURL(arrivals)}>New arrivals</a>:<a href="/#edit">Our picks</a>}<a href="/about">Our story</a><a href="/apply">Wholesale</a></nav>
 <div className="tools">
 <button className="ic" aria-label="Search products" onClick={()=>set('search')}><Icon name="search"/></button>
 <button className="ic account" aria-label="Trade account" onClick={()=>set('account')}><Icon name="user"/></button>
 <a className="ic" aria-label={'Wishlist, '+saved.length+' saved'} href="/wishlist"><Icon name="heart" fill={saved.length>0}/>{saved.length>0&&<b>{saved.length}</b>}</a>
 <a className="ic" onClick={e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();set('quote')}}} aria-label={'Quote list, '+selected.length+' selections'} href="/quote"><Icon name="bag"/><b>{selected.length}</b></a></div>
 {panel==='categories'&&<div className="mega">{categories}{global.slice(1,3).map(x=><a key={x.id} href={x.link}><img src={'/images/'+x.image} {...responsive(x.image,'35vw')} alt={x.alt}/><span>{x.title} ↗</span></a>)}</div>}
 </header>
 {panel==='categories'&&<button aria-label="Close menu" className="veil" onClick={()=>set('')}/>}
 {['search','account','menu','quote'].includes(panel)&&<Dialog title={panel} styleName="drawer" close={()=>set('')}>
 {panel==='quote'?<><h2>Quote list</h2>
 {selected.length?<><small>{selected.length} selections · {selected.reduce((sum,p)=>sum+Number(cart[p.sku]),0)} units</small>
 {selected.map(p=>{
  const product=items.find(x=>x.sku===p.parent)
  const qty=Number(cart[p.sku])
  return <div className="miniRow" key={p.sku}>
   <a href={href(product)}>{product.image?<img src={'/images/'+product.image} {...responsive(product.image,'90px')} alt={product.name}/>:<Icon name="bag"/>}</a>
   <div><a href={href(product)}>{p.name}</a>
   <div className="adjust"><button className="ic" aria-label={'Decrease '+p.name} disabled={qty<=1} onClick={()=>save({...cart,[p.sku]:qty-1})}>−</button><output>{qty}</output><button className="ic" aria-label={'Increase '+p.name} disabled={qty>=99999} onClick={()=>save({...cart,[p.sku]:qty+1})}>+</button>
   <button className="plain" onClick={()=>{const next={...cart};delete next[p.sku];save(next)}}>Remove</button></div></div>
  </div>
 })}
 <a className="btn" href="/quote">Review quote <Icon name="next"/></a></>:<><p>Your quote list is empty.</p><a className="btn" href="/catalogue">Browse products <Icon name="next"/></a></>}
 <button className="plain keepBrowsing" onClick={()=>set('')}>Keep browsing</button></>:panel==='search'?<><h2>Search</h2><form action="/catalogue" className="find"><input type="search" placeholder="Product, category or SKU" aria-label="Product search" name="q" value={q} onChange={e=>query(e.target.value)}/><button className="ic" aria-label="Show search results"><Icon name="next"/></button></form>
 <small>{q?results.length+' matches':'Explore the range'}</small>
 {!results.length&&<p>No matches. Try a product name or browse all categories.</p>}
 {results.slice(0,7).map(p=><a key={p.sku} className="result" onClick={()=>trackSearch(q)} href={href(p)}>{p.image&&<img src={'/images/'+p.image} {...responsive(p.image,'(max-width: 760px) 48vw, 28vw')} alt=""/>}<div>{p.name}<small>{p.category}</small></div><Icon name="next"/></a>)}
 <a className="underline" href={'/catalogue?q='+encodeURIComponent(results.length?q:'')}>View all {q&&results.length?'results':'products'}</a></>:panel==='menu'?<><h2>Explore</h2>{categories}<div className="drawerLinks"><a href="/#edit" onClick={()=>set('')}>Our picks</a><a href="/about">Our story</a><a href="/apply">Apply for wholesale</a><a href="/login">Trade login</a><a href="/contact">Contact us</a>{email&&<button className="plain" onClick={logout}>Log out</button>}</div></>:<>
 <h2>Trade account</h2><p>{approved?'Wholesale access enabled.':email?'Your catalogue registration is active.':'Register on a product page to see the complete range. Approved stockists can sign in for wholesale prices.'}</p>
 {email&&<p>{email}</p>}<div className="drawerLinks">{!approved&&<><a href="/login">Trade login →</a><a href="/apply">Apply for wholesale →</a></>}<a href="/quote">Quote list ({selected.length})</a><a href="/wishlist">Wishlist ({saved.length})</a>{email&&<button className="plain" onClick={logout}>Log out</button>}</div></>}
 </Dialog>}
 </>
}
import {isSlide} from './content.mjs'
export function Home({items,grid,cats,blocks,covers}){

 const partner=blocks.find(x=>x.id==='partner'),labels=blocks.find(x=>x.id==='shelves')
 const [index,change]=useState(0)
 const picks=ids=>ids.map(id=>items.find(p=>p.sku===id)).filter(Boolean)
 const slides=blocks.filter(isSlide).map(st=>{
  const p=items.find(p=>p.sku===st.sku)
  return {...st,p,image:st.image||p?.image}
 }).filter(st=>st.image)
 const story=slides[index]||slides[0]
 const [paused,pause]=useState(false),[hidden,hide]=useState(false),[engaged,hold]=useState(false)
 const count=slides.length
 const playing=count>1&&!paused&&!hidden&&!engaged
 useEffect(()=>{
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const syncMotion=()=>pause(motion.matches)
  const syncTab=()=>hide(document.hidden)
  syncMotion();syncTab()
  motion.addEventListener('change',syncMotion)
  document.addEventListener('visibilitychange',syncTab)
  return ()=>{
   motion.removeEventListener('change',syncMotion)
   document.removeEventListener('visibilitychange',syncTab)
  }
 },[])
 useEffect(()=>{
  if(!playing)return
  const timer=setTimeout(()=>change(i=>(i+1)%count),6000)
  return ()=>clearTimeout(timer)
 },[index,count,playing])
 const features=picks(['bubble-vases','acacia-coffee-jars','ribbed-mug','pumpkin-teapot','straw-glasses','storage-jars','cork-diffusers','glass-cups'])
 const groups=['Vases',jewellery,'Pantry Storage','Cups & Drinkware','Coffee & Tea','Kitchenware','Home Fragrance'].filter(c=>cats.includes(c))
 const groupArt=['twisted-vases','acacia-ball-jars','petal-cup','pumpkin-teapot','measured-oil-bottle','cork-diffusers']
 const shelf=useRef()
 const x=useRef(null)
 function step(n){change(i=>(i+n+slides.length)%slides.length)}
 return <>
 {story&&<div className={'showcase '+story.tone} aria-label="Featured collections" role="region" aria-roledescription="carousel"
 onFocus={e=>{if(e.target.matches(':focus-visible')&&!e.target.closest('.playback'))pause(true)}}
 onTouchStart={e=>{hold(true);x.current=e.touches[0]}}
 onTouchCancel={()=>hold(false)}
 onTouchEnd={e=>{hold(false);const t=e.changedTouches[0],start=x.current;if(!start)return;const diff=t.clientX-start.clientX;if(Math.abs(diff)>60&&Math.abs(diff)>Math.abs(t.clientY-start.clientY))step(diff<0?1:-1)}}>
 {count>1&&<button className="ic playback" aria-label={paused?'Play slideshow':'Pause slideshow'} onClick={()=>pause(v=>!v)}><Icon name={paused?'play':'pause'}/></button>}
 <div className="storyText" aria-live={playing?'off':'polite'} aria-atomic="true">
 {slides.map(slide=>{
  const current=slide.id===story.id
  return <div key={slide.id} aria-hidden={!current} className={'storyCopy'+(current?' current':'')}>
   <small>{slide.label}</small><div className="storyTitle">{slide.title}{slide.accent&&<><br/><em>{slide.accent}</em></>}</div><p>{slide.body}</p>
   <a tabIndex={current?0:-1} className="btn" href={slide.link}>{slide.cta}<Icon name="next"/></a>
  </div>
 })}
 </div>
 <a className="storyArt" href={story.p?href(story.p):story.link}>
 {slides.map((slide,i)=><img key={slide.id} className={slide.tone+(slide.image==='product-glass-cups.webp'?' floralMug':slide.image==='acacia-pantry-jars-1.webp'?' acaciaHero':'')+(slide===story?' current':'')} src={'/images/'+slide.image} {...responsive(slide.image)} aria-hidden={slide!==story} alt={slide.alt||slide.p?.name||slide.label} fetchPriority={i===0?'high':'low'} {...dimensions[slide.image]}/>)}
 <span key={story.id}>{story.p?.name||story.label} ↗</span></a>
 {slides.length>1&&<div className="slideControls"><button className="ic" aria-label="Previous collection" onClick={()=>step(-1)}><Icon name="prev"/></button>
 <span>{String(index+1).padStart(2,'0')}</span><div className="slideLine"><div style={{width:100/slides.length+'%',transform:'translateX('+index*100+'%)'}}/></div><span>{String(count).padStart(2,'0')}</span>
 <button className="ic" aria-label="Next collection" onClick={()=>step(1)}><Icon name="next"/></button></div>}
 </div>}
 <section className="tradeIntro">
 <h1>Wholesale giftware for Australian retailers</h1>
 <p>Based in Perth, WA, High Doh Group supplies gift shops, florists and distributors across Australia. Choose <a href={categoryURL('Vases')}>glass vases</a>, <a href={categoryURL('Cups & Drinkware')}>drinkware</a> and <a href={categoryURL('Pantry Storage')}>food storage jars</a> for one quote.
 {cats.includes('Handicrafts')&&items.some(p=>p.sku==='gifts')&&<> For seasonal displays, explore <a href={categoryURL('Handicrafts')}>handicrafts</a> and <a href="/gifts.html">gift ideas for retailers</a>.</>}</p>
 </section>
 {cats.includes(arrivals)&&<section id="new-arrivals" className="shelf"><div className="sectionTitle"><h2>{labels.newTitle}</h2><a className="underline" href={categoryURL(arrivals)}>View all new <Icon name="next"/></a></div>
 {grid(items.filter(p=>p.isNew).reverse().slice(0,5))}</section>}
 <section className="shelf"><div className="sectionTitle"><h2>{labels.categories}</h2><a className="underline" href="/catalogue">View all products <Icon name="next"/></a><div className="railControls">{[-1,1].map(n=><button className="ic" key={n} aria-label={n<0?'Previous categories':'More categories'} onClick={()=>shelf.current.scrollBy({left:n*(shelf.current.firstChild.offsetWidth+20),behavior:'smooth'})}><Icon name={n===1?'next':'prev'}/></button>)}</div></div>
 <div className="categoryRail" ref={shelf}>{groups.map(c=>{
 const cover=covers.find(x=>x.id===c)
 const p=cover?.image?{image:cover.image,name:cover.alt}:items.find(p=>groupArt.includes(p.sku)&&p.category===c&&p.image)||items.find(p=>p.category===c&&p.image)
 if(!p&&c===jewellery)return <a key={c} href={categoryURL(c)}><img loading="lazy" src="/jewellery.svg" alt="Illustration of a pendant necklace"/><span>{c} <Icon name="next"/></span></a>
 return p&&<a key={c} href={categoryURL(c)}><img loading="lazy" src={'/images/'+p.image} {...responsive(p.image,'(max-width: 760px) 48vw, 28vw')} alt={p.name}/><span>{c} <Icon name="next"/></span></a>
 })}</div></section>
 <section id="edit"><div className="sectionTitle"><h2>{labels.picks}</h2><a className="underline" href="/catalogue">Full catalogue <Icon name="next"/></a></div>{grid(features)}</section>
 <div className="partnership"><img loading="lazy" src={'/images/'+partner.image} {...responsive(partner.image)} alt={partner.alt}/><div><small>{partner.label}</small><h2>{partner.title}</h2><p>{partner.body}</p><a className="btn" href={partner.link}>{partner.cta} <Icon name="next"/></a><a className="underline" href="/about#tour">Visit our glassworks ↗</a></div></div>
 </>
}
export function Catalogue({jewel,cover,items,category,cats,grid,search,approved,registered}){
 const filters=useRef()
 useEffect(()=>{const el=filters.current,link=el?.querySelector('[aria-current]');if(link&&el.scrollWidth>el.clientWidth)el.scrollLeft=link.offsetLeft-el.offsetLeft-12},[category])
 const [q,query]=useState(search),[sort,order]=useState('featured'),[colour,filter]=useState('')
 if(category===jewellery&&!items.some(p=>p.category===jewellery))return <div className="jewelEnquiry"><img src={jewel.image||cover?.image?'/images/'+(jewel.image||cover.image):'/jewellery.svg'} alt={jewel.alt}/><div><h2>{jewel.title}</h2><p>{jewel.body}</p><a className="btn" href={jewel.link}>{jewel.cta} <Icon name="next"/></a> <a className="underline" href="/catalogue">All products</a></div></div>
 const all=items.filter(p=>(category===arrivals?p.isNew:!category||p.category===category)&&matches(p,q))
 if(category===arrivals)all.reverse()
 const colours=[...new Set(all.flatMap(p=>p.options.map(o=>o.colour)).filter(Boolean))].sort()
 const list=all.filter(p=>!colour||p.options.some(o=>o.colour===colour))
 function min(p){return Math.min(...p.options.map(o=>Number(approved?o.wholesale||p.price:o.reference)||Infinity))}
 if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name))
 if(sort==='code')list.sort((a,b)=>a.sku.localeCompare(b.sku))
 if(sort==='options')list.sort((a,b)=>b.count-a.count)
 if(sort==='price')list.sort((a,b)=>min(a)-min(b))
 return <>
 <div className="browseTools"><div className="find"><Icon name="search"/><input aria-label="Search catalogue" onBlur={()=>trackSearch(q)} type="search" placeholder="Search by name or SKU" value={q} onChange={e=>{query(e.target.value);filter('')}}/></div>
 <span aria-live="polite">{list.length} {list.length===1?'result':'results'}</span>
 {colours.length>0&&<select aria-label="Filter by colour" value={colour} onChange={e=>filter(e.target.value)}><option value="">All colours</option>{colours.map(c=><option key={c}>{c}</option>)}</select>}
 <select aria-label="Sort products" value={sort} onChange={e=>order(e.target.value)}><option value="featured">Featured</option><option value="name">Name A–Z</option><option value="code">Product code</option><option value="options">Most options</option>{registered&&items.some(p=>isFinite(min(p)))&&<option value="price">{approved?'Wholesale':'Reference'} price ↑</option>}</select></div>
 <div className="filters" ref={filters}>{['',...cats].map(c=><a key={c} aria-current={category===c?'page':undefined} href={categoryURL(c)+(q?(c?'&':'?')+'q='+encodeURIComponent(q):'')}>{c||'All products'}</a>)}</div>
 {!list.length?<p>No matching products. <a href="/catalogue">Clear all filters</a></p>:grid(list)}
 </>
}
export function ShopFooter({global,email,logout}){
 return <footer className="end"><div><Wordmark logo={global[0]}/><p>{global[3].title}<br/>{global[3].label}</p></div>
 <div><small>Explore</small><a href="/catalogue">All products</a><a href="/wishlist">Wishlist</a><a href="/quote">Quote list</a><a href="/about">Our story</a></div>
 <div><small>Wholesale</small><a href="/apply">Become a stockist</a><a href="/login">Trade login</a><a href="/terms">Wholesale terms</a>{email&&<button className="plain" onClick={logout}>Log out</button>}</div>
 <div><small>Support</small><a href="/contact">Contact us</a><a href="/faq">FAQs</a><a href="/privacy">Privacy policy</a></div>
 <div className="legal">{global[3].body}</div></footer>
}
