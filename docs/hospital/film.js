import {flat,glow,main,view,group,Vector3,cam,dims,paint,project,ctx,present,materials,rod,light,PI,smooth,lerp,clamp,rnd} from '../engine.js?v=33'
import {officer} from '../oda.js?v=33'
import {airframe} from '../bluebird.js?v=27'
import {passenger,boardHero,visitShrine} from '../prologue.js?v=33'
import {heroMetres,doorTravel} from '../sequence.js?v=31'
import {survivors} from '../crowd.js?v=33'
import {phone} from '../phone.js?v=27'
import {incident} from '../incident.js?v=27'
import {zombie} from '../infected.js?v=33'
import {hands} from '../actors.js?v=27'
import {ritual,layers,flashColors} from '../ritual.js?v=27'
import {cast,gesture,impact} from '../ueno/hands.js?v=27'
import {labScale} from './binding.js?v=34'
import {ink,setsReady} from './maps.js?v=34'
const {detail}=await (ink?import('./sleeve.js?v=34'):import('./closeup.js?v=33'))
import {roof,lab,stair,town,cargo,restY,signal,hatch,push,reds,stairsPoint} from './scenery.js?v=34'
import {zone,attackPose} from './chapter.js?v=33'
const {sin,cos,atan2,hypot,max,min,exp}=Math
const {hull,city,rotor,fan,door,beacon,lamp,shadow,contacts}=airframe()
const seat=group(hull),oda=officer(seat),target=new Vector3()
const throng=Array.from({length:20},(_,i)=>zombie([0,1,2,1,0,2,0][i%7],i>=4))
const king=zombie(2),eye=king.points
// The crown grows from the animated head, in the bind pose of the original rig.
const crown=group(king.socket,(eye[0]+eye[3])/2,eye[1]+.063,eye[2]-.091)
for(let i=0;i<13;i++){
 const a=i*2*PI/13,r=.092,y=.14+.092*cos(a*5)+.053*rnd()
 const base=[r*sin(a),-.049,r*cos(a)],mid=[1.36*base[0],.09,1.36*base[2]],tip=[2.29*base[0],y+.072,1.8*base[2]]
 rod(crown,base,mid,.045,0x151324,5,.055)
 rod(crown,mid,tip,.055,0x191628,5,.0001)
 rod(crown,[base[0]*1.49,-.041,base[2]*1.49],[mid[0]*1.43,.093,mid[2]*1.43],.005,0xff8a16,4,.002).gain=2
}
// Staggered obsidian growths along the shoulder line.
for(const s of [-1,1])for(let i=0;i<10;i++){
 const f=i/10,x=s*(.105+.135*f),z=-.075+.018*sin(i*6.21)
 const y=1.438-.042*f,l=.084+.142*sin(PI*f)+.044*cos(i*3.3)
 rod(king.body,[x,y,z],[x+s*.131,y+l,z+.14*cos(i*1.55)],.056,0x121122,5,.002)
 rod(king.body,[x,y,z+.051],[x+s*.093,y+l*.52,z+.079*cos(i*1.55)+.036],.005,0xee620d,4,.001)
}
const halo=light(crown,0,.052,-.115,1.23,1.02,0xf55e0b,.47)
king.eyes.forEach(o=>{o.color=0xffad18;o.scale.setScalar(1.43)})
// Pool contact shadows, with no per-frame tree mutations.
const caseShadow=setsReady?flat(lab,0,labScale.tableHeight+.001,labScale.tableZ,.98,.68,glow,0x030c0c,8|16):null
const shade=Array.from({length:setsReady?22:0},()=>flat(main,0,0,0,1,1,glow,0x010306,8|16))
let used=0
function contact(x,y,z,size=1){
 if(!setsReady)return
 const pad=shade[used++]
 pad.visible=true;pad.opacity=.96
 pad.position.set(x,y,z)
 pad.scale.set(2.1*size,1.42*size,1)
}
const drops=Array.from({length:1050},()=>[rnd(),rnd(),rnd(),rnd()])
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
function pilot(t,time,call=0,hero=true){
 if(seat.parent!==hull)hull.add(seat)
 seat.visible=true
 oda(0,time,false,{local:true,escape:t,guideTime:time,lift:0,fight:-1,call})
 if(hero)passenger(hull,t)
 contacts.forEach((o,i)=>o.opacity=smooth((t-(i<2?6.64:8.14))/.61))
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
 const s=out?9.42-1.35*t:board?2.64+t:walk?4:key==='landing'?12-2.58*smooth((t-4.53)/1.22):12
 door.position.z=doorTravel(s);lamp.opacity=.21+.22*door.position.z/2.34
 if(!walk){
  const call=key==='ring'?smooth((t-.16)/1.28):key==='hHide'?1-smooth(t/1.14):['hPick','hCall','hRoute','mark','hAsk'].includes(key)?1:0
  pilot(s,time,call)
 }
 if(!onRoof){
  const hero=['hAsk','hShow','hFirst'].includes(key),both=key==='ring'||key==='hRain'
  if(high)shot(-11+1.3*t,16.75-.87*t,-15.84-.28*t,0,6.71-.125*t,0,1.03,-.038*sin(t))
  else if(key==='mark'||key==='cure'){seat.visible=false;shot(.44,2.48,.26,.48,1.5,-.34,.99)}
  else if(both)shot(0,2.46,-.88,0,2.38,.31,.89)
  else {
   const sign=hero?-1:1
   shot(-.19*sign,2.47+.009*sin(time*1.26),-.65+.018*t,.38*sign,2.438,.34,1.24,.012*sin(time))
  }
  return
 }
 hatch(0)
 if(arrive){
  if(key==='title')shot(-15.2,10.32,22.71,-.33,8.16,1.1,1.083)
  else shot(18.9-7*a,19.7-2.6*a,25-5*a,0,7.87,1,1.08,.032)
 }else if(key==='landing'){
  shot(10.62-.71*t,2.38-.17*t,-7.12,-2,2.44+y*.88,3,1.12)
 }else if(out||board){
  shot(6.28-.38*t,1.38+.07*t,-4.12-.26*t,-1.97,1.49,1.25-(out?t:4-f*4)*.63,1.17)
 }else if(walk){
  const back=key==='return',p=clamp(t/4.56),v=back?1-p:p
  hatch(back?1-smooth(p*3):smooth((p-.77)/.18))
  const ax=lerp(-2.12,2.79,v),az=lerp(-4.14,-12.18,v),bx=lerp(-.58,3.88,v),bz=lerp(-2.96,-12.61,v)
  const yaw=(back?0:PI)-.49
  contact(ax,.028,az);contact(bx,.028,bz)
  visitShrine(ax,az,yaw,t*1.44,true,0,heroMetres)
  standing(time,bx,bz,yaw,{stride:1})
  if(!setsReady){
   if(back)shot(ax-2.28,1.17+.051*sin(t*11),az+4.01,ax+.66,1.31,az,1.06)
   else shot(ax-.12,1.51+.047*sin(t*11),az+4.8,ax+1.36,1.54,az-1.64,1.14)
  }else if(back)shot(ax-1.65,1.32+.03*sin(t*11),az+4.44,ax+.66,1.55,az,1.06)
  else shot(1.72+1.81*v,1.52+.035*sin(t*11),.88-8.22*v,.34+2.95*v,1.84,-11.94,1.14)
 }else shot(-13.5,1.24+.25*t,-8.72,-1,2+y,3,1.08)
}
function actor(e,x,y,z,yaw,time,walk,dead=0,hurt=0){
 e.p.visible=true;e.p.position.set(x,y,z);e.p.rotation.y=yaw
 e.pose(time,walk,hurt,dead,hurt)
}
function descent(key,t,time,i,c){
 const moving=key==='descend',assist=key==='cover',entry=key==='hDown'
 const p=moving?i===7?clamp(t/2.59):min(t/2.04,1)+smooth((t-2.04)/1.27):0
 const s=i%2?-1:1,F=stairsPoint(i,p),jitter=moving?sin(p*10*PI):0
 const X=F.x+.031*jitter,Y=F.y+1.581+.031*Math.abs(jitter),Z=F.z+(moving?0:.44*s)
 const r=F.angle
 shot(X,Y,Z,X-3.86*sin(r),Y-1.86+1.48*sin(PI*max(0,p-1)),Z-3.86*cos(r),1.08,.012*jitter)
 const ride=incident(entry?8.32:key==='torch'?8.32+t:12+time)
 Object.assign(ride,{red:setsReady?.58+.07*sin(time*3):1.09+.12*sin(time*3),light:setsReady?.57:.045,aimX:0,aimY:-.033,travelLight:0,stride:jitter})
 if(!entry&&key!=='torch')ride.beam=setsReady?.75:.99
 if(entry)standing(time,-.64,.35,.52,{y:-.78,watch:.8})
 if(assist)standing(time,-s*.52,.38*s,r+PI,{y:-1.7*i-.54,assist:exp(-((t-.84)**2)*92)})
 if(assist||key==='stairs'){
  const u=stairsPoint(i,.845-.37*(assist?clamp(t*.53):c.progress||0))
  const dead=assist?clamp((t-.86)/.97):c.dead
  actor(throng[0],u.x-.179*s,u.y-.04,u.z,r,time,.55,dead,c.hurt)
  target.copy(throng[0].p.position)
 }
 for(const [j,l] of reds.entries())l.opacity=setsReady?.35+.12*cos(j*2+time*4.3):.93+.27*cos(j*2+time*4.3)
 return ride
}

