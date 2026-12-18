import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const folder='video-400000'
const bytes=Buffer.concat(readdirSync(folder).filter(name=>name.startsWith('part-')).sort().map(name=>readFileSync(folder+'/'+name)))
if(createHash('sha256').update(bytes).digest('hex')!=='0bb174ced5cc9ff1a77cb00b1de12414c13b098984b76605d92a6a378e19ad9c')throw Error('Incomplete factory video')
writeFileSync('public/media/houde-tour.mp4',bytes)
