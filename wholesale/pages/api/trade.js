import {quoteItems} from '../../lib/variants'
import {db,sql,random,hash,products,limit,send,deliver,mailReady} from '../../lib/store.mjs'
export const config={api:{bodyParser:{sizeLimit:'24kb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(process.env.DEMO_ONLY==='yes')return res.status(403).json({message:'Demo only'})
 const fail=(message='Check the required fields and try again.')=>res.status(400).json({message})
 const origin=process.env.SITE_URL||'http://127.0.0.1:3198'
 if(req.method!=='POST'||req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).end()
 const b=req.body||{},kind=b.kind
 const clean=k=>typeof b[k]==='string'?b[k].trim():''
 const email=clean('email').toLowerCase()
 const cookie=(v,age)=>res.setHeader('Set-Cookie','trade='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(origin.startsWith('https:')?'; Secure':''))
 if(kind==='logout'){
 sql('DELETE FROM sessions WHERE hash=?').run(hash(req.cookies.trade||''));cookie('',0);return res.json({ok:true})
 }
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)||email.length>254)return fail()
 const ip=process.env.TRUST_PROXY==='yes'?req.headers['x-real-ip']:req.socket.remoteAddress
 if(!limit('ip'+ip,70)||!limit(kind+email,kind==='login'?4:12))return fail('Please wait ten minutes before trying again.')
 if(kind==='login'){
 if(!mailReady)return fail('Email sign-in is unavailable in this preview.')
 const code=random().slice(0,16)
 if(sql('UPDATE members SET token=?,expires=? WHERE approved=1 AND email=?').run(hash(code),Date.now()+600000,email).changes){
 try{await send(email,'High Doh Group Pty Ltd sign-in code','Your single-use code is '+code+'. It expires in 10 minutes.')}catch{console.error('Sign-in delivery failed')}
 }
 return res.json({message:'If your trade account is approved, check your email for a sign-in code.'})
 }
 if(kind==='verify'){
 if(!sql('UPDATE members SET token=NULL WHERE approved=1 AND email=? AND token=? AND expires>?').run(email,hash(clean('code')),Date.now()).changes)return fail('Invalid or expired code.')
 const s=random()
 sql('INSERT INTO sessions VALUES(?,?,?)').run(hash(s),email,Date.now()+86400000)
 cookie(s,86400);return res.json({ok:true})
 }
 if(!['quote','application','contact'].includes(kind))return fail()
 const name=clean('name'),business=clean('business'),notes=clean('notes'),postcode=clean('postcode'),abn=clean('abn')
 if(!name||!business||/[\r\n]/.test(name+business)||name.length>100||business.length>150||notes.length>2000||(!notes&&kind==='contact')||(kind!=='contact'&&!/^\d{4}$/.test(postcode))||(abn&&!/^\d{11}$/.test(abn)))return fail()
 let lines=[]
 if(kind==='quote'){
 const items=b.items,all=quoteItems(products())
 if(!Array.isArray(items)||!items.length||items.length>all.length)return fail()
 const seen=new Set()
 for(const item of items){
 const p=all.find(p=>p.sku===item?.sku)
 if(!p||seen.has(p.sku)||!Number.isInteger(item.qty)||item.qty<1||item.qty>99999)return fail('Check products and quantities.')
 seen.add(p.sku);lines.push(p.sku+' • '+p.name+' × '+item.qty)
 }
 }
 const id=random().slice(0,16)
 const body=[kind+' #'+id,business,name,email,postcode&&'Delivery postcode '+postcode,abn&&'ABN '+abn,...lines,'Buyer notes',notes].filter(Boolean).join('\n')
 db.exec('BEGIN IMMEDIATE')
 try{
 if(kind==='application')sql('INSERT OR IGNORE INTO members(email) VALUES(?)').run(email)
 sql('INSERT INTO requests(id,kind,email,body) VALUES(?,?,?,?)').run(id,kind,email,body)
 db.exec('COMMIT')
 }catch{db.exec('ROLLBACK');return res.status(503).json({message:'Could not save. Please try again.'})}
 await deliver(id)
 return res.json({message:'Reference '+id+'. '+(mailReady?'Your request has been recorded.':'Saved in this preview only. No email sent.')})
}
