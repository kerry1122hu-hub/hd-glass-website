import {useState} from 'react'
import dimensions from './dimensions.json'
import {alt} from './seo'
import {quoteItems} from './variants'

export default function SizePage({product,registered,approved,gate,fallback,cart,save,ready,setNotice}){
 const [active,setActive]=useState(0),[message,setMessage]=useState('')
 const photos=product.photos.split('|').filter(Boolean).map((file,i)=>[file,i===0?(alt[product.sku]||product.name+' in the wholesale collection'):product.name+(i===1?' — product view':' — design detail '+(i-1))])
 const variants=quoteItems([product])
 function submit(e){
  e.preventDefault()
  const form=new FormData(e.target),next={...cart}
  let count=0
  for(const p of variants){
   const n=Number(form.get(p.sku))
   if(!n)continue
   if(n+(next[p.sku]||0)>99999){setMessage('Maximum 99,999 units per option.');return}
   next[p.sku]=(next[p.sku]||0)+n
   count+=n
  }
  if(!count){setMessage('Enter a quantity for at least one option.');return}
  setMessage('');setNotice(count+' '+(count===1?'unit':'units')+' added.');save(next);e.target.reset()
 }
 const [src,text]=photos[active]||[]
 return <section className="sizePage">
 <a href={'/catalogue?category='+encodeURIComponent(product.category)}>← {product.category}</a>
 <div className="sizeLayout">
 <div>{src?<div className="photoFrame"><img className="mainPhoto" src={'/images/'+src} {...dimensions[src]} alt={text} fetchPriority="high"/></div>:fallback}
 {photos.length>1&&<div className="thumbs">{photos.map(([file,label],i)=><button key={file} aria-label={'Show '+label} aria-pressed={i===active} onClick={()=>setActive(i)}><span className="photoFrame"><img src={'/images/'+file} alt={label} {...dimensions[file]}/></span></button>)}</div>}
 </div>
 <div><small>{product.category}　 /　 {product.count} {product.count===1?'option':'options'}</small><h1>{product.name}</h1>
 <p>{product.description}</p>
 {registered&&!approved&&<p className="tradePrompt"><a href="/login">Login to see wholesale price</a> · <a href="/apply">Apply for trade access</a></p>}
 <form className="sizes" onSubmit={submit}>
 <div className="choiceHeading"><h3>{registered?'Select quantities':'Product preview'}</h3>{variants.length<product.count&&<span>Showing {variants.length} of {product.count}</span>}</div>
 {variants.map(p=><div className="optionLine" key={p.sku}>
 <div><strong>{p.spec||p.model||p.colour||product.name}</strong>
 <div className="traits">{p.spec&&p.model&&<span>Model · {p.model}</span>}{(p.model||p.spec)&&p.colour&&<span>Colour · {p.colour}</span>}</div>
 {registered&&<div className="prices">
 <span>{p.reference?'Reference price · AUD $'+p.reference+' ex GST':'Reference price on request'}</span>
 {approved&&<b>{p.price?'Wholesale · AUD $'+p.price+' ex GST':'Wholesale price on request'}</b>}
 </div>}</div>
 <label>Units<input type="number" inputMode="numeric" aria-label={'Units for '+p.name} min="0" max="99999" name={p.sku} placeholder="0"/></label>
 </div>)}
 {registered&&<p>{product.tip} Reference prices are indicative. We confirm final quantities, pricing and freight in writing.</p>}
 <button disabled={!ready}>Add to quote　↗</button>
 {message&&<div role="alert">{message}</div>}
 </form>
 {!registered&&gate}
 </div></div>
 {registered&&<div className="buyerInfo">
 <article><small>01　 /　 Product</small><h3>Design details</h3><p>{product.specs.split('|').join(' · ')}</p>
 {photos[2]&&<div className="photoFrame"><img src={'/images/'+photos[2][0]} loading="lazy" alt={photos[2][1]} {...dimensions[photos[2][0]]}/></div>}</article>
 <article><small>02　 /　 Freight</small><h3>Packing for wholesale</h3><p>{product.pack||'Ask us about carton sizes and individual packaging for this range.'}</p><img loading="lazy" src="/images/plant-cartons.webp" {...dimensions['plant-cartons.webp']} alt="Cartons in our glassware warehouse"/><a href="/about#tour">Watch the factory tour ↗</a></article></div>}
 </section>
}
