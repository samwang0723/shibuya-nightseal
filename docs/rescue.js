import {cabin,departure,skyCut,closeShot,steps,deck,treadDepth,cabinYaw,cabinPoint,seatLanes,recessInsert,flightTime,doorTravel} from './sequence.js?v=25'
import {group,mesh,flat,xy,box,rod,light,glow,smooth,PI,tex,art,dims} from './engine.js?v=25'
import {grid,CLOTH,PAINT,polish} from './finish.js?v=25'
import {arena} from './master.js?v=25'
import {boardHero} from './prologue.js?v=25'
const data=await (await fetch('./bluebird.bin?v=23')).arrayBuffer()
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
const glass=[.001,.001,.499,.499],liner=[.001,.501,.499,.999],skin=[.501,.501,.999,.999]
function lining(hull,door,room,trim){
 const U=PI/2
 // Seat backs and the unglazed cockpit partition are transverse.
 // The near window and its trim slide aft with the door.
 const moving=group(door)
 moving.rotation.y=cabinYaw
 box(room,.897,2.858,0,.28,.186,2.05,0x101a25)
 box(room,.75,2.81,0,.018,.025,1.78,0xffb76e).gain=1.44
 xy(room,1.018,2.13,0,2.23,1.97,trim,0xffffff,-U,liner)
 xy(room,-1.043,2.13,0,2.23,1.97,trim,0xf9faff,U,liner)
 for(const side of [-1,1]){
  const wall=side>0?moving:room
  const z=side>0?1.201:-1.022
  xy(wall,-.045,2.136,z,2.34,1.93,trim,0xf9faff,side>0?PI:0,liner)
  const inset=z-side*.018
  xy(wall,.19,2.387,inset,1.24,1.075,trim,0xc4dcff,side>0?PI:0,glass)
  box(wall,-.46,2.129,inset,.045,1.96,.056,0x303843)
  box(wall,.84,2.129,inset,.045,1.96,.056,0x303843)
  box(wall,.165,1.807,inset,1.44,.071,.08,0x141923)
  box(wall,.12,2.98,inset,.9,.049,.052,0xffca7c).gain=1.7
  light(wall,.11,2.969,z-side*.08,1.4,.55,0xff9643,.35)
  box(wall,-.63,2.37,inset,.211,.36,.089,0x181f26)
  box(wall,-.63,2.37,z-side*.085,.043,.212,.046,0xce4121).rotation.z=.25
  // Tracks run from the guide at the cabin nose to the aft stop.
  // Recess the lower runner behind the sill along the open doorway.
  const guide=side<0?-1.143:-1.35
  box(hull,guide,2.145+side*1.034,1.15,.118,.065,4.77,0x182532)
  box(hull,guide-.064,2.145+side*1.034,1.15,.015,.021,4.77,0x88939a)
  for(const z of [-1.19,3.48])box(hull,-1.412,2.145+side*1.034,z,.121,.094,.079,0x20252c)
  for(const z of [-.95,.94]){
   const y=2.145+side*1.017
   box(door,-1.449,y,z,.059,.088,.174,0x55585b)
   rod(door,[-1.481,y,z],[-1.493,y,z],.026,0x19252c,14)
  }
  // Fixed grab rails stay inside the sliding panel.
  const edge=side*.94
  rod(hull,[-1.11,1.59,edge],[-1.11,2.6,edge],.023,0x8a8e8e,12)
  for(const h of [1.59,2.6])rod(hull,[-1.11,h,edge],[-1.11,h,side*1.06],.028,0x494c52,10)
 }
 for(const lane of seatLanes){
  // Equipment mounts for the seats, separated from the passenger footwell.
  for(const j of [-1,1]){
   box(room,.438,1.34,lane+j*.221,.406,.283,.062,0x2d343a)
   box(room,.432,1.217,lane+j*.221,.546,.044,.113,0x727579)
  }
 }
 // The full sliding panel has separate outer paint, glazing and trim.
 box(door,-1.399,2.145,0,.085,2.039,2.312,0x15212d)
 xy(door,-1.443,2.145,0,2.267,1.997,trim,0xc4c0bd,-U,skin)
 xy(door,-1.354,2.145,0,2.261,1.989,trim,0xffffff,U,liner)
 for(const s of [-1,1]){
  const x=-1.399+s*.05
  if(s>0)for(const z of [-.523,.496])xy(door,x,2.564,z,.96,.937,trim,0x9aacc5,U,glass)
  const z=-.915
  box(door,x+s*.01,1.963,z,.025,.216,.196,0x555c62)
  box(door,x+s*.025,1.963,z,.023,.184,.166,0x111921)
  box(door,x+s*.045,1.963,z,.04,.137,.061,s>0?0xd5602f:0x909394)
  for(const sign of [-1,1])box(door,x+s*.036,1.963+.073*sign,z,.034,.014,.086,0x51575e)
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
  if(parent===hull)recessInsert(va)
  const o=polish(mesh(parent,va,ix,paint),PAINT)
  o.resident=true;o.gain=.76
 }
 // Step, threshold and two forward-facing seats behind the open door.
 for(const [x,y] of steps){
  box(hull,x,y-.039,0,treadDepth,.076,2.03,0x19232b)
  box(hull,x-treadDepth/2,y-.035,0,.017,.028,2.02,0xd8a756)
  for(let j=-3;j<=3;j++)box(hull,x+j*.059,y,0,.012,.006,2,0x4e565e)
 }
 for(const z of [-.932,.932])rod(hull,[-2.12,steps[0][1]-.056,z],[-1.33,steps[1][1]-.052,z],.04,0x50565c,10)
 box(hull,0,deck-.035,0,2.42,.07,2.27,0x232a31)
 const room=group(hull)
 room.rotation.y=cabinYaw
 box(room,.721,1.343,0,.66,.286,2.045,0x111721)
 for(let i=-8;i<=8;i++)box(room,-.542,deck+.0005,.114*i,1.24,.001,.006,0x10161a)
 const contacts=[]
 for(const z of seatLanes)for(const side of [-1,1]){
  const patch=flat(room,-.171-.055*side,deck+.002,z+(z>0?.178:.138)*side,1.19,.64,glow,0x010306,8)
  patch.noReflect=true
  contacts.push(patch)
 }
 for(const z of seatLanes){
  pad(room,.43,1.574,z,.56,.165,.65,0x94a2b0,trim)
  pad(room,.706,1.94,z,.245,.77,.625,0xcad0d6,trim)
  pad(room,.699,2.44,z,.211,.296,.381,0xcfd5de,trim)
 }
 lining(hull,door,room,trim)
 const beacon=light(hull,0,5.72,9.89,1.9,1.9,0xff1703)
 const lamp=light(hull,-.69,2.91,.16,1.9,1.2,0xffd399)
 const shadow=flat(hull,0,.012,.44,6,11,glow,0x010409,8)
 shadow.noReflect=true
 const city=xy(undefined,0,180,-53,1,1,tex(art.aerial),0xffffff,0,undefined,24|16777216)
 city.noReflect=true;city.gain=.96;city.visible=false
 return {contacts,hull,rotor,fan,door,beacon,lamp,shadow,city}
}
export function extraction(seconds,player){
 const t=flightTime(seconds)
 if(t==null){
  if(craft)craft.city.visible=craft.hull.visible=false
  boardHero(null);return
 }
 const {contacts,hull,rotor,fan,door,beacon,lamp,shadow,city}=craft??=airframe()
 hull.visible=true
 contacts.forEach((o,i)=>{o.opacity=smooth((t-(i<2?6.64:8.14))/.61)})
 const down=1-smooth(t/2.5),up=smooth((t-cabin)/3.65)
 const lift=down*8.4+up*10.1
 const x=arena.x+8.4+down*1.9+up*.9,z=arena.z-.2-up*3.5+down*4
 hull.position.set(x,lift,z);hull.rotation.set(up*.088,0,-.052*down)
 rotor.rotation.y=24*seconds;fan.rotation.x=47*seconds
 shadow.position.y=.021-lift;shadow.opacity=1-lift*.098
 beacon.opacity=.17+Math.max(0,sin(7*seconds))**12
 door.position.z=doorTravel(t)
 lamp.opacity=.18+.21*door.position.z/2.34
 city.visible=seconds>=skyCut
 const interior=seconds>=cabin&&seconds<departure
 boardHero(seconds<departure?seconds:null,arena.x,arena.z)
 if(interior){
  const reverse=seconds>=cabin+3.89&&seconds<cabin+6.57
  const drift=.018*sin(6*seconds)+.004*sin(34*seconds)
  const k=smooth((seconds-cabin)/10)
  const eye=cabinPoint(-.42+.132*k+(reverse?.123:0),reverse?-.21:.24)
  player.set(x+eye.x,2.407+(reverse?.105:0)+drift*.48,z+eye.z)
  return [cabinYaw+(reverse?-2.375:-.91),(reverse?.005:.047)+.012*sin(5*seconds)]
 }
 if(city.visible){
  // The chase camera is above the aircraft. Keep the skyline clear of the HUD.
  const k=Math.min(1,(seconds-skyCut)/6.7)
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
 if(seconds>=closeShot&&seconds<cabin){
  // Hold the same screen direction across boarding and closure.
  const push=smooth((t-closeShot)/(cabin-closeShot))
  player.set(x-4.07+.43*push,lift+2.011,z+.62-.44*push)
  return [-PI/2+.075-.04*push,.04]
 }
 const a=smooth((t-1.9)/2.55),b=smooth((t-4.48)/4.4)
 player.set(arena.x-4+5.41*a+2.96*b-12*up,1.37+1.96*down+.53*a+2.6*up,arena.z+4.3-2.61*a-1.07*b-2*up)
 const dx=player.x-x,dz=player.z-z-.36
 return [atan2(dx,dz),atan2(lift+2.06+down-player.y,Math.hypot(dx,dz))]
}
