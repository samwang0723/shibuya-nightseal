// Seconds in each shot, measured on the game clock so pause also holds cuts.
export const summons=[
 [0,'callBack',4.3],[4.46,'caller',3.46],[8.09,'heardBell',3.66],
 [11.92,'trainMother',4.6],[16.72,'lostMother',3.61],[20.61,'oldBell',5.75],
 [26.64,'masterWhisper',2.04],[28.97,'whoNow',3.87],[33.21,'borrowed',5.05]
]
export const duelAt=38.72
export const doorOpen=2.51,closeShot=8.91,doorClose=9.34,cabin=10.62
export const departure=cabin+31.5,skyCut=departure+3.12,finishAt=skyCut+6.70
export const flight=[
 [0,'airlift',2.85],[cabin+.69,'odaAsk',3.13],[cabin+4.02,'heroReply',2.38],
 [cabin+6.74,'odaRadio',3.53],[cabin+10.85,'radioEcho',2.42],
 [cabin+13.62,'odaWhere',4.02],[cabin+17.83,'uenoNow',4.3],
 [cabin+22.26,'odaWho',2.32],[cabin+24.72,'seekAbbot',5.11],
 [cabin+30.02,'divert',3.26]
]
export function flightTime(t){
 return t<cabin?t:cabin+Math.max(0,t-departure)
}
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
export function doorTravel(t){
 return 2.34*ease((t-doorOpen)/1.04)*(1-ease((t-doorClose)/1.03))
}
// Coordinates in metres, relative to the aircraft centre. Both actors use
// the same fixed treads but separate lanes, lead feet, and boarding beats.
export const steps=[[-2.085,.4],[-1.55,.803]],deck=1.205
export const treadDepth=.366
// Model space: nose -Z, tail +Z, sliding door -X. Local cabin +X points aft.
export const cabinYaw=-Math.PI/2,seatLanes=[-.43,.44],seatBack=.391
export function cabinPoint(aft,lateral){
 return {x:-lateral,z:aft}
}
// The imported hull includes a raised insert up to 1.351 m. Recess
// only its hidden top under the finished footwell, leaving the sill intact.
export function recessInsert(va){
 for(let i=0;i<va.length;i+=6){
  const x=va[i],y=va[i+1],z=va[i+2]
  if(x>-1.08&&x<.76&&Math.abs(z)<1.22&&y>deck-.012&&y<1.375)va[i+1]=deck-.012
 }
}
export const heroMetres=1.062
// The two later chapters enter the boarding shot just as the hero starts
// toward the open door. Share one clock for animation and footfalls.
export const boardCut=2.83
const boardLandings=[2.99,3.37,3.88,4.33,4.96,5.452]
const exitLandings=[1.36,1.81,2.26,2.71]
export function cabinSteps(key,previous,t,shrine=false){
 const passed=mark=>previous<mark&&t>=mark
 const beat=period=>Math.floor(previous/period)!==Math.floor(t/period)
 if(key==='board')return t<2.71?beat(.38):boardLandings.some(passed)
 if(key!=='exit')return false
 return exitLandings.some(passed)||(t>(shrine?2.92:2.77)&&beat(shrine?.52:.39))
}
const plants=[
 [[-.2,-2.54,0],[.66,...steps[1]],[1.62,-.54,deck]],
 [[-.5,-2.97,0],[.28,...steps[0]],[1.17,-1.03,deck],[1.99,-.14,deck]]
]
export const boardingBeats=[4.04,5.54]
export const stepSounds=boardingBeats.flatMap(t=>[.28,.66,1.17,1.62,1.99].map(k=>t+k))
function shoe(s,track){
 const keys=plants[track]
 let [,x,y]=keys[0],toe=0
 for(let i=1;i<keys.length;i++){
  const [end,px,py]=keys[i],start=(track?[0,-.24,.505,1.66]:[0,.11,.998])[i]
  const k=clamp((s-start)/(end-start)),arc=Math.sin(k*Math.PI)
  // Clear the near edge before sweeping a whole boot past a riser.
  // The second swing on each foot also passes the intervening tread.
  const climb=py>y,delay=climb?(py-y>.6?.25:track?.16:.26):0
  // Raise the trailing toe early enough to clear the cabin threshold.
  const liftRate=track?1.27:i===2?1.68:1.245
  x+=(px-x)*ease((k-delay)/(1-delay))
  y+=(py-y)*ease(k*(climb?liftRate:1))+(climb?.073:.105)*arc*arc
  toe-=(climb?.13:.14)*arc*arc*Math.cos(k*Math.PI)
 }
 return {x,y,toe}
}
// Cubic Hermite interpolation gives the pelvis continuous velocity through
// each weight transfer. Do not restart a smoothstep at every stair.
const path=[[0,-2.44,0],[.28,-2.16,.103],[.51,-1.9,.4],[.66,-1.74,.486],[.945,-1.483,.803],[1.17,-1.29,.903],[1.62,-.82,1.205],[1.99,-.34,deck],[2.25,-.135,deck],[2.72,.106,deck],[3.36,.391,deck]]
function travel(s,j,curve=path,initial=j===1?1.42:0){
 const last=curve.length-1
 if(s>=curve[last][0])return curve[last][j]
 let i=0
 while(s>curve[i+1][0])i++
 const a=curve[i],b=curve[i+1],h=b[0]-a[0],u=clamp((s-a[0])/h)
 function speed(k){
  if(k===0)return initial
  if(k===last)return 0
  const l=curve[k-1],m=curve[k],r=curve[k+1]
  if((m[j]-l[j])*(r[j]-m[j])<=0)return 0
  return (r[j]-l[j])/(r[0]-l[0])
 }
 return a[j]+(b[j]-a[j])*ease(u)+h*u*(1-u)*((1-u)*speed(i)-u*speed(i+1))
}
// The hero's feet are rigged farther apart than the walking clip. Work in
// aircraft space while a foot bears weight, then convert to each bind ankle.
const ankleLane=side=>side<0?-.1971:.1827
const stance=side=>side*.107
const bootOffset=side=>side<0?.065:.073
const boardingLane=-.115
const seatedHeight=deck+.748*heroMetres-.407
const approachTime=2.71
function approach(run,start,duration){
 return start+(-2.44-start)*run+(duration*1.42+2.44+start)*run*run*(run-1)
}
const meetStep=approach(1-.43/approachTime,-8.4,approachTime)
// Time, forward travel, pelvis height above the ground minus the boot,
// and lateral weight transfer. The lower leg pushes after the lead foot lands.
const ascent=[
 [-.43,meetStep,.771,0],[-.28,-2.883,.71,.016],[0,-2.55,.787,-.052],
 [.27,-2.355,.750,.012],[.53,-2.081,1.116,.055],[.66,-1.928,1.13,-.012],
 [.96,-1.61,1.513,-.055],[1.17,-1.392,1.515,.013],[1.42,-1.083,1.846,.056],
 [1.62,-.864,1.944,-.012],[1.91,-.587,1.954,-.058],[2.27,-.44,1.911,.026],
 [2.57,-.44,1.969,0],[2.69,-.44,1.961,0],[3.36,-.44,seatedHeight,0]
]
// Alternate support legs. The landing time on one foot precedes toe-off
// on the other, including the two short steps inside the cabin.
const climbs=[
 [[-.23,.28,...steps[0]],[.676,1.17,-1.03,deck]],
 [[.292,.66,...steps[1]],[1.186,1.62,-.54,deck]]
]
function climbBoot(s,j){
 let x=j?-2.54:-2.935,y=0,toe=0,rollX=0
 for(const [start,end,px,py] of climbs[j]){
  const k=clamp((s-start)/(end-start)),arc=Math.sin(Math.PI*k)**2
  const high=py-y>.6
  // Roll off the ball of the foot. Let the boot trail the shin while
  // the knee rises, then unfold it as it swings through the doorway.
  const roll=ease((s-start+.11)/.11)*(1-ease(k))
  const push=(high?.26:.22)*roll
  rollX+=.215*Math.sin(push)
  toe+=push+(high?.87:j?.685:.71)*arc
  const delay=high?.14:j?.22:.19
  x+=(px-x)*ease((k-delay)/(1-delay))
  y+=(py-y)*ease(k*(high?1.222:j?1.54:1.197))+.047*arc
 }
 return {x,y,toe,rollX}
}
function heroBoard(s,run,seat){
 const x=s<-.43?approach(run,-8.4,approachTime):travel(s,1,ascent,1.86)
 const y=travel(s,2),lane=boardingLane
 const z=lane+(.2-lane)*(1-ease(run))+(seat.z-lane)*ease((s-2.21)/1.15)+travel(s,3,ascent,0)
 const turn=ease((s-1.94)/.85),sit=ease((s-2.69)/.67)
 const duck=ease((s+.3)/.94)*(1-ease((s-1.57)/.62))
 const lean=.1+.38*duck+.26*Math.sin(Math.PI*sit)-.046*sit
 const blend=ease((s+.43)/.24)
 const feet=[-1,1].map((side,j)=>{
  const offset=bootOffset(side)
  if(s>=1.65){
   const advance=seatBack+.1+side*.057
   const k=clamp(j?(s-2.26)/.482:(s-1.65)/.6)
   return pivotFoot(side,x,z,Math.PI/2*(1+turn),k,
    (j?-.54:-1.03)-offset,lane-stance(side),Math.PI/2,
    seat.x-stance(side),seat.z-advance,Math.PI,offset*(1-ease(k)))
  }
  const f=climbBoot(s,j),ahead=f.x-x
  return {ahead,ankle:ahead-offset+f.rollX,up:f.y-y,toe:f.toe,
   lateral:stance(side)-ankleLane(side)+z-lane}
 })
 const hipHeight=travel(s,2,ascent,0)-y
 return {s,x,y,z,turn,sit,hipHeight,lean,duck,feet,blend,run,heading:turn*(Math.PI+cabinYaw)}
}
export function boardingPose(t,hero=false){
 const s=t-boardingBeats[+hero],duration=hero?approachTime:1.48
 const run=clamp(1+s/duration)
 const seat=cabinPoint(seatBack,seatLanes[+hero])
 if(hero)return heroBoard(s,run,seat)
 const trackX=s<0?approach(run,-6.06,duration):travel(s,1)
 const y=travel(s,2),lane=-.405
 const x=trackX+(seat.x-seatBack)*ease((s-1.62)/1.74)
 const z=lane+(-1.58-lane)*(1-ease(run))+(seat.z-lane)*ease((s-2.21)/1.15)
 const turn=ease((s-1.94)/.85),sit=ease((s-2.69)/.67)
 const duck=ease((s+.3)/.94)*(1-ease((s-1.57)/.62))
 const lean=.1+.38*duck+.26*Math.sin(Math.PI*sit)-.046*sit
 const blend=ease((s+.43)/.45)
 const feet=[-1,1].map(side=>{
  const k=+(side===1),f=shoe(s,k)
  const p=clamp((s-1.9-k*.42)/.407),arc=Math.sin(Math.PI*p)
  // Two short pivot steps, then plant the soles and lower the hips.
  const ahead=(f.x-x)*(1-ease(p))+(trackX+.10+side*.057)*ease(p)
  const up=f.y-y+.128*arc,toe=f.toe+.108*arc
  return {ahead,ankle:ahead,up,toe}
 })
 const twist=Math.sin(Math.PI*turn)
 const desired=.949-.0594-.115-.081*duck-.054*twist-.389*sit
 let hipHeight=desired
 for(const f of feet){
  const reach=Math.sqrt(Math.max(0,.799**2-(f.ahead-.022)**2))
  hipHeight=Math.min(hipHeight,f.up+reach)
 }
 return {s,x,y,z,turn,sit,hipHeight,lean,duck,feet,blend,run,heading:turn*(Math.PI+cabinYaw)}
}


