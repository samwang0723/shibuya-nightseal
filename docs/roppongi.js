// A separate district attached to the road tangent. Distances are in metres.
import {art,tex,group,flat,xy,box,rod,light,PI,store} from './engine.js?v=21'
import {road} from './city.js?v=21'
const uv=(x,y,w,h)=>[(x+2)/4096,(y+2)/4096,(x+w-2)/4096,(y+h-2)/4096]
const U=PI/2
export function district(parent,rooms,shelves){
 const atlas=tex(art.roppongi),p=group(parent,0,0,-9)
 const skyline=uv(0,0,4096,2160)
 const sign=uv(2048,3696,2048,400)
 const skylinePanel=xy(p,132,19.9,0,78,41.25,atlas,0xffffff,-U,skyline,24|4194304)
 skylinePanel.gain=1.15
 for(const d of [-1,1]){
  xy(p,132,19.9,d*77.94,78,41.25,atlas,0x86b4c7,-U,uv(20,0,1240,2160),24|4194304)
 }
 // A continuous road to the vanishing point, including the wet surface
 // underneath the bridge. The lane lamps reflect in the same mirror pass.
 for(let i=0;i<12;i++){
  const x=29+i*9.55
  flat(p,x,0,0,9.56,16,road,0xffffff,2).noReflect=true
  for(const z of [-7.57,-4,-.08,.08,4,7.57]){
   const edge=Math.abs(z)>7||Math.abs(z)<1
   flat(p,x,.009,z,edge?9.55:4.1,.087,0,edge?0xb7b59d:0xb8c1ce)
  }
 }
 for(const x of [48,69.8,99]){
  for(let j=0;j<16;j++)flat(p,x,.016,j-7.5,4.56,.475,0,0xaeb7bb)
  flat(p,x-3.4,.015,0,.25,15.4,0,0xcfd2cd)
 }
 // Storefronts include both the front elevation and recessed party walls.
 for(const side of [-1,1]){
  const curb=side*8
  for(let j=0;j<10;j++){
   const x=30+j*10.7,k=(j+(side>0?1:0))%4,z=side*(11.6+.31*(j%3))
   const height=[19,15,19.3,16.8][k]
   const face=uv(k*1024,2160,1024,1536)
   const glass=uv(k*1024,2160,1024,930)
   const facade=xy(p,x,height/2,z,10.72,height,atlas,0xffffff,side>0?PI:0,face,16)
   facade.gain=1.19
   xy(p,x-5.344,height/2,z+side*3.49,7,height,atlas,0xbecad3,-U,face,16)
   xy(p,x+5.344,height/2,z+side*3.49,7,height,atlas,0x8c9dae,U,glass,16)
   xy(p,x,height+7.2,z+side*2,10.8,14.5,atlas,0x62889d,side>0?PI:0,glass,16)
   box(p,x,.052,side*10.19,10.7,.104,4.41,0x454955)
   box(p,x,.091,curb,10.7,.18,.19,0x969899)
   for(let h=0;h<=1;h++)box(p,x,.44+h*.45,curb,10.7,.049,.055,0x435561)
   for(let h=-2;h<=2;h++)box(p,x+h*2.14,.54,curb,.067,.93,.067,0x3c4950)
   // Real recesses and varied interiors behind the continuous neon fascia.
   const w=height*.226,rot=side>0?PI:0
   const room=(j%2?.25:0)+(k===2?.5:0)
   const type=(j+(side>0?1:0))%5
   const surface=type===1||type===3?store:type===4?shelves:rooms
   const coords=type===1?[.61,.66,.8,.995]:type===3?[.80,.6,.995,.99]:
    type===4?[.385,.006,.727,.149]:[.001,room+.001,.999,room+.249]
   const window=xy(p,x,w/2+.097,z-side*.08,10.33,w,surface,0xfff4ec,rot,coords,131072)
   window.gain=k%2?1.06:.87
   for(let h=-2;h<=2;h++){
    box(p,x+h*1.74,w/2+.081,z-side*.16,.083,w,.16,0x1c2530)
    box(p,x+h*1.74-.045,w/2+.081,z-side*.24,.014,w,.02,0xaab9ae)
   }
   box(p,x,.203,z-side*.155,10.4,.22,.28,0x24252b)
   const heightSign=height*.245
   box(p,x,heightSign,z-side*.55,10.57,.156,1.2,0x141921)
   box(p,x,heightSign-.12,z-side*1.1,10.48,.063,.066,k%2?0xffaf51:0x89eeff).gain=1.65
   for(const a of [-1,1]){
    box(p,x+a*4.98,heightSign*.5,z-side*.22,.19,heightSign,.48,0x111622)
    light(p,x+a*3,heightSign-.4,z-side*1.17,6,2,k%2?0xff7723:0x5eadfb,.28)
   }
   // Projecting double-sided cabinets with luminous lettering.
   const q=group(p,x-3.79,5.86+j%3,z-side*1.51)
   box(q,0,0,0,.36,2.13,2.71,0x161d27)
   const badge=uv(((j+(side>0?2:1))%4)*512,3696,512,400)
   for(const a of [-1,1])xy(q,a*.184,0,0,2.65,2.07,atlas,0xffffff,a*U,badge,16).gain=1.9
   if(k%2){
    for(let i=0;i<6;i++){
     const f=x+i*.83-1.84
     rod(p,[f,2.51,z-side*.97],[f,3.2,z-side*.97],.224,0xff3712,10,.197).gain=1.58
     light(p,f,2.82,z-side*1.23,1.91,2.34,0xff4917,.55)
    }
   }
   if(j%2===1){
    const lamp=group(p,x,0,curb)
    rod(lamp,[0,0,0],[0,6.77,0],.081,0x455562,9,.059)
    rod(lamp,[0,6.69,0],[0,7,-side*1.55],.06,0x445364)
    box(lamp,0,6.96,-side*1.62,.43,.088,.72,0xffdeb2).gain=2
    light(lamp,0,6.9,-side*1.62,4.3,4.3,0xffad51,.72)
   }
  }
 }
 // A skewed expressway deck and its underside, with open traffic lanes.
 const viaduct=group(p,88,0,0)
 viaduct.rotation.y=-.28;viaduct.rotation.x=.033
 for(const d of [-1,1]){
  const z=d*6.93
  box(viaduct,0,2.71,z,2.8,5.44,1.62,0x6a6967)
  box(viaduct,0,5.46,z,6.8,.96,2.53,0x817e79)
  for(let i=0;i<7;i++){
   const b=box(viaduct,-1.43,.54,z+(i-3)*.224,.067,1.21,.177,i%2?0x111112:0xffba2f)
   b.rotation.x=.236
  }
 }
 box(viaduct,0,7,0,8.04,.92,39,0x556069)
 for(let j=0;j<6;j++)box(viaduct,-3.58+j*1.41,6.23,0,.49,.91,39,0x28343e)
 for(let j=-9;j<=9;j++){
  const z=j*2
  box(viaduct,0,6.05,z,7.94,.22,.26,0x44515b)
  box(viaduct,-4.02,8.1,z,.08,1.61,.088,0x7f898c)
  if(j%3===0){
   box(viaduct,-4.14,7,z,.1,.124,.24,0xfa2305).gain=3
   light(viaduct,-4.24,7,z,2.12,1.68,0xff270a,.93)
  }
 }
 for(let j=0;j<6;j++)box(viaduct,-4,7.52+.25*j,0,.063,.043,39,0x5e7180)
 xy(viaduct,-4.24,6.66,0,7.38,1.44,atlas,0xffffff,-U,sign,16).gain=1.45
 for(const side of [-1,1]){
  const s=group(p,58,0,side*7.7)
  rod(s,[0,0,0],[0,5.47,0],.08,0x455360)
  box(s,0,5.33,-2*side,.1,.12,4.05,0x4f555d)
  box(s,0,5.07,-3.43*side,.29,.55,1.59,0x13191f)
  for(let i=-1;i<=1;i++){
   const z=-3.43*side+.47*i
   rod(s,[-.15,5.06,z],[-.22,5.06,z],.172,i===1?0xff0b01:0x233639,14).gain=1.75
   if(i===1)light(s,-.27,5.06,z,3.19,3.19,0xff0803,.99)
  }
 }
 return p
}
