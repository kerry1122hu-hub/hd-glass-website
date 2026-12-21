import {store} from '../../lib/operations.mjs'
export default async function handler(req,res){
 const file=req.query.file
 if(typeof file!=='string'||!/^([a-f0-9]{64})\.webp$/.test(file))return res.status(404).end()
 const width=req.query.w
 if(width!==undefined&&!['640','1280','1920'].includes(width))return res.status(400).end()
 const s=store(),load=key=>s.get('images/'+key,{type:'arrayBuffer'})
 const bytes=(width&&await load(width+'/'+file))||await load(file)
 if(!bytes)return res.status(404).end()
 res.setHeader('Content-Type','image/webp')
 res.setHeader('Cache-Control','public, max-age=31536000, immutable')
 res.send(Buffer.from(bytes))
}
