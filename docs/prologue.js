import {boardingPose,cabin,heroMetres} from './sequence.js?v=31'
import {bendLeg} from './avenue-path.js?v=31'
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
 const phase=((path*28.6+4)%(frames-1)),a=phase%1
 const turn=smooth((time-3.31)/1.33)
 const listen=smooth((time-5.1)/.72)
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
 const incline=pose?.incline??0,cs=cos(incline),sn=sin(incline)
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
  lowest=min(lowest,cs*vertices[k+1]-sn*vertices[k+2])
 }
 if(detail)portraitPose(closeTime??time,!!pose)
 else update()
 actor.position.y=(.009-lowest)*(1-(pose?.blend??0))
 if(visit)return
 if(pose){
  if(pose.s<0)actor.position.y=max(actor.position.y,.003-lowest)/cs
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
function climb({s,blend,sit,hipHeight,turn,duck,lean,feet}){
 if(!blend)return
 const twist=sin(PI*turn),breath=.011*sin(5.7*s)*sit
 const drop=.748-hipHeight/heroMetres
 const base=a.setFromMatrixPosition(bones[0].world)
 move.makeTranslation(-base.x,(105-drop*100+breath*100)-base.y, -base.z)
 for(const bone of bones)bone.world.premultiply(move)
 turnBone(1,'x',lean-.045+breath*1.8)
 turnBone(3,'y',.28*twist-.27*sit)
 turnBone(head,'x',-.42*lean+.06*duck)
 turnBone(head,'y',.44*twist-.46*sit)
 for(const side of [-1,1]){
  const arm=side>0?9:13
  const reach=side>0?duck:0
  turnBone(arm,'x',-.36*reach-(side<0?.22:.43)*sit+.29*side*sin(s*6.3)*duck)
  turnBone(arm+1,'x',-.54*reach-(side<0?.72:1.05)*sit)
  turnBone(arm,'y',-side*(side<0?.56:.4)*sit)
  const i=side>0?16:20,foot=feet[+(side>0)]
  const thigh=joints[i],knee=joints[i+1],ankle=joints[i+2]
  const l=Math.hypot(knee.y-thigh.y,knee.z-thigh.z),m=Math.hypot(ankle.y-knee.y,ankle.z-knee.z)
  const h=thigh.y-drop+breath
  const [u,v]=bendLeg(foot.ankle/heroMetres,h-.194-foot.up/heroMetres,foot.toe,l,m)
  // Correct the GLB's slightly flexed bind angles before solving the chain.
  let y=h,z=0
  for(let j=0;j<3;j++){
   const point=joints[i+j],next=joints[i+j+1]
   const angle=j===2?foot.toe:(j?u+v:u)+Math.atan2(next.z-point.z,point.y-next.y)
   const mat=bones[i+j].deform
   mat.makeTranslation(100*point.x,100*y,100*z).multiply(pitch.makeRotationX(angle))
   mat.multiply(move.makeTranslation(-100*point.x,-100*point.y,-100*point.z))
   mat.scale(scale.setScalar(100))
   if(j===2)bones[i+3].deform.copy(mat)
   else {y-=cos(j?u+v:u)*(j?m:l);z-=sin(j?u+v:u)*(j?m:l)}
  }
 }
 for(let i=0;i<n;i++){
  const bone=bones[i]
  if(i<16)bone.deform.multiplyMatrices(bone.world,bone.inverse)
  if(blend<1){
   bone.deform.decompose(b,to,scale)
   bone.original.decompose(a,from,scale)
   bone.deform.compose(a.lerp(b,blend),from.slerp(to,blend),scale)
  }
 }
}
for(const bone of bones)bone.original=new Matrix4()
export function boardHero(t,x,z,exit,closeTime=null){
 if(t==null){root.visible=false;return}
 const pose=exit||boardingPose(t,true)
 const {s,run,blend,heading}=pose
 pose.incline=.125*smooth(run*6)*(1-blend)
 opening(true,exit?t*1.43:(4*(frames-1)+1-4)/28.6*run,offset,pose,null,closeTime)
 root.position.set(x+8.4+pose.x,pose.y,z-.2+pose.z)
 root.rotation.set(pose.incline,PI/2+heading-.12*smooth((t-cabin)/.93),0,'YXZ')
 shade.visible=s<.02
}

export function passenger(parent,t,exit,closeTime=null){
 if(root.parent!==parent)parent.add(root)
 boardHero(t,-8.4,.2,exit,closeTime)
}
export function visitShrine(x,z,angle,t,walk=false,nod=0,metres=1,push=0,portrait=false){
 if(root.parent!==main)main.add(root)
 opening(true,walk?t%3.5:5.6+.26*Math.sin(t*1.5),null,null,{t,nod,push},portrait?t:null)
 root.scale.setScalar(metres)
 root.position.set(x,0,z)
 root.rotation.set(0,angle,0)
}
