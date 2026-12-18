import {products} from '../lib/store.mjs'
import {quoteItems} from '../lib/variants.js'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const all=products(), lines=quoteItems(all), dimensions=JSON.parse(readFileSync('lib/dimensions.json'))
assert.equal(new Set(lines.map(p=>p.sku)).size,lines.length)
for(const p of all){
 assert(!('price' in p))
 if(!p.sizes)continue
 assert(p.cols.split(';').length===2&&p.pack&&p.specs)
 const pictures=p.photos.split('|')
 assert(pictures.length>=3&&pictures[0]===p.image)
 for(const file of pictures)assert(dimensions[file]?.width&&existsSync('public/images/'+file),file)
 for(const row of quoteItems([p]))assert(row.capacity&&row.height&&!row.height.includes('undefined'),row.name)
}
console.log(all.length,'catalogue entries,',lines.length,'unique order lines')