function ward(key,t,time,c){
 const before=key==='hKnock'||key==='hPush',open=key==='breach',intro=key==='hSee'||key==='hLock'
 const fight=key==='lab',boss=['rise','king','hKing','fall'].includes(key)
 const move=open?smooth((t-.49)/2.14):before?0:1
 push(move)
 signal.opacity=.32+.13*sin(time*3)
 if(caseShadow)caseShadow.opacity=.94
 const dy=restY-1.136
 cargo.position.set(0,restY,labScale.tableZ);cargo.rotation.set(0,0,0)
 if(before||open){
  const reach=open?smooth(t/.62):key==='hPush'?smooth((t-2.3)/1.06)*.6:0
  const z=11.21-.14*reach-1.05*move,x=.64+.39*move
  visitShrine(-x,z,PI,t,false,.03,heroMetres,reach)
  standing(time,x,z,PI,{push:reach})
  if(before)shot(key==='hKnock'?-1.62:1.42,1.56,13.45,0,1.43,10.57,1.16)
  else shot(0,1.24+.32*move,15.12-5.36*smooth(t/3.57),0,1.54,8.66,1.12)
 }else if(intro){
  if(key==='hSee'&&t>1.84)shot(-.42+.1*t,1.76,-8.42-.44*t,0,1.39+dy,labScale.tableZ,2.37)
  else if(key==='hLock'){
   standing(time,1.43,7.42,-1.04,{watch:1,crouch:.37})
   if(setsReady)shot(.52,1.43,9.39,1.19,1.38,7.27,1.41)
   else shot(-.29,1.43,9.01,1.2,1.37,7.27,1.33)
  }else shot(.15,1.64,9.54-t*.77,0,1.37,-6.1,1.22)
 }else if(fight)shot(.017*sin(time*2),1.597,8.56,0,.89,2.74,1.18)
 if(before||open||intro||fight){
  const k=fight?c.done||0:0
  for(let j=k;j<20;j++){
   const front=j===k,row=Math.floor(j/4),col=j%4
   const x=front?0:(col-1.5)*1.26+.34*sin(2.44*j)+.11*sin(time*1.28+j)
   const z=front?(fight?3.93+2.07*(c.progress||0):3.8):2.41-row*2.73+.47*sin(j*7.22)-.35*col
   const e=throng[front?0:j-k]
   contact(x,.012,z)
   actor(e,x,0,z,-.13*x,time+2.12*j,front?.63:.29,front?c.dead:0,front?c.hurt:0)
   if(front)target.copy(e.p.position)
  }
 }else if(boss){
  const rise=key==='rise',fall=key==='fall',p=rise?smooth(t/3.85):1
  const z=-6+9.04*p+1.48*(c.progress||0),dead=fall?smooth(t/3.15):0
  const {raise,swing,side}=attackPose(key==='king'&&!c.clock?t:0,c.done||0)
  const lunge=raise*smooth((swing+.07)/.49)
  contact(0,.012,z+.75*lunge,1.66)
  king.p.visible=true
  king.p.position.set(0,-1.18*(1-p),z+.75*lunge)
  king.p.rotation.y=.19*raise*(side?-1:1)
  king.pose(time,.72,raise,dead,swing,0,side)
  king.p.scale.set(1.72,1.577,1.55)
  for(const {o} of king.draws){o.color=dead>.26?0xf7b45e:0x98c5bb;o.gain=1.15}
  halo.opacity=.48+.18*sin(time*4.63)+raise*.84
  target.set(0,.59,z)
  if(rise)shot(.91-.8*p,.42+.42*p,4.55+3*p,0,1.05+1.13*p,z,1.29)
  else if(key==='hKing')shot(-.69+.095*t,1.75,6.14,0,2.42,z,1.39)
  else shot(0,1.46,8.61+.53*lunge,0,1.38+.31*raise,z,1.04-.11*raise)
 }else{
  const f=key==='hGrab'?1:smooth((t-3.22)/2.3),k=key==='hGrab'?1:smooth((t-4.08)/1.54)
  if(caseShadow)caseShadow.opacity=.94-.74*k
  cargo.position.set(.035*k,restY+.26*k,labScale.tableZ+.234*k);cargo.rotation.y=-.059*k
  if(t<3.22&&key==='collect')shot(0,1.61+.029*sin(t*12),6.62-t*5.22,0,1.23+dy,labScale.tableZ,1.23)
  else shot(.85-.41*f,1.798+dy+.22*f,-12.77-.4*f,0,1.31+dy+.21*k,labScale.tableZ+.07+.25*k,1.34)
 }
}
const streetPeople=[[-.47,.21],[.48,-.1],[-1.62,-1.87],[1.54,-2.35]]
function street(key,t,time){
 const list=streetPeople.map(([x,z],j)=>{
  const k=key==='heal'?smooth((t-.54-.38*j)/4.16):1
  if(k<1){
   const e=throng[j]
   actor(e,x,0,z,.04,time,.31*(1-k))
   for(const {o} of e.draws){o.flags|=8;o.opacity=1-k}
   for(const l of e.eyes)l.opacity=.62*(1-k)
  }
  return {x,z,k}
 })
 survivors(time,list)
 if(key==='heal')shot(-.62+.135*t,1.32+.044*t,3.91-.22*t,.03,1.45,0,1.58)
 else if(key==='hHome')shot(.93,1.601,1.65,.414,1.545,-.17,1.45)
 else if(key==='hSaved')shot(-.76,1.59,1.68,-.43,1.56,.15,1.43)
 else shot(0,1.36,key==='end'?7:3.36+.38*t,0,1.31,-.71,1.46)
}
function weather(time,key,t,area){
 const {h,w}=dims,high=key==='mist',street=area==='dawn',roof=area==='roof'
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
 if(high||street){
  const r=high?smooth(t/1.4):1
  ctx.globalAlpha=r
  for(const [a,b,c,d] of drops){
   const f=(b+time*.44)%1,side=a<.5?-1:1
   const v=new Vector3(side*(1.29+f*(3+10*d)),1.24-10*f*f,1+f*8*c)
   const {x,y,k}=high?project(...v.applyQuaternion(hull.quaternion).add(hull.position).toArray()):
    {x:w*((a+.03*sin(4*f))%1),y:f*h,k:h*.7}
   if(k<=0)continue
   ctx.fillStyle=c>.67?'#ffdf93':'#6ee0d8'
   ctx.globalAlpha=r*(1-f)*(.62+d*.48)
   const size=max(.84,k*(high?.091:.004)*d)
   ctx.fillRect(x,y,size,size*1.6)
  }
  if(high){
   for(let side of [-1,1])for(let j=0;j<23;j++){
    const q=j/23,v=new Vector3(side*(1.26+6.5*q),1.17-9*q*q,1+q*6.14)
    const p=project(...v.applyQuaternion(hull.quaternion).add(hull.position).toArray())
    const R=(.37+q*2.65)*p.k
    if(R<=0)continue
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,R)
    g.addColorStop(0,'#76ffef');g.addColorStop(1,'#b1fff300')
    ctx.fillStyle=g;ctx.globalAlpha=r*.17*(1-q);ctx.fillRect(p.x-R,p.y-R,R*2,R*2)
   }
  }
  if(street){
   const light=ctx.createRadialGradient(w*.5,h*.2,0,w*.5,h*.24,w*.61)
   light.addColorStop(0,'#fed690');light.addColorStop(1,'#41b5d800')
   ctx.fillStyle=light;ctx.globalAlpha=.19*(key==='heal'?smooth(t/5):1);ctx.fillRect(0,0,w,h)
  }
 }
 ctx.restore()
}
export function film(key,t,time,i=0,combat={}){
 used=0
 for(const pad of shade)pad.visible=false
 const area=zone(key),outside=area==='roof',air=area==='air'
 materials.hospital(area)
 roof.visible=outside;lab.visible=area==='lab';stair.visible=area==='stair';town.visible=area==='dawn'
 hull.visible=city.visible=air||outside
 boardHero(null);seat.visible=false;survivors(time,null)
 for(const e of throng){
  e.p.visible=false
  for(const {o} of e.draws){o.flags&=~8;o.opacity=1}
  for(const o of e.eyes)o.opacity=.52
 }
 king.p.visible=false
 const {spell=0,glyph='光',clock=0,hurt=0}=combat
 const active=clock>0,strong=spell===4,old=active&&spell<3,learned=active&&!old
 const age=clock-(old?1.31:impact(strong)),dead=clamp(age/.78)
 const c={...combat,hurt,dead:key==='king'?0:dead}
 let ride=null
 if(hull.visible){flight(key,t,time,outside);sky(time)}
 else if(stair.visible)ride=descent(key,t,time,i,c)
 else if(lab.visible)ward(key,t,time,c)
 else street(key,t,time)
 if(hurt)cam.rotation.z+=.021*hurt*sin(time*57)
 hands(time,old?spell:0,old?clock:0,0,old?0:3,0)
 const flash=ritual(old?clock:0,old?spell:0,target)
 gesture(learned,strong,clock,time)
 phone(!active?ride:null)
 if(old||ride)view.visible=true
 detail(key==='mark'||key==='cure',key==='cure',t,time)
 const pop=learned&&age>=0?exp(-age*10)*(strong?.114:.063):0
 paint(time,flash+pop,old?flashColors[spell]:strong?[255,208,87]:[76,255,161],hurt,air||stair.visible||lab.visible,false,ride)
 weather(time,key,t,area)
 if(old)layers(time,clock,spell,false,target,false)
 if(learned)cast(strong,clock,{x:target.x,y:target.y+1.16,z:target.z},glyph)
 if(key==='end'||key==='fall'||key==='cure'||key==='mist'){
  ctx.save();ctx.globalAlpha=key==='end'?.61:key==='fall'?.37*smooth(t/3.2):key==='cure'?.17*exp(-((t-2.51)**2)*3.23):smooth((t-7.41)/1.06)*.82
  ctx.fillStyle=key==='end'?'#01080e':key==='fall'?'#ffc963':'#b1ede5';ctx.fillRect(0,0,dims.w,dims.h);ctx.restore()
 }
 present()
}
