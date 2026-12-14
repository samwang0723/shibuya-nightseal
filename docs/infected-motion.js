// Blender sampled at 30 Hz. Keep one set of curves per skeleton, even when
// the same participant moves between near and distant surfaces.
let actions,loading
export function prepareActions(){
 if(actions)return
 if(!loading)loading=fetch('./infected-motion.bin?v=19').then(async response=>{
  if(!response.ok)throw Error('Missing infected motion')
  const bytes=await response.arrayBuffer()
  let at=0
  const parsed=[60,52,52].map(count=>{
   const [n,...sizes]=new Uint32Array(bytes,at,5)
   if(n!==count)throw Error('Incompatible infected skeleton')
   at+=20
   return sizes.map(frames=>{
    const data=new Float32Array(bytes,at,7*n*frames)
    at+=data.byteLength
    return {frames,data}
   })
  })
  if(at!==bytes.byteLength)throw Error('Invalid action file')
  actions=parsed
 }).catch(error=>{console.warn('Using native walking clips',error);loading=null})
 return loading
}
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function mixer(type,n){
 const layers=Array.from({length:4},()=>({}))
 const result={layers,used:0}
 function add(index,u,weight){
  if(weight<=0)return
  const {frames,data}=actions[type][index]
  if(!frames)return
  const frame=u*(frames-1),a=Math.min(frames-2,Math.floor(frame))
  const layer=layers[result.used++]
  layer.data=data;layer.start=a*7*n;layer.alpha=frame-a;layer.weight=weight
 }
 return function sample(m,dead){
  result.used=0
  if(actions&&m){
   const {cycle,pace,clock,hit}=m
   const free=hit<0?1:1-ease(hit/.14)*ease((1.1-hit)/.26)
   const sprint=ease((pace-1.55)/1.08)*free
   add(0,cycle%1,sprint)
   // Only an unobstructed walker scans the road. Screams are staggered
   // while waiting for the file ahead to move, never on every carrier.
   const scan=type===2
   const seconds=scan?6.7:2.8,local=clock%(scan?10.8:8.7)
   const window=ease(local/.36)*ease((seconds-local)/.39)
   const accent=free*window*(scan?ease(pace/.9)*(1-sprint):1-ease(pace/.5))
   add(1,local/seconds,accent)
   if(type===1&&hit>=0&&hit<1.05){
    add(2,.13+.68*hit/1.05,ease(hit/.19)*ease((1.05-hit)/.37))
   }
   add(3,Math.min(1,dead),ease(dead/.32))
  }
  return result
 }
}
