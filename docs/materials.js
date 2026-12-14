import {packPixels} from './texture-worker.js?v=15'
// Six packed WASM levels. During the train ride, WebGL keeps its
// existing ceiling material and streams Yuta into a GPU-only slot.
const street=['evacuees','mudra','store','infected-suited','distance','sky']
const battle=['claw','mudra','store','infected-suited','cast','sky']
const cleared=['depot','mudra','store','aisle','distance','arcade']
const shop=['depot','mudra','store','aisle','surfaces','arcade']
const entrance=['depot','mudra','train','aisle','surfaces','arcade']
const landing=['vinyl',...entrance.slice(1)]
const platform=['vinyl','mudra','train','car','surfaces','arcade']
// The exterior train atlas is no longer needed once inside the tunnel.
// Keep both faces resident in car 1. On software, move the tunnel to its standard mip.
const inTrain=['vinyl','mudra','cast','car','passenger','satsuki']
const gpuTrain=[...inTrain.slice(0,4),'surfaces','satsuki','passenger']
// After the tenth seal the hands leave the screen. Recycle the
// same slot for Oda before the platform comes into view.
const landingCast=names=>names.map(name=>name==='mudra'?'oda':name)
const arrival=landingCast(inTrain),gpuArrival=[...landingCast(gpuTrain),'officer']
const avenue=['keyaki','oda','sky','infected-suited','surfaces','cast']
const variants=['infected-female','infected-overalls']
const gpuStreet=[...street,...variants,'shinobi','hero'],gpuBattle=[...battle,...variants,'shinobi']
const gpuAvenue=[...avenue.map(x=>x==='surfaces'?'grove':x),'sedan','officer',...variants,'paving','showcase','lacquer']
const passageHD=new Map([cleared,shop,entrance,landing,platform].map(a=>[a,[...a,'shinobi']]))
passageHD.set(gpuTrain,[...gpuTrain,'shinobi','lock'])
const downloads=new Map()
const delay=()=>new Promise(resolve=>requestAnimationFrame(resolve))
function fetchArt(name){
 if(!downloads.has(name))downloads.set(name,(async()=>{
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),45000)
  try{
   const r=await fetch('./art/'+(name==='hero'||name==='shinobi'||name.startsWith('infected-')?'chapter01/':['keyaki','sedan','grove','paving','showcase','lacquer'].includes(name)?'chapter03/':name==='lock'||name==='satsuki'||name==='cast'||name==='passenger'||name==='oda'||name==='officer'?'chapter02/':'4k/')+name+'.webp?v=15',{signal:controller.signal})
   if(!r.ok)throw Error(name+' unavailable')
   return await r.blob()
  }finally{clearTimeout(timeout)}
 })().catch(e=>{console.warn(e);downloads.delete(name);return null}))
 return downloads.get(name)
}
function decoder(){
 let worker
 if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
  try{worker=new Worker(new URL('./texture-worker.js?v=15',import.meta.url),{type:'module'})}catch{}
 }
 return async(blob,mask,maxHeight)=>{
  if(!worker)return null
  try{
   return await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Decode timed out')),12000)
    worker.onerror=()=>{clearTimeout(timer);reject(Error('Atlas worker unavailable'))}
    worker.onmessage=({data})=>{
     clearTimeout(timer)
     if(data.error)reject(Error(data.error))
     else resolve(data)
    }
    try{worker.postMessage({blob,mask,maxHeight})}catch(e){clearTimeout(timer);reject(e)}
   })
  }catch{
   worker.terminate();worker=null
   return null
  }
 }
}
export function stream(api,memory,entries,gpu){
 const residents=[],unpack=decoder()
 let target=[],active=false,batch=0,pending=0
 const slab=new Uint8ClampedArray(memory,api.stripe(),4096*128*4)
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
  const maxHeight=slot===0||slot>=6||gpu()?4096:2732
  const packed=await unpack(blob,current.mask,maxHeight)
  if(target[slot]!==name)return
  const bitmap=packed?null:await decode(blob)
  const w=packed?.w??bitmap.width,h=packed?.h??bitmap.height
  const device=gpu()
  if(!device&&slot>=6){bitmap?.close?.();return}
  const valid=()=>target[slot]===name&&gpu()===device
  try{
   if(w!==4096||h>maxHeight||!valid())return
   const prior=entries.get(residents[slot])
   if(prior){
    api.linkHD(prior.id,-1,0,0)
    device?.demote(prior.id)
   }
   residents[slot]=null
   const scratch=device?0:slot
   const heap=new Uint16Array(memory,api.material(scratch),w*h)
   if(!packed){
    // Older Safari: make bounded reads and yield to the game between slices.
    const surface=document.createElement('canvas')
    surface.width=w;surface.height=64
    const ctx=surface.getContext('2d',{willReadFrequently:true})
    let start=performance.now()
    for(let y=0;y<h;y+=64){
     if(!valid())return
     const dy=Math.min(64,h-y)
     ctx.drawImage(bitmap,0,y,w,dy,0,0,w,dy)
     slab.set(ctx.getImageData(0,0,w,dy).data)
     if(current.mask===2)packPixels(slab.subarray(0,w*dy*4),heap,y*w,2)
     else api.pack(scratch,y*w,w*dy,current.mask?1:0)
     if(performance.now()-start>=3){await delay();start=performance.now()}
    }
    surface.width=surface.height=1
   }else if(!device){
    // Publish only after the last block, so a frame can never sample a
    // partially overwritten level. Split first-touch page faults, too.
    const block=4096*128
    let start=performance.now()
    for(let i=0;i<heap.length;i+=block){
     if(!valid())return
     heap.set(packed.pixels.subarray(i,i+block),i)
     if(performance.now()-start>=2){await delay();start=performance.now()}
    }
   }
   if(!valid())return
   if(device){
    if(!await device.promote(current.id,w,h,packed?.pixels??heap,valid))return
   }else api.linkHD(current.id,slot,w,h)
   residents[slot]=name;batch++
  }finally{bitmap?.close?.()}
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
  }finally{active=false}
 }
 function select(selected){
  if(gpu()&&passageHD.has(selected))selected=passageHD.get(selected)
  if(selected===target)return
  // HD textures on WebGL are keyed by texture ID. Carry them across
  // slot changes without deleting a texture just promoted in a new slot.
  if(gpu()){
   const previous=new Set(residents)
   for(const old of previous)if(old&&!selected.includes(old))gpu().demote(entries.get(old).id)
   residents.length=0
   for(const name of selected)residents.push(previous.has(name)?name:null)
  }else if(residents.length>selected.length)residents.length=selected.length
  target=selected
  const order=selected===passageHD.get(gpuTrain)?[8,3,4,5,0,2,1,6,7]:selected===gpuAvenue?[7,6,0,4,11,10,12,3,1,8,9,2,5]:selected===gpuStreet?[9,1,8,3,6,7,2,4,5,0]:selected===gpuBattle?[1,8,3,6,7,2,4,5,0]:selected.length===8?[7,6,1,0,2,4,3,5]:selected.length===7?[3,4,5,0,2,1,6]:target===street?[2,1,3,4,5,0]:[3,4,5,0,2,1]
  waiting=order.filter(i=>target[i]!==residents[i])
  pending=waiting.length;ready=false
  for(let name of selected)fetchArt(name)
  work()
 }
 function area(x,escaping=false){
  // One new 4K level per waypoint. Hysteresis keeps a short step
  // backwards from starting a second decode of the previous material.
  if(x>(target===platform||target===passageHD.get(platform)?12.7:14.2))select(platform)
  else if(x>(target===landing||target===passageHD.get(landing)?9.5:11))select(landing)
  else if(x>(target===entrance||target===passageHD.get(entrance)?5.9:7.25))select(entrance)
  else select(escaping||x>4.18?shop:gpu()?gpuStreet:street)
 }
 function prefetch(){
  for(let name of new Set([...battle,...shop,...platform]))fetchArt(name)
 }
 return {area,avenue:()=>select(gpu()?gpuAvenue:avenue),prefetch,onTrain:()=>{fetchArt('oda');if(gpu())fetchArt('officer');select(gpu()?gpuTrain:inTrain)},arrive:()=>select(gpu()?gpuArrival:arrival),fight:()=>select(gpu()?gpuBattle:battle),clear:()=>select(cleared),
  get revision(){return batch},get ready(){return ready},get total(){return target.length},get loaded(){return target.length-pending}}
}
