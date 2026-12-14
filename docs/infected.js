// Native Meshy walking clips. Keep the different hierarchies and bind
// matrices intact, including finger chains and the extra suit joints.
import {mixer} from './infected-motion.js?v=27'
import {Matrix4,Quaternion,Euler,Vector3} from './lib/three.core.min.js'
import {group,flat,light,glow,art,tex,clamp,smooth} from './engine.js?v=27'
import {surfaceMesh,buildSurface} from './surface-mesh.js?v=27'
import {SKIN,CLOTH} from './finish.js?v=27'
const {sin,cos,max}=Math
function skeleton(read){
 const [n,frames]=read(Uint32Array,2)
 const drivers=read(Uint32Array,7),parents=read(Int32Array,n),points=read(Float32Array,9)
 const inverse=read(Float32Array,n*16),clip=read(Float32Array,n*(frames+1)*7)
 return {n,frames,drivers,parents,points,inverse,clip}
}
const source=await Promise.all(['suited','female','overalls'].map(tag=>surfaceMesh('infected-'+tag,skeleton)))
const textures=['suited','female','overalls'].map(tag=>tex(art['infected-'+tag]))
const distant=await Promise.all(['suited','female','overalls'].map(tag=>surfaceMesh('wave-'+tag,skeleton,19)))
export function zombie(type,far=false){
 const data=(far?distant:source)[type],{rest,skin,count}=data
 const {n,frames,drivers,parents,points,inverse,clip}=data.clip
 const [hip,spine,head,right,elbowR,left,elbowL]=drivers
 const p=group(),body=group(p)
 const {vertices,draws,update}=buildSurface(body,data,textures[type],[128|CLOTH,128|SKIN])
 for(const {o} of draws)o.radius=2.1
 const sh=flat(p,0,.016,0,1.39,.98,glow,0x020508,8)
 sh.noReflect=true
 const socket=group(body)
 socket.matrixAutoUpdate=false
 const eyes=[0,3].map(i=>{
  const x=points[i],y=points[i+1],z=points[i+2]+.003
  const aura=light(socket,x,y,z,.083,.058,0xf02109,.52)
  return aura
 })
 const focus=new Vector3()
 const mouth=()=>socket.localToWorld(focus.fromArray(points,6))
 const nodes=Array.from({length:n},(_,i)=>({
  world:new Matrix4(),inverse:new Matrix4().fromArray(inverse,i*16),skin:new Matrix4(),
  angle:new Euler(0,0,0,'YXZ'),origin:new Vector3().fromArray(clip,i*7),rest:new Quaternion().fromArray(clip,i*7+3)
 }))
 const matrices=nodes.map(o=>o.skin.elements)
 const rot=new Quaternion(),next=new Quaternion(),offset=new Quaternion()
 const pos=new Vector3(),unit=new Vector3(1,1,1),pivot=new Vector3(),adjust=new Matrix4()
 const sample=mixer(type,n),q1=new Quaternion(),v1=new Vector3()
 function pose(t,walk=0,strike=0,dead=0,swipe=0,bite=0,side=0,motion=null){
  const {layers,used}=sample(motion,dead)
  const collapse=motion&&dead>0&&used>0
  const f=t*(3.6+type*.47)+type*2.3,a=clamp(strike),fall=smooth(dead)
  const reach=smooth(swipe/.39)*(1-smooth((swipe-.43)/.48))
  const swing=smooth((swipe-.13)/.31)-smooth((swipe-.51)/.44)
  const leap=smooth(bite/.71),snap=smooth((bite-.71)/.24)
  const gait=clamp(walk)*(1-.89*a)*(1-fall)
  const phase=(motion?motion.cycle%1:((f/(2*Math.PI))%1+1)%1)*(frames-1)
  const from=(1+Math.floor(phase))*7*n,alpha=phase%1
  const sign=side?1:-1
  nodes[spine].angle.set(.079+.069*gait+.185*a-.49*fall,.089*sin(f)+sign*(.34*reach-.53*swing),.039*sin(f+.31),'YXZ')
  nodes[head].angle.set(-.047+.065*sin(f+.2)-.159*a-.282*leap+.47*snap,.117*sin(.53*f),.086*sin(t*2.7)+[.16,-.184,-.089][type]+.206*leap-sign*.167*swing,'YXZ')
  for(let i=0;i<2;i++){
   const k=i?1:-1,u=i===side?reach:0,v=i===side?swing:0
   nodes[i?left:right].angle.set(-.215-.114*sin(.73*f+i)-a*(i?1.16:1.37)+.24*fall-.136*u,
    k*(-.167*a+.80*u-1.17*v),k*(-.226-.069*sin(f+i)+.31*u+.25*fall),'YXZ')
   nodes[i?elbowL:elbowR].angle.set(-.19-.11*cos(f*i+t)-.122*a-.22*u,-k*.11*v,.029*k,'YXZ')
   eyes[i].opacity=.41+.13*sin(t*4.3)
  }
  let overlay=1
  for(let i=0;i<used;i++)overlay*=1-layers[i].weight
  for(let j=0;j<n;j++){
   const {world,inverse,skin,rest,origin,angle}=nodes[j]
   const l=7*j+from,r=l+7*n
   rot.fromArray(clip,l+3).slerp(next.fromArray(clip,r+3),alpha).slerp(rest,1-gait)
   pos.fromArray(clip,l).lerp(pivot.fromArray(clip,r),alpha).lerp(origin,1-gait)
   for(let i=0;i<used;i++){
    const {data,start,alpha,weight}=layers[i],a=start+j*7,b=a+n*7
    rot.slerp(q1.fromArray(data,a+3).slerp(next.fromArray(data,b+3),alpha),weight)
    pos.lerp(v1.fromArray(data,a).lerp(pivot.fromArray(data,b),alpha),weight)
   }
   if(j===hip)pos.y+=.006*sin(2.13*t+type)*overlay
   world.compose(pos,rot,unit)
   if(parents[j]>=0)world.premultiply(nodes[parents[j]].world)
   if(angle.x||angle.y||angle.z){
    if(overlay<1){angle.x*=overlay;angle.y*=overlay;angle.z*=overlay}
    pivot.setFromMatrixPosition(world)
    world.premultiply(adjust.makeRotationFromQuaternion(offset.setFromEuler(angle))).setPosition(pivot)
   }
   skin.multiplyMatrices(world,inverse)
  }
  socket.matrix.copy(nodes[head].skin)
  socket.matrixWorldNeedsUpdate=true
  let sole=Infinity
  const jaw=(.0028*(1+sin(f*1.3))+.011*reach+.017*leap-.03*snap)/16000
  for(let i=0,h=0,b=0,k=0;i<count;i++,h+=4,b+=8,k+=6){
   const drop=rest[h+3]*jaw,x=rest[h]/16000,y=rest[h+1]/16000-drop,z=rest[h+2]/16000-drop*.24
   let px=0,py=0,pz=0,total=0
   for(let j=0;j<4;j++){
    const w=skin[b+4+j]
    if(!w)break
    const m=matrices[skin[b+j]]
    px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
    py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
    pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
    total+=w
   }
   vertices[k]=px/total;vertices[k+1]=py/total;vertices[k+2]=pz/total
   if(motion)sole=Math.min(sole,vertices[k+1])
  }
  update()
  const scale=[.989,.923,.966][type]*(1-smooth(collapse?(dead-.84)/.16:(dead-.5)*2))
  const ground=motion?(.006-scale*sole+Math.min(.075,Math.max(0,sole))*smooth((motion.pace-1.65)/.86)):0
  body.scale.setScalar(scale)
  const lunge=reach*(collapse?1-smooth(dead/.26):1)
  body.position.set(0,ground+(collapse?0:-.33*fall)+.052*lunge,
   (collapse?-.65:-1.6)*fall+.96*lunge+.86*leap)
  body.rotation.x=collapse?0:-1.29*fall
  sh.opacity=.94*(1-fall)
  for(const {o} of draws){
   o.gain=.74+.087*a+.38*fall
   o.color=fall>.15?0xff915e:0xd4e6eb
  }
 }
 return {p,pose,type,mouth,socket,points,eyes,draws,body}
}
