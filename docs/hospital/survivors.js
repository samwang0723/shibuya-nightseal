// Only the last street scene uses the three civilian rigs. Their original
// Walking clips supply a relaxed arm pose, with no stride or root motion.
import {Matrix4,Vector3,Quaternion,Euler} from '../lib/three.core.min.js'
import {art,tex,group,flat,glow,smooth} from '../engine.js?v=33'
import {SKIN} from '../finish.js?v=27'
import {surfaceMesh,buildSurface} from '../surface-mesh.js?v=27'
import {survivorHands} from './survivor-hands.js?v=59'
import {streetPeople} from './staging.js?v=41'
import {rigFace,expression} from '../hero-mouth.js?v=53'
import {speechFor} from '../sound.js?v=32'

function rig(read){
 const [n]=read(Uint32Array,1),drivers=read(Uint32Array,11)
 const parents=read(Int32Array,n),bind=read(Float32Array,7*n)
 const bones=Array.from(parents,(parent,j)=>({
  parent,pivot:new Vector3().fromArray(bind,7*j),
  rest:new Quaternion().fromArray(bind,7*j+3),
  turn:new Euler(0,0,0,'YXZ'),matrix:new Matrix4()
 }))
 // Express elbow and wrist gestures in the relaxed pose's axes. The
 // source bind pose has its arms horizontal, so these axes differ.
 for(const b of bones){
  if(b.parent>=0)b.rest.premultiply(bones[b.parent].rest)
  b.inverse=b.rest.clone().invert()
 }
 return {bones,hands:survivorHands(bones,drivers),head:drivers[4],angles:Array.from(drivers.subarray(0,5),i=>bones[i].turn)}
}
const q=new Quaternion(),offset=new Vector3()
function pose({bones,angles,hands},time,i,rise,speech,key,t){
 const [waist,ribs,chest,neck,head]=angles
 const slump=1-rise,look=smooth((rise-.27)/.73)
 const breath=rise*Math.sin(time*(2.4+.2*i)+i*2.1),shift=rise*Math.sin(time*1.45+2*i)
 const turn=i===0?.23:i===1?-.26:-.095
 waist.set(.205*slump+.007*breath,turn*.21*look,.011*shift)
 ribs.set(.073*slump-.015*breath,0,0)
 chest.set(.071*slump-.012*breath,0,0)
 neck.set(.075*slump,turn*.3*look,.017*shift)
 head.set(.21*slump-.055*look+.028*breath+.031*speech,turn*.49*look+.05*shift,-.038*turn)
 hands(i,rise,time,breath,shift,key,t)
 // Each local delta rotates about its rest pivot in bind axes. The
 // parent transform then carries both the pivot and the child along.
 for(const {parent,pivot,rest,turn,matrix} of bones){
  q.setFromEuler(turn).multiply(rest)
  if(parent>=0)q.premultiply(bones[parent].inverse)
  offset.copy(pivot).applyQuaternion(q).multiplyScalar(-1).add(pivot)
  matrix.makeRotationFromQuaternion(q).setPosition(offset)
  if(parent>=0)matrix.premultiply(bones[parent].matrix)
 }
}

async function civilian({name,x,z,yaw}){
 const data=await surfaceMesh('hospital/'+name,rig,54)
 const root=group(),face=rigFace(root,data,name)
 const {count,rest,skin,clip}=data
 const {vertices,draws,update}=buildSurface(root,data,tex(art[name]),[128|SKIN|32768])
 const shade=flat(root,0,.002,0,1.1,.72,glow,0x01050c,8|16)
 shade.noReflect=true
 root.position.set(x,.014,z);root.rotation.y=yaw
 const matrices=clip.bones.map(b=>b.matrix.elements)
 function animate(time,i,{rise,pulse},key,t){
  const voice=speechFor(name),speech=voice?.open||0
  face.pose(voice,expression(time,i+1.65,voice,1-smooth(rise/.71)))
  pose(clip,time,i,rise,speech,key,t)
  for(let j=0,h=0,k=0,s=0;j<count;j++,h+=4,k+=6,s+=8){
   const x=rest[h]/16000,y=rest[h+1]/16000,z=rest[h+2]/16000
   let X=0,Y=0,Z=0
   for(let b=0;b<4;b++){
    const w=skin[s+b+4]
    if(!w)break
    const m=matrices[skin[s+b]]
    X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
    Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
    Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
   }
   vertices[k]=X/255;vertices[k+1]=Y/255;vertices[k+2]=Z/255
  }
  face.finish(vertices,matrices[clip.head])
  update()
  for(const {o} of draws)o.gain=.70+.4*pulse
 }
 return {root,draws,animate}
}
const people=await Promise.all(streetPeople.map(civilian))
export function survivors(time,positions,key,t){
 for(const [i,person] of people.entries()){
  const slot=positions?.[i]
  person.root.visible=!!slot?.human
  if(person.root.visible)person.animate(time,i,slot,key,t)
 }
}
