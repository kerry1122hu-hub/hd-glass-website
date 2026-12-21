import {responsive} from './responsive'
export default function Factory({blocks}){
 const [lead,...rest]=blocks
 const photo=(b,eager=false)=><img src={'/images/'+b.image} {...responsive(b.image)} alt={b.alt} loading={eager?'eager':'lazy'}/>
 const link=b=>b.link&&<a className="btn" href={b.link}>{b.cta} ↗</a>
 return <div className="aboutPage">
 <section className="aboutLead"><div><small>{lead.label}</small><h1>{lead.title}</h1><p>{lead.body}</p>
 <dl>{[['Head office',lead.location],['Supplying',lead.market],['Glass factory',lead.factory]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
 {link(lead)}</div>{photo(lead,true)}</section>
 <div className="aboutFlow">{rest.map(b=>{
 if(b.id==='tour')return <section key={b.id} id="tour"><h2>{b.title}</h2><p>{b.body}</p>
 <video controls playsInline preload="none" poster={'/images/'+b.image} aria-label={b.title} width="1280" height="720">
 <source src="/media/houde-tour.mp4" type="video/mp4"/>
 <track kind="subtitles" src="/media/tour-en.vtt" srcLang="en" label="English scene guide" default/></video><p className="legend">{b.caption}</p></section>
 if(b.id.startsWith('plant-'))return <article key={b.id}>{photo(b)}<h3>{b.title}</h3><p>{b.body}</p></article>
 return <section key={b.id} className={b.image?'aboutPair '+b.layout:'aboutEnd '+b.id}>
 {b.image&&photo(b)}<div><h2>{b.title}</h2><p>{b.body}</p>{link(b)}</div></section>
 })}</div></div>
}