// Project a planted pair of cabin-space coordinates onto the moving hips.
// These offsets are in metres on the scaled hero, before root rotation.
function pivotFoot(side,x,z,yaw,k,ax,az,a,bx,bz,b,toeOffset){
 const t=ease(k),lift=Math.sin(Math.PI*k)**2
 const dx=ax+(bx-ax)*t-x,dz=az+(bz-az)*t-z
 const ankle=dx*Math.sin(yaw)+dz*Math.cos(yaw)
 return {ankle,ahead:ankle+toeOffset,up:.083*lift,toe:.083*lift,
  lateral:dx*Math.cos(yaw)-dz*Math.sin(yaw)-ankleLane(side),yaw:a+(b-a)*t-yaw}
}

// From the doorway to the next shot, start with the velocity at the last
// step, turn away from the hull, and meet the next travelling camera on axis.
function outside(s,hero,shrine){
 // Stay on the tread axis until the trailing leg joins the walk clip.
 const delay=hero?.52:0,startX=hero?-2.45:-2.72
 const speed=hero?-1.36:-1.71/1.42
 const duration=(shrine?3.13:hero?2.65:1.38)-delay
 const t=clamp((s-1.42-delay)/duration)
 const dx=(shrine?-5.02:hero?-7.14:-5.96)-startX-speed*delay
 const dz=shrine?3.58:hero?.04:-.99
 const endX=shrine?-.6:-(hero?8.04:9.65)/4.56,endZ=shrine?1.45:-(hero?4.91:4.46)/4.56
 const curve=(d,v,w)=>d*ease(t)+duration*t*(1-t)*(v-(v+w)*t)
 const tangent=(d,v,w)=>6*t*(1-t)*d/duration+v*(1-4*t+3*t*t)+w*t*(3*t-2)
 const X=curve(dx,speed,endX)+speed*Math.min(delay,s-1.42),Z=curve(dz,0,endZ)
 const angle=Math.atan2(tangent(dz,0,endZ),-tangent(dx,speed,endX))
 return {x:startX+X,z:(hero?.08:-.43)+Z,heading:Math.PI+angle,groundDistance:Math.hypot(X,Z)}
}

