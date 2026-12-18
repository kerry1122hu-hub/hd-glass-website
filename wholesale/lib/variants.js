export function quoteItems(products){
 return products.flatMap(p=>p.sizes?p.sizes.split('|').map(pair=>{
  if(pair.includes(';')){
   const [capacity,height]=pair.split(';')
   const key=pair.toLowerCase().replaceAll('.','p').replace(/[^a-z0-9]+/g,'-')
   return {...p,sku:p.sku+'-'+key,parent:p.sku,name:p.name+' — '+(capacity==='By size'?'':capacity+' · ')+height,capacity,height}
  }
  const [ml,cm]=pair.split(':')
  const capacity=+ml<1000?ml+' mL':(+ml/1000)+' L'
  return {...p,sku:p.sku+'-'+ml,parent:p.sku,name:p.name+' — '+capacity,capacity,height:cm+' cm'}
 }):[p])
}
