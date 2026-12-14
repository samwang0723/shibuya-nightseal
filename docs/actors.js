export {zombie} from './infected.js?v=15'
import {view,mesh,group,light,hand,PI,lerp,smooth,clamp,dims} from './engine.js?v=15'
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
// The first-person rig uses a separate camera, so walking into a storefront
// cannot push the player's fingers through the wall.
import {freeHand} from './shinobi.js?v=15'
import {readRig} from './fingers.js?v=15'
import {paired} from './signs.js?v=15'
import {poseAt,sealPhase} from './poses.js?v=15'
const mount=[group(view),group(view)]
const loosePalms=mount.map(freeHand)
const rigs=[0,1,1,1,0,1].map((side,k)=>k>=3?loosePalms[side]:readRig(mount[side],k))
const shine=[light(view,-.3,0,-.77,.36,.58,0xffba42,.2),light(view,.3,0,-.77,.36,.58,0xffba42,.2)]
const palette=[0xffaa25,0x49bcff,0xff4015]
export const tips=[{},{}]
export function hands(t,spell,clock,bob,lower,hurt,swap=0,travel=false){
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
  const slot=travel||spell===2?4+i:!spell&&i?(loose?3:2):i
  const rig=rigs[slot]
  rig.root.visible=true
  const home=[side*spread+.014*bob+side*.004*Math.sin(t*1.6+k),
   (i&&!spell?-.342:-.304)+.0075*Math.sin(t*1.92+k)+Math.abs(bob)*.012-sunk-hurt*.09-swap*.69,
   i?-1.06:-1.04,side*(-.024+.018*Math.sin(t*1.24+k)-swap*.15),side*.035,0,.035]
  let [x,y,z,roll,twist,bend,curl]=poseAt(spell,i,clock,home)
  let scale=(i&&!spell?.646:.704)*h
  if(travel){
   roll-=side*(.25+.034*Math.sin(t*2.1+k))
   twist+=side*.28
   bend-=.28+.07*Math.cos(t*2.2+k)
   y-=.035+(i?.03:0);x-=side*.043
   curl+=.09+.055*Math.sin(t*2.1+k)
  }
  if(!travel&&!spell&&i){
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
 if(!travel&&!spell&&clock>.33&&clock<.997){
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
