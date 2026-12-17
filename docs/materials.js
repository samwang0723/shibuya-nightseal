import {flights} from './avenue-path.js?v=27'
import {packPixels,readStrip} from './texture-worker.js?v=27'
// Software keeps six packed levels. WebGL can also promote dedicated
// face maps without taking a slot from a train or shrine surface.
export const faceArt={'yuta-face':'chapter02','abbot-face':'chapter05'}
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
const gpuTrain=[...inTrain.slice(0,4),'surfaces','satsuki','passenger','yuta-face','lock']
// After the tenth seal the hands leave the screen. Recycle the
// same slot for Oda before the platform comes into view.
const landingCast=names=>names.map(name=>name==='mudra'?'oda':name)
const arrival=landingCast(inTrain),gpuArrival=[...landingCast(gpuTrain.slice(0,-1)),'officer','rainbound']
const avenue=['keyaki','oda','sky','infected-suited','surfaces','cast']
const variants=['infected-female','infected-overalls']
const gpuStreet=[...street,...variants,'hero','ronin'],gpuBattle=[...battle,...variants]
const gpuAvenue=[...avenue.map(x=>x==='surfaces'?'grove':x),'sedan','officer',...variants,'paving','showcase','lacquer','oda-prop','hall']
const restRoad=[...gpuAvenue.slice(0,-1),'rainbound']
const battleRoad=[...gpuAvenue.slice(0,-1),'mudra']
const motorRoad=[...battleRoad.filter(name=>name!=='sedan'),'traffic-kei','traffic-taxi','traffic-sedan','traffic-van']
const roadCPU=avenue.map(x=>x==='surfaces'?'mudra':x)
// Keep the phone's working set tied to the visible section of the route.
// Each packed 2048² mip chain costs at most 10.67 MiB. Fetch one at a time.
// Use the passenger's standard body texture on phones. Both portraits
// stay resident through the platform cut, even with thunder in the car.
const siblings=['cast','yuta-face','satsuki']
const hall=['hall','officer','oda',...siblings]
const outside=['officer','keyaki','grove','paving','showcase']
// The opening walk and reverse angle share the same five slots. Reclaim
// both actor levels for the first-person view after the prologue.
const streetPOV=['mudra','store','infected-suited','evacuees']
const mobileLevels=new Map([
 [gpuStreet,['hero','ronin',...streetPOV.slice(1)]],
 [gpuBattle,['mudra','cast','infected-suited','infected-female','infected-overalls']],
 [gpuTrain,['lock','car',...siblings,'mudra']],
 [gpuArrival,['officer','oda',...siblings,'rainbound']],
 [restRoad,['rainbound',...outside.slice(1)]],
 [battleRoad,['officer','keyaki','grove','sedan','paving']],
 [motorRoad,['mudra','cast','infected-suited','infected-female','infected-overalls']]
])
const openingStreet=['roppongi','officer','neon','store','grove']
const fourth=['roppongi','officer','neon','mudra','cast']
const trial=['master','roppongi','mudra','cast','officer']
const rescue=['bluebird','airliner','officer','hero','aerial']
// The entire conversation keeps both close-ups resident across cuts.
const cabinCast=rescue.map(name=>name==='hero'?'ronin':name==='officer'?'rainbound':name)
const elevations=['bars','marche','karaoke','hakata','cement']
const streetHD=[...fourth,'store','grove',...elevations],trialHD=[...trial,'neon','store','grove',...elevations]
const flightHD=[...rescue,'ronin','rainbound','roppongi','neon',...elevations]
const fourthAssets=['roppongi','master','bluebird','aerial','airliner','neon',...elevations]
// The 4096-square seal needs a GPU slot of its own. Carry it through
// the final answer (clear) and release it when walking resumes.
const thunderAreas=new Set([gpuBattle,cleared,gpuTrain,battleRoad,motorRoad,streetHD,trialHD,fourth,trial])
const localArt=['karamon','cedars','ishi','hinoki','abbot','kotodama','prajna']
export const uenoArt=['abbot-face',...localArt,'grove','hero','ronin','bluebird','airliner']
const escort=['officer','rainbound','oda','lacquer','cast']
uenoArt.push(...escort)
const outsideGate=['karamon','hero','bluebird','ronin','rainbound','abbot-face','abbot']
const civilians=['commuter','student','staff']
export const hospitalArt=['ward','patient','coldcase','hero','ronin','bluebird','airliner','aerial','mudra','thunder','lock','kotodama','prajna',...civilians,'infected-suited',...variants,...escort,'oda-prop','paving','keyaki','cement','bars']
const zones={
 air:['ronin','rainbound','cast','airliner','bluebird','aerial'],
 roof:['ward','bluebird','officer','hero','aerial','airliner','cement'],
 stair:['lock','cast','officer','infected-suited','mudra',...variants,'thunder','oda-prop'],
 lab:['patient','coldcase','cast','officer','rainbound','infected-suited','hero',...variants,'mudra','thunder','kotodama','prajna'],
 dawn:[...civilians,'paving','keyaki','bars','infected-suited','infected-female']
}
const mobileZones=Object.fromEntries(Object.entries(zones).map(([k,v])=>[k,v.slice(0,6)]))
// During the joint push, use the distant case's mobile slot for the hero.
// The case returns to HD when the camera enters the lab.
const labDoor=mobileZones.lab.map(name=>name==='coldcase'?'hero':name)
const insideGate=['hinoki','kotodama','prajna','abbot-face','abbot','ronin','ishi']
// Load the bow before the abbot finishes speaking, after the last lesson.
const farewell=insideGate.map(name=>name==='prajna'?'hero':name)
const none=[]
const downloads=new Map()
const delay=()=>new Promise(resolve=>requestAnimationFrame(resolve))
function atlasPath(name,mobile){
 if(faceArt[name])return './art/'+(mobile?'mobile':faceArt[name])+'/'+name+'.webp?v=54'
 if(name==='hero'||name==='ronin')return './art/'+(mobile?'mobile':'chapter01')+'/'+name+'.webp?v=47'
 if(civilians.includes(name))return './art/'+(mobile?'mobile':'chapter06')+'/'+name+'.webp?v=41'
 if(name==='patient'||name==='coldcase')return './art/'+(mobile?'mobile':'chapter06')+'/'+name+'.webp?v=35'
 if(name==='ward')return './art/'+(mobile?'mobile':'chapter06')+'/ward.webp?v=33'
 if(localArt.includes(name))return './art/'+(mobile?'mobile':'chapter05')+'/'+name+'.webp?v=27'
 if(!mobile&&name==='thunder')return './art/chapter01/thunder.jpg?v=27'
 if(fourthAssets.includes(name))return './art/'+(mobile?'mobile':'chapter04')+'/'+name+'.webp?v=23'
 if(mobile)return './art/mobile/'+name+'.webp?v=20'
 const folder=name.startsWith('infected-')?'chapter01':
  name.startsWith('traffic-')||['keyaki','sedan','grove','paving','showcase','lacquer','oda-prop','hall'].includes(name)?'chapter03':
  ['lock','satsuki','cast','passenger','oda','officer','rainbound'].includes(name)?'chapter02':'4k'
 return './art/'+folder+'/'+name+'.webp?v=18'
}
function fetchArt(name,mobile=false){
 if(!mobile&&downloads.has(name))return downloads.get(name)
 const request=(async()=>{
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),45000)
  try{
   const r=await fetch(atlasPath(name,mobile),{signal:controller.signal})
   if(!r.ok)throw Error(name+' unavailable')
   return await r.blob()
  }finally{clearTimeout(timeout)}
 })().catch(e=>{console.warn(e);if(!mobile)downloads.delete(name);return null})
 if(!mobile)downloads.set(name,request)
 return request
}
function decoder(){
 let worker
 if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
  try{worker=new Worker(new URL('./texture-worker.js?v=27',import.meta.url),{type:'module'})}catch{}
 }
 return async(blob,mask,maxHeight,width)=>{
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
    try{worker.postMessage({blob,mask,maxHeight,width})}catch(e){clearTimeout(timer);reject(e)}
   })
  }catch{
   worker.terminate();worker=null
   return null
  }
 }
}
export function stream(api,memory,entries,gpu,mobile=false){
 const width=mobile?2048:4096
 const residents=[],unpack=decoder()
 let selection,target=[],active=false,batch=0,pending=0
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
  const blob=await fetchArt(name,mobile)
  if(!blob||target[slot]!==name)return
  const maxHeight=mobile?2048:slot===0||slot>=6||gpu()?4096:2732
  const packed=await unpack(blob,current.mask,maxHeight,width)
  if(target[slot]!==name)return
  const bitmap=packed?null:await decode(blob)
  const w=packed?.w??bitmap.width,h=packed?.h??bitmap.height
  const device=gpu()
  if(!device&&slot>=6){bitmap?.close?.();return}
  const valid=()=>target[slot]===name&&gpu()===device
  try{
   if(w!==width||h>maxHeight||!valid())return
   const prior=entries.get(residents[slot])
   if(prior){
    api.linkHD(prior.id,-1,0,0)
    device?.demote(prior.id)
   }
   residents[slot]=null
   const scratch=device?0:slot
   const heap=packed&&device?null:new Uint16Array(memory,api.material(scratch),w*h)
   if(!packed){
    // Older Safari: make bounded reads and yield to the game between slices.
    const surface=document.createElement('canvas')
    surface.width=w;surface.height=64
    const ctx=surface.getContext('2d',{willReadFrequently:true})
    let start=performance.now()
    for(let y=0;y<h;y+=64){
     if(!valid())return
     const dy=Math.min(64,h-y)
     slab.set(readStrip(ctx,bitmap,y,w,dy,current.mask))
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
  const needsThunder=gpu()&&thunderAreas.has(selected)
  if(mobile)selected=gpu()?(mobileLevels.get(selected)??selected):none
  if(selected===selection)return
  selection=selected
  target=needsThunder?[...selected,'thunder']:selected
  // HD textures on WebGL are keyed by texture ID. Carry them across
  // slot changes without deleting a texture just promoted in a new slot.
  if(gpu()){
   const previous=new Set(residents)
   for(const old of previous)if(old&&!target.includes(old))gpu().demote(entries.get(old).id)
   residents.length=0
   for(const name of target)residents.push(previous.has(name)?name:null)
  }else if(residents.length>selected.length)residents.length=selected.length
  const order=mobile||selected.length<6||selected===uenoArt||Object.values(zones).includes(selected)||selected===streetHD||selected===trialHD||selected===flightHD?selected.map((_,i)=>i):selected===gpuTrain?[8,3,2,7,4,5,0,1,6]
   :selected===motorRoad?[14,15,16,17,13,12,6,0,4,10,9,11,3,1,7,8,2,5]
   :(selected===gpuAvenue||selected===battleRoad||selected===restRoad)?[14,7,6,0,4,13,11,10,12,3,1,8,9,2,5]
   :selected===gpuStreet?[8,9,1,3,6,7,2,4,5,0]
   :selected===gpuBattle?[1,3,6,7,2,4,5,0]
   :selected===gpuArrival?[9,8,7,2,1,0,4,3,5,6]
   :selected===street?[2,1,3,4,5,0]:[3,4,5,0,2,1]
  if(needsThunder)order.splice(1,0,selected.length)
  waiting=order.filter(i=>target[i]!==residents[i])
  pending=waiting.length;ready=false
  if(!mobile)for(let name of target)fetchArt(name)
  work()
 }
 function area(x,escaping=false){
  // One new 4K level per waypoint. Hysteresis keeps a short step
  // backwards from starting a second decode of the previous material.
  if(x>(target===platform?12.7:14.2))select(platform)
  else if(x>(target===landing?9.5:11))select(landing)
  else if(x>(target===entrance?5.9:7.25))select(entrance)
  else select(escaping||x>4.18?shop:gpu()?gpuStreet:street)
 }
 function prefetch(){
  if(mobile)return
  for(let name of new Set([...battle,...shop,...platform]))fetchArt(name)
 }
 function onTrain(){
  if(!mobile){fetchArt('oda');if(gpu())fetchArt('officer')}
  select(gpu()?gpuTrain:inTrain)
 }
 function enterAvenue(s=0,fight=-1){
  if(fight>=5&&gpu())return select(restRoad)
  if(!mobile)return select(gpu()?gpuAvenue:avenue)
  // Avoid repeatedly switching groups while backing up near the final stairs.
  select(s>=(target===outside?16:flights[1])?outside:hall)
 }
 function fallback(){
  // Cancel an in-flight GPU promotion. Software uses its permanent mip chains.
  residents.length=0
  select(none)
 }
 function hospital(name,entering=false){
  if(!gpu())return select(none)
  if(!mobile)return select(zones[name])
  select(name==='lab'&&entering?labDoor:mobileZones[name])
 }
 return {area,prefetch,onTrain,fallback,hospital,avenue:enterAvenue,
  afterPrologue(){if(mobile&&gpu())select(streetPOV)},
  ueno:(inside,leaving=false)=>select(!gpu()?none:!mobile?uenoArt:!inside?outsideGate:leaving?farewell:insideGate),
  fourth:(boss=false,flying=false,wave=false,close=false)=>select(!mobile&&gpu()
   ?(flying?flightHD:boss?trialHD:streetHD):(flying?(close?cabinCast:rescue):boss?trial:wave?fourth:openingStreet)),
  road:traffic=>select(gpu()?(traffic?motorRoad:battleRoad):roadCPU),
  arrive:()=>select(gpu()?gpuArrival:arrival),fight:()=>select(gpu()?gpuBattle:battle),clear:()=>select(cleared),
  get revision(){return batch},get ready(){return ready},get blocking(){return !mobile&&!ready},get total(){return target.length},get loaded(){return target.length-pending}}
}
