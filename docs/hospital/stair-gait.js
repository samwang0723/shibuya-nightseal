import {leadPoint,flightSteps} from './path.js?v=36'
import {bendLeg} from '../avenue-path.js?v=31'

const {PI,sin,cos,min,max,sqrt}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
const hipOffset=.104,hipDrop=.0594,hipAhead=.0223,upper=.4351,lower=.367

// Anchor a boot in world space, including the curved landing. The ankle
// is behind the centre of the sole. Keep its heel off the riser behind it.
function anchor(n,side){
 const p=leadPoint(n+.5),yaw=PI+p.angle
 const s=sin(yaw),c=cos(yaw),flight=max(0,Math.floor(n/flightSteps))
 const level=flight*10+max(0,min(10,n-flight*flightSteps+1))
 return {x:p.x+c*.113*side-s*.068,z:p.z-s*.113*side-c*.068,
  y:-.17*level,yaw}
}

// One boot is pinned for a complete step. Lift the trailing foot, carry it
// past the lower riser and only then lower the sole onto the next tread.
function boot(n,u,side,stance){
 if(side===stance)return {...anchor(n,side),pitch:0,plant:1}
 const a=anchor(n-1,side),b=anchor(n+1,side)
 const levelGround=a.y===b.y
 const q=levelGround?u:max(0,min(1,(u-.045)/.91)),arc=sin(PI*q)**2
 const travel=ease(levelGround?q:q*1.12),level=anchor(n,stance).y
 const y=mix(a.y,level,ease((q-.27)/.28))+(b.y-level)*ease((q-.665)/.335)
 return {x:mix(a.x,b.x,travel),z:mix(a.z,b.z,travel),yaw:mix(a.yaw,b.yaw,travel),
  y:y+.095*arc,pitch:.39*arc,
  plant:1-ease(arc*8)}
}

// The stance anchor remains fixed when the route curves under the body.
// Keep the hip within both leg spans, with a small weight shift over the
// supporting leg. All character dimensions are in the GLB's metre scale.
export function stairStride(step){
 const n=Math.floor(step),u=step-n,stance=n%2?1:-1
 const p=leadPoint(step),yaw=PI+p.angle,s=sin(yaw),c=cos(yaw)
 const swing=sin(PI*u),sway=.026*stance*swing
 const local=step%flightSteps
 const flat=ease((local-9.2)/1.65)*ease((flightSteps-local)/1.1)
 // On the landing the stride lengthens. Centre the pelvis over the
 // ankles to avoid snapping to full extension at the outside of a turn.
 const back=-.054-.037*flat
 let height=.761+(.026+.02*flat)*swing*swing+.107*flat
 const feet=[-1,1].map(side=>{
  const f=boot(n,u,side,stance),dx=f.x-p.x,dz=f.z-p.z
  const x=dx*c-dz*s,z=dx*s+dz*c
  const lateral=x-hipOffset*side-sway,ahead=z-hipAhead-back
  const ankle=f.y+.111-p.y
  height=min(height,hipDrop+ankle+sqrt(max(0,(upper+lower-.003)**2-ahead*ahead-lateral*lateral)))
  return {x,z,lateral,ahead,ankle,heading:f.yaw-yaw,pitch:f.pitch,plant:f.plant}
 })
 const turn=leadPoint(step+1).angle-p.angle
 return {feet,height,sway,back,turn,beat:stance*sin(PI*(u-.5))}
}

export function stairPose(step,stride){
 const {feet,height,sway,back,turn,beat}=stairStride(step)
 return (hip,chest,head,limbs,contact)=>{
  contact.visible=false
  hip.position.set(sway,height,back)
  chest.rotation.x=.058+.036*stride
  chest.rotation.y=-.045+.024*stride*beat+.14*turn
  chest.rotation.z-=.52*sway+.025*turn
  head.rotation.y+=.34*turn
  for(const {side,thigh,shin,foot,shade} of limbs){
   const f=feet[+(side>0)]
   const drop=height-hipDrop-f.ankle
   const roll=Math.atan2(f.lateral,drop)
   const [a,b]=bendLeg(f.ahead,Math.hypot(f.lateral,drop),0,upper,lower)
   thigh.rotation.set(a,0,roll,'ZXY')
   shin.rotation.set(b,0,0)
   foot.rotation.set(-a-b,f.heading,-roll,'XZY')
   foot.rotateX(f.pitch)
   shade.visible=f.plant>0
   shade.position.set(f.x,f.ankle-.102,f.z+.06)
   shade.scale.set(.51,.4,1)
   shade.opacity=.85*f.plant
  }
 }
}
