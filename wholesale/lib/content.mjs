export const slideTemplate={id:'',sku:'',label:'',title:'',accent:'',body:'',cta:'',link:'',image:'',alt:'',tone:'sand'}
export const isSlide=b=>b?.id?.startsWith('slide-')
const stories=[
 {id:'slide-pantry',sku:'acacia-pantry-jars',label:'Food storage',title:'A pantry',accent:'in order.',body:'Glass storage jars with acacia lids, in a choice of sizes for coffee, grains and pantry staples.',cta:'Explore storage',link:'/catalogue?category=Pantry%20Storage',tone:'sand',image:'acacia-pantry-jars-1.webp',alt:'Glass pantry jars with acacia lids filled with pasta, coffee beans and dried fruit'},
 {id:'slide-cups',sku:'glass-cups',label:'Kitchen & drinkware',title:'Flowers',accent:'in a cup.',body:'Colourful dried flowers sit between two layers of clear glass in our double-wall mugs.',cta:'Explore drinkware',link:'/catalogue?category=Cups%20%26%20Drinkware',tone:'aqua',image:'product-glass-cups.webp',alt:'Double-wall glass mug with colourful dried flowers'},
 {id:'slide-vases',sku:'vases',label:'The vase collection',title:'Room to',accent:'bloom.',body:'Group clear glass cylinders at different heights for a florist’s window, a wedding table or a gift display.',cta:'Explore vases',link:'/catalogue?category=Vases',tone:'rose',image:'product-vases.webp',alt:'Clear glass cylinder vases in several heights with botanical stems'}
]
const terms=[
 ['Eligibility and pricing','Wholesale access is for verified businesses. Approved accounts see unit prices in Australian dollars, ex GST. We confirm applicable GST, packing and freight in your written quote.'],
 ['Quantities and stock','Minimums and carton quantities depend on the item. Stock can change. A quote request does not reserve goods or create an order.'],
 ['Orders and freight','Check the product codes, units per carton, delivery address and timing in your written offer. Payment arrangements and dispatch dates are agreed separately. There is no online checkout.'],
 ['Fragile goods and returns','Inspect deliveries when safe. Keep the packaging and photograph the outer carton and affected pieces. Contact us with your order reference so we can assess the issue. Nothing here limits rights that cannot be excluded under Australian law.']]
const faq=[
 ['Do I need an account to browse?','You can preview products without signing in. Register your email to see the full selection, reference prices and request a quote. Wholesale prices require separate trade approval.'],
 ['Do you work with agents?','Yes. Include your territory, sales channels and the ranges you represent in your application.'],
 ['Can I mix styles?','List the styles and quantities you want. We will confirm available combinations and carton minimums.'],
 ['How do I request samples or custom work?','Include a sample request, target date and preferred finish in your notes. We confirm feasibility and costs before you commit.'],
 ['What if a glass or crystal item arrives broken?',terms[3][1]]]
