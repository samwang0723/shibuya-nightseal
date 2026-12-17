import {Vector3,Quaternion,Euler,Matrix4} from './lib/three.core.min.js'
import {platformClose,streetClose,uniform} from './oda-portrait.js?v=40'
import {cabin,departure} from './sequence.js?v=31'
import {expression} from './face-geometry.js?v=53'
import {speechFor} from './sound.js?v=32'
// Oda — one continuous surface, fitted to the original performance.
// The platform signs continue to use the station artwork.
import {ascend} from './oda-ascent.js?v=43'
import {running,avenueRun} from './oda-stride.js?v=43'
import {locomotion} from './oda-motion.js?v=43'
import {uniformBody,fitJacket} from './officer-fit.js?v=43'
import {joinedHands,tailoredSleeves} from './oda-hands.js?v=57'
import {rig,wrist} from './cast-rig.js?v=38'
import {group,xy,flat,glow,tex,art,box,rod,light,PI,lerp,smooth} from './engine.js?v=27'
import {partnerFrame,shots,release,gait,bendLeg,ground} from './avenue-path.js?v=31'
import {PAINT} from './finish.js?v=27'
import {buildSurface,surfaceMesh} from './surface-mesh.js?v=27'
const {sin,cos,abs,max}=Math
export const atlas=tex(art.oda),lacquer=tex(art.lacquer)
const albedo=tex(art.officer)
const data=uniformBody(await surfaceMesh('officer',true))
const fitted=tailoredSleeves(data),settle=fitJacket(data)
const accessory=await surfaceMesh('oda-prop',false,39)
const accessoryAtlas=tex(art['oda-prop'])
// Solve the two arms in torso space. One palm bears weight on the paving,
// the other follows a raised knee. In the cabin both wrists rest over
// the thighs, staying put in hip space as he turns to the other seat.
const down=new Vector3(0,-1,0)
function support(chest,leg,weight,lap=false){
 const {arm,elbow,hand,side,shin}=leg
 const left=side<0
 const inv=new Matrix4().multiplyMatrices(chest.parent.matrix,chest.matrix).invert()
 const shoulder=arm.position
 const goal=lap?new Vector3(side*.163,.094,.261).applyMatrix4(chest.parent.matrix):
  left?new Vector3(-.44,.104,-.034):shin.position.clone().applyMatrix4(leg.thigh.matrix)
   .applyMatrix4(chest.parent.matrix).add(new Vector3(.015,.114,.068))
 const axis=goal.applyMatrix4(inv).sub(shoulder)
 const upper=-elbow.position.y,lower=-hand.position.y
 const span=Math.min(upper+lower-.0004,Math.max(axis.length(),Math.abs(upper-lower)+.001))
 axis.normalize()
 const along=(span*span+upper*upper-lower*lower)/(2*span)
 const pole=new Vector3(side*.55,0,-1)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const humerus=pole.multiplyScalar(Math.sqrt(Math.max(0,upper*upper-along*along))).addScaledVector(axis,along)
 const forearm=axis.multiplyScalar(span).sub(humerus)
 const a=new Quaternion().setFromUnitVectors(down,humerus.normalize())
 const e=new Quaternion().setFromUnitVectors(down,forearm.normalize())
 const palm=new Quaternion().setFromEuler(lap?
  new Euler(-1.36,-side*.12,-side*.39,'ZYX'):new Euler(left?-1.48:-.98,left?-1.24:-.32,left?0:.07,'YXZ'))
 const torso=chest.parent.quaternion.clone().multiply(chest.quaternion)
 arm.quaternion.slerp(a,weight)
 elbow.quaternion.slerp(a.invert().multiply(e),weight)
 hand.quaternion.slerp(torso.multiply(e).invert().multiply(palm),weight)
}
// Lift the receiver in an arc clear of the lapel. Solve for a point
// relative to the ear so breathing and turning carry the phone with them.
function listen(leg,head,k){
 const {arm,elbow,hand,fingers}=leg
 const arc=sin(k*PI)
 const wrist=new Vector3(.129,-.042,.111).applyQuaternion(head.quaternion).add(head.position)
 wrist.lerp(new Vector3(.17,.075,.23),1-k)
 wrist.z+=.168*arc
 wrist.x+=.081*arc
 const axis=wrist.sub(arm.position)
 const u=-elbow.position.y,v=-hand.position.y,d=Math.min(axis.length(),u+v-.0005)
 axis.normalize()
 const a=(u*u-v*v+d*d)/(2*d)
 const pole=new Vector3(.53,-1,.14)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const upper=pole.multiplyScalar(Math.sqrt(Math.max(0,u*u-a*a))).addScaledVector(axis,a)
 const lower=axis.multiplyScalar(d).sub(upper)
 const qa=new Quaternion().setFromUnitVectors(down,upper.normalize())
 const qb=new Quaternion().setFromUnitVectors(down,lower.normalize())
 const grip=new Quaternion().setFromEuler(new Euler(0,PI/2,PI-.60,'YXZ'))
 grip.premultiply(head.quaternion)
 grip.slerp(new Quaternion().setFromEuler(new Euler(-1.15,1.1,1.62,'YXZ')),1-k)
 arm.quaternion.copy(qa)
 elbow.quaternion.copy(qa.invert().multiply(qb))
 hand.quaternion.copy(qb.invert().multiply(grip))
 fingers(.24)
}
export function officer(parent){
 const body=group(parent),hip=group(body),chest=group(hip),head=group(chest,0,.63828,-.01484)
 const limbs=[]
 const contact=flat(body,0,.055,0,1.49,1.59,glow,0x020609,8)
 contact.noReflect=true
 for(const side of [-1,1]){
  const thigh=group(hip,.104*side,-.0594,.0223),shin=group(thigh,0,-.4351),foot=group(shin,0,-.367)
  const arm=group(chest,.193*side,.44531,-.04453),elbow=group(arm,0,-.2234),hand=group(elbow,0,-.2451)
  const shade=flat(body,.102*side,.055,0,.646,1.003,glow,0x000205,8)
  shade.noReflect=true
  const limb={shade,thigh,shin,foot,arm,elbow,hand,side}
  limb.fingers=wrist(elbow,hand,side,true)
  limbs.push(limb)
 }
 const actor=rig(data,albedo,hip,chest,head,limbs,true)
 const clip=locomotion(data,hip,limbs)
 const portrait=uniform(chest,head,limbs[1],actor,data,clip)
 let concern=0,clock=0,aim=0
 // Keep normal generation after the jacket adjustment, including during blends.
 const raised={
  apply(vertices,transforms){
   clip.apply(vertices,transforms)
   settle(vertices,transforms,aim)
  }
 }
 function dress(close=false){
  const voice=speechFor('oda'),eye=expression(clock,3.04,voice)
  eye.lift+=concern*.36
  actor.perform(0,concern,0)
  if(!close||receiver.visible)actor.suit(0,0,0,aim?raised:clip,pair.root.visible?fitted:data.rest)
  for(const {arm,side} of limbs)arm.visible=!close||(side>0&&receiver.visible)
  portrait(close,receiver.visible,voice,eye)
 }
 const receiver=group(limbs[1].hand,-.004,-.098,-.027)
 box(receiver,0,0,0,.086,.176,.014,0x54606a)
 box(receiver,0,0,.002,.083,.173,.014,0x0b1723)
 box(receiver,0,0,-.008,.081,.17,.002,0x265566)
 box(receiver,.043,.022,0,.003,.034,.005,0x95a4b6)
 for(const y of [-.071,-.051])rod(receiver,[.028,y,.009],[.028,y,.012],.008,0x273143,16)
 receiver.visible=false
 const pair=joinedHands(chest,limbs,albedo)
 const prop=group(pair.root,0,.049,.064)
 prop.rotation.x=-PI/2
 // The supplied visual asset shares the existing paired animation.
 buildSurface(pair.root,accessory,accessoryAtlas,[128|PAINT])
 function sprite(w,h,start,end){
  const o=xy(prop,0,-.211,.012,w,h,lacquer,0xffffff,0,[start,.501,end,.999],4)
  o.billboard=true
  return o
 }
 const spark=sprite(.48,.48,.001,.263),streak=sprite(1.23,.144,.528,.999)
 const smoke=sprite(.31,.32,.264,.527)
 const flare=light(prop,0,-.218,.01,1.28,1.28,0xff9b58)
 const spill=flat(body,0,.065,1.03,2.3,1.9,glow,0xff9338,4)
 spill.opacity=0
 function placeFoot(leg,stride,side,height,ahead,sole,toe,mix,spread){
  const target=stride.feet[side>0?1:0]
  const z=lerp(target.ahead,ahead,mix),ankle=lerp(target.ankle,sole,mix)
  const [a,b,c]=bendLeg(z-.0223,height-.0594-ankle-.035,lerp(target.toe,toe,mix),.4351,.367)
  const h=contact.visible?contact.position.y:ground(body.position.x+z)-body.position.y+.01
  leg.shade.position.set(.102*side+hip.position.x+z*sin(side*spread),h,z*cos(spread)+hip.position.z+.049)
  leg.shade.visible=true
  leg.shade.scale.set(1,1,contact.visible?1:.41)
  leg.shade.opacity=.98*(1-smooth((ankle-h-.079)/.185))
  leg.thigh.rotation.set(a,side*spread,0,'YXZ')
  leg.shin.rotation.x=b
  leg.foot.rotation.set(c,0,0,'XYZ')
 }
 function follow(path,time){
  const {board,t,raise,fall,slump,kick,tired,turn,run,drive:effort,breath,lean,along,localX,lane,y,incline,angle,flash}=partnerFrame(path,time)
  const {seconds,scale,climb}=board?
   {...running(Math.hypot(board.x+6.06,board.z+1.58),1.95),climb:0}:avenueRun(along)
  const floor=ground(along)-y
  clip.sample(0,seconds,run*(1-climb),scale,board?0:floor)
  const stride=gait(along,run*climb,false,true)
  const {beat,sway}=stride,brace=smooth((fall-.37)/.59),sink=sin(PI*fall)
  const height=lerp(.955+floor,.196,fall)
  body.position.set(localX,y,lane);body.rotation.y=angle
  contact.visible=incline<.001
  contact.position.y=ground(along)-y+.011
  contact.opacity=.71+.27*fall
  contact.position.z=.12*fall
  hip.position.set(.028*sway-.039*brace,height,-.147*sink)
  hip.rotation.set(0,-.065*beat,.029*sway-.043*slump)
  chest.scale.set(1+.007*breath,1+.012*breath,1+.023*breath)
  chest.rotation.set(lean-.036*raise-(.084-.058*raise)*kick,.198*beat+.18*turn-.038*raise,-.058*sway+.389*fall)
  head.rotation.set(-lean*.82+.08*raise+.024*breath+.34*slump+.13*tired-.27*smooth((t-12)/2)*fall,
   -.117*beat+.048*raise+.17*turn+.39*sin(time*1.7)*(1-run)*(1-tired)*(1-.95*raise),-.225*slump-.024*breath,'YXZ')
  prop.visible=!board&&raise>.31
  const age=path.wave?.since??(t-max(-10,...shots.filter(start=>start<=t)))
  const drift=smooth(age/.72)
  flare.opacity=.64*flash
  spark.opacity=1.56*flash
  spark.scale.setScalar(1.27-.42*flash)
  streak.opacity=.89*flash*flash
  spill.opacity=.42*flash
  smoke.position.set(-.084*drift,-.23-.16*drift,.02+.24*drift)
  smoke.scale.setScalar(.39+1.16*drift)
  smoke.opacity=.56*smooth(age/.089)*(1-drift)
  for(const leg of limbs){
   const {arm,elbow,hand,fingers,side}=leg
   const l=side<0,drive=side*(beat-.26*sway)
   // Oda takes short corrective steps while pivoting, before he sits
   // and again as he turns back to the street.
   const pivot=smooth((t-3.63)/1.46)+smooth((t-release+1.38)/1.35)+smooth(t/.8)
   const shift=sin(2*PI*pivot)
   const lift=max(0,side*shift)**2
   const target=stride.feet[l?0:1]
   target.ankle+=.107*lift
   target.ahead+=.115*side*shift
   target.toe+=.25*lift
   // Heels slide forward during collapse. One knee stays bent, then
   // the feet draw under the pelvis before the extension back to stance.
   if(!climb)placeFoot(leg,stride,side,height,l?.795:.394,l?.14:.116,l?-1.04:-.08,fall,.057+.211*fall)
   const reach=l?.61:-.77
   const swing=-.118-lean+(.56+.24*effort)*drive*(1-raise)+.52*effort-raise*1.47-.07*kick
   arm.rotation.set(lerp(swing,reach,brace)-.35*sink,side*(.08-.52*raise-.12*brace),side*(.134+.089*run+.27*brace+.315*sink-.292*raise))
   elbow.rotation.set(lerp(-.273-1.095*effort-.24*raise-.15*tired+.15*drive,l?-.13:-1.14,brace),-side*(.21+.12*raise),-side*.144*raise)
   hand.rotation.set(-.083+.034*breath+.16*kick+(l?.66:1.75)*brace,side*.23,side*.1)
   const seated=smooth((fall-.60)/.39)
   if(seated){
    hip.updateMatrix();chest.updateMatrix();leg.thigh.updateMatrix()
    support(chest,leg,seated)
   }
   if(!prop.visible&&!board){
    const free=(1-smooth(raise/.31))*(1-smooth(fall/.29))
    if(free){
     hand.rotation.y+=free*side*(.95-.18*run+.079*sin(time*2.28+side))
     hand.rotation.x+=free*(.068*drive+.037*sin(time*2.91+side*.65))
    }
    fingers(lerp(.41+.08*breath+.26*run+.52*raise,l?.067:.38,seated),0,time,free)
   }
  }
  if(climb)ascend(along,hip,limbs,contact)
  if(board)return board
  if(raise>0){
   aim=smooth(raise/.68)
   pair.show(prop.visible)
   pair.pose(raise,kick,breath,false,smooth(Math.sqrt(raise/.31)))
  }
  concern=.44+.51*tired+.27*raise
 }
 return (t,time,resting,path=null,visible=true)=>{
  clock=time
  body.visible=visible
  if(!visible)return
  receiver.visible=false
  aim=0
  pair.show(false)
  if(path?.blocking){
   const {x,z,y=0,yaw=PI,stride=0,push=0,watch=0,assist=0,crouch=0}=path
   const {guard=false,runDistance=0}=path
   const beat=guard?0:sin(11*time),breath=sin(time*2.46)
   body.position.set(x,y,z);body.rotation.y=yaw
   const jog=running(runDistance,1.76)
   clip.sample(0,jog.seconds,guard||assist>0?0:stride,jog.scale)
   hip.position.set(.012*stride*beat,.951+.024*stride*Math.abs(beat)-.16*crouch,0)
   hip.rotation.set(0,0,0);chest.rotation.set(.08+.174*stride+.19*push+.31*crouch,.11*beat*stride,.018*breath)
   chest.scale.set(1,1+.007*breath,1)
   head.rotation.set(.17*watch-.085*stride,-.08+.082*breath,-.03*watch)
   prop.visible=guard||assist>0;contact.visible=true;contact.position.set(0,.012,0)
   flare.opacity=spark.opacity=streak.opacity=spill.opacity=assist
   smoke.opacity=0
   for(const leg of limbs){
    const {side,arm,elbow,hand,thigh,shin,foot,fingers}=leg,k=beat*side*stride
    const press=side<0?push:0
    thigh.rotation.set(-.62*k-.52*crouch,0,.072*side,'XYZ')
    shin.rotation.x=.98*crouch+.83*max(-k,0);foot.rotation.set(-.45*crouch,0,0,'XYZ')
    arm.rotation.set(-.15+.68*k-1.36*press-1.1*assist,-side*.09,side*(.114+.12*watch))
    elbow.rotation.set(-.28-.85*stride-.86*watch,-.18*side,0)
    hand.rotation.set(1.31*press,.11*side,0)
    leg.shade.visible=false
    if(!prop.visible){
     const free=1-smooth(press/.6)
     hand.rotation.y+=free*side*(1.02-.23*stride+.066*sin(time*2.46+side))
     hand.rotation.x+=free*(.054*breath+.061*k)
     fingers(lerp(.075,.36+.29*stride+.058*breath,free),0,time,free)
    }
   }
   path.stairPose?.(hip,chest,head,limbs,contact)
   if(prop.visible){
    aim=1
    pair.show(true)
    pair.pose(1,assist,breath,true)
   }
   concern=.54
   dress();return body.position
  }
  if(path){
   const base=follow(path,time),board=path.exit||base
   if(path.escape!=null){
    const t=path.escape,{s,y,turn,sit,lean,duck,feet,blend}=board
    if(path.exit){
     const jog=running(Math.hypot(board.x+2.72,board.z+.43),2.26)
     clip.sample(0,jog.seconds,1-blend,jog.scale)
    }
    if(path.local){
     body.position.set(board.x,0,board.z)
     body.rotation.y=PI/2+board.heading
    }
    contact.visible=s<.03
    body.position.y+=y+10.1*path.lift
    body.position.x+=3.5*path.lift
    body.position.z+=.9*path.lift
    const answer=smooth((t-cabin-11.73)/1.28)*(1-smooth((t-cabin-29.24)/.68))
    const look=smooth((t-cabin)/.62)*(1-smooth((t-cabin-7.32)/.67))+answer
    const breath=.018*sin(t*6.2),twist=sin(PI*turn),call=path.local?path.call||0:0
    const h=board.hipHeight+.0594+.115
    hip.position.y=lerp(hip.position.y,h,blend)
    chest.rotation.set(lean+sit*(.139+breath*2),(-.31*twist+.25*look)*(1-.74*call),.052*duck*sin(7*s))
    head.rotation.set(-.46*lean+breath+.28*smooth((t-cabin-7.7)/.51)*(1-answer),
      -.38*twist+sit*(.12+.51*look+.072*sin(t*2)),0)
    concern=.62
    if(sit){hip.updateMatrix();chest.updateMatrix()}
    for(const leg of limbs){
     const {side}=leg,foot=feet[+(side>0)]
     const sole=.115+.112*sin(foot.toe)
     const [a,b,c]=bendLeg(foot.ahead-.022,h-.0594-sole-foot.up,foot.toe,.4351,.367)
     leg.thigh.rotation.set(lerp(leg.thigh.rotation.x,a,blend),side*.096*sit,0)
     leg.shin.rotation.x=lerp(leg.shin.rotation.x,b,blend)
     leg.foot.rotation.x=lerp(leg.foot.rotation.x,c,blend)
     // Counter the weight transfer. Tuck the near elbow in on the
     // way out to clear the door rail before opening up the stride.
     const swing=side*duck*sin(6.7*s-.18),settle=sin(2.46*time+.77*side)
     const spread=.13+(path.exit&&side<0?-.027:.10)*duck+.025*sit
     leg.arm.rotation.set(-.092-.25*duck+.21*swing-.16*sit,side*(.085-.385*sit),side*spread)
     leg.elbow.rotation.set(-.47-.21*duck-.49*sit+.105*side*cos(6.7*s-.37)*duck,-side*(.13+.42*sit),0)
     leg.hand.rotation.set(-.077+.079*swing+.039*settle,side*(1.18-.43*sit+.07*settle),.039*side)
     if(!(side>0&&call)){
      if(sit)support(chest,leg,sit,true)
      leg.fingers(.36+.18*(1-blend)+.089*duck-.116*sit+.051*settle,0,time,1)
     }
     leg.shade.visible=false
     if(path.local){
      if(side>0&&call){
       head.rotation.y=lerp(head.rotation.y,-.07+.022*sin(1.54*time),call)
       head.rotation.z=-.071*call
       listen(leg,head,call)
       receiver.visible=true
      }
      if(path.look)head.rotation.x+=path.look
     }
    }
   }else for(const leg of limbs)leg.shade.visible=true
   const close=path.local?!!path.portrait:path.escape!=null?path.escape>=cabin&&path.escape<departure:streetClose(path.fight)
   dress(close);return body.position
  }
  for(const leg of limbs)leg.shade.visible=true
  prop.visible=false;spill.opacity=0
  chest.scale.set(1+.007*sin(time*2.57),1+.009*sin(time*2.57),1+.019*sin(time*2.57))
  const walk=smooth((t-21.84)/2.36),pulse=sin(time*2.57)
  const moving=resting?0:smooth(walk*6)*smooth((1-walk)*6)
  clip.sample(1,walk*Math.hypot(.81,2.86)/1.556,moving)
  const stride=gait(2.973*walk,0,true),step=stride.beat
  const lower=smooth((t-25.96)/1.98)*(1-smooth((t-30.86)/1.61))
  const turn=smooth((t-30.13)/2.21),reach=resting?smooth((t-25.99)/1.37)*(1-turn):0
  const lean=.057+.119*moving+.22*reach+.29*sin(PI*lower)+.016*pulse
  const nod=sin(smooth((t-27.13)/1.52)*PI)
  body.position.set(resting?1.03+.13*turn:.86-.81*walk,0,resting?3.31-.25*turn:3.15-2.86*walk)
  body.rotation.y=resting?lerp(-1.6,-2.75,turn):PI+.276*(1-smooth((walk-.71)/.29))
  const height=lerp(.955,.522,lower)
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
   hand.rotation.set(-.068+(forward?.34:.01)*reach,(.96-.48*reach)*side,side*.042)
   const free=1-reach
   hand.rotation.y+=free*side*(.16+.073*sin(2.03*time+side))
   hand.rotation.x+=free*(.047*sin(time*2.57+side)+.067*side*step)
   fingers(.342+.091*pulse-.152*reach,0,time,free)
  }
  concern=.5+.36*turn+.12*pulse
  dress(platformClose(t))
  return body.position
 }
}
