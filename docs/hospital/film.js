import {equipment,recovery,streetPeople} from './staging.js?v=41'
import {flat,light,glow,main,view,group,Vector3,cam,dims,paint,ctx,present,materials,PI,smooth,lerp,clamp,rnd} from '../engine.js?v=33'
import {officer} from '../oda.js?v=36'
import {airframe} from '../bluebird.js?v=36'
import {passenger,boardHero,visitShrine} from '../prologue.js?v=36'
import {heroMetres,boardCut,doorTravel} from '../sequence.js?v=31'
import {survivors} from './survivors.js?v=41'
import {phone} from '../phone.js?v=27'
import {incident} from '../incident.js?v=27'
import {zombie} from '../infected.js?v=33'
import {hands} from '../actors.js?v=27'
import {ritual,layers,flashColors} from '../ritual.js?v=27'
import {cast,gesture,impact,summon} from '../ueno/hands.js?v=37'
import {labScale} from './binding.js?v=35'
import {detail} from './sleeve.js?v=36'
import {roof,lab,stair,town,cargo,restY,signal,hatch,push,reds} from './scenery.js?v=36'
import {spray} from './rain.js?v=36'
import {leave,doorway,stairFrame,stairsPoint,flightSeconds,leadTime} from './path.js?v=36'
import {stairPose} from './stair-gait.js?v=43'
import {formation,groupSize,arrivalSeconds} from './ward.js?v=36'
import {zone} from './chapter.js?v=36'
import {patient as king} from './patient.js?v=35'
const {sin,cos,atan2,hypot,max,min,exp}=Math
const {hull,city,rotor,fan,door,beacon,lamp,shadow,contacts}=airframe()
const seat=group(hull),oda=officer(seat),target=new Vector3()
const throng=Array.from({length:groupSize},(_,i)=>zombie([0,1,2,1,0,2,0][i%7],i>=4))
const caseShadow=flat(lab,0,restY+.001,labScale.tableZ,.96,.68,glow,0x030c0c,8|16)
const shade=Array.from({length:groupSize},()=>flat(main,0,0,0,1,1,glow,0x010306,8|16))
let used=0
function contact(x,y,z,size=1){
 if(size<=0)return
 const pad=shade[used++]
 pad.visible=true;pad.opacity=.96
 pad.position.set(x,y,z)
 pad.scale.set(2.1*size,1.42*size,1)
}
const drops=Array.from({length:1050},()=>[rnd(),rnd(),rnd(),rnd()])
const mist=spray(hull,drops)
function shot(x,y,z,a,b,c,lens=1.22,roll=0){
 cam.position.set(x,y,z)
 cam.rotation.set(atan2(b-y,hypot(x-a,z-c)),atan2(x-a,z-c),roll,'YXZ')
 dims.f=lens*dims.h*min(1,dims.aspect/1.62)
}
function sky(time){
 const d=78,span=d*max(dims.w,dims.h*16/9)/dims.f*1.19
 city.position.set(.052*span*sin(time*.23),.031*span*cos(time*.21),-d).applyQuaternion(cam.quaternion).add(cam.position)
 city.quaternion.copy(cam.quaternion)
 city.scale.set(span,span*9/16,1)
}
function pilot(t,time,call=0,exit=null,close=false){
 if(seat.parent!==hull)hull.add(seat)
 seat.visible=true
 oda(0,time,false,{local:true,portrait:close,escape:t,guideTime:time,lift:0,fight:-1,call,exit:exit===null?null:leave(exit,false)})
 passenger(hull,exit??t,exit===null?null:leave(exit,true),close?time:null)
 contacts.forEach((o,i)=>{
  o.opacity=exit==null?smooth((t-(i<2?6.64:8.14))/.61):1-smooth((exit-(i<2?1.02:0))/.57)
 })
}
function standing(time,x,z,yaw=PI,options={}){
 if(seat.parent!==main)main.add(seat)
 seat.visible=true
 oda(0,time,false,{blocking:true,x,z,yaw,...options})
}
function flight(key,t,time,onRoof){
 const high=key==='mist',up=key==='lift',arrive=key==='approach'||key==='title'
 const f=smooth(t/4.95),a=key==='title'?.89:f
 const d=arrive?1:key==='landing'?1-smooth(t/4.86):up?f:0
 const y=high?7+sin(t)*.27:onRoof?d*10.3+(arrive?3.5-3.5*a:0):0
 const x=onRoof?-2+(arrive?9*(1-a):0):0,z=onRoof?3-(arrive?5*(1-a):0):0
 hull.position.set(x,y,z)
 hull.rotation.set(high?.084:.033*d,onRoof?-PI/2+.41*d:high?-.62+t*.12:0,high?-.073:-.032*d,'YXZ')
 rotor.rotation.y=24*time;fan.rotation.x=47*time
 shadow.position.y=.019-y;shadow.opacity=onRoof?.94/(1+y*.35):0
 beacon.opacity=.18+max(0,sin(7.4*time))**16
 const board=key==='board',out=key==='exit',walk=['sprint','return'].includes(key)
 const s=out?9.34:board?boardCut+t:walk?4:key==='landing'?12-2.58*smooth((t-4.53)/1.22):12
 door.position.z=doorTravel(s);lamp.opacity=.21+.22*door.position.z/2.34
 if(!walk){
  const call=key==='ring'?smooth((t-.16)/1.28):key==='hHide'?1-smooth(t/1.14):['hPick','hCall','hRoute','mark','hAsk'].includes(key)?1:0
  pilot(s,time,call,out?t:null,!onRoof&&!high)
 }
 if(!onRoof){
  const hero=['hAsk','hShow','hFirst'].includes(key),both=key==='ring'||key==='hRain'
  if(high)shot(-11+1.3*t,16.75-.87*t,-15.84-.28*t,0,6.71-.125*t,0,1.03,-.038*sin(t))
  else if(key==='mark'||key==='cure'){seat.visible=false;shot(.44,2.48,.26,.48,1.5,-.34,.99)}
  else if(both)shot(0,2.46,-.88,0,2.438,.31,1.31/Math.min(1,dims.aspect/1.62))
  else {
   const sign=hero?-1:1
   shot(-.19*sign,2.47+.009*sin(time*1.26),-.65+.018*t,.38*sign,hero?2.395:2.438,.34,hero?1.46:1.24,.012*sin(time))
  }
  return
 }
 hatch(0)
 if(arrive){
  if(key==='title')shot(-15.2,10.32,22.71,-.33,8.16,1.1,1.083)
  else shot(18.9-7*a,19.7-2.6*a,25-5*a,0,7.87,1,1.08,.032)
 }else if(key==='landing'){
  shot(10.62-.71*t,2.38-.17*t,-7.12,-2,2.44+y*.88,3,1.12)
 }else if(out){
  shot(3.18+.37*t,1.75-.046*t,-.54-1.27*t,-1.88,1.97-.95*smooth((t-.67)/1.99),2.54-1.14*t,1.44)
 }else if(board){
  shot(4.45-.34*t,1.37+.09*t,-3.64-.49*t,-1.52,1.08+1.03*smooth((t-2.8)/1.76),-4.82+6.82*smooth(t/4.79),1.38)
 }else if(walk){
  const back=key==='return',p=clamp(t/4.56),v=back?1-p:p
  hatch(back?1-smooth(p*3):smooth((p-.77)/.18))
  // Match the foot of the stairs on the outbound cut, and the actors'
  // separate approach lanes on the return. Ease into the door direction.
  const route=(x,z,endX,endZ)=>{
   const dx=endX-x,dz=endZ-z
   if(!back)return [lerp(x,endX,p),lerp(z,endZ,p),PI-atan2(dx,-dz),hypot(dx,dz)*p]
   const bend=p*p*(1-p)
   return [endX-dx*(p+bend),endZ-dz*p,atan2(-dx*(1+2*p-3*p*p),-dz),hypot(dx*(p+bend),dz*p)]
  }
  const [ax,az,facing,heroDistance]=route(back?-2.2:-2.12,back?-5.4:-4.14,2.79,-12.18)
  const [bx,bz,yaw,runDistance]=route(back?-.42:-.58,back?-3.06:-2.96,3.88,-12.61)
  contact(ax,.028,az);contact(bx,.028,bz)
  visitShrine(ax,az,facing,t,{distance:heroDistance,running:true},0,heroMetres)
  standing(time,bx,bz,yaw,{stride:1,runDistance})
  if(back)shot(ax-1.65,1.32+.03*sin(t*11),az+4.44,ax+.66,1.55,az,1.06)
  else shot(1.72+1.81*v,1.52+.035*sin(t*11),.88-8.22*v,.34+2.95*v,1.84,-11.94,1.14)
 }else shot(-13.5,1.24+.25*t,-8.72,-1,2+y,3,1.08)
}
function actor(e,x,y,z,yaw,time,walk,dead=0,hurt=0){
 e.p.visible=true;e.p.position.set(x,y,z);e.p.rotation.y=yaw
 e.pose(time,walk,hurt,dead,hurt)
}
function descent(key,t,time,i,c){
 const leadIn=key==='lead',moving=leadIn||key==='descend',assist=key==='cover',entry=key==='hDown'
 const {camera:F,lead,heading:r,pitch,phase,guide}=stairFrame(i,leadIn?t-leadTime:moving?t:entry||key==='torch'?-leadTime:0,c.stepAhead)
 const jitter=moving?(c.gait??1)*sin(phase*PI):0
 const X=F.x+.021*jitter,Y=F.y+1.59+.021*Math.abs(jitter),Z=F.z
 shot(X,Y,Z,X-sin(r),Y-pitch,Z-cos(r),1.02,.008*jitter)
 const ride=incident(entry?8.32:key==='torch'?8.32+t:12+time)
 Object.assign(ride,{red: .58+.07*sin(time*3),light:.57,aimX:0,aimY:-.033,travelLight:0,stride:jitter})
 ride.raise*=c.gear.phone
 ride.beam=(key==='torch'?ride.beam:.75)*ride.raise
 // Only the red emergency lighting and a soft ambient fill remain in combat.
 ride.light+=.10*(1-ride.raise)
 const stride=moving?(c.gait??1)*clamp(min(t,(leadIn?leadTime:flightSeconds(i))-t)*5):0
 standing(time,lead.x,lead.z,lead.angle+PI,{y:lead.y,guard:true,watch:1,
  stride,stairPose:stairPose(guide,stride),
  assist:assist?exp(-((t-.84)**2)*92):0})
 if(assist||key==='stairs'){
  const u=stairsPoint(i,3.83-1.39*(assist?clamp(t*.53):c.progress||0),.32)
  const dead=assist?clamp((t-.86)/.97):c.dead
  actor(throng[0],u.x,u.y-.04,u.z,r,time,.55,dead,c.hurt)
  target.copy(throng[0].p.position)
 }
 for(const [j,l] of reds.entries())l.opacity=.35+.12*cos(j*2+time*4.3)
 return ride
}