const privacy=[[ 'Information we collect','High Doh Group Pty Ltd collects the contact and business details, postcode, ABN and requests that you submit to assess trade access, prepare quotes and answer questions. Without these details we may be unable to provide those services.'],['Catalogue registration','We save your email and registration date for catalogue access. This does not subscribe you to marketing or verify trade eligibility. Catalogue access lasts 30 days on this device.'],['Storage and providers','Your browser stores quote items and login cookies. We use Netlify to store applications, enquiries and access records. These records may be processed in the United States. Hosting and email providers process data for us. We use temporary hashed identifiers for rate limiting.'],['Access, correction and complaints','Contact our Perth team to request access or correction, or to raise a privacy concern. Include the relevant email and reference. We will verify your identity, review the issue and respond by email.']]
const copy=["High Doh Group Pty Ltd supplies independent gift shops, homeware stores, florists and distributors across Australia. Our Perth team helps wholesale buyers choose homewares and gifts that suit their customers, displays and budgets.","Place a double-walled glass mug beside a small bouquet. Pick up one colour from the flowers inside the glass and repeat it in the bouquet to bring the two pieces together as a gift.\n\nWe look to international design trends and the Australian seasons as we expand our range. We choose pieces for their finish, everyday usefulness and value, so you can try something fresh alongside the lines your regulars come back for."]
const articleRows=rows=>rows.map(([title,body],i)=>({id:'row'+i,title,body}))
const intro=(title,body='')=>({id:'intro',title,body,image:'',alt:''})
export const sections={
 about:[
 {id:'lead',label:'About High Doh Group',title:'Wholesale homewares & gifts for Australian stores',body:copy[0],image:'acacia-pantry-jars-1.webp',alt:'Glass pantry jars with acacia wood lids filled with pasta, coffee beans and dried fruit',cta:'Explore the range',link:'/catalogue',location:'Perth, WA',market:'Australia',factory:'Tengzhou, China'},
 {id:'style',title:'Give your shop its own look',body:copy[1],image:'product-glass-cups.webp',alt:'Double-walled glass mug with colourful flowers between the glass walls',layout:'left'},
 {"id":"store","label":"High Doh Group　 /　 Perth, Australia","title":"In","accent":"store","body":"A look at glass and gifts on the shop floor.","image":"glass-store-1440.webp","alt":"A central glass table filled with art glass, surrounded by illuminated shelves of gifts"},
 {"id":"aisle","label":"01　 /　 In store","title":"It starts with the shop floor.","body":"Walk down this aisle and the flowers catch your eye first. Look a little closer and you’ll see how the glass underneath changes the display. Tall stems lift the arrangement above the table, leaving room for smaller gifts in front.\n\nWe see that balance in our own showroom and in the shops we work with. From Perth, High Doh Group Pty Ltd helps gift shops, florists, homewares retailers and distributors choose pieces that fit their space and their customers’ budgets.","cta":"Explore the collection","link":"/catalogue","image":"floral-aisle-960.webp","alt":"A floral arrangement above glass vessels on a central timber display"},
 {"id":"gallery","label":"02　 /　 A closer look","title":"Three ways to catch the light"},
 {"id":"detail-0","title":"Texture","body":"Side lighting picks out the ribs and the clear drops along the rim.","image":"teal-vase-960.webp","alt":"A ribbed teal glass vase with a rippled rim and clear glass drops"},
 {"id":"detail-1","title":"Scale","body":"A pair of small figures brings colour to a narrow counter.","image":"balloon-bears-960.webp","alt":"Two small glass bears holding translucent coloured balloons"},
 {"id":"detail-2","title":"Colour","body":"A pale backdrop lets the amber and teal edges stand out.","image":"art-glass-960.webp","alt":"Amber and teal glass curving around a clear centre"},
 {"id":"tour","title":"Inside our glass factory","body":"At our own factory in Tengzhou, Shandong, we make borosilicate glassware. For custom orders, our Perth team works directly with the factory to agree on dimensions, finishes and protective packaging.","image":"plant-tour.webp","caption":"Factory tour　·　1 min 40 sec　·　English scene guide","label":"03　 /　 Tengzhou, China","cta":"Discuss a custom glass order","link":"/contact"},
 {"id":"plant-glass","title":"Glass tubing","body":"The team checks borosilicate tubing for bubbles and inclusions before cutting.","image":"plant-glass.webp","alt":"Molten glass entering the forming line"},
 {"id":"plant-form","title":"Forming","body":"Each piece is shaped, finished and annealed before final inspection.","image":"plant-form.webp","alt":"Glassworkers using forming equipment"},
 {"id":"plant-quality","title":"Inspection","body":"We check the rim and base, looking for cracks, trapped bubbles and visible impurities.","image":"plant-quality.webp","alt":"Inspection team checking glassware on the line"},
 {"id":"plant-packing","title":"Packing","body":"Ask for a packing sample to check how fragile handles, lids and spouts are protected.","image":"plant-packing.webp","alt":"Glassware handled on the packing line"},
 {"id":"join","label":"Wholesale enquiries","title":"What fits your store?","body":"Tell our Perth team about your shop, the quantities you have in mind and your delivery postcode. We’ll help you compare options and confirm carton sizes and freight.","cta":"Contact us","link":"/contact","apply":"Apply for trade"}

 ],
 home:[
 ...stories,
 {id:'shelves',newTitle:'New arrivals',picks:'Our picks',categories:'Shop by category'},
 {id:'partner',label:'High Doh Group · Perth',title:'For your shelves.',body:'Choose products across collections and request a single quote. Our Perth team can help with quantities, packaging and delivery for your store or distribution network.',image:'product-storage-jars.webp',alt:'A coffee display with glass storage jars and natural wood lids',cta:'Apply for wholesale',link:'/apply'}],
 global:[
 {id:'top',label:'Perth, Western Australia',title:'Wholesale only　 ·　 Apply for a trade account',cta:'Contact us',image:'',alt:'High Doh Group'},
 {id:'menu1',image:'bubble-vases-1.webp',alt:'Colourful vases',title:'Explore vases',link:'/catalogue?category=Vases'},
 {id:'menu2',image:'product-storage-jars.webp',alt:'Storage jars',title:'Pantry storage',link:'/catalogue?category=Pantry%20Storage'},
 {id:'footer',title:'Wholesale gifts & homewares',label:'Perth, Western Australia',body:'High Doh Group Pty Ltd　 ·　 ABN 12 662 512 174'},
 {id:'packing',image:'plant-cartons.webp',alt:'Cartons in our glassware warehouse'}],
 covers:['Vases','Elegant Jewellery','Pantry Storage','Cups & Drinkware','Coffee & Tea','Kitchenware','Home Fragrance'].map(id=>({id,image:'',alt:id})),
 catalogue:[intro('Wholesale homewares from Perth'),{id:'jewellery',title:'Jewellery for your store',body:'Tell our Perth team which styles, quantities and price points suit your customers. Ask us for photos, wholesale options and current availability.',image:'',alt:'Pendant illustration',cta:'Enquire about jewellery',link:'/contact'}],
 contact:[intro('Contact us','Perth, Western Australia · Use the form below to reach our wholesale team.')],
 apply:[intro('Wholesale accounts for independent retailers','Looking for a gift supplier for your shop? Register your email to compare the full range of sizes, colours and reference prices. Then apply for a trade account. Once we approve your business, you can sign in to see wholesale prices in AUD ex GST. We also welcome florists, agents, distributors, wedding suppliers and corporate buyers.')],
 login:[intro('Trade login')],wishlist:[intro('Wishlist')],quote:[intro('Quote list')],
 terms:[intro('Wholesale terms'),...articleRows(terms)],faq:[intro('FAQ'),...articleRows(faq)],privacy:[intro('Privacy policy'),...articleRows(privacy)]
}

export const pageLabels={about:'关于我们',home:'首页与轮播',global:'页头、菜单、页脚及包装图',covers:'首页分类封面',catalogue:'产品目录与首饰',contact:'联系我们',apply:'批发申请',login:'登录',wishlist:'收藏',quote:'询价单',terms:'批发条款',faq:'常见问题',privacy:'隐私政策'}
