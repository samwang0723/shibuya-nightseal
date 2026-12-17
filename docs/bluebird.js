import {boardingGrip} from './hero-hands.js?v=59'
import {steps,deck,treadDepth,cabinYaw,seatLanes,recessInsert} from './sequence.js?v=27'
import {group,mesh,flat,xy,box,rod,light,glow,PI,tex,art} from './engine.js?v=27'
import {grid,CLOTH,PAINT,polish} from './finish.js?v=27'
const data=await (await fetch('./bluebird.bin?v=23')).arrayBuffer()
const {sin,cos}=Math
export const forest=art.cedars?tex(art.cedars):0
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
  xy(wall,.19,2.387,inset,1.24,1.075,forest||trim,0xc4dcff,side>0?PI:0,art.cedars?[.22,.24,.72,.72]:glass)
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
 // Inboard return on the forward rail, clear of the moving door panel.
 const grip=boardingGrip
 rod(hull,[grip.x,2.03,grip.z],[grip.x,2.51,grip.z],grip.radius,0x545b5f,14)
 for(const h of [2.03,2.51]){
  rod(hull,[-1.11,h,-.94],[grip.x,h,grip.z],.016,0x656d74,12)
  rod(hull,[grip.x,h-.016,grip.z],[grip.x,h+.016,grip.z],.022,0xb48d54,12)
 }
 for(const lane of seatLanes){
  // Equipment mounts for the seats, separated from the passenger footwell.
  for(const j of [-1,1]){
   box(room,.438,1.34,lane+j*.221,.406,.283,.062,0x2d343a)
   box(room,.432,1.217,lane+j*.221,.546,.044,.113,0x727579)
  }
 }
 // Fixed starboard door. The source hull has an unfinished grey grid
 // on this side. Use the same painted outer atlas with its lettering upright.
 box(hull,1.301,2.145,0,.034,2.072,2.353,0x162431)
 xy(hull,1.321,2.145,0,2.294,2.014,trim,0xc4c0bd,U,skin)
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
export function airframe(){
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
 const city=xy(undefined,0,180,-53,1,1,art.aerial?tex(art.aerial):0,0xffffff,0,undefined,24|16777216)
 city.noReflect=true;city.gain=.96;city.visible=false
 return {contacts,hull,rotor,fan,door,beacon,lamp,shadow,city}
}
