// Normalized UVs are independent of mip dimensions. A plate is never upscaled at load.
import {mobileDevice} from '../surface.js?v=27'
import {tex,canvas,accelerated} from '../engine.js?v=33'
// Only opt in after visual and provenance review. Missing masters must never
// trigger requests or substitute concept imagery on the public site.
const reviewed=new Set()
async function photo(key){
 if(!reviewed.has(key))return null
 const art=new Image()
 art.src=new URL('../art/chapter06/'+key+'.png',import.meta.url)
 await art.decode()
 if(art.naturalWidth<3840||art.naturalHeight<2160)throw Error('Missing native master for '+key)
 const max=mobileDevice(navigator)||!accelerated()?1536:4096
 const scale=Math.min(1,max/Math.max(art.width,art.height))
 if(scale===1)return material(art,key)
 const mip=canvas(Math.round(art.width*scale),Math.round(art.height*scale),(c,w,h)=>{
  c.imageSmoothingQuality='high'
  c.drawImage(art,0,0,w,h)
 })
 return material(mip,key)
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
 return tex(c)
}
export const ink=await photo('ink')
export const roofArt=await photo('roof')
export const stairsArt=await photo('stair')
export const labArt=await photo('lab')
export const setsReady=!!(roofArt&&stairsArt&&labArt)