// Leaving the aircraft reverses the load transfer. The rear foot rolls
// onto its toe and supports the pelvis until the descending boot touches.
const descent=[
 [-.88,-.44,seatedHeight],[-.62,-.44,1.77],
 [-.36,-.566,1.911],[0,-1.01,1.928],[.22,-1.114,1.797],[.48,-1.252,1.555],
 [.66,-1.47,1.46],[.89,-1.733,1.149],[.945,-1.794,1.149],[1.124,-2.028,1.038],
 [1.36,-2.37,.735],[1.42,-2.45,.744],[1.69,-2.8,.718],[1.9,-3.1,.69]
]
const descendSteps=[
 [[.491,.93,...steps[0]],[1.394,1.83,-3.26,0]],
 [[.015,.48,...steps[1]],[.942,1.38,-2.67,0]]
]
function heroExit(pose,u,s,shrine){
 const {x:seat,z:lane}=pose,aisle=.08
 const rise=ease(u/.54),turn=ease((u-.28)/.55)
 const {x,z,heading,groundDistance}=s>=1.42?outside(s,true,shrine):{
  x:travel(s,1,descent,0),z:lane+(aisle-lane)*ease(u/.66),
  heading:Math.PI/2*(1+turn),groundDistance:0
 }
 const y=deck-.402*ease(s/.48)-.403*ease((s-.48)/.45)-.4*ease((s-.93)/.45)
 const feet=pose.feet.map((f,j)=>{
  const side=j?1:-1,heel=bootOffset(side)
  let px=j?-.896:-1.088,py=deck,toe=0,roll=0
  if(s<0){
   const k=clamp(j?(u-.245)/.293:(u-.55)/.33)
   return pivotFoot(side,x,z,Math.PI/2+heading,k,
    seat-stance(side),lane-f.ankle,Math.PI,
    px+heel,aisle+stance(side),1.5*Math.PI,heel*ease(k))
  }
  for(const [a,b,X,Y] of descendSteps[j]){
   const k=clamp((s-a)/(b-a)),arc=Math.sin(Math.PI*k)**2
   const first=Y===steps[1][1],last=Y===0&&j===0
   const push=first?0:ease((s-a+.35)/.35)*(1-ease(k))
   roll+=push*1.1
   toe+=push*1.1+arc*(first?.31:.21)
   px+=(X-px)*ease(k*(first?1.14:1.12))
   const delay=first?.446:last?.1:.133
   py+=(Y-py)*ease((k-delay)/(1-delay))+(first?.055:.022)*arc
  }
  const ahead=x-px
  const ankle=ahead-heel+.195*Math.sin(roll)+.16*(1-Math.cos(roll))
  return {ahead,ankle,up:py-y,toe,lateral:stance(side)-ankleLane(side)}
 })
 const duck=rise*(1-ease((s-.31)/.89)),blend=1-ease((s-1.66)/.31)
 return {...pose,s,x,y,z,feet,blend,duck,hipHeight:travel(s,2,descent,0)-y,
  sit:1-rise,turn:1-turn,lean:.08+.31*duck+.18*Math.sin(Math.PI*rise),heading,groundDistance,exiting:true}
}
// Ueno and the hospital use the same seats, door sill and exterior steps.
export function leave(t,hero,shrine=false){
 const pose=boardingPose(9.42,hero)
 const u=Math.max(0,t-(hero?0:1.02)),start=hero?.88:1.13
 const s=u-start,rise=ease(u/.54),turn=ease((u-.28)/.55)
 if(hero)return heroExit(pose,u,s,shrine)
 const {x:seat,z:lane}=pose,aisle=-.43
 const {x,z,heading,groundDistance}=s>=1.42?outside(s,hero,shrine):{
  x:s<0?seat+(-1.01-seat)*ease((u-.26)/(start-.26)):-1.01-1.71*s/1.42,
  z:lane+(aisle-lane)*ease(u/.82),heading:Math.PI/2*(1+turn),groundDistance:0
 }
 const y=deck-.402*ease((s-.09)/.48)-.403*ease((s-.54)/.45)-.4*ease((s-.98)/.42)
 const feet=pose.feet.map((f,j)=>{
  const side=j?1:-1
  let px=j?-1.06:-1.135,py=deck,lift=0
  const plants=j?[[.02,.48,...steps[1]],[.78,1.38,-2.67,0],[1.57,2.04,shrine?-3.98:-4.16,0]]:
   [[.315,.93,...steps[0]],[1.14,1.67,shrine?-3.345:-3.49,0]]
  for(const [a,b,X,Y] of plants){
   const k=clamp((s-a)/(b-a))
   px+=(X-px)*ease(k*1.13);py+=(Y-py)*ease((k-.42)/.58)
   lift+=.086*Math.sin(k*Math.PI)**2
  }
  const shuffle=(1-rise)*f.ahead+side*.15*Math.sin(ease((u-.23)/(start-.23))*Math.PI*4)
  const ahead=shuffle+(x-px-shuffle)*ease((s+.18)/.18)
  return {ahead,ankle:ahead,up:py-y+lift,toe:lift}
 })
 const duck=rise*(1-ease((s-.31)/.89)),blend=1-ease((s-1.32)/.48)
 let h=pose.hipHeight+(.775-.082*duck-pose.hipHeight)*rise
 const span=.799
 if(blend)for(const f of feet){
  const reach=Math.sqrt(Math.max(0,span**2-(f.ankle-.022)**2-(f.lateral||0)**2))
  h=Math.min(h,f.up+reach)
 }
 return {...pose,s,x,y,z,feet,blend,duck,hipHeight:h,sit:1-rise,turn:1-turn,
  lean:.08+.31*duck+.18*Math.sin(Math.PI*rise),heading,groundDistance,exiting:true}
}
