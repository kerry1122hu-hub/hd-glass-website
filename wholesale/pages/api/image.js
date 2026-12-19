import {store} from '../../lib/operations.mjs'
export default async function handler(req,res){
 const file=req.query.file
 if(typeof file!=='string'||!/^([a-f0-9]{64})\.webp$/.test(file))return res.status(404).end()
 const bytes=await store().get('images/'+file,{type:'arrayBuffer'})
 if(!bytes)return res.status(404).end()
 res.setHeader('Content-Type','image/webp')
 res.setHeader('Cache-Control','public, max-age=31536000, immutable')
 res.send(Buffer.from(bytes))
}
