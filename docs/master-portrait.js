import {bindFace,prepareFace} from './hero-mouth.js?v=53'
import {glints} from './silver-eyes.js?v=61'
import * as engine from './engine.js?v=27'
import {mobileDevice} from './surface.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'
import {SKIN} from './finish.js?v=27'
const {group,loadImage,smooth,tex}=engine

// Both UV batches span the entire body. Repack only the surviving points
// once. This skips skinning and normal generation for the original head.
function coat(root,source,material){
 const remap=new Int32Array(source.count).fill(-1),ids=[],parts=[]
 for(const {n,map,faces,type} of source.parts){
  const chart=new Int32Array(n).fill(-1),uv=[],keep=[]
  const y=k=>source.rest[4*map[3*faces[k]]+1]
  for(let i=0;i<faces.length;i+=3){
   if(Math.min(y(i),y(i+1),y(i+2))>=1.628*16000)continue
   for(let k=i;k<i+3;k++){
    const u=faces[k],m=3*u,id=map[m]
    if(remap[id]<0){remap[id]=ids.length;ids.push(id)}
    if(chart[u]<0){
     chart[u]=uv.length/3
     uv.push(remap[id],map[m+1],map[m+2])
    }
    keep.push(chart[u])
   }
  }
  if(keep.length)parts.push({type,n:uv.length/3,map:new Uint16Array(uv),faces:new Uint16Array(keep)})
 }
 const count=ids.length,rest=new Float32Array(count*4),skin=new Uint8Array(count*8)
 for(let i=0;i<count;i++){
  const j=ids[i]
  rest.set(source.rest.subarray(4*j,4*j+4),4*i)
  skin.set(source.skin.subarray(8*j,8*j+8),8*i)
  // Tuck only the final rim of the collar inside the new neck. Retain the
  // original weights so the coat still follows both moving shoulders.
  const y=rest[4*i+1]/16000
  const tuck=.46*smooth((y-1.613)/.015)
  rest[4*i]*=1-tuck
  rest[4*i+2]-=tuck*(rest[4*i+2]+.019*16000)
 }
 const model={count,rest,skin,parts,clip:source.clip}
 const shell=buildSurface(root,model,material.tex,[material.flags])
 for(const {o} of shell.draws){o.gain=.85;o.radius=2.2;o.visible=false}
 return {model,...shell}
}

export async function masterPortrait(parent,model,body){
 const software=engine.accelerated?.()===false
 const folder=software||mobileDevice(globalThis.navigator??{})?'mobile':'chapter04'
 const [scan,image]=await Promise.all([
  surfaceMesh('silver',false,61),loadImage('./art/'+folder+'/silver.webp?v=61')
 ])
 const face=prepareFace(scan,'silver')
 const root=group(parent)
 root.visible=false
 const features=bindFace(root,face)
 // Match the engine's recovery mip budget on the fixed-size software heap.
 const atlas=software?engine.canvas(512,512,c=>c.drawImage(image,0,0,512,512)):image
 const {vertices,draws,update}=buildSurface(root,scan,tex(atlas),[128|SKIN|32768|524288])
 for(const {o} of draws){o.gain=.85;o.radius=2.2}
 const light=glints(draws,scan.rest),torso=coat(parent,model,body[0].o)
 // The new scan is already registered in metres in the master's bind
 // space. Keep the jaw on the skull while the nape follows the neck.
 const r=scan.rest,weights=new Float32Array(scan.count)
 for(let i=0;i<scan.count;i++){
  const jaw=smooth((r[3*i+2]-.05)/.035)
  weights[i]=smooth((r[3*i+1]-1.62+.036*jaw)/.051)
 }
 return {
  coat:torso,
  show(active){
   root.visible=active
   for(const {o} of torso.draws)o.visible=active
  },
  pose(voice,eye){
   features.pose(voice,eye)
   light(eye)
  },
  finish(p,skull,lift){
   for(let i=0,k=0,j=0;i<scan.count;i++,k+=6,j+=3){
    const w=weights[i],x=r[j],y=r[j+1],z=r[j+2]
    for(let d=0,m=48;d<3;d++,m+=4){
     const neck=p[m]*x+p[m+1]*y+p[m+2]*z+p[m+3]
     const head=p[m+12]*x+p[m+13]*y+p[m+14]*z+p[m+15]
     vertices[k+d]=neck+w*(head-neck)
    }
    vertices[k+1]+=lift
   }
   features.finish(vertices,skull)
   update()
  }
 }
}
