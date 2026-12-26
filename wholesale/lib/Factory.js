import {responsive} from './responsive'

function photo({image,alt},sizes='(max-width:700px) 92vw,34vw',eager=false){
 const hero=image==='glass-store-1440.webp'
 const widths=hero?[800,1440,2200]:/^(floral-aisle|teal-vase|balloon-bears|art-glass)-960\.webp$/.test(image)?[480,960,1280]:null
 const attrs=widths?{sizes,srcSet:widths.map(w=>'/images/'+image.replace(/-\d+\.webp$/,'-'+w+'.webp')+' '+w+'w').join(', ')}:responsive(image,sizes)
 return <img src={'/images/'+image} {...attrs} alt={alt} loading={eager?'eager':'lazy'}/>
}
export default function Factory({blocks}){
 const {lead,style,store,aisle,gallery,tour,join}=Object.fromEntries(blocks.map(b=>[b.id,b]))
 const link=(b,cls)=><a className={cls} href={b.link}>{b.cta}　↗</a>
 return <>
 <div className="aboutPage">
 <section className="aboutLead"><div><small>{lead.label}</small><h1>{lead.title}</h1><p>{lead.body}</p>
 <dl>{[['Head office',lead.location],['Supplying',lead.market],['Glass factory',lead.factory]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 {link(lead,'btn')}</div>{photo(lead,'(max-width:800px) 100vw,45vw',true)}</section>
 <div className="aboutFlow"><section className={'aboutPair '+style.layout}>{photo(style,'(max-width:800px) 100vw,42vw')}<div><h2>{style.title}</h2><p>{style.body}</p></div></section></div>
 </div>
 <div className="hdStory">
 <section className="scene">{photo(store,'(max-width:700px) 640px,100vw')}<small>{store.label}</small><h2>{store.title} <i>{store.accent}</i></h2><p>{store.body}</p></section>
 <section className="aisle"><article><small>{aisle.label}</small><h2>{aisle.title}</h2>{aisle.body.split(/\n\n/).map((p,i)=><p key={i}>{p}</p>)}{link(aisle,'storyLink')}</article><figure>{photo(aisle,'(max-width:700px) 92vw,42vw')}</figure></section>
 <div className="storyBand"><section className="storyGallery"><small>{gallery.label}</small><h2>{gallery.title}</h2><div className="storyGrid">
 {blocks.filter(b=>b.id.startsWith('detail-')).map(b=><figure key={b.id}>{photo(b)}<figcaption>{b.title}</figcaption><p>{b.body}</p></figure>)}</div></section></div>
 <section className="storyWork" id="tour"><small>{tour.label}</small><h2>{tour.title}</h2><p>{tour.body}</p>
 <video controls playsInline preload="none" poster={'/images/'+tour.image} aria-label={tour.title} width="1280" height="720">
 <source src="/media/houde-tour.mp4" type="video/mp4"/>
 <track kind="subtitles" src="/media/tour-en.vtt" srcLang="en" label="English scene guide" default/></video><p>{tour.caption}</p>
 <div className="storyProcess">{blocks.filter(b=>b.id.startsWith('plant-')).map(b=><div key={b.id}>{photo(b)}<h3>{b.title}</h3><p>{b.body}</p></div>)}</div>{link(tour,'storyLink')}</section>
 <section className="storyCta"><div><small>{join.label}</small><h2>{join.title}</h2><p>{join.body}</p></div><div>{link(join)}<a href="/apply">{join.apply}　↗</a></div></section>
 </div></>
}
