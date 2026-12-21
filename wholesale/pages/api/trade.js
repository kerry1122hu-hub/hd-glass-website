import {handle} from '../../lib/operations.mjs'
export const config={api:{bodyParser:{sizeLimit:'5mb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 try{res.json(await handle(req,res))}
 catch(e){res.status(e.http||503).json({message:e.http?e.message:'Service unavailable. Please try again.'})}
}
