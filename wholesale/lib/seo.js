export const descriptions = {
  '': 'Source wholesale giftware for your Australian store. Browse glass vases, floral mugs and pantry jars, then ask our Perth team for a mixed-range quote.',
  wishlist: 'Review the products saved on this device and choose items for a wholesale quote.',
  catalogue: 'Browse wholesale homewares from Perth, WA. Compare drinkware, kitchen storage and glass vases, then request carton quantities and freight to your postcode.',
  quote: 'Review your wholesale selection, adjust quantities and share your Australian delivery postcode to request pricing and freight details.',
  apply: 'Looking for a gift supplier for your independent shop? Apply for a High Doh Group trade account to see wholesale prices in AUD ex GST after approval.',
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
export const buyingGuides={
 Vases:{
  heading:'Wholesale glass vases',
  title:'Wholesale Glass Vases Australia',
  description:'Compare glass bud vases, cylinders and coloured designs for Australian florists, gift shops and weddings. Ask about mixed heights and protective packing.',
  intro:'For single stems, start with a narrow bud vase. For wedding tables, mix clear cylinders at different heights. Our Perth team can confirm carton quantities and protective packing for your order.',
  picks:[['aqua-bud-vases','Bud vases'],['vases','Glass cylinders'],['pastel-relief-vases','Pastel vases']]
 },
 'Pantry Storage':{
  heading:'Wholesale glass food storage jars',
  title:'Wholesale Glass Food Storage Jars Australia',
  description:'Compare wholesale glass jars with acacia, bamboo or stainless steel lids. Select sizes for your pantry range and request a quote from our Perth team.',
  intro:'Choose short jars for spices and taller canisters for pasta or grains. Compare lid materials and check the height against your shelf space before choosing a mix of sizes.',
  picks:[['steel-spice-jars','Spice jars'],['acacia-pantry-jars','Acacia lids'],['bamboo-pantry-jars','Bamboo lids'],['square-pantry-jars','Square jars']]
 }
}
const pageTitles={'':'Wholesale Giftware Australia','catalogue':'Wholesale Homewares in Perth, WA',apply:'Gift Supplier for Independent Retailers'}
const productTitles={
 'vases':'Wholesale Glass Cylinder Vases',
 'glass-cups':'Wholesale Double-Wall Glass Flower Mugs',
 'acacia-pantry-jars':'Wholesale Glass Jars with Acacia Lids',
 'bamboo-coffee-jars':'Wholesale Coffee Jars with Bamboo Handles',
 'pastel-relief-vases':'Wholesale Pastel Glass Vases',
 'fluted-bulb-vases':'Wholesale Fluted Glass Bulb Vases',
 'petal-cup':'Wholesale Petal-Rim Glass Cups'
}
export function productTrail(product){
 return [
  {name:'Home',path:'/'},
  {name:'Catalogue',path:'/catalogue'},
  {name:buyingGuides[product.category]?.heading||product.category,path:'/catalogue?category='+encodeURIComponent(product.category)},
  {name:product.name,path:'/'+product.sku+'.html'}
 ]
}
export function metadata(origin,route,title,product,category,brand){
 const url=origin+'/'+route+(category?'?category='+encodeURIComponent(category):'')
 const guide=category?buyingGuides[category]:null
 const description=guide?.description||(category==='Elegant Jewellery'?'Contact our Perth team for wholesale jewellery styles, photos, quantities and availability for your Australian store.':product?.description||(category?'Browse wholesale '+category.toLowerCase()+' from our Perth range. Compare available styles and add quantities to a combined trade enquiry.':descriptions[route]))
 const label=product?(productTitles[product.sku]||'Wholesale '+product.name):category?(guide?.title||category+' wholesale catalogue'):(pageTitles[route]||title)
 const org={'@type':'Organization','@id':origin+'/#company',name:brand,legalName:'HIGH DOH GROUP PTY LTD',url:origin+'/',identifier:{'@type':'PropertyValue',propertyID:'ABN',value:'12662512174'},address:{'@type':'PostalAddress',addressLocality:'Perth',addressRegion:'WA',addressCountry:'AU'}}
 const graph=[org]
 if(product?.type==='range'){
   graph.push({'@type':'CollectionPage',name:product.name,description,url})
 }else if(product){
   // Quote-only items have no public offer or verified reviews.
   graph.push({'@type':'BreadcrumbList',itemListElement:productTrail(product).map(({name,path},i)=>({
     '@type':'ListItem',position:i+1,name,item:origin+path
   }))})
 }
 return {title:label+' | '+(guide||pageTitles[route]||productTitles[product?.sku]?'High Doh Group':brand),description,url,json:JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}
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
