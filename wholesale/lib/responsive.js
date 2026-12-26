import {arrivalPhotos} from './arrivalDetails.js'
import dimensions from './dimensions.json'
// Static variants are generated only for the ten approved gallery images.
export function responsive(file,sizes='(max-width: 760px) 100vw, 55vw'){
 if(Object.hasOwn(arrivalPhotos,file)){
  const max=dimensions[file].width
  const widths=[400,640,800,1200].filter(w=>w<=max)
  return {sizes,srcSet:widths.map(w=>'/images/'+(w===max?file:file.replace('.webp','-'+w+'.webp'))+' '+w+'w').join(', ')}
 }
 if(!/^[0-9a-f]{64}\.webp$/.test(file))return {}
 return {sizes,srcSet:[640,1280,1920,3840].map(w=>(
  (w===3840?'/images/'+file:'/api/image?file='+file+'&w='+w)+' '+w+'w'
 )).join(', ')}
}
