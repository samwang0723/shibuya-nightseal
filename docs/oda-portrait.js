import {bindFace,prepareFace} from './hero-mouth.js?v=53'
import {Matrix4} from './lib/three.core.min.js'
import {officerHead} from './officer-fit.js?v=43'
import {Vector3,group,tex,art,smooth,indexedVariant} from './engine.js?v=27'
import {SKIN} from './finish.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'

// The two ground-level cuts must switch geometry and lens on the same frame.
export const platformClose=t=>t>=24.24&&t<26.35
export const streetClose=t=>t>=9.86&&t<18.97
const mark=new Vector3()
let anchor
export const odaMark=()=>anchor.getWorldPosition(mark)
const scan=await surfaceMesh('rainbound',false,40),atlas=tex(art.rainbound)
const skull=officerHead(scan)
const fullFace=prepareFace(scan,'oda'),headFace=prepareFace(skull,'oda')
function weights(data){
 const w=new Float32Array(data.count*2)
 for(let i=0;i<data.count;i++){
  const x=data.rest[i*3],y=data.rest[i*3+1]
  w[2*i]=smooth((y-.56)/.054)*smooth((.169-Math.abs(x))/.034)
  w[2*i+1]=smooth((x-.166)/.061)*smooth((.477-y)/.243)
 }
 return w
}
const hat=weights(skull),coat=weights(scan)

// Keep the original animated cuff attached to the hand carrying the phone.
// This index range shares the coat's deformed vertices and normals.
function phoneSleeve({o,map},data){
 const faces=[]
 for(let i=0;i<o.indices.length;i+=3){
  let hit=true
  for(let j=i;j<i+3;j++){
   const id=map[o.indices[j]*3],bone=data.skin[8*id]
   if((bone!==9&&bone!==10)||data.rest[id*7+1]>.287*30000)hit=false
  }
  if(hit)faces.push(o.indices[i],o.indices[i+1],o.indices[i+2])
 }
 const sleeve=indexedVariant(o,faces)
 sleeve.normals=o.normals
 sleeve.radius=o.radius
 sleeve.visible=false
 return sleeve
}

function fittedHead(hip,actor,clip){
 const root=group(hip),features=bindFace(root,headFace)
 root.name="RainboundHead"
 const {vertices,draws,update}=buildSurface(root,skull,atlas,[128|SKIN|32768])
 for(const {o} of draws){o.radius=1.08;o.gain=.89}
 const neck=new Matrix4(),face=new Matrix4()
 return (show,voice,eye)=>{
  root.visible=show
  if(!show)return
  features.pose(voice,eye)
  // Sample the actual GLB neck and head, even when the running clip
  // bypasses the dialogue rig entirely. Both transforms are hip-local.
  const a=clip.attachment(neck,actor.transforms[1].pose,4)
  const b=clip.attachment(face,actor.transforms[2].pose,5)
  for(let i=0,j=0,k=0;i<skull.count;i++,j+=3,k+=6){
   const w=hat[i*2]
   const x=skull.rest[j],y=skull.rest[j+1],z=skull.rest[j+2]
   for(let d=0;d<3;d++){
    const n=a[d]*x+a[d+4]*y+a[d+8]*z+a[d+12]
    const f=b[d]*x+b[d+4]*y+b[d+8]*z+b[d+12]
    vertices[k+d]=n+w*(f-n)
   }
  }
  features.finish(vertices,b)
  update()
 }
}
export function uniform(chest,head,phoneArm,actor,data,clip){
 const {draws}=actor
 const wear=fittedHead(chest.parent,actor,clip)
 const portrait=group(chest),features=bindFace(portrait,fullFace)
 const {vertices,draws:panels,update}=buildSurface(portrait,scan,atlas,[128|SKIN|32768])
 for(const {o} of panels){o.gain=.89;o.radius=1.08}
 portrait.visible=false
 const sleeve=phoneSleeve(draws[0],data)
 const elbow=new Vector3()
 return (active,calling,voice,eye)=>{
  anchor=head
  wear(!active,voice,eye)
  portrait.visible=active
  sleeve.visible=active&&calling
  for(const {o} of draws)o.visible=!active
  if(!active)return
  features.pose(voice,eye)
  head.updateMatrix()
  const m=head.matrix.elements,r=scan.rest
  if(calling)elbow.copy(phoneArm.elbow.position).applyQuaternion(phoneArm.arm.quaternion).add(phoneArm.arm.position)
  for(let i=0,j=0,k=0,h=0;i<scan.count;i++,j+=3,k+=6,h+=2){
   const x=r[j],y=r[j+1],z=r[j+2]
   const w=coat[h],a=x,b=y-head.position.y,c=z-head.position.z
   const lift=calling?coat[h+1]:0
   vertices[k]=x+w*(m[0]*a+m[4]*b+m[8]*c+m[12]-x)+lift*(elbow.x-.253)
   vertices[k+1]=y+w*(m[1]*a+m[5]*b+m[9]*c+m[13]-y)+lift*(elbow.y-.22)
   vertices[k+2]=z+w*(m[2]*a+m[6]*b+m[10]*c+m[14]-z)+lift*(elbow.z+.014)
  }
  features.finish(vertices,m)
  update()
 }
}
