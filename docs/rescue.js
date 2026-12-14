import {cabin,departure,flightTime,doorTravel} from './sequence.js?v=22'
import {group,mesh,flat,xy,box,light,glow,smooth,PI,tex,art,dims} from './engine.js?v=22'
import {grid,CLOTH,PAINT,polish} from './finish.js?v=22'
import {arena} from './master.js?v=22'
import {boardHero} from './prologue.js?v=22'
const data=await (await fetch('./bluebird.bin?v=22')).arrayBuffer()
const {sin,cos,atan2}=Math
let craft
// Rounded upholstery and twin stitched bolsters, with clearance for shoulders.
function pad(parent,x,y,z,w,h,d,color,trim){
 const curve=a=>Math.sign(a)*Math.abs(a)**.34
 const seat=grid(parent,28,18,(u,v)=>{
  const a=2*PI*u,b=PI*(v-.5),r=curve(Math.cos(b))
  const k=curve(Math.sin(a))*r
  const seam=Math.exp(-(((Math.abs(k)-.68)/.052)**2))
  return [x+.5*w*curve(cos(a))*r*(1-.14*seam),
   y+.5*h*curve(sin(b)),z+.5*d*k,.9+.06*r-.38*seam+.12*v,.75+.247*k,.25-.247*curve(sin(b))]
 },color,CLOTH,trim)
 seat.noReflect=true
}
const glass=[.001,.001,.499,.499],quilt=[.001,.501,.499,.999],skin=[.501,.501,.999,.999]
function lining(hull,door,trim){
 const U=PI/2
 // Inside the original open shell, clear of the two paths to the seats.
 box(hull,.897,2.858,0,.28,.186,2.05,0x101a25)
 box(hull,.75,2.81,0,.018,.025,1.78,0xffb76e).gain=1.44
 xy(hull,1.018,2.13,0,2.23,1.97,trim,0xffffff,-U,quilt)
 for(const side of [-1,1]){
  const z=side*1.022
  xy(hull,-.045,2.136,z,2.34,1.93,trim,0xf9faff,side>0?PI:0,quilt)
  const inset=z-side*.018
  xy(hull,.19,2.387,inset,1.24,1.075,trim,0xc4dcff,side>0?PI:0,glass)
  box(hull,-.46,2.129,inset,.045,1.96,.056,0x303843)
  box(hull,.84,2.129,inset,.045,1.96,.056,0x303843)
  box(hull,.165,1.807,inset,1.44,.071,.08,0x141923)
  box(hull,.12,2.98,inset,.9,.049,.052,0xffca7c).gain=1.7
  light(hull,.11,2.969,z-side*.08,1.4,.55,0xff9643,.35)
  box(hull,-.63,2.37,inset,.211,.36,.089,0x181f26)
  box(hull,-.63,2.37,z-side*.085,.043,.212,.046,0xce4121).rotation.z=.25
  // Tracks run from the guide at the cabin nose to the aft stop.
  box(hull,-1.35,2.145+side*1.034,1.15,.118,.065,4.77,0x182532)
  box(hull,-1.414,2.145+side*1.034,1.15,.015,.021,4.77,0x88939a)
 }
 // The full sliding panel has separate outer paint, glazing and trim.
 box(door,-1.399,2.145,0,.085,2.039,2.312,0x15212d)
 xy(door,-1.443,2.145,0,2.267,1.997,trim,0xc4c0bd,-U,skin)
 xy(door,-1.354,2.145,0,2.261,1.989,trim,0xffffff,U,quilt)
 for(const s of [-1,1]){
  const x=-1.399+s*.05
  if(s>0)xy(door,x,2.509,0,1.92,.93,trim,0x9aacc5,U,glass)
  box(door,x+s*.024,2.011,-.872,.05,.133,.336,0x151922)
  box(door,x+s*.061,2.018,-.872,.047,.043,.236,s>0?0xed8728:0x7b8285)
 }
}
function airframe(){
 const paint=tex(art.bluebird),trim=tex(art.airliner)
 const hull=group(),rotor=group(hull,0,4.68,.597),fan=group(hull,0,2.803,9.264),door=group(hull)
 let start=0
 for(const parent of [hull,rotor,fan]){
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
  pad(hull,.43,1.574,z,.56,.165,.65,0x94a2b0,trim)
  pad(hull,.706,z>0?1.875:1.94,z>0?.582:z,.245,.77,.625,0xcad0d6,trim)
  pad(hull,.699,z>0?2.31:2.44,z>0?.582:z,.211,.296,.381,0xcfd5de,trim)
 }
 lining(hull,door,trim)
 const beacon=light(hull,0,5.72,9.89,1.9,1.9,0xff1703)
 const lamp=light(hull,-.69,2.91,.16,1.9,1.2,0xffd399)
 const shadow=flat(hull,0,.012,.44,6,11,glow,0x010409,8)
 shadow.noReflect=true
 const city=xy(undefined,0,180,-53,1,1,tex(art.aerial),0xffffff,0,undefined,24|16777216)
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
 door.position.z=doorTravel(t)
 lamp.opacity=.18+.21*door.position.z/2.34
 city.visible=t>=11.34
 const interior=seconds>=cabin&&seconds<departure
 boardHero(t<6.61||interior?seconds:null,arena.x,arena.z)
 if(interior){
  const reverse=seconds>=12.11&&seconds<14.79
  const drift=.018*sin(6*seconds)+.004*sin(34*seconds)
  const k=smooth((seconds-8.22)/10)
  player.set(x-.42+.132*k+(reverse?.123:0),2.407+drift*.48,z+(reverse?-.21:.24))
  return [reverse?-2.30:-.91,(reverse?-.11:.047)+.012*sin(5*seconds)]
 }
 if(city.visible){
  // The chase camera is above the aircraft. Keep the skyline clear of the HUD.
  const k=Math.min(1,(t-11.34)/6.7)
  player.set(0,180,0)
  const span=53*Math.max(dims.w,dims.h*16/9)/dims.f*1.22
  city.scale.set(span,span*9/16,1);city.position.x=span*(.086-.073*k)
  const margin=Math.max(0,9/32-53*dims.h/(2*dims.f*span)-.001)
  city.position.y=180+Math.min(.045,margin)*span
  hull.position.set(-5.4-2.4*k,178.6+4.9*k,-14.4-21*k)
  hull.rotation.set(.31+.18*k,.99-.61*k,-.13+.24*k,'YXZ')
  shadow.opacity=0
  return [0,0]
 }
 if(seconds>=6.61&&seconds<cabin){
  // Hold the same screen direction across boarding and closure.
  const push=smooth((t-6.61)/1.61)
  player.set(x-4.07+.43*push,lift+2.011,z+.63-.45*push)
  return [-PI/2+.103-.06*push,.041]
 }
 const a=smooth((t-1.9)/2.55),b=smooth((t-4.48)/2.18)
 player.set(arena.x-4+5.41*a+2.96*b-12*up,1.37+1.96*down+.53*a+2.6*up,arena.z+4.3-2.61*a-2*up)
 const dx=player.x-x,dz=player.z-z-.36
 return [atan2(dx,dz),atan2(lift+2.06+down-player.y,Math.hypot(dx,dz))]
}
