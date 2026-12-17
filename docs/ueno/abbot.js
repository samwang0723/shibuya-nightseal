import {rigFace,expression} from '../hero-mouth.js?v=53'
import {speechFor} from '../sound.js?v=32'
import {group,tex,art,flat,glow,smooth,Vector3} from '../engine.js?v=27'
import {buildSurface,surfaceMesh} from '../surface-mesh.js?v=27'
import {CLOTH} from '../finish.js?v=27'
import {spectacles} from './spectacles.js?v=54'
const model=await surfaceMesh('abbot',read=>{
 const [n,...lengths]=read(Uint32Array,5)
 return {n,actions:lengths.map(length=>({length,frames:read(Float32Array,length*n*12)}))}
},54)

const root=group(),body=group(root)
const faceRig=rigFace(body,model,'abbot')
const {rest,skin,count,clip:{n,actions}}=model
const skull=new Float32Array(16)
const finish=CLOTH|32768|524288
const {vertices,draws,update}=buildSurface(body,model,tex(art.abbot),[finish,finish])
draws.find(d=>d.type===1).o.tex=tex(art['abbot-face'])
const updateGlasses=spectacles(body)
flat(root,0,.016,0,1.46,1.22,glow,0x010309,8).noReflect=true
const face=new Vector3()
// The walk covers 1.42 m per loop. Take one pace, then bring the trailing
// foot alongside the lead foot in the opening pose of the listening shot.
export function approachMonk(t,key,clock=t){
 const u=Math.max(0,Math.min(1,(t-2.75)/1.24))
 const weight=smooth(u/.34)*smooth((1-u)/.34)
 const travel=u<.5?u*weight:1-(1-u)*weight
 return monk(0,(3.2+14.8*u)/30,0,2.52-.70*(1-travel),0,key,weight,clock)
}
export function monk(action,t,x,z,angle,key,weight=1,clock=t){
 root.visible=action!=null
 if(!root.visible)return
 root.position.set(x,0,z);root.rotation.y=angle
 const voice=speechFor('abbot')
 faceRig.pose(voice,expression(clock,2.31,voice))
 frame(action,t,weight)
 return root.localToWorld(face)
}
 const pose=new Float32Array(n*12)
 function frame(action,t,weight){
  const {length,frames}=actions[action]
  const u=Math.max(0,Math.min(length-1,t*30)),a=Math.min(length-2,Math.floor(u))
  const start=a*pose.length
  for(let i=0;i<pose.length;i++){
   const v=frames[start+i]
   pose[i]=v+(frames[start+i+pose.length]-v)*(u-a)
  }
  if(weight<1){
   const standing=actions[2].frames
   for(let i=0;i<pose.length;i++)pose[i]=standing[i]+(pose[i]-standing[i])*weight
  }
  // The listening pose has a wider stance. Keep each shoe's bind-space
  // centre aligned laterally, tapering the correction to zero at the hip.
  if(action===0&&weight>0)for(const leg of [44,48]){
   const ankle=(leg+2)*12,x=leg===44?.18:-.18
   const shoeX=m=>x*m[ankle]+.042*m[ankle+1]+.012*m[ankle+2]+m[ankle+3]
   const dx=shoeX(actions[2].frames)-shoeX(pose)
   for(let i=leg*12;i<(leg+4)*12;i+=12){
    pose[i+1]-=dx
    pose[i+3]+=1.042*dx
   }
  }
  let sole=Infinity
  for(let i=0;i<count;i++){
   const x=rest[i*4]/16000,y=rest[i*4+1]/16000,z=rest[i*4+2]/16000
   let X=0,Y=0,Z=0,sum=0
   for(let j=i*8;j<i*8+4;j++){
    const m=12*skin[j],w=skin[j+4]
    if(!w)continue
    X+=w*(x*pose[m]+y*pose[m+1]+z*pose[m+2]+pose[m+3])
    Y+=w*(x*pose[m+4]+y*pose[m+5]+z*pose[m+6]+pose[m+7])
    Z+=w*(x*pose[m+8]+y*pose[m+9]+z*pose[m+10]+pose[m+11])
    sum+=w
   }
   vertices[i*6]=X/sum;vertices[i*6+1]=Y/sum;vertices[i*6+2]=Z/sum
   sole=Math.min(sole,Y/sum)
  }
  for(let i=0;i<count;i++)vertices[i*6+1]+=.017-sole
  // Joint 5 is the skull. Convert its row-major 3x4 axes for the lining.
  for(let i=0;i<3;i++)skull[8+i]=pose[62+4*i]
  updateGlasses(pose,.017-sole)
  faceRig.finish(vertices,skull)
  update()
  const axis=k=>pose[k+1]*1.748+pose[k+2]*.073+pose[k+3]
  face.set(axis(60),axis(64)+.017-sole,axis(68))
 }
