import {arrivalDetails,arrivalPhotos} from './arrivalDetails'
import ArrivalOptions from './ArrivalOptions'
import {rangeNotes} from './rangeNotes'
import {responsive} from './responsive'
import {Icon} from './Shop'
import {useState} from 'react'
import dimensions from './dimensions.json'
import {alt,buyingGuides,productTrail} from './seo'
import {quoteItems} from './variants'

export default function SizePage({preview,packing,product,heart,enlarge,registered,approved,gate,fallback,cart,save,ready,setNotice}){
 const [active,setActive]=useState(0),[message,setMessage]=useState('')
 const info=arrivalDetails[product.sku]
 const [units,setUnits]=useState(0)
 function updateTotal(e){
  setUnits(Array.from(e.currentTarget.querySelectorAll('input[type="number"]')).reduce((n,el)=>n+(el.validity.valid?Number(el.value):0),0))
  setMessage('')
 }
 const photos=product.photos.split('|').filter(Boolean).map((file,i)=>[file,arrivalPhotos[file]||(i===0?(alt[product.sku]||product.name+' in the wholesale collection'):product.name+(i===1?' — product view':' — design detail '+(i-1)))])
 const variants=quoteItems([product])
 function submit(e){
  e.preventDefault()
  if(preview)return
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
  setMessage('');setNotice(count+' '+(count===1?'unit':'units')+' added.');save(next,true);e.target.reset();setUnits(0)
 }
 const [src,text]=photos[active]||[]
 return <section className={info?"sizePage arrivalPage":"sizePage"}>
 {product.type==='range'?<a href={'/catalogue?category='+encodeURIComponent(product.category)}>← {buyingGuides[product.category]?.heading||product.category}</a>:
 <nav aria-label="Breadcrumb" className="productTrail"><ol>
 {productTrail(product).map(({name,path},i,trail)=><li key={path}>
  {i===trail.length-1?<span aria-current="page">{name}</span>:<a href={path}>{name}</a>}
 </li>)}
 </ol></nav>}
 <div className="sizeLayout">
 <div>{src?<button type="button" onClick={()=>enlarge({src,text})} aria-label="Enlarge product photo" className="photoFrame bigPicture"><Icon name="expand"/><img className="mainPhoto" src={'/images/'+src} {...responsive(src,info?"(max-width:760px) 91vw, (max-width:1275px) 47vw, 603px":undefined)} {...dimensions[src]} alt={text} fetchPriority="high"/></button>:fallback}
 {info&&<div className="mixCaption"><span>Range view · Props not included</span><a href="#design-detail">{info.link}</a></div>}
 {photos.length>1&&(!info||registered)&&<div className="thumbs">{photos.map(([file,label],i)=><button key={file} aria-label={'Show '+label} aria-pressed={i===active} onClick={()=>setActive(i)}><span className="photoFrame"><img src={'/images/'+file} {...responsive(file,'130px')} alt={label} {...dimensions[file]}/></span></button>)}</div>}
 </div>
 <div>{info&&product.isNew?<small className="mixTag">New arrival</small>:<small>{product.category}　 /　 {product.count} {product.count===1?'option':'options'}</small>}<div className="productLine"><h1>{product.name}</h1>{heart}</div>{!info&&<div className="sku">SKU · {product.sku}</div>}
 <p>{product.description}</p>
 {rangeNotes[product.sku]&&<p>{rangeNotes[product.sku][1]}</p>}
 {registered&&!approved&&<p className="tradePrompt"><a href="/login">Login to see wholesale price</a> · <a href="/apply">Apply for trade access</a></p>}
 <form className="sizes" onSubmit={submit} onInput={info?updateTotal:undefined}>
 {info?<ArrivalOptions {...{variants,registered,approved,product}} columns={info.columns} filterable={product.sku==='silicone-window-jars'}/>:<>
 <div className="choiceHeading"><h3>{registered?'Select quantities':'Product preview'}</h3>{variants.length<product.count&&<span>Showing {variants.length} of {product.count}</span>}</div>
 {variants.map(p=><div className="optionLine" key={p.sku}>
 <div><strong>{p.spec||p.model||p.colour||product.name}</strong>
 <div className="traits">{(preview||registered)&&p.sku!==product.sku&&<span>SKU · {p.sku}</span>}{p.spec&&p.model&&<span>Model · {p.model}</span>}{(p.model||p.spec)&&p.colour&&<span>Colour · {p.colour}</span>}</div>
 {registered&&<div className="prices">
 <span>{p.reference?'Reference price · AUD $'+p.reference+' ex GST':'Reference price on request'}</span>
 {approved&&<b>{p.price?'Wholesale · AUD $'+p.price+' ex GST':'Wholesale price on request'}</b>}
 </div>}</div>
 <label>Units<input type="number" inputMode="numeric" aria-label={'Units for '+p.name} min="0" max="99999" name={p.sku} placeholder="0"/></label>
 </div>)}
 </>}
 {info&&<output aria-live="polite">{units>0?units+' '+(units===1?'unit':'units')+' selected across all options':''}</output>}
 {registered&&<p>{product.tip} Reference prices are indicative. We confirm final quantities, pricing and freight in writing.</p>}
 {!preview&&<button disabled={!ready}>Add to quote　↗</button>}
 {message&&<div role="alert">{message}</div>}
 </form>
 {info&&<><p>{!registered&&'Register to see all '+product.count+' options. '}Include your delivery postcode for a freight estimate.</p><div className="sku">SKU · {product.sku}</div></>}
 {!registered&&gate}
 </div></div>
 {info&&<section className="arrivalStory" id="design-detail">
 <div><small>Design detail　/　01</small><h2>{info.heading}</h2><p>{info.detail}</p>
 <details><summary>What to include in your enquiry</summary>{info.ask}</details></div>
 {photos[1]&&<button type="button" className="photoFrame bigPicture" aria-label="Enlarge detail photo" onClick={()=>enlarge({src:photos[1][0],text:photos[1][1]})}><Icon name="expand"/><img src={'/images/'+photos[1][0]} {...responsive(photos[1][0],'(max-width:760px) 91vw, (max-width:1275px) 42vw, 534px')} {...dimensions[photos[1][0]]} alt={photos[1][1]} loading="lazy"/></button>}
 </section>}
 {registered&&<div className="buyerInfo">
 <article><small>01　 /　 Product</small><h3>Design details</h3><p>{product.specs.split('|').join(' · ')}</p>
 {photos[2]&&<div className="photoFrame"><img src={'/images/'+photos[2][0]} {...responsive(photos[2][0])} loading="lazy" alt={photos[2][1]} {...dimensions[photos[2][0]]}/></div>}</article>
 <article><small>02　 /　 Freight</small><h3>Packing for wholesale</h3><p>{product.pack||'Ask us about carton sizes and individual packaging for this range.'}</p><img loading="lazy" src={'/images/'+packing.image} {...responsive(packing.image)} {...dimensions[packing.image]} alt={packing.alt}/><a href="/about#tour">Watch the factory tour ↗</a></article></div>}
 </section>
}
