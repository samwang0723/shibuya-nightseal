import {jaw} from './sound.js?v=21'
// The two cameras share the same walking clip and skinned character. The
// cut is made during the last step. The second shot tracks the real head.
import {Matrix4,Quaternion,Euler,Vector3} from './lib/three.core.min.js'
import {group,flat,glow,art,tex,smooth,PI} from './engine.js?v=21'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=21'
import {SKIN,CLOTH} from './finish.js?v=21'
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
const bones=Array.from({length:n},(_,i)=>({
 inverse:new Matrix4().fromArray(inv,16*i),world:new Matrix4(),deform:new Matrix4()
}))
const pos=new Vector3(),next=new Vector3(),q=new Quaternion(),end=new Quaternion(),look=new Euler(),rot=new Quaternion()
const one=new Vector3(1,1,1),eye=new Vector3(),offset=new Vector3()
const {rest,skin}=data
root.visible=false
export const entranceEnd=6.8
export function opening(show,time,player){
 shade.visible=true;root.visible=show
 if(!show)return
 const stop=3.55,dt=max(0,min(.64,time-stop))
 const path=min(time,stop)+dt*(1-dt/1.28)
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
   q.multiply(rot.setFromEuler(look))
  }
  if(i===3)pos.y+=.39*turn*sin(time*2.93)
  b.world.compose(pos,q,one)
  if(parents[i]>=0)b.world.premultiply(bones[parents[i]].world)
  b.deform.multiplyMatrices(b.world,b.inverse)
 }
 let lowest=Infinity
 const blink=Math.exp(-(((time-4.88)/.069)**2))
 for(let i=0,k=0,b=0,h=0;i<data.count;i++,k+=6,b+=8,h+=4){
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
 update()
 actor.position.y=.009-lowest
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

// Use the same skinned hero as the alley. Bend at hips and knees as the
// passenger settles, keeping the upper body and the seat pan together.
export function boardHero(t,x,z){
 if(t==null){root.visible=false;return}
 const walk=Math.max(0,Math.min(2.71,t-2.86))
 const step=smooth((t-5.19)/.31)+smooth((t-5.50)/.34)
 const turn=smooth((t-5.91)/.59),sit=smooth((t-6.12)/.48)
 opening(true,walk*1.2,offset)
 root.position.set(x+walk*2.51+smooth((t-5.57)/.73)*2.04,.59*step,z+.26)
 root.rotation.y=PI/2-PI*turn-.62*smooth((t-8.6)/1.1)
 root.rotation.x=.16*smooth(walk/.25)*(1-smooth((t-5.42)/.4))
 shade.visible=!step
 if(sit){
  const mouth=jaw("heroReply"),breath=.013*sin(5.7*t)
  for(let i=0;i<data.count;i++){
   const k=i*6,y=vertices[k+1],base=rest[i*4+1]/16000
   const leg=smooth((.94-base)/.51)
   vertices[k+1]-=sit*.44*(1-leg)
   vertices[k+1]+=breath*smooth((base-.89)/.51)-mouth*.008*smooth((base-1.422)/.044)*smooth((1.548-base)/.035)*smooth((rest[i*4+2]/16000-.05)/.04)
   if(Math.abs(rest[i*4]/16000)<.31)vertices[k+2]+=sit*leg*.398
  }
  update()
 }
}
