import {cam,dims,project,paint,ctx,present,materials,light,flat,glow,main,PI,smooth,rnd,clamp,lerp} from '../engine.js?v=27'
import {monk,approachMonk} from './abbot.js?v=43'
import {shrine,recoil} from './shrine.js?v=27'
import {gesture,cast,impact,summon} from './hands.js?v=37'
import {airframe} from '../bluebird.js?v=27'
import {passenger,visitShrine,boardHero} from '../prologue.js?v=31'
import {doorTravel,heroMetres,boardCut,leave} from '../sequence.js?v=31'
import {lines} from './lines.js?v=31'
const {sin,cos,atan2,hypot,exp}=Math
import {officer} from '../oda.js?v=33'
import {group} from '../engine.js?v=33'
const helicopter=airframe(),X=-13.24,Z=9.25
const {hull,rotor,fan,door,beacon,lamp,shadow,contacts}=helicopter
const seat=group(hull),oda=officer(seat)
const search=light(hull,-.92,1.61,-2.81,1.66,1.11,0xfff1be,.96)
const pool=flat(main,0,.012,0,8.4,5.7,glow,0xffdfae,4)
pool.noReflect=true
const shower=Array.from({length:890},()=>[rnd(),rnd(),rnd(),rnd()])
const insideKeys=new Set(['uWord','uBind','trial','cast','uPulse','uSound','uPalm','uName','uReturn','bow'])
export const interior=key=>insideKeys.has(key)
function shot(x,y,z,a,b,c,lens=1.22,roll=0){
 cam.position.set(x,y,z)
 cam.rotation.set(atan2(b-y,hypot(x-a,z-c)),atan2(x-a,z-c),roll,'YXZ')
 dims.f=lens*dims.h*Math.min(1,dims.aspect/1.62)
}
function flight(key,t,time){
 const arrival=key==='arrive'||key==='title',board=key==='board',away=key==='depart'
 const d=arrival?1-smooth(t/6.16):0,u=away?smooth(t/7.7):0
 const lift=d*6.69+u*13.7
 const x=X-d*2.6-u*6,z=Z+2.18*d-4*u
 hull.position.set(x,lift,z)
 hull.rotation.set(.053*u,PI/2+(arrival?.53*smooth((6.48-t)/2.25):0)-.59*u,.06*d-.12*u,'YXZ')
 const s=arrival?t-3.71:board?t+boardCut:away?12:4
 door.position.z=doorTravel(s)
 lamp.opacity=.21+.18*door.position.z/2.34
 search.opacity=.86+.076*sin(time*17)
 rotor.rotation.y=24*time;fan.rotation.x=47*time
 shadow.position.y=.019-lift;shadow.opacity=.96/(1+lift*.5)
 beacon.opacity=.16+Math.max(0,sin(7.4*time))**16
 pool.position.set(x-3,.013,z+2.1);pool.opacity=.77/(1+.36*lift)
 pool.scale.setScalar(1+lift*.135)
 contacts.forEach((o,j)=>o.opacity=board||away?smooth((s-(j<2?6.64:8.14))/.61):0)
 // The officer stays in the far seat while the hero visits the abbot.
 oda(0,time,false,{local:true,portrait:away&&t<1.96,escape:12+.5*sin(time*1.64),guideTime:0,lift:0,fight:-1})
 contacts[0].opacity=contacts[1].opacity=1
 if(arrival||key==='exit'){
  // Stay in the aircraft coordinate system until both boots are on the path.
  const exit=leave(key==='exit'?t:0,true,true)
  passenger(hull,key==='exit'?t:0,exit)
  contacts[2].opacity=contacts[3].opacity=1-smooth(t/.57)*Number(key==='exit')
 }
 if(board||away)passenger(hull,Math.min(10.52,s),null,away&&t<1.96?time:null)
 if(arrival){
  shot(-4.33+t*.32,1.62-.044*t,27.75-.205*t,-7.36,3.61+d*4.53,3,1.32*Math.min(1,dims.aspect/1.96))
 }else if(board){
  const f=smooth(t/4.36)
  if(t<5.8)shot(X-4.53+1.46*f,1.27+.51*f,Z+8.29-2.42*f,X,1.11+1.04*f,Z+4.1-3.18*f,1.13)
  else shot(X-1.04,2.35,Z+4.18,X+.12,2.04,Z,1.4)
 }else if(away){
  if(t<1.96)shot(x-.87,lift+2.46,z+.01,x+.3,lift+2.438,z,1.31/Math.min(1,dims.aspect/1.62))
  else shot(-3.7+3*u,1.41,25.2,-7.58-11*u,3.18+13.61*u,5,1.17)
 }
}
function rain(time,amount){
 const {w,h}=dims
 ctx.save();ctx.strokeStyle='rgba(192,220,255,.24)'
 for(let j=0;j<3;j++){
  ctx.globalAlpha=amount*(.37+.186*j)
  ctx.lineWidth=h*(.00069+.00039*j);ctx.beginPath()
  for(let i=j;i<shower.length;i+=3){
   const [dx,dy,a,b]=shower[i]
   const x=((dx+time*(.019+.041*a))%1)*w,y=((dy+time*(.77+.68*j+.41*b))%1)*h
   const r=h*(.008+.006*j)*(.3+a)
   ctx.moveTo(x,y);ctx.lineTo(x-r*.16,y-r)
  }
  ctx.stroke()
 }
 ctx.restore()
}
function spray(time){
 const {x,y,z}=hull.position
 const {h}=dims
 ctx.save();ctx.globalCompositeOperation='lighter'
 ctx.globalAlpha=.49*clamp(1-y/6)
 ctx.strokeStyle='rgba(182,220,244,.56)'
 ctx.lineWidth=.0011*h;ctx.beginPath()
 for(const [a,b,c,d] of shower){
  const f=(b+time*(1.18+d))%1,r=1.12+f*6.74,angle=a*PI*2
  const p=project(x+r*cos(angle),.073+c*f*f*.53,z+r*sin(angle))
  if(p.k<=0)continue
  ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+cos(angle)*p.k*.2,p.y-.056*c*p.k)
 }
 ctx.stroke()
 const from=project(x-2.8,y+1.61,z+.92),to=project(x-3,0,z+2.17)
 if(from.k>0&&to.k>0){
  const g=ctx.createLinearGradient(from.x,from.y,to.x,to.y)
  g.addColorStop(0,'rgba(255,241,205,.36)');g.addColorStop(1,'rgba(255,236,197,.052)')
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(from.x,from.y)
  ctx.lineTo(to.x+to.k*1.94,to.y)
  ctx.quadraticCurveTo(to.x,to.y+to.k*.32,to.x-to.k*1.94,to.y)
  ctx.fill()
 }
 ctx.restore()
}
function fade(a){
 if(a<=0)return
 ctx.fillStyle='rgba(1,4,8,'+clamp(a)+')';ctx.fillRect(0,0,dims.w,dims.h)
}
let inside,focus=0
export function film(key,t,time,q){
 focus=0
 const room=interior(key)
 if(inside!==room){inside=room;materials.ueno(room)}
 const strong=q?.strong??false,doCast=key==='cast',quiz=key==='trial'||doCast
 const u=smooth(t/(lines[key]?.duration??5))
 const strike=doCast?t-impact(strong):-1
 const active=['title','arrive','exit','board','depart','uReply','uCall'].includes(key)
 const floating=key==='title'||key==='arrive'||key==='depart'
 hull.visible=pool.visible=active
 boardHero(null)
 monk(null)
 gesture(quiz,strong,doCast?t:0,time)
 shrine(room,key==='gate'?t/1.62:0,time)
 const point=recoil(strike,strong,time)
 if(active)flight(key,key==='title'?4.01:t,time)
 const pan=.017*sin(time*1.7)
 const closeMonk=(a,z,at,look=0,side=.36)=>{
  focus=1.24
  const face=monk(a,at,0,z,look,key,1,time)
  const lens=1.43+.134*u
  shot(side+pan,1.631+pan,z+1.17,face.x+.084,face.y-.054,face.z,lens)
 }
 const reverse=(z,nod=.036)=>{
  focus=1.02
  visitShrine(0,z,PI,time,false,nod,1,0,true)
  shot(.304+pan,1.612+pan,z-.89,-.063,1.542+pan*.4,z-.05,1.517+.09*u)
 }
 switch(key){
 case 'end':shot(-1.54,1.51,15,0,3.88,0,1.27);break
 case 'exit':{
  const k=smooth(t/5.43),down=smooth((t-.72)/1.91)
  shot(X+3.12+3.64*k,1.65+pan-.31*down,Z+5.81+3.45*k,
   X+.12+3.18*k,2.09-1.12*down,Z+1.01+2.54*down+1.18*k,1.22)
  break
 }
 case 'walk':{
  const k=smooth(t/4.71)
  visitShrine(-3.54*(1-k),9.24-4.65*k,PI-atan2(3.54,4.65),t,{distance:hypot(3.54,4.65)*k},0,heroMetres)
  approachMonk(t,key,time)
  shot(-4.37+1.1*k,1.22+pan,13.6-k*3.87,-.52+.22*k,3.83-1.92*k,1.07,1.09)
  break
 }
 case 'uKnock':case 'uVoice':case 'uScar':case 'uGate':{
  const knock=key==='uKnock',scar=key==='uScar'
  if((knock&&t<2.42)||(scar&&t<2.61)){
   focus=2.49
   visitShrine(0,4.59,PI,time)
   monk(knock?2:1,knock?t*.73:.5+.14*t,0,2.52,0,key,1,time)
   shot(.632+pan,1.62,5.1,-.038,1.46,2.59,1.67)
  }else closeMonk(knock||key==='uVoice'?2:1,2.52,knock?t*.81:key==='uVoice'?5.6+t*.87:.1+u*1.04)
  break
 }
 case 'uWhich':case 'uMine':case 'uFind':reverse(4.59,key==='uWhich'?.04+.24*(1-u):.024);break
 case 'gate':
  monk(3,Math.min(7.2,t*2.36),-1.71*smooth((t-1.2)/2),2.25,0,key,1,time)
  shot(-1.41+smooth(t/4)*1.41,1.54+pan,6.22-smooth(t/4.8)*6,0,2.12,0,1.17)
  break
 case 'uWord':
  monk(1,.16+u,1.19,2.65,-.57,key,1,time)
  shot(-1.55+u*.63,1.58+pan,6.43-u*.89,.58,1.16,2,1.54)
  break
 case 'uBind':case 'uPalm':case 'uSound':
  if(t<3.33)closeMonk(key==='uSound'?2:1,3.28,key==='uSound'?t*1.02:.15+u*1.21)
  else{
   monk(1,.14+u,1.21,2.52,-.6,key,1,time)
   shot(.73+.13*u,1.39,5.05,-.1,1.31,1.86,1.52+.15*u)
  }
  break
 case 'uName':case 'uPulse':reverse(4.36,.336*(1-u));break
 case 'uReturn':closeMonk(1,3.28,.11+u*1.06);break
 case 'bow':
  visitShrine(0,4.99,PI,time,false,.32*sin(t*.71))
  monk(1,t*1.34,0,3.28,0,key,1,time)
  shot(3.84,1.33,5.76,0,1.17,4,1.61)
  break
 case 'uCall':case 'uReply':
  visitShrine(X,Z+8.34,PI,time,false,0,1,0,key==='uReply')
  if(key==='uCall')shot(X-.54,2.45,Z+.47,X+.34,2.415,Z-.42,1.34)
  else shot(X+.36,1.663,Z+7.32,X-.03,1.563,Z+8.26,1.37+.038*u)
  break
 case 'trial':case 'cast':{
  focus=3.65
  const shake=strike>=0?exp(-strike*8)*(strong?.052:.009):0
  const dolly=doCast?.292*smooth(t/.71)*(1-smooth((t-1.45)/.64)):0
  shot(shake*sin(83*t),1.43+shake*cos(74*t),5.06-dolly,0,.894+dolly*.77,1.64,1.34,shake*sin(t*65)*.21)
  break
 }
 }
 const wave=doCast?summon(strong,t,point):null
 const flash=strike<0?0:exp(-strike*10)*(strong?.126:.049)
 paint(time,flash,strong?[255,205,74]:[68,255,128],0,false,false,null,false,focus,wave)
 rain(time,room?.31:quiz?.27:floating?.94:.57)
 if(floating)spray(time)
 if(doCast)cast(strong,t,point,wave)
 if(key==='gate'||key==='bow')fade(smooth((t-3.34)/1.08))
 if(['arrive','uWord','uCall'].includes(key))fade(1-smooth(t/.51))
 if(key==='depart')fade(smooth((t-6.18)/1.4)*.76)
 if(key==='end')fade(.76)
 present()
}
