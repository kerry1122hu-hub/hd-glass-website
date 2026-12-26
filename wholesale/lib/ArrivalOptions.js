import {useState} from 'react'

function cells(p,columns){
 const [capacity,...rest]=p.spec.split(' · ')
 const split=columns[0]==='Capacity'&&columns[1]!=='Sleeve colour'
 const first=split?capacity:p.spec
 const second=[split?rest.join(' · '):'',p.model,p.colour.replace(/ lid$/,'')].filter(Boolean).join(' · ')
 return [first,second]
}

export default function ArrivalOptions({variants,columns,filterable,registered,approved,product}){
 const [capacity,filter]=useState('')
 const capacities=[...new Set(variants.map(p=>p.spec.split(' · ')[0]))]
 const visible=p=>!capacity||p.spec.split(' · ')[0]===capacity
 return <>
 <div className="mixHeading"><small>Choose your mix</small><small>{variants.length} of {product.count} options</small></div>
 {filterable&&capacities.length>1&&<>
 <label className="mixFilter">{registered?'Capacity':'Preview capacity'}
 <select value={capacity} onChange={e=>filter(e.target.value)}>
 <option value="">All sizes shown</option>
 {capacities.map(c=><option key={c}>{c}</option>)}
 </select></label>
 <small aria-live="polite">{variants.filter(visible).length} combinations shown · Selections kept</small>
 </>}
 <table aria-label="Select quantities by option">
 <thead><tr><th scope="col">{columns[0]}</th><th scope="col">{columns[1]}</th><th scope="col">Units</th></tr></thead>
 <tbody>{variants.map(p=>{
  const [first,second]=cells(p,columns)
  return <tr key={p.sku} hidden={!visible(p)}>
   <th scope="row">{first}{registered&&<span className="mixSku">{p.sku}</span>}</th>
   <td>{second}{registered&&<div className="prices">
    <span>{p.reference?'Reference price · AUD $'+p.reference+' ex GST':'Reference price on request'}</span>
    {approved&&<b>{p.price?'Wholesale · AUD $'+p.price+' ex GST':'Wholesale price on request'}</b>}
   </div>}</td>
   <td><input type="number" inputMode="numeric" aria-label={'Units for '+p.name} min="0" max="99999" name={p.sku} placeholder="0" onInvalid={()=>filter('')}/></td>
  </tr>
 })}</tbody></table>
 </>
}
