// These shared bodies belong only to the perpendicular street. The original
// four police units, their light animation and both vehicle LODs stay intact.
import {Group,group,art,tex,flat,glow,quality} from './engine.js?v=20'
import {PAINT} from './finish.js?v=20'
import {surfaceMesh,buildSurface} from './surface-mesh.js?v=20'
import {instance} from './patrol.js?v=20'

// The road extends along X, centred on Z=-9. Leave a clear central corridor.
export const placements=[
 ['kei',11,-14.44,.27],['taxi',14,-3.4,2.56],['sedan',19,-14.9,-.14],
 ['van',22,-3.62,3.32],['taxi',27,-14.41,.53],['sedan',31,-3.53,2.77],
 ['van',35,-15.08,-.21],['kei',39,-3.16,3.19],['kei',43,-14.39,1.04],
 ['taxi',47,-3.84,.24],['sedan',52,-14.65,-.36],['van',58,-3.55,2.63],
 ['kei',61,-14.6,.05],['sedan',76,-3.47,2.8],['taxi',78,-14.76,.38]
]
const lengths={kei:3.4,taxi:4.43,sedan:4.79,van:3.79}
async function load(name){
 const tag='traffic-'+name
 const img=new Image()
 img.src='./art/'+tag+'.webp?v=18'
 const [near,far]=await Promise.all([surfaceMesh(tag),surfaceMesh(tag+'-far'),img.decode()])
 art[tag]=img
 const id=tex(img)
 const make=data=>buildSurface(new Group(),data,id,[PAINT]).draws[0].o
 return [make(near),make(far)]
}
function park(parent,[near,far],name,x,z,angle){
 const car=group(parent,x,0,z)
 car.rotation.y=angle
 const full=instance(car,near),reduced=instance(car,far)
 full.reflectionMesh=reduced
 const length=lengths[name]
 flat(car,0,.021,0,length*1.54,3.31,glow,0x020508,8).opacity=.98
 for(const a of [-1,1])for(const b of [-1,1])
  flat(car,length*.303*a,.025,.74*b,1.12,.66,glow,0x010306,8).opacity=.96
 return (s,fourth)=>{
  const distance=Math.hypot(s-x,z+9)
  car.visible=!fourth&&distance<47
  if(!car.visible)return
  full.visible=distance<(quality==='auto'?10.8:17)
  reduced.visible=!full.visible
 }
}
// Decode after leaving the station, outside the rendering loop. Only one pair of
// meshes and one albedo resident per model, however many are parked.
export function fleet(){
 const models=new Map(),updates=[]
 const ready=Promise.all(Object.keys(lengths).map(async name=>{
  const meshes=await load(name).catch(error=>console.warn("Traffic streaming",name,error))
  if(!meshes)return
  await new Promise(resolve=>requestAnimationFrame(resolve))
  models.set(name,meshes)
 })).catch(error=>console.warn('Traffic streaming',error))
 return parent=>{
  ready.then(()=>{
   for(const [name,x,z,a] of placements){
    if(models.has(name))updates.push(park(parent,models.get(name),name,x,z,a))
   }
  })
  return (s,fourth)=>{
   for(const update of updates)update(s,fourth)
   return updates.length>0
  }
 }
}
