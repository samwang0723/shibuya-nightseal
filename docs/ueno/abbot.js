import {jaw} from '../sound.js?v=27'
import {group,tex,art,flat,glow,smooth,Vector3} from '../engine.js?v=27'
import {buildSurface,surfaceMesh} from '../surface-mesh.js?v=27'
import {CLOTH} from '../finish.js?v=27'
const model=await surfaceMesh('abbot',read=>{
 const [n,...lengths]=read(Uint32Array,5)
 return {n,actions:lengths.map(length=>({length,frames:read(Float32Array,length*n*12)}))}
},26)
const {rest,skin,count,clip:{n,actions}}=model

const root=group(),body=group(root)
const {vertices,update}=buildSurface(body,model,tex(art.abbot),[CLOTH|32768|524288])
flat(root,0,.016,0,1.46,1.22,glow,0x010309,8).noReflect=true
const face=new Vector3()
export function monk(action,t,x,z,angle,key){
 root.visible=action!=null
 if(!root.visible)return
 root.position.set(x,0,z);root.rotation.y=angle
 frame(action,t,jaw(key))
 return root.localToWorld(face)
}
 const pose=new Float32Array(n*12)
 function frame(action,t,mouth=0){
  const {length,frames}=actions[action]
  const u=Math.max(0,Math.min(length-1,t*30)),a=Math.min(length-2,Math.floor(u))
  const start=a*pose.length
  for(let i=0;i<pose.length;i++){
   const v=frames[start+i]
   pose[i]=v+(frames[start+i+pose.length]-v)*(u-a)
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
   vertices[i*6]=X/sum;vertices[i*6+1]=Y/sum-mouth*.009*smooth((z-.058)/.04)*smooth((1.695-y)/.019)*smooth((y-1.622)/.035);vertices[i*6+2]=Z/sum
   sole=Math.min(sole,Y/sum)
  }
  for(let i=0;i<count;i++)vertices[i*6+1]+=.017-sole
  update()
  const axis=k=>pose[k+1]*1.748+pose[k+2]*.073+pose[k+3]
  face.set(axis(60),axis(64)+.017-sole,axis(68))
 }
