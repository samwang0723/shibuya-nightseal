import {cabin,departure,flightTime} from './sequence.js?v=21'
import {group,mesh,flat,xy,box,light,glow,smooth,PI,tex,art,dims} from './engine.js?v=21'
import {grid,CLOTH,PAINT,polish} from './finish.js?v=21'
import {arena} from './master.js?v=21'
import {boardHero} from './prologue.js?v=21'
const data=await (await fetch('./bluebird.bin?v=21')).arrayBuffer()
const {sin,cos,atan2}=Math
let craft
// Rounded upholstery and twin stitched bolsters, with clearance for shoulders.
function pad(parent,x,y,z,w,h,d,color){
 const curve=a=>Math.sign(a)*Math.abs(a)**.34
 const seat=grid(parent,28,18,(u,v)=>{
  const a=2*PI*u,b=PI*(v-.5),r=curve(Math.cos(b))
  const k=curve(Math.sin(a))*r
  const seam=Math.exp(-(((Math.abs(k)-.68)/.052)**2))
  return [x+.5*w*curve(cos(a))*r*(1-.14*seam),
   y+.5*h*curve(sin(b)),z+.5*d*k,.9+.06*r-.38*seam+.12*v]
 },color,CLOTH)
 seat.noReflect=true
}
function airframe(){
 const paint=tex(art.bluebird)
 const hull=group(),rotor=group(hull,0,4.68,.597),fan=group(hull,0,2.803,9.264),door=group(hull)
 let start=0
 for(const parent of [hull,rotor,fan,door]){
  const [n,k]=new Uint32Array(data,start,2)
  const va=new Float32Array(data,start+8,n*6),ix=new Uint32Array(data,start+8+n*24,k)
  start+=8+n*24+k*4
  const o=polish(mesh(parent,va,ix,paint),PAINT)
  o.resident=true;o.gain=.76
 }
 // Step, threshold and two inward-facing seats behind the open door.
 box(hull,-1.51,.57,0,.53,.076,2.14,0x27323e)
 box(hull,-1.77,.58,0,.03,.055,2.14,0xe6bf68)
 box(hull,0,1.17,0,2.42,.07,2.27,0x172232)
 for(const z of [-.43,.44]){
  pad(hull,.43,1.574,z,.56,.165,.65,0x293746)
  pad(hull,.706,1.94,z,.245,.77,.625,0x303945)
  pad(hull,.699,2.44,z,.211,.296,.381,0x35424e)
 }
 box(door,-1.208,2.147,0,.048,1.91,2.22,0x1a2532)
 box(door,-1.174,2.48,0,.024,.63,1.85,0x344955)
 box(door,-1.134,1.97,-.81,.085,.065,.32,0xe59928)
 const beacon=light(hull,0,5.72,9.89,1.9,1.9,0xff1703)
 const lamp=light(hull,-.69,2.91,.16,1.9,1.2,0xffd399)
 const shadow=flat(hull,0,.012,.44,6,11,glow,0x010409,8)
 shadow.noReflect=true
 const city=xy(undefined,0,180,-53,1,1,tex(art.aerial),0xffffff,0,undefined,24)
 city.noReflect=true;city.gain=.96;city.visible=false
 return {hull,rotor,fan,door,beacon,lamp,shadow,city}
}
export function extraction(seconds,player){
 const t=flightTime(seconds)
 if(t==null){
  if(craft)craft.city.visible=craft.hull.visible=false
  boardHero(null);return
 }
 const {hull,rotor,fan,door,beacon,lamp,shadow,city}=craft??=airframe()
 hull.visible=true
 const down=1-smooth(t/2.5),up=smooth((t-8.22)/3.65)
 const lift=down*8.4+up*10.1
 const x=arena.x+8.4+down*1.9+up*.9,z=arena.z-.2-up*3.5+down*4
 hull.position.set(x,lift,z);hull.rotation.set(up*.088,0,-.052*down)
 rotor.rotation.y=24*seconds;fan.rotation.x=47*seconds
 shadow.position.y=.021-lift;shadow.opacity=1-lift*.098
 beacon.opacity=.17+Math.max(0,sin(7*seconds))**12
 const slide=smooth((t-2.59)/.91)*(1-smooth((t-7.13)/.93))
 lamp.opacity=.39*slide
 door.position.set(-.33*smooth(slide*6),0,2.47*smooth((slide-.11)/.89))
 city.visible=t>=11.34
 const interior=seconds>=cabin&&seconds<departure
 boardHero(t<6.61||interior?seconds:null,arena.x,arena.z)
 if(interior){
  const reverse=seconds>=12.11&&seconds<14.79
  const drift=.018*sin(6*seconds)+.004*sin(34*seconds)
  const k=smooth((seconds-8.22)/10)
  player.set(x-.42+.132*k,2.407+drift*.48,z+(reverse?-.21:.24))
  return [reverse?-2.23:-.91,-.043+.017*sin(5*seconds)]
 }
 if(city.visible){
  // The chase camera is above the aircraft. Keep the skyline clear of the HUD.
  const k=Math.min(1,(t-11.34)/6.7)
  player.set(0,180,0)
  const span=53*Math.max(dims.w,dims.h*16/9)/dims.f*1.12
  city.scale.set(span,span*9/16,1);city.position.x=span*(.04-.078*k)
  const margin=Math.max(0,9/32-53*dims.h/(2*dims.f*span)-.001)
  city.position.y=180-Math.min(.058,margin)*span
  hull.position.set(-3.9-2.4*k,178.6+4.9*k,-14.4-21*k)
  hull.rotation.set(.31+.18*k,.99-.61*k,-.13+.24*k,'YXZ')
  shadow.opacity=0
  return [0,0]
 }
 if(seconds>=6.61&&seconds<cabin){
  player.set(x+.017,lift+2.34,z+.46)
  return [PI/2-1.53*(1-smooth((t-6.61)/.92)),-.17+.23*(1-smooth((t-6.7)/.54))]
 }
 const a=smooth((t-1.9)/2.55),b=smooth((t-4.48)/2.18)
 player.set(arena.x-4+5.41*a+2.96*b-12*up,1.37+1.96*down+.53*a+2.6*up,arena.z+4.3-2.61*a-2*up)
 const dx=player.x-x,dz=player.z-z-.36
 return [atan2(dx,dz),atan2(lift+2.06+down-player.y,Math.hypot(dx,dz))]
}
