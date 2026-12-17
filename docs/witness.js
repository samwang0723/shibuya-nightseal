import {expression} from './face-geometry.js?v=53'
import {speechFor} from './sound.js?v=32'
// The red coat and the passenger share the train's world transform.
// The cloth, hair, fingers and jaw move in local space, independently of
// the camera. Distances in metres. Positive Z points down the aisle to car 3.
import {PI,group,satsuki,mesh,rod,flat,glow,smooth,lerp} from './engine.js?v=27'
import {rig,wrist} from './cast-rig.js?v=31'
import {surfaceMesh} from './surface-mesh.js?v=27'
import {pendulum} from './pendulum.js?v=27'
import {threshold,doorZ,drop} from './path.js?v=27'
import {womanAt} from './crossing.js?v=27'
import {makeYuta} from './yuta.js?v=27'
const {sin,cos,abs,max}=Math
const site=group(undefined,threshold+1.54,.097-drop,doorZ-womanAt)
function shadow(parent,x,z,w,h){
 const o=flat(parent,x,.014,z,w,h,glow,0x050207,8)
 o.opacity=.94
 return o
}
import {seats} from './arrival.js?v=32'
const yuta=makeYuta(site,shadow)
const root=group(site),hips=group(root),back=group(hips),head=group(back,0,.578,-.009)
const castShadow=shadow(root,0,.018,1.42,1.75)
const data=await surfaceMesh('satsuki',true,31)
const limbs=[-1,1].map(sign=>{
 const arm=group(back,.143*sign,.412,-.032),elbow=group(arm,0,-.238),hand=group(elbow,0,-.235)
 const thigh=group(hips,.102*sign,-.035),shin=group(thigh,0,-.38),foot=group(shin,0,-.35)
 return {sign,arm,elbow,hand,thigh,shin,foot,clutch:wrist(elbow,hand,sign,false)}
})
const {perform,suit,face}=rig(data,satsuki,hips,back,head,limbs)
// Tapered wet locks. The roots are in head space, independently of the
// cheek UVs and the blinking and talking offsets. Each lock has a narrow
// lit ridge and a dark underside, with a little give at the ends.
const fringe=[]
for(const side of [-1,1]){
 const strips=[],indices=[]
 for(let j=0;j<6;j++){
  const drift=(j-2.5)*1.98+1.3*sin(j*3.7+side)
  const start=strips.length/6
  for(let k=0;k<=28;k++){
   const a=k/28,u=a*(.73+.055*j),v=max(0,1-u)
   const x=side*(6+(50+drift)*(1-v**(5.18+.52*side+.38*j))+2.25*sin(7*u+j*.83)+1.9*side*sin(u*4))
   const y=715-158*u
   const z=94+5*sin(PI*u*2.1)-16*u+1.2*cos(j*4)-.29*drift
   const width=(j===2?.94:j===4?.59:.27)*(.04+1-a**2.1)
   for(const f of [-1,0,1]){
    strips.push(.001*(x+f*width),.001*y-.56741,.001*(z+12.75+(1-Math.abs(f))*width),0,0,
      .45+(!f?.38+.61*Math.max(0,cos(19*u+j*2)):0))
   }
   if(k)for(let f=0;f<2;f++){
    const b=start+(k-1)*3+f
    indices.push(b,b+3,b+1,b+1,b+3,b+4)
   }
  }
 }
 const lock=mesh(head,strips,indices,0,0x101422,128)
 lock.position.y=.136
 for(let i=1;i<lock.vertices.length;i+=6)lock.vertices[i]-=.136
 fringe.push(lock)
}
// Silver crescent fastened just above her left ear.
for(let j=0;j<23;j++){
 const pos=n=>[.067+.005*sin(n*PI/23)-.011*cos(n*PI/23),.088-.011*sin(n*PI/23)+.008*n/23,.074+.012*cos(n*PI/23)]
 const pin=rod(head,pos(j),pos(j+1),.0038*sin((j+.1)*PI/23),0xb8c6d6,8,.0038*sin((j+.98)*PI/23))
 pin.flags=128;pin.gain=1.13+.41*cos(j*.57)
}
const sway=pendulum(14,.51,.28),flutter=pendulum(10,.48,.25),swing=pendulum(17,.54,.16)
let prior
export function witness(ride,pose,time){
 const resting=!!ride?.seated
 for(const lock of fringe)lock.rotation.z=resting?0:.012*sin(time*3.3)+.028*(pose?.lunge||0)
 site.visible=!resting&&!!ride&&ride.aisle.opened===2
 if(!site.visible&&!resting){prior=undefined;return}
 const sec=pose?.exit||0
 const parent=resting?seats:site
 if(root.parent!==parent)parent.add(root)
 castShadow.visible=!resting
 yuta(time,sec,resting?seats:null)
 if(resting){
  const air=sin(time*2.62)
  prior=undefined
  root.position.set(.338,0,0);root.rotation.y=-.09
  hips.position.y=.538;hips.rotation.y=0
  back.rotation.set(.132+.023*air,-.17,-.055)
  head.rotation.set(.146-.022*air,-.49+.041*air,-.13)
  for(const {sign,shin,thigh} of limbs){
   thigh.rotation.set(-1.348,0,.042*sign);shin.rotation.x=1.51
  }
  for(const {sign,arm:shoulder,elbow,hand,clutch} of limbs){
   shoulder.rotation.set(sign<0?-.42:-.15,0,(sign<0?.085:.24)*sign)
   elbow.rotation.set(sign<0?-1.36:-.32,sign<0?.62:.18,0,'YXZ')
   hand.rotation.set(sign<0?.61:-.57,sign<0?.02:.25,-.06*sign)
   clutch(.42,0)
  }
  face.gain=1.08;perform(.06+.04*air,0,0,null,expression(time,4.12,null));suit()
  return
 }
 root.rotation.y=0
 for(const {elbow} of limbs)elbow.rotation.y=0
 const dt=prior===undefined?1:time-prior
 prior=time
 const {turn=0,twist=0,rise=0,walk=0,step=0,dx=-.227,z=0,eyes:glare=0,fall=0,lunge=0,contact=0,recoil=0}=pose||{}
 const breath=sin(3.3*time),feed=(1-turn)*(.041*sin(time*6.3)+.022*sin(time*12.6))
 const delayed=sway(twist+.62*lunge-.46*recoil,dt)
 const tail=flutter(1.12*rise+.76*lunge-.86*recoil,dt)
 const lash=swing(turn+1.1*twist,dt)
 const stagger=sin(PI*twist),h=lerp(.34,.861,rise)-.017*lunge-.068*recoil+.01*breath
 root.position.set(dx,0,z)
 hips.position.y=h
 hips.rotation.y=2.95*(1-twist)+.107*step-.11*walk
 const lean=.83*(1-rise)+.139*rise+feed+.077*lunge-.45*recoil+.017*breath
 back.rotation.set(lean,-.4*stagger+.08*step,.038*breath-.094*stagger-.151*recoil,'YXZ')
 head.rotation.set(.35*(1-turn)-.65*turn*(1-rise)-.181*rise-.028*lunge+.203*recoil+.068*fall+.41*(pose?.look||0),
   -1.52*turn*(1-twist)+.103*step+.463*(pose?.look||0),-.125*turn-.061*walk-.035*breath+.18*recoil,'YXZ')
 for(const {sign,shin,thigh} of limbs){
  const bend=1-rise
  thigh.rotation.x=-1.17*bend-.131*rise+.22*step*sign
  thigh.rotation.z=.165*bend*sign
  shin.rotation.set(2.47*bend+.226*rise-.24*step*sign,0,0)
 }
 for(const {sign,arm:shoulder,elbow,hand,clutch} of limbs){
  // Wind the arms in opposition. Her leading hand rakes diagonally
  // across the lens as the trailing shoulder checks the forward motion.
  const leading=sign<0,cut=pose?.cut||0
  const reach=walk*(leading?.41:.13)+lunge*(leading?.84:.78)+contact*.14
  const swipe=leading?(.505+cut*.69)*lunge:-.18*lunge
  shoulder.rotation.set(-.06-lean-reach+.09*step*sign,.14*sign,sign*(.116+.169*rise+.28*recoil-.06*lunge)+swipe)
  elbow.rotation.set(-.39-.131*step*sign-.13*walk-(leading?1.38-.79*cut:.48)*lunge-.49*recoil,0,0,'XYZ')
  hand.rotation.set(-.21-(leading?.28:.22)*lunge,.29*sign,.087*sign+.27*lunge)
  const curl=.37+.123*sin(3.6*time+sign)+.21*(1-rise)+.11*walk
  clutch(lerp(lerp(curl,.02,lunge),.98,Math.min(1,contact+.37*recoil)),(1-fall)*smooth((lunge-.07)/.39))
 }
 face.gain=.96+glare*.09+.064*recoil+.031*breath
 const voice=speechFor('satsuki'),eyes=expression(time,4.12,voice)
 eyes.blink*=1-lunge
 perform(.16*lunge+.12*walk+.24*recoil+.045*(1+breath),
   .5*walk+.94*lunge+.18*recoil,0,voice,eyes)
 suit(.97*lash+delayed+.054*breath,tail+.18*step+.14*lunge,glare)
}
