export const descriptions = {
  '': 'Source wholesale gifts, crafts and homewares from Perth for Australian gift shops, florists and distributors. Combine ranges in one trade enquiry.',
  wishlist: 'Review the products saved on this device and choose items for a wholesale quote.',
  catalogue: 'Explore in-stock crystal gifts, handicrafts, drinkware, vases and homewares. Filter by collection and add quantities to your wholesale quote.',
  quote: 'Review your wholesale selection, adjust quantities and share your Australian delivery postcode to request pricing and freight details.',
  apply: 'Apply for a High Doh Group wholesale account as a retailer, agent or distributor. Access Australian trade pricing after business verification.',
  login: 'Sign in with an email code to see wholesale prices in Australian dollars for your approved High Doh Group trade account.',
  about: 'Meet High Doh Group, a Perth wholesaler of homewares and gifts for Australian retailers. Tour our glass factory in Tengzhou and see how we check each range.',
  terms: 'Review trade eligibility, GST, carton quantities, freight arrangements and how to report damage to fragile wholesale orders.',
  faq: 'Find answers about mixed wholesale orders, trade access, samples, sales territories and damaged glass or crystal deliveries.',
  contact: 'Contact our Perth team about wholesale availability, custom glassware, distribution opportunities or an existing quote.',
  privacy: 'Learn how High Doh Group handles trade applications, enquiry details, login sessions and requests to access or correct personal information.'
}
export const alt = {
 'square-pantry-jars':'Square glass pantry jars in six heights filled with pasta, grains and dried orange slices',
 'glass-cups':'Clear double-wall glass mug with colourful dried flowers between the walls',
 'storage-jars':'Clear pantry jars with wooden handles and lids on a kitchen counter',
 vases:'Clear cylindrical glass vases in several heights with botanical stems'
}
export function metadata(origin,route,title,product,category,brand){
 const url=origin+'/'+route+(category?'?category='+encodeURIComponent(category):'')
 const description=category==='Elegant Jewellery'?'Contact our Perth team for wholesale jewellery styles, photos, quantities and availability for your Australian store.':product?.description||(category?'Browse wholesale '+category.toLowerCase()+' from our Perth range. Compare available styles and add quantities to a combined trade enquiry.':descriptions[route])
 const label=product?'Wholesale '+product.name:category?category+' wholesale catalogue':route==='catalogue'?'Wholesale gift catalogue':route?title:'Wholesale gifts & homewares Australia'
 const org={'@type':'Organization','@id':origin+'/#company',name:brand,legalName:'HIGH DOH GROUP PTY LTD',url:origin+'/',identifier:{'@type':'PropertyValue',propertyID:'ABN',value:'12662512174'},address:{'@type':'PostalAddress',addressLocality:'Perth',addressRegion:'WA',addressCountry:'AU'}}
 const graph=[org]
 if(product){
   const common={name:product.name,description,url}
   graph.push(product.type==='range'?{'@type':'CollectionPage',...common}:{'@type':'Product',...common,sku:product.sku,image:product.photos.split('|').map(file=>origin+'/images/'+file)})
 }
 return {title:label+' | '+brand,description,url,json:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}
}
export function discovery(route,res,origin,items,preview=true){
 const xml=route==='sitemap.xml'
 const categories=new Set(items.map(p=>p.category).filter(Boolean))
 if(items.some(p=>p.isNew))categories.add('New Arrivals')
 const urls=[...Object.keys(descriptions).filter(k=>!['login','quote','wishlist'].includes(k)),...Array.from(categories,c=>'catalogue?category='+encodeURIComponent(c)),...items.map(p=>p.sku+'.html')]
 res.setHeader('Content-Type',(xml?'application/xml':'text/plain')+'; charset=utf-8')
 res.end(xml?'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(path=>'  <url><loc>'+origin+'/'+path+'</loc></url>').join('\n')+'\n</urlset>':preview?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
 return {props:{}}
}
