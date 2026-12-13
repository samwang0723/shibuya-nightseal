// Preload compressed files while the prologue plays. Only six full-size
// material levels are resident. Other areas use their ordinary mip chains.
const street=['claw','mudra','store','creatures','distance','evacuees']
const shop=['depot','mudra','store','aisle','surfaces','arcade']
const platform=['depot','mudra','train','car','surfaces','arcade']
const downloads=new Map()
const delay=()=>new Promise(resolve=>setTimeout(resolve,0))
function fetchArt(name){
 if(!downloads.has(name))downloads.set(name,(async()=>{
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),45000)
  try{
   const r=await fetch('./art/4k/'+name+'.webp?v=4',{signal:controller.signal})
   if(!r.ok)throw Error(name+' unavailable')
   return await r.blob()
  }finally{clearTimeout(timeout)}
 })().catch(e=>{console.warn(e);downloads.delete(name);return null}))
 return downloads.get(name)
}
export function stream(api,memory,entries,gpu){
 const residents=[]
 let target=[],active=false,batch=0,pending=0
 const slab=new Uint8ClampedArray(memory,api.stripe(),4096*128*4)
 const surface=document.createElement('canvas')
 const ctx=surface.getContext('2d',{willReadFrequently:true})
 async function decode(blob){
  if(typeof createImageBitmap==='function')return createImageBitmap(blob)
  const url=URL.createObjectURL(blob)
  try{
   const img=new Image()
   img.src=url;await img.decode();return img
  }finally{URL.revokeObjectURL(url)}
 }
 async function promote(name,slot){
  const current=entries.get(name)
  if(!current)return
  const blob=await fetchArt(name)
  if(!blob||target[slot]!==name)return
  const bitmap=await decode(blob)
  try{
   const {width:w,height:h}=bitmap
   if(w!==4096||h>(slot===0?4096:2732)||target[slot]!==name)return
   const prior=entries.get(residents[slot])
   if(prior){
    api.linkHD(prior.id,-1,0,0)
    gpu()?.upload(prior.id,prior.w,prior.h,prior.source)
   }
   residents[slot]=null
   // The GPU keeps its own resident copies. Reuse one upload buffer for
   // all slots on that path instead of retaining a second full set.
   const device=gpu(),scratch=device?0:slot
   // A strip at a time keeps peak scratch memory below 3 MiB.
   surface.width=w;surface.height=128
   for(let y=0;y<h;y+=128){
    const dy=Math.min(128,h-y)
    ctx.drawImage(bitmap,0,y,w,dy,0,0,w,dy)
    slab.set(ctx.getImageData(0,0,w,dy).data)
    api.pack(scratch,y*w,w*dy,current.mask?1:0)
    if(y%1024===896)await delay()
   }
   if(device!==gpu())return
   if(device)device.upload(current.id,w,h,new Uint16Array(memory,api.material(scratch),w*h))
   else api.linkHD(current.id,slot,w,h)
   residents[slot]=name;batch++
  }finally{bitmap.close?.()}
 }
 let waiting=[],ready=false
 async function work(){
  if(active)return
  active=true
  try{
   while(waiting.length){
    const slot=waiting.shift(),name=target[slot]
    if(residents[slot]!==name){
     try{await promote(name,slot)}catch(e){console.warn('Using standard texture',name,e)}
    }
    pending=waiting.length
   }
   ready=true
  }finally{active=false;surface.width=1;surface.height=1}
 }
 function area(x){
  const selected=x>19?platform:x>4.18?shop:street
  if(selected===target)return
  target=selected
  waiting=(target===street?[2,1,3,4,5,0]:[4,3,5,0,2,1]).filter(i=>target[i]!==residents[i])
  pending=waiting.length;ready=false
  for(let name of selected)fetchArt(name)
  work()
 }
 function prefetch(){
  for(let name of new Set([...shop,...platform]))fetchArt(name)
 }
 return {area,prefetch,get revision(){return batch},get ready(){return ready},get loaded(){return 6-pending}}
}
