// Normalized UVs are independent of mip dimensions. A plate is never upscaled at load.
import {mobileDevice} from '../surface.js?v=27'
import {tex,canvas,accelerated,loadImage} from '../engine.js?v=33'
// The four approved repaints retain their actual source dimensions.
// These are not the UHD frame captures in docs/film.
export const plates={ink:[1254,1254],roof:[1672,941],stair:[1672,941],lab:[1672,941]}
async function photo(key){
 const art=await loadImage(new URL('../art/hospital/'+key+'.png?v=36',import.meta.url))
 try{
  const [w,h]=plates[key]
  if(art.width!==w||art.height!==h)throw Error('Unexpected hospital plate: '+key)
  const max=mobileDevice(navigator)||!accelerated()?1536:4096
  const scale=Math.min(1,max/Math.max(w,h))
  if(scale===1)return material(art,key)
  const mip=canvas(Math.round(w*scale),Math.round(h*scale),(c,w,h)=>{
   c.imageSmoothingQuality='high'
   c.drawImage(art,0,0,w,h)
  })
  const id=material(mip,key)
  mip.width=mip.height=1
  return id
 }finally{art.close?.()}
}
export function material(art,key){
 if(key!=='ink')return tex(art)
 // Density to optical coverage. Preserve the translucent edges of each capillary.
 const c=canvas(art.width,art.height,x=>x.drawImage(art,0,0))
 const x=c.getContext('2d'),a=x.getImageData(0,0,c.width,c.height),v=a.data
 const lut=Array.from({length:256},(_,i)=>Math.round(249*Math.pow(Math.max(0,1-i/251),.65)))
 for(let j=0;j<v.length;j+=4){
  const depth=lut[v[j]]
  v[j]=66-.225*depth;v[j+1]=28-.081*depth;v[j+2]=53-.109*depth;v[j+3]=depth
 }
 x.putImageData(a,0,0)
 const id=tex(c)
 c.width=c.height=1
 return id
}
// Release each bitmap and temporary canvas before decoding the next one.
export const ink=await photo('ink')
export const roofArt=await photo('roof')
export const stairsArt=await photo('stair')
export const labArt=await photo('lab')
