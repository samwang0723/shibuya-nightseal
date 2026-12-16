import {boardingPose,cabin,heroMetres} from './sequence.js?v=31'
// Both cameras follow the same walking skeleton. Swap surfaces at the cut.
import {Matrix4,Quaternion,Euler,Vector3} from './lib/three.core.min.js'
import {main,group,flat,glow,art,tex,smooth,PI} from './engine.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'
import {SKIN,CLOTH} from './finish.js?v=27'
const {sin,cos,min,max}=Math
const data=await surfaceMesh('hero',read=>{
 const [n,frames]=read(Uint32Array,2)
 const [,,head]=read(Uint32Array,7),parents=read(Int32Array,n)
 read(Float32Array,9)
 return {n,frames,head,parents,inv:read(Float32Array,16*n),motion:read(Float32Array,7*n*(frames+1))}
})
const {n,frames,head,parents,inv,motion}=data.clip
const root=group(),actor=group(root),shade=flat(root,0,.019,0,1.12,1.03,glow,0x02050a,8)
shade.noReflect=true
const {vertices,draws,update}=buildSurface(actor,data,tex(art.hero),[128|CLOTH,128|SKIN|32768])
for(const {o} of draws){
 o.radius=2.15
 // The lanterns and the cold backlight share the same highlight budget.
 o.gain=.79
 o.flags|=524288
}
// The close-up scan carries its own UVs. Keep its rigid facial features
// together while the collar blends smoothly between the chest and head.
const close=group(actor),scan=await surfaceMesh('ronin',false,39)
const bust=buildSurface(close,scan,tex(art.ronin),[128|SKIN|32768|524288])
for(const {o} of bust.draws)o.gain=.835
const headWeight=Float32Array.from({length:scan.count},(_,i)=>smooth((scan.rest[i*3+1]-1.445)/.084))
function portraitPose(seconds,seated){
 const chest=bones[3].deform.elements,neck=bones[head].deform.elements
 const v=bust.vertices,r=scan.rest
 const turn=seated?.054*sin(seconds*1.51):0
 const ct=cos(turn),st=sin(turn)
 for(let i=0,k=0,j=0;i<scan.count;i++,k+=6,j+=3){
  const w=headWeight[i],b=(1-w)*.01,h=w*.01
  const x=r[j],y=r[j+1],z=r[j+2]
  const u=(x+.008)*ct+(z+.024)*st-.008,d=(z+.024)*ct-(x+.008)*st-.024
  for(let a=0;a<3;a++){
   v[k+a]=b*(chest[a]*x+chest[a+4]*y+chest[a+8]*z+chest[a+12])
        +h*(neck[a]*u+neck[a+4]*y+neck[a+8]*d+neck[a+12])
  }
 }
 bust.update()
}
const bones=Array.from({length:n},(_,i)=>({
 inverse:new Matrix4().fromArray(inv,16*i),world:new Matrix4(),deform:new Matrix4()
}))
const pos=new Vector3(),next=new Vector3(),q=new Quaternion(),end=new Quaternion(),look=new Euler(),rot=new Quaternion()
const one=new Vector3(1,1,1),eye=new Vector3(),offset=new Vector3()
const {rest,skin}=data
// Preserve the same ground correction without animating an entire hidden
// character. Seated close-ups are already fixed to the cabin floor.
const feet=Uint16Array.from(Array.from({length:data.count},(_,i)=>i).filter(i=>rest[4*i+1]<.19*16000))
root.visible=false
export const entranceEnd=6.8
export function opening(show,time,player,pose=null,visit=null,closeTime=null){
 shade.visible=true;root.visible=show
 root.scale.setScalar(pose?heroMetres:1)
 if(!show)return
 const detail=closeTime!==null||(!pose&&!visit&&time>=3.39)
 close.visible=detail
 for(const {o} of draws)o.visible=!detail
 const stop=3.55,dt=max(0,min(.64,time-stop))
 const path=pose?time:min(time,stop)+dt*(1-dt/1.28)
 const phase=(pose?boardingFrame(pose):visit?.walkFrame??(path*28.6+4))%(frames-1),a=phase%1
 const turn=pose?0:smooth((time-3.31)/1.33)
 const listen=pose?0:smooth((time-5.1)/.72)
 for(let i=0;i<n;i++){
  const p=(n*(1+Math.floor(phase))+i)*7,r=p+n*7
  const b=bones[i]
  pos.fromArray(motion,p).lerp(next.fromArray(motion,r),a)
  q.fromArray(motion,p+3).slerp(end.fromArray(motion,r+3),a)
  if(i===head){
   look.set(.086-.118*turn+.056*listen+.014*sin(3*time),-.12+.39*turn-.235*listen,.026*sin(2*time),'YXZ')
   if(visit)look.set(visit.nod+.026*sin(visit.t*2.4),.03+.035*sin(visit.t*1.75),.024*sin(visit.t*1.8))
   q.multiply(rot.setFromEuler(look))
  }
  if(i===3)pos.y+=.39*turn*sin(time*2.93)
  b.world.compose(pos,q,one)
  if(parents[i]>=0)b.world.premultiply(bones[parents[i]].world)
  b.deform.multiplyMatrices(b.world,b.inverse)
 }
 if(visit?.push){
  turnBone(1,'x',.22*visit.push)
  for(const j of [9,13]){
   turnBone(j,'x',-(j===9?1.42:.43)*visit.push)
   turnBone(j+1,'x',-.28*visit.push)
   turnBone(j+2,'x',1.28*visit.push)
  }
  for(const bone of bones)bone.deform.multiplyMatrices(bone.world,bone.inverse)
 }
 let lowest=Infinity
 if(pose&&pose.blend){
  if(pose.blend<1)for(const bone of bones)bone.original.copy(bone.deform)
  climb(pose)
 }
 const blink=visit?Math.exp(-(((visit.t%3.85-2.43)/.073)**2)):pose?pose.sit*Math.exp(-(((pose.s-9.48)/.069)**2)):Math.exp(-(((time-4.88)/.069)**2))
 const count=detail?(pose?0:feet.length):data.count
 if(!count)lowest=.009
 for(let index=0;index<count;index++){
  const i=detail?feet[index]:index,k=i*6,b=i*8,h=i*4
  const x=rest[h]/16000,y=rest[h+1]/16000,z=rest[h+2]/16000
  let X=0,Y=0,Z=0,total=0
  for(let j=0;j<4;j++){
   const w=skin[b+4+j]
   if(!w)break
   const m=bones[skin[b+j]].deform.elements
   X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
   Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
   Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
   total+=w
  }
  const delta=y-1.6116
  if(blink>.001&&z>.056&&Math.abs(delta)<.012){
   Y-=100*total*blink*delta*.87*smooth((.019-Math.abs(Math.abs(x+.009)-.029))/.008)*smooth((.012-Math.abs(delta))/.005)
  }
  vertices[k]=X/(total*100);vertices[k+1]=Y/(total*100);vertices[k+2]=Z/(total*100)
  lowest=min(lowest,vertices[k+1])
 }
 if(detail)portraitPose(closeTime??time,!!pose)
 else update()
 actor.position.y=(.009-lowest)*(1-(pose?.blend??0))
 if(visit)return
 if(pose){
  // A boot remains grounded during both handoffs to the walking clip.
  if(pose.blend<1)actor.position.y=(.004-lowest-pose.y/heroMetres)*smooth((1-pose.blend)/.08)
  return
 }
 root.position.set(.46-.113*path,0,5.16-path*1.31)
 root.rotation.set(0,PI+.086,0)
 if(time<3.39){
  const pan=smooth(time/3.39)
  player.set(root.position.x+.99-.691*pan,1.127+.114*pan,root.position.z+3.36-.52*pan)
  return [Math.atan2(player.x-root.position.x,player.z-root.position.z),-.073+.012*pan]
 }
 const press=smooth((time-3.39)/3.12)
 eye.set(-.01,1.589,.065).applyMatrix4(bones[head].deform).multiplyScalar(.01)
 actor.localToWorld(eye)
 const yaw=PI+.479-.157*press,distance=.488-.107*press
 offset.set(sin(yaw)*distance,.004-.011*press,cos(yaw)*distance)
 player.copy(eye).add(offset)
 return [yaw,-.019+.014*press]
}

