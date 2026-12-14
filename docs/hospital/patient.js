// The Forsaken Patient. Meshy Mixamo joints and six local-space clips at 30 Hz.
import {Matrix4,Vector3,Quaternion} from '../lib/three.core.min.js'
import {art,tex,group,flat,glow,light,clamp,smooth} from '../engine.js?v=33'
import {CLOTH} from '../finish.js?v=27'
import {surfaceMesh,buildSurface} from '../surface-mesh.js?v=27'
import {attackPose} from './chapter.js?v=35'

function rig(read){
 const [count,...sizes]=read(Uint32Array,7)
 if(count!==52||sizes.some(n=>n<2))throw Error('Invalid patient animation bank')
 const parents=read(Int32Array,count),bind=read(Float32Array,16*count)
 const bones=Array.from(parents,(parent,j)=>({
  parent,world:new Matrix4(),inv:new Matrix4().fromArray(bind,16*j),skin:new Matrix4()
 }))
 const clips=sizes.map(size=>({last:size-1,data:read(Float32Array,size*count*7)}))
 return {bones,clips}
}
const data=await surfaceMesh('hospital/patient',rig,35)
const {bones,clips}=data.clip
const p=group(),body=group(p),socket=group(body)
socket.matrixAutoUpdate=false
const {draws,vertices,update}=buildSurface(body,data,tex(art.patient),[128|CLOTH])
for(const {o} of draws)o.radius=2.6
const shade=flat(p,0,.012,0,2.2,1.43,glow,0x020710,8|16)
shade.noReflect=true
const aura=light(socket,0,1.735,-.19,1.43,1.34,0xf64c15,.25)
const matrices=bones.map(b=>b.skin.elements)
const pos=new Vector3(),rot=new Quaternion(),a=new Vector3(),b=new Quaternion()
const next=new Vector3(),q=new Quaternion(),unit=new Vector3(1,1,1)
const [walk,run,scream,attack,slam,fall]=clips

function sample(clip,frame,j,v,r){
 const t=clamp(frame,0,clip.last),k=Math.min(clip.last-1,Math.floor(t))
 const left=(k*bones.length+j)*7,right=left+bones.length*7,alpha=t-k
 v.fromArray(clip.data,left).lerp(next.fromArray(clip.data,right),alpha)
 r.fromArray(clip.data,left+3).slerp(q.fromArray(clip.data,right+3),alpha)
}

function skin(){
 const {rest,skin,count}=data
 let floor=Infinity
 for(let i=0,h=0,k=0,s=0;i<count;i++,h+=4,k+=6,s+=8){
  const x=rest[h]/16000,y=rest[h+1]/16000,z=rest[h+2]/16000
  let X=0,Y=0,Z=0,total=0
  for(let j=0;j<4;j++){
   const w=skin[s+j+4]
   if(!w)break
   const m=matrices[skin[s+j]]
   X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
   Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
   Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
   total+=w
  }
  vertices[k]=X/total;vertices[k+1]=Y/total;vertices[k+2]=Z/total
  floor=Math.min(floor,vertices[k+1])
 }
 // Correct sole contact after skinning. During the fall the back and crown
 // take over as contact points, so the floor never clips through them.
 body.position.y=.004-floor
 update()
}

function pose(key,t,time,c){
 const down=key==='fall',rush=key==='rise'
 const hit=attackPose(key==='king'?(c.recovering?20+t:t):0,c.done||0)
 const interrupt=1-smooth((c.clock||0)/.29)
 const power=hit.raise*interrupt
 const advance=rush?smooth(t/3.85):1
 const lunge=power*smooth((hit.dt+.36)/.38)
 let base=scream,baseFrame=6+5.8*Math.sin(time*2.6),overlay=null,frame=0,mix=0
 if(rush){
  base=walk;baseFrame=(t*1.24%1)*walk.last
  overlay=run;frame=(t*1.51%1)*run.last
  mix=smooth((t-.42)/.62)*smooth((3.43-t)/.72)
  if(t>2.74){overlay=scream;frame=0;mix=smooth((t-2.74)/1.11)}
 }else if(key==='hKing'){
  baseFrame=84*smooth(t/4.4)
 }else if(down){
  overlay=fall;frame=t*27;mix=smooth(t/.32)
 }else if(hit.weight>0){
  overlay=hit.side?slam:attack;frame=hit.frame;mix=hit.weight*interrupt
 }
 for(let j=0;j<bones.length;j++){
  const {parent,world,inv,skin}=bones[j]
  sample(base,baseFrame,j,pos,rot)
  if(mix){
   sample(overlay,frame,j,a,b)
   pos.lerp(a,mix);rot.slerp(b,mix)
  }
  world.compose(pos,rot,unit)
  if(parent>=0)world.premultiply(bones[parent].world)
  skin.multiplyMatrices(world,inv)
 }
 skin()
 socket.matrix.copy(bones[5].skin);socket.matrixWorldNeedsUpdate=true
 const fade=down?smooth((t-2.54)/.81):0
 const step=c.recovering?1-smooth(t/.71):c.progress||0
 const z=-6+9.04*advance+.75*step+.89*lunge
 p.visible=true;p.position.set(0,0,z);p.scale.setScalar(1.57)
 const pulse=.5+.5*Math.sin(4.6*time)
 aura.opacity=(.25+.11*pulse+power*.33)*(1-fade)
 shade.opacity=.95*(1-fade)
 shade.position.z=down?-smooth((t-.5)/1.1)*.82:0
 shade.scale.y=down?1+smooth((t-.5)/1.1)*1.93:1
 for(const {o} of draws){
  o.gain=.96+.095*power+fade*.59
  o.color=fade>0?0xffd092:0xdbeaf2
  o.flags=128|CLOTH|(fade>0?8:0);o.opacity=1-fade
 }
 const head=bones[5].world.elements
 return {z,lunge,slam:hit.side*lunge,advance,power,headY:(head[13]+body.position.y)*1.57}
}
export const patient={p,pose}
