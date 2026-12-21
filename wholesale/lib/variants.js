// Keep the original option identifiers so saved quote lists continue to work.
export function optionsFor(p){
 if(p.options?.length)return p.options
 const base={sku:p.sku,spec:'',model:'',colour:'',reference:'',wholesale:''}
 if(!p.sizes)return [base]
 return p.sizes.split('|').map(pair=>{
  if(!pair.includes(';')){
   const [ml,cm]=pair.split(':')
   const volume=+ml<1000?ml+' mL':(+ml/1000)+' L'
   return {...base,sku:p.sku+'-'+ml,spec:volume+' · '+cm+' cm high'}
  }
  const [a,b]=pair.split(';')
  const sku=p.sku+'-'+pair.toLowerCase().replaceAll('.','p').replace(/[^a-z0-9]+/g,'-')
  const colour=p.cols.startsWith('Colour;')||/^(Aqua|Pastel|Two-tone|Smoke|Amber|Clear|Rose|Pink lid|Black lid|White lid)$/.test(a)
  const spec=p.cols.endsWith('Ø × height')?'Ø '+b:b
  if(colour)return {...base,sku,colour:a,spec}
  if(a==='By size')return {...base,sku,spec}
  if(p.cols.startsWith('Capacity;'))return {...base,sku,spec:a+' · '+spec}
  if(p.cols.startsWith('Pattern & volume;')){
   const [pattern,volume]=a.split(' · ')
   return {...base,sku,spec:[volume,b].filter(Boolean).join(' · '),model:pattern}
  }
  return {...base,sku,model:a,spec}
 })
}
export function quoteItems(products){
 return products.flatMap(p=>optionsFor(p).map(o=>{
  const details=[o.spec,o.model,o.colour].filter(Boolean).join(' · ')
  return {sku:o.sku,parent:p.sku,name:p.name+(details?' — '+details:''),spec:o.spec,model:o.model,colour:o.colour,reference:o.reference,price:o.wholesale||p.price}
 }))
}
