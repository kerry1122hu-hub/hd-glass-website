// Uploaded masters are served intact when enlarged. Legacy static assets have no derivatives.
export function responsive(file,sizes='(max-width: 760px) 100vw, 55vw'){
 if(!/^[0-9a-f]{64}\.webp$/.test(file))return {}
 return {sizes,srcSet:[640,1280,1920,3840].map(w=>(
  (w===3840?'/images/'+file:'/api/image?file='+file+'&w='+w)+' '+w+'w'
 )).join(', ')}
}