// Overlay the boarding performance on the supplied rig. Rest pivots are in
// metres, animation transforms in centimetres. The weights and UVs never change.
const joints=bones.map(b=>new Vector3().setFromMatrixPosition(b.inverse.clone().invert()))
const pivot=new Matrix4(),move=new Matrix4(),pitch=new Matrix4(),turnTo=new Matrix4()
const from=new Quaternion(),to=new Quaternion(),a=new Vector3(),b=new Vector3(),scale=new Vector3()
function turnBone(i,axis,amount){
 const p=a.setFromMatrixPosition(bones[i].world)
 pivot.makeTranslation(p.x,p.y,p.z)
 pivot.multiply(axis==='x'?pitch.makeRotationX(amount):turnTo.makeRotationY(amount))
 pivot.multiply(move.makeTranslation(-p.x,-p.y,-p.z))
 for(let j=i;j<n;j++){
  let k=j
  while(k>i)k=parents[k]
  if(k===i)bones[j].world.premultiply(pivot)
 }
}
// The walk advances 1.574 m per loop. At these mid-stance frames the
// planted shoe is directly beneath the hip. Match that point to each path.
const walkStride=1.574
function boardingFrame(pose){
 const cycle=frames-1
 const phase=pose.exiting?15.5+cycle*(pose.groundDistance-.105)/(walkStride*heroMetres):
  30.4+cycle*(pose.x+2.97)/(walkStride*heroMetres)
 return (phase%cycle+cycle)%cycle
}
const hipPoint=new Vector3(),kneePoint=new Vector3(),footPoint=new Vector3()
function placeJoint(i,point,orientation){
 const bind=joints[i],mat=bones[i].deform
 mat.compose(a.copy(point).multiplyScalar(100),orientation,one)
 mat.multiply(move.makeTranslation(-100*bind.x,-100*bind.y,-100*bind.z))
 mat.scale(scale.setScalar(100))
}
function placeLink(i,source,target){
 const rest=a.subVectors(joints[i+1],joints[i]).normalize()
 const direction=b.subVectors(target,source).normalize()
 placeJoint(i,source,from.setFromUnitVectors(rest,direction))
}
// Support points on the underside of each exported boot, relative to its
// ankle. As the heel lifts, load moves from the flat sole onto the toe.
function bootHeight(right,pitch){
 const c=cos(pitch),s=sin(pitch)
 return right?max(.187*c+.132*s,.184*c+.174*s,.18*c+.196*s):
  max(.1893*c+.122*s,.187*c+.144*s,.1846*c+.165*s,.18*c+.174*s)
}
const axis=new Vector3(),pole=new Vector3(),boot=new Quaternion()
function plantLeg(i,h,foot,blend,plant){
 const thigh=joints[i],knee=joints[i+1],ankle=joints[i+2]
 const l=thigh.distanceTo(knee),m=knee.distanceTo(ankle)
 const x=ankle.x+foot.lateral/heroMetres
 const y=foot.up/heroMetres+.004+bootHeight(i===16,foot.toe)
 hipPoint.set(thigh.x,h,0)
 footPoint.set(x,y,foot.ankle/heroMetres)
 const yaw=foot.yaw??0
 boot.setFromEuler(look.set(foot.toe,yaw,0,'YXZ'))
 // Blend the two endpoints before solving. Interpolating the knee
 // independently shortens the shin at the cut from the walk.
 if(blend<1){
  hipPoint.lerp(a.copy(thigh).applyMatrix4(bones[i].original).multiplyScalar(.01),1-blend)
  const original=bones[i+2].original
  footPoint.lerp(a.copy(ankle).applyMatrix4(original).multiplyScalar(.01),1-plant)
  original.decompose(a,from,scale)
  boot.slerp(from,1-plant)
 }
 // Project a forward-facing knee pole onto the plane normal to the leg.
 // Follow the toe through the turn without letting the knee fold inward.
 const angle=yaw*.69+(i===16?.067:-.067)
 const d=axis.subVectors(footPoint,hipPoint).length()
 axis.multiplyScalar(1/d)
 pole.set(sin(angle),0,cos(angle))
 pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const along=(d*d+l*l-m*m)/(2*d)
 kneePoint.copy(hipPoint).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(max(0,l*l-along*along)))
 placeLink(i,hipPoint,kneePoint)
 placeLink(i+1,kneePoint,footPoint)
 placeJoint(i+2,footPoint,boot)
 bones[i+3].deform.copy(bones[i+2].deform)
}
function climb({s,blend,sit,hipHeight,turn,duck,lean,feet,exiting}){
 // Use a relaxed passing pose for the torso. Do not keep cycling the
 // walking arms while the legs are planted on a tread or inside the cabin.
 for(let i=0;i<16;i++){
  const k=(14*n+i)*7,bone=bones[i]
  bone.world.compose(pos.fromArray(motion,k),q.fromArray(motion,k+3),one)
  if(parents[i]>=0)bone.world.premultiply(bones[parents[i]].world)
 }
 const twist=sin(PI*turn),breath=.008*sin(5.7*s)*sit
 const drop=.748-hipHeight/heroMetres
 const base=a.setFromMatrixPosition(bones[0].world)
 move.makeTranslation(-base.x,(105-drop*100+breath*100)-base.y,-base.z)
 for(let i=0;i<16;i++)bones[i].world.premultiply(move)
 const swing=.53*Math.tanh((feet[1].ahead-feet[0].ahead)*1.72)*(1-sit)
 turnBone(1,'x',lean-.045+breath*1.8)
 turnBone(3,'y',.28*twist-.27*sit+.2*swing)
 turnBone(head,'x',-.42*lean+.06*duck)
 turnBone(head,'y',.44*twist-.46*sit-.2*swing)
 for(const side of [-1,1]){
  const arm=side>0?9:13
  const reach=side>0?duck:0
  turnBone(arm,'x',side*swing*(1-.52*reach)-.36*reach-(side<0?.22:.43)*sit)
  turnBone(arm+1,'x',-.54*reach-.22*Math.abs(swing)-(side<0?.72:1.05)*sit)
  turnBone(arm,'y',-side*(side<0?.56:.4)*sit)
  const i=side>0?16:20
  const lock=!exiting&&side>0?smooth((s+.43)/.18):blend
  plantLeg(i,joints[i].y-drop+breath,feet[+(side>0)],blend,lock)
 }
 for(let i=0;i<16;i++){
  const bone=bones[i]
  bone.deform.multiplyMatrices(bone.world,bone.inverse)
  if(blend<1){
   // Interpolate anatomical pivot positions. Matrix translations alone
   // would rotate the boots about the model origin during the handoff.
   bone.deform.decompose(b,to,scale)
   bone.original.decompose(a,from,scale)
   const p=joints[i]
   a.copy(p).applyMatrix4(bone.original)
   b.copy(p).applyMatrix4(bone.deform)
   bone.deform.compose(a.lerp(b,blend),from.slerp(to,blend),scale)
   bone.deform.multiply(move.makeTranslation(-p.x,-p.y,-p.z))
  }
 }
}
for(const bone of bones)bone.original=new Matrix4()
export function boardHero(t,x,z,exit,closeTime=null){
 if(t==null){root.visible=false;return}
 const pose=exit||boardingPose(t,true)
 const {s,heading}=pose
 opening(true,t,offset,pose,null,closeTime)
 root.position.set(x+8.4+pose.x,pose.y,z-.2+pose.z)
 root.rotation.set(0,PI/2+heading-.12*smooth((t-cabin)/.93),0,'YXZ')
 shade.visible=pose.exiting?s>1.38:s<.02
}

export function passenger(parent,t,exit,closeTime=null){
 if(root.parent!==parent)parent.add(root)
 boardHero(t,-8.4,.2,exit,closeTime)
}
export function visitShrine(x,z,angle,t,walk=false,nod=0,metres=1,push=0,portrait=false){
 if(root.parent!==main)main.add(root)
 // The hero's exported walk covers 1.574 m per cycle before scene scaling.
 // Frame 8 is double support. Only the actual loop may wrap, even when
 // a tracking shot lasts longer than the original prologue entrance.
 const walkFrame=walk?(walk.distance==null?t*28.6+4:8+(frames-1)*walk.distance/(walkStride*metres)):undefined
 opening(true,walk?0:5.6+.26*Math.sin(t*1.5),null,null,{t,nod,push,walkFrame},portrait?t:null)
 root.scale.setScalar(metres)
 root.position.set(x,0,z)
 root.rotation.set(0,angle,0)
}
