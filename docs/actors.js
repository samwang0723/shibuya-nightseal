import {zombieArm} from './claws.js?v=11'
import {main,view,mesh,group,glow,xy,flat,light,tex,canvas,hand,skin,PI,lerp,smooth,clamp,dims,Vector3} from './engine.js?v=11'
const unit=.001
// Each anatomical segment is lofted along its centerline. The rings follow
// the character atlas, with UVs projected onto the curved surface.
export function volume(parent,origin,rows,t,thick=1,zOffset=0,shade=.32,atlas={width:1536,height:1024}){
 const v=[],idx=[],n=t===hand?40:20
 for(let j=0;j<rows.length;j++){
   const [y,left,right,z=0]=rows[j],r=(right-left)/2,c=left+r
   for(let k=0;k<=n;k++){
    const th=k/n*2*PI-PI/2,xx=c+Math.sin(th)*r,front=Math.cos(th)
    const f=(1-shade*(1-front)*.65)*(1-.67*clamp((y-1024)/400))
    let su=xx,sv=y
    if(y>1024){
      const rightSleeve=origin[0]>800
      su=(rightSleeve?1338:196)+Math.sin(th)*(rightSleeve?158:174)
      sv=1023-118*(1-Math.cos((y-1024)*.009))*.5
    }
    v.push((xx-origin[0])*unit,(origin[1]-y)*unit,(z+zOffset+r*front*thick)*unit,su/atlas.width,sv/atlas.height,f)
    if(k&&j){let a=j*(n+1)+k;idx.push(a,a-1,a-n-1,a-1,a-n-2,a-n-1)}
   }
 }
 return mesh(parent,v,idx,t,0xffffff,1)
}
function joint(parent,old,x,y,z=0){return group(parent,(x-old[0])*unit,(old[1]-y)*unit,z*unit)}
import {readMesh} from './grasp.js?v=11'
import {defs} from './street-bones.js?v=11'
const cityBodies=await readMesh('shibuya')
let cursor=0
function readSection(isHead){
 const [n,t]=new Uint32Array(cityBodies,cursor,2)
 const step=isHead?8:6
 const v=new Float32Array(cityBodies,cursor+8,n*step)
 const index=new Uint16Array(cityBodies,cursor+8+n*step*4,t*3)
 cursor+=8+n*step*4+t*6
 const rest=new Float32Array(n*6)
 for(let i=0;i<n;i++)rest.set(v.subarray(i*step,i*step+6),i*6)
 return (parent,material=skin)=>{
  const surface=mesh(parent,rest,index,material,0xffffff,material===skin?1:0)
  if(isHead)return gape=>{
   const out=surface.vertices
   for(let j=0,k=0;j<n*6;j+=6,k+=8){
    out[j+1]=rest[j+1]+gape*v[k+6]
    out[j+2]=rest[j+2]+gape*v[k+7]
   }
  }
  return surface
 }
}
const bodies=defs.map(()=>Array.from({length:10},(_,i)=>readSection(i===1)))
const shadow=tex(canvas(128,128,(c)=>{
 let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#01060aff');g.addColorStop(.4,'#010305c7');g.addColorStop(1,'#01020700');c.fillStyle=g;c.fillRect(0,0,128,128)
}))
const center=r=>[(r[1]+r[2])*.5,r[0]]
export function zombie(type){
 const d=defs[type],p=group(),bones=group(p),root=[d.x,490],spine=group(bones,0,.53,0),body=group(spine)
 const size=type===1?1.76:1.91
 bones.scale.setScalar(size)
 const [torso,skull,...limbs]=bodies[type]
 torso(body)
 const head=joint(body,root,...d.head,33)
 const lip=[140,148,136][type]
 const moveJaw=skull(head)
 const focusPoint=new Vector3()
 function mouth(){
  return head.localToWorld(focusPoint.set(.006,(d.head[1]-lip)*.001,.062))
 }
 const eyes=[]
 for(let [x,y] of d.eyes){
  const e=light(head,x*.001,-y*.001,.086,.054,.041,0xff1e0a,.86)
  let pupil=light(head,x*.001,-y*.001,.087,.015,.011,0xffbb84,1.5);eyes.push(e)
 }
 const arms=d.arms.map((rows,i)=>zombieArm(body,root,rows,type,i,d.wrists[i],limbs[4+i*2],limbs[5+i*2])),legs=[]
 for(const rows of d.legs){
   const a=center(rows[0]),b=center(rows[2])
   const thigh=joint(spine,root,...a),shin=joint(thigh,a,...b)
   limbs[2*legs.length](thigh)
   limbs[2*legs.length+1](shin)
   legs.push([thigh,shin])
 }
 const sh=flat(p,0,.016,0,1.9,.94,shadow,0x020508,8);sh.noReflect=true;sh.opacity=.92
 const all=[];bones.traverse(o=>{if(o.vertices&&!(o.flags&4))all.push(o)})
 function pose(t,walk=0,strike=0,dead=0,swipe=0,bite=0,side=0){
  let f=t*(3.6+type*.47)+type*2.3,s=Math.sin(f),a=clamp(strike),fall=smooth(dead)
  spine.rotation.z=.043*s+.025*Math.sin(t*1.2)
  spine.position.y=.524+walk*.026*Math.cos(f*2)+Math.sin(2*t)*.005
  body.rotation.set(.068+.085*walk+.24*a-fall*.57,.12*s,.015*Math.cos(t*4))
  head.rotation.set(-.04+.12*Math.sin(f+.2)-.21*a,.14*Math.sin(f*.53),.11*Math.sin(t*2.7)+[.17,-.23,-.093][type])
  for(let i=0;i<2;i++){
    const k=i?1:-1,u=k*s,[arm,elbow]=arms[i],[thigh,shin]=legs[i]
    arm.rotation.set(-.27-.26*walk*u-.18*Math.sin(f*.65+i)-a*(i?1.17:1.43),-k*.28*a,k*(-.11+.076*Math.cos(f+i)-a*.2+.35*fall))
    elbow.rotation.x=-.14-.24*Math.max(0,u)-.11*a
    thigh.rotation.x=u*walk*.46
    shin.rotation.x=Math.max(0,Math.cos(f)*k)*walk*.53
    eyes[i].opacity=.92+.22*Math.sin(t*5)
  }
  const reach=smooth(swipe/.39)*(1-smooth((swipe-.43)/.48))
  const swing=smooth((swipe-.13)/.31)-smooth((swipe-.51)/.44)
  if(swipe){
   const sign=side?1:-1,[upper,elbow]=arms[side]
   upper.rotation.x-=reach*.28
   upper.rotation.y+=sign*(.91*reach-1.55*swing)
   upper.rotation.z+=sign*.47*reach
   elbow.rotation.x=-.45*reach
   body.rotation.y+=sign*(.37*reach-.61*swing)
   head.rotation.z-=sign*.22*swing
  }
  const leap=smooth(bite/.71),snap=smooth((bite-.71)/.24)
  for(let i=0;i<2;i++)arms[i][2](a,Math.max(snap,i===side?swing:0),t+i)
  const gape=reach*.36+leap*(1-snap)
  moveJaw(gape)
  head.rotation.x+=-.35*leap+.64*snap
  head.rotation.z+=.28*leap
  bones.position.set(0,fall*-.33+.052*reach,-fall*1.6+.96*reach+.86*leap);bones.rotation.x=-fall*1.29
  bones.scale.setScalar(size*(1-smooth((dead-.5)*2)))
  sh.opacity=.92*(1-fall)
  for(const m of all){m.gain=.82+.18*a+.38*fall;m.color=fall>.15?0xff915e:0xd4e6eb}
 }
 return {p,pose,type,mouth}
}
// The first-person rig uses a separate camera, so walking into a storefront
// cannot push the player's fingers through the wall.
import {readRig} from './fingers.js?v=11'
import {paired} from './signs.js?v=11'
import {poseAt,sealPhase} from './poses.js?v=11'
const mount=[group(view),group(view)]
const rigs=[0,1,1,1,0,1].map((side,k)=>readRig(mount[side],k))
const shine=[light(view,-.3,0,-.77,.36,.58,0xffba42,.2),light(view,.3,0,-.77,.36,.58,0xffba42,.2)]
const palette=[0xffaa25,0x49bcff,0xff4015]
export const tips=[{},{}]
export function hands(t,spell,clock,bob,lower,hurt,swap=0){
 const a=dims.aspect,h=clamp(a/1.32,.66,1.12),spread=Math.min(.34*a,.79)
 const join=smooth(clock/.72)*(1-smooth((clock-.97)/.43)),thrust=smooth((clock-.91)/.24)*(1-smooth((clock-1.41)/.57))
 const loose=clock>=.998&&clock<1.86
 const recall=smooth((clock-1.61)/.25)*(1-smooth((clock-1.86)/.46))
 const sunk=lower<.6?lower*.081:.0486+(lower-.6)*.294
 for(const rig of rigs)rig.root.visible=false
 for(const l of shine)l.visible=lower<2.7
 paired(spell,lower>=2.7?0:clock,tips)
 if(lower>=2.7)return
 for(let i=0;i<2;i++){
  const side=i?1:-1,p=mount[i],k=i?1.3:0
  const phase=sealPhase(clock,i)
  if(spell&&phase.palm){
    const l=shine[i]
    l.position.set(side*.107,-.002,-.79)
    l.color=palette[spell];l.opacity=join*.074+thrust*.085
    continue
  }
  const slot=spell===2?4+i:!spell&&i?(loose?3:2):i
  const rig=rigs[slot]
  rig.root.visible=true
  const home=[side*spread+.014*bob+side*.004*Math.sin(t*1.6+k),
   (i&&!spell?-.342:-.304)+.0075*Math.sin(t*1.92+k)+Math.abs(bob)*.012-sunk-hurt*.09-swap*.69,
   i?-1.06:-1.04,side*(-.024+.018*Math.sin(t*1.24+k)-swap*.15),side*.035,0,.035]
  let [x,y,z,roll,twist,bend,curl]=poseAt(spell,i,clock,home)
  let scale=(i&&!spell?.646:.704)*h
  if(!spell&&i){
    y-=recall*.665
    x+=.135*thrust
    // Keep the wrist in the same place while the fingers uncurl. The
    // open-hand painting has a different pivot and a longer spread.
    if(loose){
      const extension=1-smooth((clock-.998)/.186)
      curl+=.38*extension
      bend-=.21*extension
      roll+=.09*extension
      scale*=1-.073*extension
    }
  }
  if(spell&&clock>0){
    const {dip}=phase
    // Draw down in an arc, rise from the same lateral point on recovery.
    const hold=clock<.5?1-smooth((clock-.035)/.367):smooth((clock-1.44)/.72)
    x=lerp(x,home[0],.55*hold)
    x=lerp(x,side*.452,dip)
    y=lerp(y,spell===2?-.873:-.928,dip)
    roll=lerp(roll,side*.27,dip)
    twist=lerp(twist,side*.59,dip)
    curl=lerp(curl,.31,dip)
  }
  p.position.set(x,y,z);p.scale.setScalar(scale)
  p.rotation.set(bend*.38,twist*.68,roll*.69,'ZXY')
  rig.root.rotation.set(bend*.62,twist*.32,roll*.31,'ZXY')
  rig.pose(.025+.016*Math.sin(t*2.7+k)+curl*.89+(slot===3?.34*(1-thrust):0),t,thrust)
  rig.shape.gain=1.01+join*.08+thrust*.1
  const l=shine[i];l.color=palette[spell];l.position.set(x*.77-side*.049,y*.74+.136,-.72)
  l.opacity=(spell?.034:.008)+join*.095+thrust*.095
  // Project depth along the wrist's sightline on wide screens. This keeps
  // the radial edge of a bent finger from stretching into a streak.
  p.matrixAutoUpdate=false;p.updateMatrix()
  const m=p.matrix.elements
  for(let j=0;j<12;j+=4){
    m[j]+=m[j+2]*x/z
    m[j+1]+=m[j+2]*y/z
  }
  p.updateMatrixWorld(true)
  rig.sleeve()
  const v=rig.tip.applyMatrix4(rig.root.matrixWorld)
  tips[i].x=dims.w/2-dims.h*v.x/v.z
  tips[i].y=dims.h*(.5+v.y/v.z)
 }
 // Pin the two tracing fingertips 56% down the paper, just left of the
 // central glyph. Solve in camera space after the paper has fluttered.
 if(!spell&&clock>.33&&clock<.997){
  const weight=smooth((clock-.33)/.26)*(1-smooth((clock-.933)/.064))
  const a=rigs[0].contact.applyMatrix4(rigs[0].root.matrixWorld)
  const b=rigs[2].contact.applyMatrix4(rigs[2].root.matrixWorld)
  const m=mount[0].matrix.elements
  const dx=(b.x*a.z/b.z-a.x)*weight,dy=(b.y*a.z/b.z-a.y)*weight
  m[12]+=dx;m[13]+=dy
  mount[0].updateMatrixWorld(true)
  rigs[0].sleeve()
  tips[0].x-=dims.h*dx/a.z;tips[0].y+=dims.h*dy/a.z
 }
}
