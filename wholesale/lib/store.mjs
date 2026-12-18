import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {parse} from 'csv-parse/sync'
import {randomBytes,createHash} from 'node:crypto'
import nodemailer from 'nodemailer'
const env=process.env
const file=env.DB_PATH||'.private/trade.sqlite'
mkdirSync(dirname(file),{recursive:true,mode:0o700})
export const db=new DatabaseSync(file)
db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS members(email TEXT PRIMARY KEY, approved INTEGER DEFAULT 0, token TEXT, expires INTEGER);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,email TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP,kind TEXT,email TEXT,body TEXT,state TEXT DEFAULT 'queued');
CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,count INTEGER,expires INTEGER);`)
export const sql=s=>db.prepare(s)
export const hash=s=>createHash('sha256').update(s).digest('hex')
export const random=()=>randomBytes(24).toString('hex')
export function member(req){
 const raw=req.cookies.trade
 if(!raw)return null
 return sql('SELECT email FROM sessions JOIN members USING(email) WHERE hash=? AND sessions.expires>? AND approved=1').get(hash(raw),Date.now())?.email||null
}
export function products(approved=false){
 const seen=new Set()
 return parse(readFileSync(process.env.DEMO_ONLY==='yes'?'data/products.example.csv':'data/products.csv'),{columns:true,bom:true,trim:true,skip_empty_lines:true}).map(({sku,name,category,image,sizes,photos,pack,cols,description,specs,type,tip,aud_ex_gst:v})=>{
 if(!/^[a-z0-9-]+$/.test(sku)||seen.has(sku)||!name||!category||!specs||type!=="range"&&!/^[-\w]+\.(jpg|png|webp)$/.test(image)||(v&&(!/^\d+(\.\d{1,2})?$/.test(v)||Number(v)<=0)))throw Error('Invalid product CSV')
 seen.add(sku)
 return {photos:photos||image||"",pack:pack||"",cols:cols||"",type,sku,name,category,image,sizes:sizes||"",description,specs,tip,...(approved&&v?{price:Number(v).toFixed(2)}:{})}
 })
}
export function limit(key,max){
 const now=Date.now()
 for(const table of ['limits','sessions'])sql('DELETE FROM '+table+' WHERE expires<=?').run(now)
 return sql('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').get(hash(key),now+600000).count<=max
}
export const mailReady=!!(env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS&&env.MAIL_FROM&&env.SALES_TO)
export async function send(to,subject,text,replyTo){
 if(!mailReady)throw Error('SMTP not configured')
 const port=Number(env.SMTP_PORT||465)
 const mail=nodemailer.createTransport({host:env.SMTP_HOST,port,secure:port===465,requireTLS:true,auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:6000,socketTimeout:12000})
 await mail.sendMail({from:env.MAIL_FROM,to,subject,text,replyTo})
}
export async function deliver(id){
 if(!mailReady)return
 const row=sql("UPDATE requests SET state='sending' WHERE id=? AND state='queued' RETURNING *").get(id)
 if(!row)return
 try{
 await send(env.SALES_TO,'High Doh Group Pty Ltd • '+row.kind+' '+id,row.body,row.email)
 sql("UPDATE requests SET state='sent' WHERE id=?").run(id)
 }catch{sql("UPDATE requests SET state='queued' WHERE id=?").run(id)}
}
