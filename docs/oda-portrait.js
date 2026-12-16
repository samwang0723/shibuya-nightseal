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
const weights=new Float32Array(scan.count*5)
const {abs,exp}=Math
const bell=t=>exp(-t*t)
for(let i=0,j=0,k=0;i<scan.count;i++,j+=3,k+=5){
 const x=scan.rest[j],y=scan.rest[j+1],z=scan.rest[j+2]
 const front=smooth((z-.076)/.041)
 // The bill and ears stay rigid with the skull. Blend only the exposed neck.
 weights[k]=smooth((y-.56)/.054)*smooth((.169-abs(x))/.034)
 const jaw=front*bell(x/.045)*smooth((.667-y)/.009)*smooth((y-.59)/.037)
 weights[k+1]=.010*jaw
 const eye=front*bell((abs(x)-.032)/.021)
 weights[k+2]=.0049*eye*bell((y-.748)/.006)
 weights[k+3]=.0027*eye*bell((y-.763)/.009)
 weights[k+4]=smooth((x-.166)/.061)*smooth((.477-y)/.243)
}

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

const skull=officerHead(scan)
function fittedHead(hip,actor,clip){
 const root=group(hip)
 root.name="RainboundHead"
 const {vertices,draws,update}=buildSurface(root,skull,atlas,[128|SKIN|32768])
 for(const {o} of draws){o.radius=1.08;o.gain=.89}
 const neck=new Matrix4(),face=new Matrix4()
 return (show,speech,blink,concern)=>{
  root.visible=show
  if(!show)return
  // Sample the actual GLB neck and head, even when the running clip
  // bypasses the dialogue rig entirely. Both transforms are hip-local.
  const a=clip.attachment(neck,actor.transforms[1].pose,4)
  const b=clip.attachment(face,actor.transforms[2].pose,5)
  for(let i=0,j=0,k=0;i<skull.count;i++,j+=3,k+=6){
   const h=skull.source[i]*5,w=weights[h],jaw=weights[h+1]*speech
   const x=skull.rest[j],y=skull.rest[j+1]-jaw-weights[h+2]*blink+weights[h+3]*concern
   const z=skull.rest[j+2]-.24*jaw
   for(let d=0;d<3;d++){
    const n=a[d]*x+a[d+4]*y+a[d+8]*z+a[d+12]
    const f=b[d]*x+b[d+4]*y+b[d+8]*z+b[d+12]
    vertices[k+d]=n+w*(f-n)
   }
  }
  update()
 }
}
export function uniform(chest,head,phoneArm,actor,data,clip){
 const {draws}=actor
 const wear=fittedHead(chest.parent,actor,clip)
 const portrait=group(chest)
 const {vertices,draws:panels,update}=buildSurface(portrait,scan,atlas,[128|SKIN|32768])
 for(const {o} of panels){o.gain=.89;o.radius=1.08}
 portrait.visible=false
 const sleeve=phoneSleeve(draws[0],data)
 const elbow=new Vector3()
 return (active,calling,speech,blink,concern)=>{
  anchor=head
  wear(!active,speech,blink,concern)
  portrait.visible=active
  sleeve.visible=active&&calling
  for(const {o} of draws)o.visible=!active
  if(!active)return
  head.updateMatrix()
  const m=head.matrix.elements,r=scan.rest
  if(calling)elbow.copy(phoneArm.elbow.position).applyQuaternion(phoneArm.arm.quaternion).add(phoneArm.arm.position)
  for(let i=0,j=0,k=0,h=0;i<scan.count;i++,j+=3,k+=6,h+=5){
   const x=r[j],y=r[j+1],z=r[j+2]
   const w=weights[h],jaw=weights[h+1]*speech
   const a=x,b=y-head.position.y-jaw-weights[h+2]*blink+weights[h+3]*concern,c=z-head.position.z-.24*jaw
   const lift=calling?weights[h+4]:0
   vertices[k]=x+w*(m[0]*a+m[4]*b+m[8]*c+m[12]-x)+lift*(elbow.x-.253)
   vertices[k+1]=y+w*(m[1]*a+m[5]*b+m[9]*c+m[13]-y)+lift*(elbow.y-.22)
   vertices[k+2]=z+w*(m[2]*a+m[6]*b+m[10]*c+m[14]-z)+lift*(elbow.z+.014)
  }
  update()
 }
}
