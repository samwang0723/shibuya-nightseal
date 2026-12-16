import {boardingPose,cabin,heroMetres} from './sequence.js?v=31'
// Shadow Wayfarer and The Silent Wanderer share a skeleton and eye line.
import {Matrix4,Quaternion,Euler,Vector3} from './lib/three.core.min.js'
import {main,group,flat,glow,art,tex,smooth,PI} from './engine.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'
import {SKIN,CLOTH} from './finish.js?v=27'
import {heroSpeech} from './sound.js?v=32'
import {heroMouth} from './hero-mouth.js?v=48'
const {sin,cos,min,max}=Math
const data=await surfaceMesh('hero',read=>{
 const [n,frames]=read(Uint32Array,2)
 const [,,head]=read(Uint32Array,7),parents=read(Int32Array,n)
 const markers=read(Float32Array,9),inv=read(Float32Array,16*n),motion=read(Float32Array,7*n*(frames+1))
 const [count]=read(Uint32Array,1),digits=read(Int16Array,7*count)
 if(count%2)read(Int16Array,1)
 return {n,frames,head,parents,inv,motion,digits,markers}
},47)
const {n,frames,head,parents,inv,motion,digits,markers}=data.clip
const root=group(),actor=group(root),shade=flat(root,0,.019,0,1.12,1.03,glow,0x02050a,8)
shade.noReflect=true
const wideMouth=heroMouth(actor,data)
const {vertices,draws,update}=buildSurface(actor,data,tex(art.hero),[128|CLOTH,128|SKIN|32768])
for(const {o} of draws){
 o.radius=2.15
 // The lanterns and the cold backlight share the same highlight budget.
 o.gain=.79
 o.flags|=524288
}
// Use the supplied high-detail bust only across a camera cut. Its shoulders
// stay with the chest, while the neck blends to the same head pivot.
const close=group(actor),scan=await surfaceMesh('ronin',false,47)
const portraitMouth=heroMouth(close,scan)
const bust=buildSurface(close,scan,tex(art.ronin),[128|SKIN|32768|524288])
for(const {o} of bust.draws){o.gain=.784;o.radius=2.15}
const neckWeight=new Float32Array(scan.count),lidTravel=new Float32Array(scan.count)
for(let i=0;i<scan.count;i++){
 const x=scan.rest[i*3],y=scan.rest[i*3+1],z=scan.rest[i*3+2]
 // Settle the A-pose sleeves inside the width of the cabin seat.
 const sleeve=smooth((Math.abs(x+.005)-.15)/.089)*smooth((1.416-y)/.37)
 scan.rest[i*3]-=Math.sign(x)*.114*sleeve
 scan.rest[i*3+2]+=.053*sleeve
 const jaw=smooth((z-.022)/.039)
 neckWeight[i]=smooth((y-1.448+.032*jaw)/.068)
 if(z<.057)continue
 const side=x<-.005?-1:1,dx=side*(x+.005)-.0292
 const dy=y-1.5939-.046*dx
 // The upper lid covers most of the iris. Keep the brow and cheek fixed.
 const mask=smooth((.0155-Math.abs(dx))/.005)*smooth((.0068-dy)/.0035)*smooth((.009+dy)/.004)
 lidTravel[i]=mask*(dy+.00176)*.98
}
// A small corneal highlight tied to the iris, including across UV seams.
for(const {o,map} of bust.draws)for(let i=0;i<map.length;i+=3){
 const j=3*map[i],r=scan.rest
 if(r[j+2]<.057||Math.abs(r[j+1]-1.595)>.006)continue
 const dx=r[j]+.005-(r[j]<-.005?-.0292:.0292),dy=r[j+1]-1.594
 const pupil=Math.exp(-(dx*dx+dy*dy)/.000004)
 const glint=Math.exp(-((dx+.00155)**2+(dy-.0011)**2)/.00000069)
 o.vertices[i*2+5]=1-.27*pupil+1.94*glint
}
function portraitPose(seconds,blink,seated){
 const chest=bones[3].deform.elements,neck=bones[head].deform.elements
 const v=bust.vertices,r=scan.rest
 const turn=seated?.054*sin(seconds*1.51):0
 const ct=cos(turn),st=sin(turn)
 for(let i=0,k=0,j=0;i<scan.count;i++,k+=6,j+=3){
  const w=neckWeight[i],b=(1-w)*.01,h=w*.01
  const x=r[j],y=r[j+1]-blink*lidTravel[i],z=r[j+2]
  const u=(x+.008)*ct+(z+.024)*st-.008,d=(z+.024)*ct-(x+.008)*st-.024
  for(let a=0;a<3;a++){
   v[k+a]=b*(chest[a]*x+chest[a+4]*y+chest[a+8]*z+chest[a+12])
        +h*(neck[a]*u+neck[a+4]*y+neck[a+8]*d+neck[a+12])
  }
 }
 portraitMouth.finish(v,neck,turn)
 bust.update()
}
const bones=Array.from({length:n},(_,i)=>({
 inverse:new Matrix4().fromArray(inv,16*i),world:new Matrix4(),deform:new Matrix4()
}))
const pos=new Vector3(),next=new Vector3(),q=new Quaternion(),end=new Quaternion(),look=new Euler(),rot=new Quaternion()
const one=new Vector3(1,1,1),eye=new Vector3(),offset=new Vector3()
const {rest,skin}=data
// Each row is one welded point plus two bind-space offsets for the
// relaxed and curled poses. Never accumulate frame-to-frame deformation.
const shaped=rest.slice()
function flexHands(left,right){
 for(let j=0;j<digits.length;j+=7){
  const i=(digits[j]&65535)*4
  const curl=rest[i]>0?left:right
  const grip=max(0,(curl-.42)/.58),loose=min(1,curl/.42)-grip
  for(let k=0;k<3;k++)shaped[i+k]=rest[i+k]+Math.round((loose*digits[j+k+1]+grip*digits[j+k+4])*.5)
 }
}
function gesture(t,phase,pose,visit){
 const moving=!visit||visit.walkFrame!=null
 const reach=visit?.push||0,travel=pose?.blend||0
 const wave=sin(phase*2*PI/(frames-1))
 const stride=moving ? (visit?.running ? .66 : .41)+.07*cos(phase*4*PI/(frames-1)) : .32
 const breath=.041*sin(t*1.73)+.019*sin(t*3.24)
 const hold=pose?.sit||0
 const brace=pose?.duck||0
 const cling=.51-.19*hold+.16*brace
 const base=stride+(cling-stride)*travel
 const change=moving?.095*wave*(1-travel):.015*sin(t*1.29)
 flexHands((base+change+breath)*(1-.98*smooth(reach*1.4)),
           base-change+.035*sin(t*1.73+1.76)+.15*reach)
}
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
 if(visit?.running){
  // Carry the forearms in front of the body during the faster rooftop stride.
  const pump=.21*sin(phase*2*PI/(frames-1))
  turnBone(1,'x',.095)
  for(const side of [1,-1]){
   const i=side>0?9:13
   turnBone(i,'x',.11+side*pump)
   turnBone(i+1,'x',-.75+side*pump*.49)
   turnBone(i+1,'y',-.12*side)
  }
  for(let i=1;i<16;i++)bones[i].deform.multiplyMatrices(bones[i].world,bones[i].inverse)
 }
 const clock=closeTime??visit?.t??time
 if(visit&&visit.walkFrame==null)stand(visit)
 const speech=heroSpeech()
 wideMouth.pose(detail?null:speech,shaped)
 portraitMouth.pose(detail?speech:null)
 if(!detail)gesture(clock,phase,pose,visit)
 let lowest=Infinity
 if(pose&&pose.blend){
  if(pose.blend<1)for(const bone of bones)bone.original.copy(bone.deform)
  climb(pose)
 }
 const blink=Math.exp(-(((clock%3.85-(visit?2.43:pose?1.78:1.03))/.073)**2))
 // Sample only the sole for vertical correction during a portrait.
 const count=detail?(pose?0:feet.length):data.count
 if(!count)lowest=.009
 for(let index=0;index<count;index++){
  const i=detail?feet[index]:index,k=i*6,b=i*8,h=i*4
  const x=shaped[h]/16000,y=shaped[h+1]/16000,z=shaped[h+2]/16000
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
  const delta=y-markers[1]
  if(blink>.001&&z>.056&&Math.abs(delta)<.012){
   Y-=100*total*blink*delta*.87*smooth((.019-Math.abs(x-markers[x>0?3:0]))/.008)*smooth((.012-Math.abs(delta))/.005)
  }
  vertices[k]=X/(total*100);vertices[k+1]=Y/(total*100);vertices[k+2]=Z/(total*100)
  lowest=min(lowest,vertices[k+1])
 }
 if(detail)portraitPose(clock,blink,!!pose)
 else {wideMouth.finish(vertices,bones[head].deform.elements);update()}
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
 eye.set(-.005,markers[1],.066).applyMatrix4(bones[head].deform).multiplyScalar(.01)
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
// For each toe angle, support the actual outsole on the tread instead of
// using the heel and toe offsets of the previous character's footwear.
const sole=[[],[]]
for(const i of feet){
 const j=i*4,r=+(rest[j]>0),ankle=joints[r?18:22]
 if(rest[j+1]/16000<.064)sole[r].push(ankle.y-rest[j+1]/16000,rest[j+2]/16000-ankle.z)
}
function bootHeight(right,pitch){
 const c=cos(pitch),s=sin(pitch),points=sole[+right]
 let depth=0
 for(let i=0;i<points.length;i+=2)depth=max(depth,c*points[i]+s*points[i+1])
 return depth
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
// Stationary shots have two planted feet. Preserve the authored opening
// walk and aircraft clips, but do not freeze half a stride under a bow.
const still=new Quaternion(),roll=new Quaternion(),handTarget=new Quaternion()
const palmAxes=new Matrix4(),across=new Vector3(),back=new Vector3(),thumb=new Vector3()
const standPivot=new Vector3(),shoulder=new Vector3(),elbow=new Vector3(),wrist=new Vector3()
// Short weight transfers through the hospital doorway. Each foot holds
// its world position until its partner has landed, even at a dialogue cut.
function doorStep(travel){
 const advance=(a,b)=>smooth((travel-a)/(b-a))
 const left=advance(0,.16)+advance(.45,.75)+advance(1.05,1.19)
 const right=advance(.16,.45)+advance(.75,1.05)
 const load=.036*advance(0,.14)
 for(const i of [16,20]){
  const phase=i===16?left:right
  const distance=i===16?.30*left+.30*advance(.45,.75)-.01*advance(1.05,1.19):
    .60*right-.01*advance(.75,1.05)
  const lift=sin(PI*(phase%1))**2
  const ankle=joints[i+2].z*heroMetres+distance-travel+.052*advance(0,.18)
  plantLeg(i,joints[i].y,{ankle,toe:0,lateral:0,up:load+.047*lift},1,1)
 }
}
function stand({t,nod,push,doorTravel}){
 const settle=.004*sin(t*2.02),lean=.64*nod+.17*push+settle
 for(let i=0;i<n;i++)bones[i].deform.makeScale(100,100,100)
 if(doorTravel!=null)doorStep(doorTravel)
 roll.setFromEuler(look.set(lean,0,settle))
 for(let i=1;i<16;i++){
  standPivot.subVectors(joints[i],joints[0]).applyQuaternion(roll).add(joints[0])
  if(i===head){
   rot.setFromEuler(look.set(.5*nod+.018*sin(t*2.4),.03+.035*sin(t*1.75),.018*sin(t*1.8)))
   placeJoint(i,standPivot,still.copy(roll).multiply(rot))
  }else placeJoint(i,standPivot,roll)
 }
 for(const side of [1,-1]){
  const i=side>0?9:13,r=side>0?push:push*.19
  shoulder.copy(joints[i]).applyMatrix4(bones[i].deform).multiplyScalar(.01)
  const sway=.016*sin(2.16*t+side)
  elbow.set(.071*side,-.25,-.034+sway).lerp(axis.set(.06*side,-.10,.231),r)
  elbow.setLength(joints[i].distanceTo(joints[i+1])).add(shoulder)
  wrist.set(.032*side,-.236,.063+sway).lerp(axis.set(-.043*side,.095,.22),r)
  wrist.setLength(joints[i+1].distanceTo(joints[i+2])).add(elbow)
  placeLink(i,shoulder,elbow)
  placeLink(i+1,elbow,wrist)
  // Fingers follow the forearm at rest. On contact the palm meets
  // the door, fingers up and thumb pointing towards the middle seam.
  across.subVectors(wrist,elbow).normalize().multiplyScalar(side)
  back.set(side,0,.09).addScaledVector(across,-back.dot(across)).normalize()
  thumb.crossVectors(across,back)
  still.setFromRotationMatrix(palmAxes.makeBasis(across,back,thumb))
  if(side>0&&push>0){
   palmAxes.makeBasis(across.set(0,1,0),back.set(0,0,-1),thumb.set(-1,0,0))
   still.slerp(handTarget.setFromRotationMatrix(palmAxes),smooth((r-.55)/.45))
  }
  placeJoint(i+2,wrist,still)
 }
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
 turnBone(head,'y',.44*twist-.46*sit-.2*swing+.054*sin(1.51*s)*sit)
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
 const doorTravel=walk?.doorTravel
 const walkFrame=walk&&doorTravel==null?(walk.distance==null?t*28.6+4:8+(frames-1)*walk.distance/(walkStride*metres)):undefined
 opening(true,walkFrame!=null?0:5.6+.26*Math.sin(t*1.5),null,null,{t,nod,push,walkFrame,doorTravel,running:!!walk?.running},portrait?t:null)
 root.scale.setScalar(metres)
 root.position.set(x,0,z)
 root.rotation.set(0,angle,0)
}
