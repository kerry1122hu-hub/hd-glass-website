import {useState} from 'react'

function encode(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onerror=()=>reject(Error('读取图片失败'))
  reader.onload=()=>resolve(reader.result)
  reader.readAsDataURL(blob)
 })
}
export async function convert(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>30000000)throw Error('请选择不超过 30 MB 的 JPG、PNG 或 WebP 图片')
 const bitmap=await createImageBitmap(file)
 try{
  const c=document.createElement('canvas')
  const ratio=Math.min(1,3840/Math.max(bitmap.width,bitmap.height))
  if(ratio===1&&file.type==='image/webp'&&file.size<=3600000)return encode(file)
  c.width=Math.max(1,Math.round(bitmap.width*ratio))
  c.height=Math.max(1,Math.round(bitmap.height*ratio))
  const ctx=c.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(bitmap,0,0,c.width,c.height)
  for(const quality of [0.96,0.93,0.90,0.87]){
   let blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',quality))
   if(blob?.type!=='image/webp'&&file.type!=='image/png')blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',quality))
   if(blob&&blob.size<=3600000)return encode(blob)
  }
  throw Error('高清版超过 3.6 MB，请先裁剪图片或选择较小尺寸')
 }finally{bitmap.close()}
}
export function Photo({src,alt,min=1600}){
 const [size,set]=useState(null)
 return <div><a href={src} target="_blank" rel="noreferrer"><img src={src} alt={alt} onLoad={({currentTarget:img})=>set([img.naturalWidth,img.naturalHeight])}/></a>
 {size&&<div>{size.join(' × ')} px {size[0]<min&&<strong style={{color:'#9c4d18'}}> · 放大可能不清晰</strong>}</div>}</div>
}
