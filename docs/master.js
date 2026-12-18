import {approach,masterDialogue} from './master-idle.js?v=60'
import {masterPortrait} from './master-portrait.js?v=61'
import {masterMotion,stance} from './master-fall.js?v=58'
import {bindFace,prepareFace,expression} from './hero-mouth.js?v=53'
import {speechFor} from './sound.js?v=32'
import {group,tex,art,flat,glow,light,PI,smooth,Vector3,indexedVariant,cam} from './engine.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'
import {CLOTH} from './finish.js?v=27'
import {makeFire} from './flame.js?v=27'
import {avenuePoint,roppongiEnd} from './avenue-path.js?v=31'
export const arena=avenuePoint(roppongiEnd),range=4.25
const model=await surfaceMesh('master',read=>{
 const [n,...lengths]=read(Uint32Array,5)
 return {n,actions:lengths.map(length=>({length,frames:read(Float32Array,length*n*12)}))}
},53)

const {sin,cos}=Math
const faceData=prepareFace(model,'master')
// Preserve a dark limbal ring and a small catchlight on each cornea.
// Compute it on the welded scan, before the animated UV batches diverge.
function eyeLight(draws,rest){
 const points=[]
 for(const {o,map} of draws)for(let k=0;k<map.length;k+=3){
  const i=4*map[k],x=rest[i]/16,y=rest[i+1]/16-1761
  const dx=x-Math.sign(x)*33
  if(rest[i+2]<1280||Math.abs(dx)>8||Math.abs(y)>5)continue
  const r=Math.hypot(dx,y)
  const iris=Math.exp(-((r-4)**2)/3),pupil=Math.exp(-r*r/8)
  const light=Math.exp(-((dx-1.5)**2+(y-1.1)**2)/1.18)
  points.push([o.vertices,2*k+5,light*3.35-.24*iris-.38*pupil])
 }
 return blink=>{
  for(const [v,k,light] of points)v[k]=1+(1-blink)*light
 }
}
// Evaluate the supplied skin once, even when the two phantom copies are visible.
export function masterActor(parent){
 const root=group(parent,arena.x+range,0,arena.z)
 root.rotation.y=-PI/2
 const body=group(root)
 const original=group(body),faceRig=bindFace(original,faceData)
 const {rest,clip:{n}}=model
 const skull=new Float32Array(16)
 const full={model,...buildSurface(body,model,tex(art.master),[128|CLOTH|32768|524288])}
 const {draws}=full
 const reflect=eyeLight(draws,rest)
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
 const motion=masterMotion(model.clip),dialogue=masterDialogue(model.clip,motion)
 // Start the optional close-up while Roppongi is being built, well before
 // the encounter. Keep one head for the whole uninterrupted camera move.
 let portrait,show=false,speaking=false
 const ready=masterPortrait(body,model,draws).then(head=>{
  portrait=head
  return true
 }).catch(error=>{
  console.warn('Using the original master portrait',error)
  return false
 })
 function frame(action,t,time){
  if(action===0)dialogue(pose,t,time)
  else motion(pose,action,t,time)
  const {model:{rest,skin,count},vertices,update}=show?portrait.coat:full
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
  if(show)portrait.finish(pose,skull,.017-sole)
  else faceRig.finish(vertices,skull)
  update()
 }
 function perform(path,mode,t,clock){
  const b=path.master
  root.visible=!!b&&path.escape==null
  fire(0,0,fireStart,fireEnd)
  if(!root.visible){speaking=false;return}
  const fall=b.fall!=null,attack=mode==='strike',casting=mode==='cast'
  const illusion=attack?b.attack==='illusion':mode==='quiz'&&b.next==='illusion'
  const strike=attack?smooth(t/1.05):0
  const recoil=casting&&!fall?smooth((clock-1.31)/.22)*(1-smooth((clock-1.63)/.66)):0
  const d=mode==='summon'?approach(t):0
  root.position.x=arena.x+range+d+.46*recoil
  const summon=mode==='summon'&&!fall
  if(!speaking||!summon)show=summon&&!!portrait
  speaking=summon
  original.visible=!show
  if(portrait)portrait.show(show)
  for(const {o} of draws){
   o.visible=!show
   o.gain=mode==='summon'?.85:1
  }
  const voice=mode==='summon'&&!fall?speechFor('master'):null
  const eyes=expression(mode==='summon'?t:b.time,1.16,voice,fall?smooth(b.fall/.35):0)
  if(show)portrait.pose(voice,eyes)
  else{
   faceRig.pose(voice,eyes)
   reflect(eyes.blink)
  }
  if(fall)frame(3,b.fall,b.time)
  else if(mode==='summon')frame(0,t,b.time)
  else if(attack)frame(1,Math.min(t*1.85,95/30))
  else if(recoil)frame(2,.39*recoil)
  else frame(1,stance(b.time))
  const down=fall?smooth((b.fall-.52)/.72):0
  shadow.scale.set(1+.20*down,1+1.24*down,1)
  shadow.rotation.z=.87*down
  shadow.position.set(-.57*down,.018,-.87*down)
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
 perform.portraitReady=ready
 return perform
}
