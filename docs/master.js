import {jaw} from './sound.js?v=27'
import {group,tex,art,flat,glow,light,PI,smooth,Vector3,indexedVariant,cam} from './engine.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'
import {CLOTH} from './finish.js?v=27'
import {makeFire} from './flame.js?v=27'
import {avenuePoint,roppongiEnd} from './avenue-path.js?v=27'
export const arena=avenuePoint(roppongiEnd),range=4.25
const model=await surfaceMesh('master',read=>{
 const [n,...lengths]=read(Uint32Array,5)
 return {n,actions:lengths.map(length=>({length,frames:read(Float32Array,length*n*12)}))}
},21)
const {rest,skin,count,clip:{n,actions}}=model
const {sin,cos}=Math
// Evaluate the supplied skin once, even when the two phantom copies are visible.
export function masterActor(parent){
 const root=group(parent,arena.x+range,0,arena.z)
 root.rotation.y=-PI/2
 const body=group(root)
 const {vertices,draws,update}=buildSurface(body,model,tex(art.master),[CLOTH])
 const shadow=flat(root,0,.018,0,1.41,1.1,glow,0x010309,8)
 const copies=[-1,1].map(sign=>{
  const ghost=group(root)
  for(const {o} of draws){
   const m=indexedVariant(o,o.indices)
   ghost.add(m);m.flags=4;m.color=0x9576ff;m.opacity=.88
  }
  light(ghost,0,1,0,2.04,3.77,0x7241ff,.62)
  return {ghost,sign}
 })
 const fire=makeFire(parent),fireStart=new Vector3(),fireEnd=new Vector3()
 const aura=light(root,0,1.06,-.21,3.1,3.3,0xce2014,.5)
 const feet=flat(root,0,.03,0,3.5,3.5,glow,0xf74513,4)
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
 }
 return (path,mode,t,clock)=>{
  const b=path.master
  root.visible=!!b&&path.escape==null
  fire(0,0,fireStart,fireEnd)
  if(!root.visible)return
  const walk=mode==='summon'&&t<2.83,fall=b.fall!=null,attack=mode==='strike',casting=mode==='cast'
  const illusion=attack?b.attack==='illusion':mode==='quiz'&&b.next==='illusion'
  const strike=attack?smooth(t/1.05):0
  const recoil=casting?smooth((clock-1.31)/.22)*(1-smooth((clock-1.63)/.66)):0
  const d=walk?3.72*(1-smooth(t/2.83)):0
  root.position.x=arena.x+range+d+.46*recoil
  for(const {o} of draws)o.gain=mode==='summon'?.85:1
  if(fall)frame(3,b.fall)
  else if(mode==='summon')frame(0,walk?t%(31/30):.765+.037*sin(t*2),jaw('masterCall','masterPhone','masterWhisper','masterTrap'))
  else if(attack)frame(1,Math.min(t*1.85,95/30))
  else if(recoil)frame(2,.39*recoil)
  else frame(1,.23+.079*sin(2.5*b.time))
  shadow.scale.set(1,fall?1+smooth(b.fall):1,1)
  shadow.position.z=fall?-.51*smooth(b.fall):0
  for(const {ghost,sign} of copies){
   ghost.visible=illusion&&!fall
   if(!ghost.visible)continue
   ghost.position.set(sign*(1.68+.26*cos(3*b.time)-strike*.25),.084*sin(b.time*4),strike*1.18)
   ghost.rotation.y=-sign*.29
  }
  const burning=attack&&b.attack==='burning'
  if(burning){
   fireStart.set(root.position.x-.72,1.44,arena.z)
   fireEnd.copy(cam.position);fireEnd.x+=.61;fireEnd.y-=.085
   fire(.67+t*.76,2,fireStart,fireEnd)
  }
  aura.color=feet.color=illusion?0x7325ed:0xff370b
  aura.opacity=(fall?1-smooth(b.fall):1)*(.36+.31*strike+.13*sin(b.time*5))
  feet.opacity=aura.opacity
 }
}
