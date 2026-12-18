import dimensions from './dimensions.json'
const steps=[
 ['plant-glass','Molten glass entering the forming line','From furnace to tube','At Shandong Houde Glass Products Co., Ltd in Tengzhou, molten glass is formed into borosilicate tubing. The team checks the tubes for bubbles and inclusions before cutting.'],
 ['plant-form','Glassworkers using forming equipment','Forming and finishing','The team cuts and polishes the tube, seals the base and checks the rim and stability. Depending on the design, additional work can include attaching a handle, narrowing a neck or forming ribs. The glass is annealed before final inspection.'],
 ['plant-quality','Inspection team checking glassware on the line','Inspection before packing','Inspectors look for cracks, trapped bubbles and visible impurities. For a custom order, send your inspection criteria with the drawing so we can agree on the checks before production.'],
 ['plant-packing','Glassware handled on the packing line','Protecting fragile pieces','The standard glassware process uses a wipe-down, bubble bags and kraft boxes. Ask for a packing sample to check protection around spouts, handles and lids. We confirm the carton dimensions and quantities for your chosen items.']
]
export default function Factory(){
 return <><p>High Doh Group Pty Ltd is based in Perth. After five years in Australian retail, we now supply gift shops, florists and distributors. Our own factory in Tengzhou, Shandong, China produces the glassware in our range.</p>
 <h2 id="tour">Inside our glass factory</h2>
 <video controls playsInline preload="none" poster="/images/plant-tour.webp" aria-label="Shandong Houde Glass factory tour" width="1280" height="720">
 <source src="/media/houde-tour.mp4" type="video/mp4"/>
 <track kind="subtitles" src="/media/tour-en.vtt" srcLang="en" label="English scene guide" default/>
 </video>
 <p className="legend">Factory tour · 1 min 40 sec · Original audio with an English scene guide</p>
 <div className="workshop">{steps.map(([file,alt,title,text])=><article key={file}><img src={'/images/'+file+'.webp'} alt={alt} {...dimensions[file+'.webp']} loading="lazy"/><h3>{title}</h3><p>{text}</p></article>)}</div>
 <h2>Custom glassware</h2><p>Our factory works with glass tubing and finished glassware in 30,000 m² of production space. For screen printing, water transfer decoration or a custom shape, share the dimensions, intended use, quantities and destination with our Perth team.</p><a className="btn" href="/contact">Discuss a production run ↗</a></>
}
