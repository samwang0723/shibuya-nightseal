// Oda — one continuous surface, fitted to the original performance.
// The platform signs continue to use the station artwork.
import {Matrix4} from './lib/three.core.min.js'
import {group,flat,glow,tex,art,box,light,PI,lerp,smooth} from './engine.js?v=14'
import {partnerFrame,gait,bendLeg,ground} from './avenue-path.js?v=14'
import {SKIN} from './finish.js?v=14'
import {surfaceMesh,buildSurface} from './surface-mesh.js?v=14'
const {sin,cos,abs,max,exp}=Math
export const atlas=tex(art.oda)
const albedo=tex(art.officer)
const data=await surfaceMesh('officer',true)
function rig(hip,chest,head,limbs){
 const {count,bind,rest,skin}=data
 const fabric=128|SKIN|32768
 const {vertices,draws,update}=buildSurface(hip,data,albedo,[fabric,fabric,fabric,fabric])
 for(const {o,map} of draws){
  o.radius=1.34
  // Continuous ambient occlusion under the visor and jaw, independent
  // of the UV chart and draw batch. Follow the head when he looks down.
  for(let i=0;i<map.length;i+=3){
   const h=map[i]*7,x=rest[h]/30000,y=rest[h+1]/30000,z=rest[h+2]/30000
   const front=smooth((z-.048)/.062)*smooth((.112-abs(x))/.038)
   const brow=smooth((y-.74)/.058)*smooth((.816-y)/.021)
   const jaw=smooth((y-.535)/.079)*smooth((.655-y)/.041)
   o.vertices[2*i+5]=1.08-front*(.34*brow+.37*jaw)
  }
 }
 const bones=[hip,chest,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.hand,l.thigh,l.shin,l.foot])]
 const transforms=bones.map((bone,i)=>({
  bone,parent:bones.indexOf(bone.parent),inverse:new Matrix4().fromArray(bind,i*16),
  world:new Matrix4(),pose:new Matrix4()
 }))
 const matrices=transforms.map(t=>t.pose.elements)
 let speech=0,concern=0,blink=0
 function perform(jaw,brow,lids){
  speech=jaw;concern=brow;blink=lids
 }
 function suit(){
  for(let i=1;i<transforms.length;i++){
   const t=transforms[i]
   t.bone.updateMatrix()
   t.world.multiplyMatrices(transforms[t.parent].world,t.bone.matrix)
   t.pose.multiplyMatrices(t.world,t.inverse)
  }
  for(let i=0,k=0,h=0;i<count;i++,k+=6,h+=7){
   let x=rest[h]/30000,y=rest[h+1]/30000,z=rest[h+2]/30000
   const jaw=rest[h+3]*speech/30000
   y+=(rest[h+4]*blink+rest[h+5]*concern)/30000-jaw
   z-=jaw*.28
   if(rest[h+6]){
    const side=x>0?1:-1,flex=rest[h+6]*limbs[side>0?1:0].curl/30000
    x-=side*flex*.44;y+=flex*.89;z-=flex*.16
   }
   let px=0,py=0,pz=0,total=0
   for(let j=0;j<3;j++){
    const w=skin[k+3+j]
    if(!w)break
    const m=matrices[skin[k+j]]
    px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
    py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
    pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
    total+=w
   }
   vertices[k]=px/total;vertices[k+1]=py/total;vertices[k+2]=pz/total
  }
  update()
 }
 return {perform,suit}
}
export function officer(parent){
 const body=group(parent),hip=group(body),chest=group(hip),head=group(chest,0,.654,.014)
 const limbs=[]
 const contact=flat(body,0,.055,0,1.49,1.59,glow,0x020609,8)
 contact.noReflect=true
 for(const side of [-1,1]){
  const thigh=group(hip,.102*side),shin=group(thigh,0,-.436),foot=group(shin,0,-.399)
  const arm=group(chest,.206*side,.477,-.027),elbow=group(arm,0,-.262),hand=group(elbow,0,-.25)
  const shade=flat(body,.102*side,.055,0,.646,1.003,glow,0x000205,8)
  shade.noReflect=true
  const limb={shade,thigh,shin,foot,arm,elbow,hand,side,curl:0}
  limb.fingers=a=>{limb.curl=a}
  limbs.push(limb)
 }
 const {perform,suit}=rig(hip,chest,head,limbs)
 const prop=group(limbs[0].hand,0,-.067,.035)
 box(prop,0,-.073,0,.04,.205,.056,0x21252c)
 box(prop,0,-.128,.029,.037,.085,.014,0x464a54)
 const flare=light(prop,0,-.218,.01,1.46,1.46,0xff9b58)
 const spark=light(prop,0,-.2,0,.44,.42,0xffffc7)
 function placeFoot(leg,stride,side,height,ahead,sole,toe,mix,spread){
  const target=stride.feet[side>0?1:0]
  const z=lerp(target.ahead,ahead,mix),ankle=lerp(target.ankle,sole,mix)
  const [a,b,c]=bendLeg(z,height-ankle,lerp(target.toe,toe,mix))
  const h=contact.visible?contact.position.y:ground(body.position.x+z)-body.position.y+.01
  leg.shade.position.set(.102*side+hip.position.x+z*sin(side*spread),h,z*cos(spread)+hip.position.z+.049)
  leg.shade.scale.z=contact.visible?1:.41
  leg.shade.opacity=.98*(1-smooth((ankle-h-.079)/.185))
  leg.thigh.rotation.set(a,side*spread,0,'YXZ')
  leg.shin.rotation.x=b
  leg.foot.rotation.x=c
 }
 function follow(path,time){
  const {t,raise,fall,slump,kick,tired,turn,run,breath,lean,along,lane,y,incline,angle,flash}=partnerFrame(path,time)
  const stride=gait(along,run)
  const {beat,sway}=stride,brace=smooth((fall-.37)/.59),sink=sin(PI*fall)
  const height=lerp(stride.height,.178,fall)
  body.position.set(along,y,lane);body.rotation.y=angle
  contact.visible=incline<.001
  contact.position.y=ground(along)-y+.011
  contact.opacity=.71+.27*fall
  contact.position.z=.12*fall
  hip.position.set(.028*sway-.039*brace,height,-.147*sink)
  hip.rotation.set(0,-.065*beat,.029*sway-.043*slump)
  chest.scale.set(1+.007*breath,1+.012*breath,1+.023*breath)
  chest.rotation.set(lean-.084*kick,.198*beat+.18*turn-.09*raise,-.058*sway+.134*fall)
  head.rotation.set(-lean*.82+.024*breath+.34*slump+.13*tired-.27*smooth((t-8)/2)*fall,
   -.117*beat+.185*raise+.17*turn+.39*sin(time*1.7)*(1-run)*(1-tired),-.095*slump-.024*breath,'YXZ')
  prop.visible=raise>.31
  flare.opacity=1.13*flash;spark.opacity=2.89*flash
  for(const leg of limbs){
   const {arm,elbow,hand,fingers,side}=leg
   const l=side<0,drive=side*(beat-.148*sway)
   // Oda takes short corrective steps while pivoting, before he sits
   // and again as he turns back to the street.
   const pivot=smooth((t-3.63)/1.46)+smooth((t-12.05)/1.35)+smooth(t/.8)
   const shift=sin(2*PI*pivot)
   const lift=max(0,side*shift)**2
   const target=stride.feet[l?0:1]
   target.ankle+=.107*lift
   target.ahead+=.115*side*shift
   target.toe+=.25*lift
   // Heels slide forward during collapse. One knee stays bent, then
   // the feet draw under the pelvis before the extension back to stance.
   placeFoot(leg,stride,side,height,l?.795:.394,l?.14:.116,l?-1.04:-.08,fall,.057+.211*fall)
   const reach=l?.61:-.77
   const swing=-.118-lean+.596*drive+.39*run-raise*1.06-.15*kick
   arm.rotation.set(lerp(swing,reach,brace)-.35*sink,side*(.08-.52*raise-.12*brace),side*(.134+.089*run+.27*brace+.315*sink-.292*raise))
   elbow.rotation.set(lerp(-.273-.91*run-.24*raise-.15*tired-.19*drive,l?-.13:-1.14,brace),-side*(.21+.12*raise),-side*.144*raise)
   hand.rotation.set(-.083+.034*breath+.16*kick+(l?.66:1.75)*brace,side*.23,side*.1)
   fingers(.41+.08*breath+.26*run+.52*raise-.17*brace)
  }
  const talking=t>=.12&&t<2.34||t>6.71&&t<9.86||t>10.7&&t<12.8||t<0&&path.age<3.73
  perform((talking?.43+.25*sin(time*19)+.18*sin(time*34):.07)+tired*.16,.44+.51*tired+.27*raise,
    max(0,1-abs((time%3.73)-1.24)*12),.35*sin(2*time)-.36*raise)
 }
 return (t,time,resting,path=null)=>{
  if(path){follow(path,time);suit();return body.position}
  prop.visible=false
  chest.scale.set(1+.007*sin(time*2.57),1+.009*sin(time*2.57),1+.019*sin(time*2.57))
  const walk=smooth((t-21.84)/2.36),pulse=sin(time*2.57)
  const moving=resting?0:smooth(walk*6)*smooth((1-walk)*6)
  const stride=gait(2.973*walk,moving,true),step=stride.beat
  const lower=smooth((t-25.96)/1.98)*(1-smooth((t-30.86)/1.61))
  const turn=smooth((t-30.13)/2.21),reach=resting?smooth((t-25.99)/1.37)*(1-turn):0
  const lean=.057+.119*moving+.22*reach+.29*sin(PI*lower)+.016*pulse
  const nod=sin(smooth((t-27.13)/1.52)*PI)
  body.position.set(resting?1.03+.13*turn:.86-.81*walk,0,resting?3.31-.25*turn:3.15-2.86*walk)
  body.rotation.y=resting?lerp(-1.6,-2.75,turn):PI+.276*(1-smooth((walk-.71)/.29))
  const height=lerp(stride.height,.505,lower)
  contact.visible=true
  contact.position.set(0,.015,0)
  contact.opacity=.52+lower*.41
  hip.position.set(.022*stride.sway+.044*lower,height,-.038*lower)
  hip.rotation.set(0,-.056*step,.023*stride.sway)
  chest.rotation.set(lean,.164*step,.058*reach+.01*pulse)
  head.rotation.set(-lean+.176*reach+.102*nod+.065*turn+.011*pulse,.207*reach+.123*sin(PI*turn),-.083*reach+.018*pulse-.057*turn,'YXZ')
  for(const leg of limbs){
   const {arm,elbow,hand,fingers,side}=leg
   const forward=side===1
   placeFoot(leg,stride,side,height,forward?.411:-.389,forward?.074:.196,forward?0:1.19,lower,.061+.218*lower)
   const check=forward?reach:reach*(.73+.27*nod)
   arm.rotation.set(-.067-lean+side*.461*step-check*(forward?.24:.81)+moving*.13,side*.07,side*(.114-(forward?.202:.086)*reach))
   elbow.rotation.set(-.238-check*(forward?.43:.53)-moving*.41,-side*.17,0)
   hand.rotation.set(-.117+(forward?.49:.12)*reach,.35*side,side*.082)
   fingers(.342+.091*pulse-.152*reach)
  }
  const talk=[[21.36,25.47],[27,30.26],[32.65,35.14]].reduce((v,[a,b])=>v+smooth((t-a)/.2)*smooth((b-t)/.19),0)
  const blink=max(...[22.6,27.5,30.52,32.2,34.2].map(x=>exp(-(((t-x)/.064)**2))))
  perform(talk*(.38+.241*sin(time*18)+.163*sin(time*32)),.5+.36*turn+.12*pulse,blink,.71*reach+.18*sin(time*1.86))
  suit()
  return body.position
 }
}
