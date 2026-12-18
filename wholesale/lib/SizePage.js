import {useState} from 'react'
import dimensions from './dimensions.json'
import {alt} from './seo'
import {quoteItems} from './variants'
export default function SizePage({demo,product,price,cart,save,ready,setNotice}){
 const [active,setActive]=useState(0),[message,setMessage]=useState('')
 const photos=product.photos.split('|').map((file,i)=>[file,i===0?(alt[product.sku]||product.name+' in the wholesale collection'):product.name+(i===1?' — product view':' — design detail '+(i-1))])
 const [first,second]=product.cols.split(';')
 const variants=quoteItems([product])
 function submit(e){
  e.preventDefault()
  const values=new FormData(e.target),next={...cart}
  let count=0
  for(const p of variants){
   const n=Number(values.get(p.sku))
   if(!n)continue
   if(n+(next[p.sku]||0)>99999){setMessage('Maximum 99,999 units per option.');return}
   next[p.sku]=(next[p.sku]||0)+n
   count+=n
  }
  if(!count){setMessage('Enter a quantity for at least one option.');return}
  setMessage('');setNotice(count+' '+(count===1?'unit':'units')+' added.');save(next);e.target.reset()
 }
 const [src,text]=photos[active]
 return <section className="sizePage">
 <a href={demo?'/range-'+product.category.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html':'/catalogue?category='+encodeURIComponent(product.category)}>← {product.category}</a>
 <div className="sizeLayout">
 <div><div className="photoFrame"><img className="mainPhoto" src={'/images/'+src} {...dimensions[src]} alt={text} fetchPriority="high"/></div>
 <div className="thumbs">{photos.map(([file,label],i)=><button key={file} aria-label={'Show '+label} aria-pressed={i===active} onClick={()=>setActive(i)}><span className="photoFrame"><img src={'/images/'+file} alt={label} {...dimensions[file]}/></span></button>)}</div>
 </div>
 <div><small>{product.category}　 /　 {variants.length} {variants.length===1?'option':'options'}</small><h1>{product.name}</h1>
 <p>{product.description}</p>
 {price(product)}
 <form className="sizes" onSubmit={submit}>
 <table><caption>{variants.length===1?'Wholesale quantity':'Build your wholesale mix'}</caption><thead><tr><th>{first}</th><th>{second}</th><th>Units</th></tr></thead>
 <tbody>{variants.map(p=><tr key={p.sku}><th scope="row">{p.capacity}</th><td>{p.height}</td><td><input type="number" inputMode="numeric" aria-label={'Units for '+p.name} min="0" max="99999" name={p.sku} placeholder="0"/></td></tr>)}</tbody></table>
 <p>{variants.length===1&&!variants[0].height.includes('–')?'':product.tip} We’ll confirm availability by selection, carton quantities and freight in your quote.</p>
 <button disabled={!ready}>Add to quote　↗</button>
 {message&&<div role="alert">{message}</div>}
 </form></div></div>
 <div className="buyerInfo">
 <article><small>01　 /　 Product</small><h3>Design details</h3><p>{product.specs}</p>
 <div className="photoFrame"><img src={'/images/'+photos[2][0]} loading="lazy" alt={photos[2][1]} {...dimensions[photos[2][0]]}/></div></article>
 <article><small>02　 /　 Freight</small><h3>Packing for wholesale</h3><p>{product.pack}</p><img loading="lazy" src="/images/plant-cartons.webp" {...dimensions['plant-cartons.webp']} alt="Cartons in our glassware warehouse"/><p className="legend">Factory warehouse · Standard glassware packing uses bubble bags and kraft boxes. Final packing depends on your order.</p><a href="/about#tour">Watch the factory tour ↗</a></article></div>
 </section>
}