function ward(key,t,time,c){
 const before=key==='hKnock'||key==='hPush',open=key==='breach',intro=key==='hSee'||key==='hLock'
 materials.hospital('lab',before||open)
 const rush=key==='rush',fight=key==='lab'||rush,boss=['rise','king','hKing','fall'].includes(key)
 const door=before||open?doorway(key,t):null
 const move=door?.move??1
 push(move)
 signal.opacity=.19+.06*sin(time*3)
 caseShadow.opacity=.94
 const dy=restY-1.136
 cargo.position.set(0,restY,labScale.tableZ);cargo.rotation.set(0,0,0)
 if(before||open){
  const {reach,palm,x,z,heroX,heroZ}=door
  visitShrine(heroX,heroZ,PI,t,{doorTravel:11.21-heroZ},.03,heroMetres,palm)
  standing(time,x,z,PI,{push:reach})
  if(before)shot(key==='hKnock'?-1.62:1.42,1.56,13.45,0,1.43,10.57,1.16)
  else shot(0,1.24+.32*move,15.12-5.36*smooth(t/3.57),0,1.54,8.66,1.12)
 }else if(intro){
  if(key==='hSee'&&t>1.84)shot(-.42+.1*t,1.76,-8.42-.44*t,0,1.39+dy,labScale.tableZ,2.37)
  else if(key==='hLock'){
   standing(time,1.43,7.42,-1.04,{watch:1,crouch:.37})
   shot(.52,1.43,9.39,1.19,1.38,7.27,1.41)
  }else shot(.15,1.64,9.54-t*.77,0,1.37,-6.1,1.22)
 }else if(fight)shot(.017*sin(time*2),1.597,8.56,0,.47,2.74,1.18)
 if(before||open||intro||fight){
  const k=rush?groupSize:fight?c.done||0:0
  const arrival=rush?t/arrivalSeconds:1
  for(const {slot,front,x,z} of formation(k,c.clock,c.progress,arrival)){
   const e=throng[slot],death=front?c.dead:0
   contact(x,.012,z,1-death)
   actor(e,x,0,z,-.13*x,time+2.12*slot,rush?.91:front?.63:.29,death,front?c.hurt:0)
   if(front)target.copy(e.p.position)
  }
 }else if(boss){
  const {advance:p,z,power,lunge,headY,slam}=king.pose(key,t,time,c)
  target.set(0,.59,z)
  if(key==='rise')shot(.91-.8*p,.46+.49*p,4.55+3*p,0,1.05+1.01*p,z,1.29)
  else if(key==='hKing')shot(-.54+.095*t,1.88,5.82,0,headY-.03,z,1.69)
  else if(key==='fall')shot(-.37*t,1.46+.48*t,8.61-.36*t,0,1.38-.97*smooth(t/1.69),z-1.32*smooth(t/1.72),1.04)
  else {
   // The answer controls occupy the lower third on short screens.
   // Follow the descending fist down to the floor through the impact.
   const contact=smooth((lunge-.50)/.50)
   shot(.39*slam,1.42-.47*slam,8.10+.18*power-.35*slam,0,
    1.19+.29*power-.67*contact-.555*slam*contact,z,1.21-.13*power-.13*contact-.092*slam)
  }
 }else{
  const f=key==='hGrab'?1:smooth((t-3.22)/2.3),k=key==='hGrab'?1:smooth((t-4.08)/1.54)
  caseShadow.opacity=.94-.74*k
  cargo.position.set(.035*k,restY+.26*k,labScale.tableZ+.234*k);cargo.rotation.y=-.059*k
  if(t<3.22&&key==='collect')shot(0,1.61+.029*sin(t*12),6.62-t*5.22,0,1.23+dy,labScale.tableZ,1.23)
  else shot(.85-.41*f,1.798+dy+.22*f,-12.77-.4*f,0,1.31+dy+.21*k,labScale.tableZ+.07+.25*k,1.34)
 }
}
const pools=streetPeople.map(({x,z,height:h})=>{
 const rim=light(town,x,h*.59,z-.24,1.58*h,2.05*h,0x66f3dd)
 const heart=light(town,x,h*.68,z+.37,.43*h,.75*h,0xffedbc)
 const veil=light(town,x,h*.5,z+.34,.58*h,1.48*h,0xb2fff3)
 const glints=Array.from({length:27},(_,i)=>light(town,x,0,z,.054,.078,i%3?0xe6ffee:0xffde89))
 return ({pulse,dt})=>{
  const tail=exp(-((dt/.64)**2))
  rim.opacity=tail*.52
  heart.opacity=.16*tail+.44*pulse
  veil.opacity=.56*pulse
  for(const [i,q] of glints.entries()){
   const f=clamp((dt+.56-.038*(i%11))/1.12),a=i*2.4+f*1.27
   const r=(.10+.034*(i%4)+f*.24)*h
   q.position.set(x+r*cos(a),h*(.11+.53*((i*17)%27)/27+.57*f),z+r*sin(a))
   q.opacity=sin(f*PI)**2*1.34
  }
 }
})
function street(key,t,time){
 const list=streetPeople.map(({x,z,size,slot,yaw},j)=>{
  const phase=recovery(key==='heal'?t:8,j)
  pools[j](phase)
  if(!phase.human){
   const e=throng[slot]
   actor(e,x,.014,z,yaw,time,.31*(1-phase.calm))
   e.p.scale.setScalar(size)
   for(const {o} of e.draws)o.gain+=.21*phase.calm+.47*phase.pulse
   for(const l of e.eyes)l.opacity=.62*(1-phase.calm)
  }
  return phase
 })
 survivors(time,list,key,t)
 if(key==='heal')shot(-.44+.11*t,1.32+.044*t,4.18-.24*t,.03,1.18+.041*t,0,1.6)
 else if(key==='hHome')shot(-.055,1.465,1.33-.085*smooth(t/2.84),.602,1.431,-.025,2.86)
 else if(key==='hSaved')shot(.035,1.62,1.57-.08*smooth(t/2.91),-.55,1.60,.18,2.83)
 else if(key==='hTogether'&&t<1.8)shot(-.11,1.501,.08+.08*t,.055,1.46,-1.35,2.61)
 else shot(0,1.28,key==='end'?5.5:3.56+.5*(t-1.8),0,1.065,-.45,1.5)
 return key==='hHome'||key==='hSaved'||(key==='hTogether'&&t<1.8)?1.38:0
}
function weather(time,key,t,area){
 const {h,w}=dims,street=area==='dawn',roof=area==='roof'
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 if(street||roof){
  ctx.strokeStyle=street?'rgba(138,245,231,.29)':'rgba(193,223,255,.17)'
  ctx.lineWidth=h*.00114;ctx.beginPath()
  for(const [a,b,c,d] of drops){
   const x=((a+time*.028)%1)*w,y=((b+time*(.71+c))%1)*h
   ctx.moveTo(x,y);ctx.lineTo(x-h*.0026,y-h*.024*d)
  }
  ctx.stroke()
 }
 if(street){
  for(const [a,b,c,d] of drops){
   const f=(b+time*.44)%1,x=w*((a+.03*sin(4*f)+1)%1)
   ctx.fillStyle=c>.67?'#ffdf93':'#6ee0d8'
   ctx.globalAlpha=(1-f)*(.6+d*.36)
   ctx.beginPath();ctx.arc(x,f*h,max(.42,h*.00162*d),0,PI*2);ctx.fill()
  }
  const light=ctx.createRadialGradient(w*.5,h*.2,0,w*.5,h*.24,w*.61)
  light.addColorStop(0,'#fed690');light.addColorStop(1,'#41b5d800')
  ctx.fillStyle=light;ctx.globalAlpha=.10*(key==='heal'?smooth(t/5):1);ctx.fillRect(0,0,w,h)
 }
 ctx.restore()
}
export function film(key,t,time,i=0,combat={}){
 used=0
 for(const pad of shade)pad.visible=false
 const area=zone(key),outside=area==='roof',air=area==='air'
 if(area!=='lab')materials.hospital(area)
 roof.visible=outside;lab.visible=area==='lab';stair.visible=area==='stair';town.visible=area==='dawn'
 hull.visible=city.visible=air||outside
 boardHero(null);seat.visible=false;survivors(time,null)
 for(const e of throng){
  e.p.visible=false
  e.p.scale.setScalar(1)
 }
 king.p.visible=false
 const {spell=0,clock=0,hurt=0}=combat
 const gear=equipment(key,t,i,spell,clock,combat.sinceEntry,combat.lost)
 const active=clock>0,strong=spell===4,old=active&&gear.classic,learned=active&&gear.learned
 const age=clock-(old?1.31:impact(strong)),dead=clamp(age/.78)
 const c={...combat,gear,hurt,dead:key==='king'?0:dead}
 let ride=null
 let focus=-1
 if(hull.visible){flight(key,t,time,outside);sky(time)}
 else if(stair.visible)ride=descent(key,t,time,i,c)
 else if(lab.visible)ward(key,t,time,c)
 else focus=street(key,t,time)
 mist(key==='mist',t)
 if(hurt)cam.rotation.z+=.021*hurt*sin(time*57)
 hands(time,gear.classic?spell:0,old?clock:0,0,gear.lower,hurt)
 const flash=ritual(old?clock:0,old?spell:0,target)
 gesture(gear.learned,strong,clock,time,hurt)
 const point=learned?{x:target.x,y:target.y+1.16,z:target.z}:null
 const wave=learned?summon(strong,clock,point):null
 phone(ride?.raise?ride:null)
 if(gear.classic||ride?.raise)view.visible=true
 detail(key==='mark'||key==='cure',key==='cure',t,time)
 const pop=learned&&age>=0?exp(-age*10)*(strong?.114:.063):0
 paint(time,flash+pop,old?flashColors[spell]:strong?[255,208,87]:[76,255,161],hurt,air||stair.visible||lab.visible,false,ride,false,focus,wave)
 weather(time,key,t,area)
 if(old)layers(time,clock,spell,false,target,false)
 if(learned)cast(strong,clock,point,wave)
 if(key==='end'||key==='fall'||key==='cure'||key==='mist'){
  ctx.save();ctx.globalAlpha=key==='end'?.61:key==='fall'?.37*smooth(t/3.2):key==='cure'?.17*exp(-((t-2.51)**2)*3.23):smooth((t-7.41)/1.06)*.82
  ctx.fillStyle=key==='end'?'#01080e':key==='fall'?'#ffc963':'#b1ede5';ctx.fillRect(0,0,dims.w,dims.h);ctx.restore()
 }
 present()
}
