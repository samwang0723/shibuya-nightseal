import {labScale,caseRestY} from './binding.js?v=35'
import {setsReady} from './maps.js?v=34'
import {gate,laboratory,flights} from './sets.js?v=34'
import {group,main,tex,art,xy,PI,rod,flat,box,light,glow,smooth,clamp} from '../engine.js?v=33'
import {PAINT} from '../finish.js?v=27'
import {surfaceMesh,buildSurface} from '../surface-mesh.js?v=27'
const ward=tex(art.ward),concrete=tex(art.cement),facade=tex(art.bars),street=tex(art.keyaki),road=tex(art.paving)
const {sin,cos}=Math
const uv=(x,y,w,h)=>[(x+4)/4096,(y+4)/4096,(x+w-4)/4096,(y+h-4)/4096]
const wall=uv(0,2048,2048,1024),rubber=uv(0,3072,1024,1024),steel=uv(1024,3072,1024,1024)
const sign=k=>uv(2048,2048+k*256,1024,256),number=k=>uv(3072+512*(k%2),2048+512*(k>>1),512,512)
const panel=(p,x,y,z,w,h,map=wall,a=0,col=0xffffff,flags=0)=>xy(p,x,y,z,w,h,ward,col,a,map,flags)
function tile(p,x,y,z,w,h,map,col=0xffffff,flags=0){
 const o=panel(p,x,y,z,w,h,map,0,col,flags);o.rotation.x=-PI/2;o.noReflect=true;return o
}
function led(p,x,y,z,w,c,gain=.42){
 const bar=box(p,x,y,z,w,.046,.066,c);bar.gain=1.71
 light(p,x,y,z,Math.max(.46,w*1.7),.7,c,gain)
}
function rail(p,x,y,z,a,b,c,r=.024,color=0xa3b6bd){
 return rod(p,[x,y,z],[a,b,c],r,color,9)
}
export const roof=group(),lab=group(),stair=group(),town=group()
export const doorHeight=3.22
function doors(p,x,z,k){
 const frame=group(p,x,0,z)
 const leaf=[]
 for(const s of [-1,1]){
  box(frame,s*1.54,1.62,0,.17,3.24,.34,0x28373e)
  const pivot=group(frame,s*1.47,0,0),a=-s*.73
  leaf.push(pivot)
  box(pivot,a,1.53,0,1.46,3.06,.1,0x536571)
  panel(pivot,a,1.54,.054,1.42,3.01,steel,0,0x7994a0)
  for(const dz of [-1,1]){
   box(pivot,a,2.08,dz*.06,.56,.86,.046,0x192c32)
   box(pivot,a,2.08,dz*.085,.47,.78,.014,k===2?0x54737e:0x162832)
   for(let j=0;j<7;j++)box(pivot,a,1.8+j*.09,dz*.097,.45,.006,.005,0x9abec4)
   box(pivot,a,1.12,dz*.12,1.25,.112,.114,0x202427)
   box(pivot,a,1.125,dz*.184,1.18,.069,.026,0xb5bec2)
   box(pivot,a,.18,dz*.057,1.28,.27,.01,0x748895)
  }
 }
 box(frame,0,3.11,0,3.2,.12,.35,0x121e27)
 panel(frame,0,3.52,.176,2.56,.64,sign(k))
 led(frame,0,3.954,.25,1.18,k===2?0x94ffe0:0xfa4325)
 return a=>leaf.forEach((o,j)=>o.rotation.y=(j?-1:1)*a*1.47)
}
export const hatch=setsReady?gate(roof,3.3,-11.94,true):doors(roof,3.3,-11.94,1)
export const push=setsReady?gate(lab,0,10.3,false):doors(lab,0,10.3,2)
if(!setsReady){
for(let s of [-1,1]){
 box(lab,s*4.89,2,10.31,6.62,4.1,.24,0x577682)
 panel(lab,s*4.89,2,10.45,6.62,4.1,wall,0,0x586775)
 for(const x of [2.3,4.8])led(lab,s*x,2.62,10.57,.28,0xff3416)
 panel(lab,s*2.41,1.73,10.48,.81,.81,number(3))
}
box(lab,0,3.76,10.29,3.12,1.31,.21,0x263745)
tile(lab,0,.001,13.15,12,5.7,rubber,0x54727d)
}
box(roof,0,-6.06,0,33.8,12,32,0x374c59,concrete)
for(let i=0;i<4;i++)for(const s of [-1,1]){
 const side=group(roof);side.rotation.y=i*PI/2
 for(let j=0;j<3;j++)xy(side,s*8.25,-2.07-3.95*j,16.99,16.51,3.94,facade,0x546c89)
 for(let j=0;j<6;j++){
  const x=s*(j*2.67+1.33)
  rail(side,x,0,15.7,x,.86,15.7)
  for(const h of [.32,.8])rail(side,x-1.34,h,15.7,x+1.34,h,15.7,.018)
  if(j%2===0)light(side,x,.85,15.7,.77,.68,0xff2113)
 }
}
for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 const o=flat(roof,i*12,-.036,j*11,12,11,concrete,0x829ca9,16384)
 o.noReflect=true
}
tile(roof,-2,.001,3,19,19,uv(0,0,2048,2048),0xbcd7ec)
for(let j=0;j<32;j++){
 const a=2*PI*j/32,x=-2+9.06*cos(a),z=3+9.06*sin(a)
 box(roof,x,.066,z,.14,.14,.15,0x9b863f)
 const c=j%4?0x42ffb7:0xff6325
 light(roof,x,.179,z,.82,.65,c,1.2);flat(roof,x,.012,z,.62,1.62,glow,c,4).opacity=.4
}
if(!setsReady){
for(const s of [-1,1]){
 const x=3.3+3.55*s
 box(roof,x,2,-13.74,4,4.1,3.6,0x586e77,concrete)
 panel(roof,x,2.06,-11.92,4,4.1,wall,0,0x688590)
 panel(roof,x,1.84,-11.87,2.67,1.06,uv(2048,3770,1024,326))
 led(roof,x,3.47,-11.76,1.53,0xffcca4)
 for(let i=0;i<3;i++)rail(roof,x+1.52+i*.103,0,-11.73,x+1.52+i*.103,4.1,-11.73,.047)
}
box(roof,3.3,4.015,-13.62,11.55,.23,4.34,0x273336)
box(roof,3.3,3.58,-12.3,3.29,.9,.62,0x233840)
panel(roof,3.3,4.77,-12.09,5.34,1.308,sign(0)).gain=1.38
for(let i=0;i<3;i++){
 const x=-4.23-i*3
 box(roof,x,1.31,-12.69,2.83,2.63,3.67,0x546976,concrete)
 for(let j=0;j<2;j++)panel(roof,x,.78+j*1.04,-10.84,2.62,.99,uv(2048,3770,1024,326))
}
for(let i=0;i<2;i++){
 let x=-13.1+i*25.8
 rail(roof,x,0,-11.22,x,8.7,-11.22,.049)
 for(let j=0;j<5;j++)rail(roof,x-1,6.8+.25*j,-11.22,x+1,6.8+.25*j,-11.22,.022)
 light(roof,x,8.78,-11.22,1.6,1.65,0xff3b14,1.08)
}
for(let i=0;i<12;i++)box(roof,3.3,.008,-11+i*.56,.21,.012,.34,0xf2b950)
}
// Each flight descends ten 17cm risers. Both ends share a full landing.
export const flightLength=4.2,drop=1.7
export function stairsPoint(j,p){
 const s=j%2?-1:1
 if(p<=1)return {x:-1.14*s,y:-drop*(j+p),z:s*(2.1-flightLength*p),angle:j*PI}
 const a=PI*(p-1)
 return {x:-s*1.14*cos(a),y:-drop*(j+1),z:-s*(2.1+1.14*sin(a)),angle:j*PI-a}
}
export const reds=setsReady?flights(stair):[]
if(setsReady)laboratory(lab)
else{
for(let i=0;i<8;i++){
 const flight=group(stair,0,-drop*i,0)
 flight.rotation.y=i*PI
 for(let j=0;j<10;j++){
  const y=-.17*(j+1),z=2.1-.42*(j+.5)
  box(flight,-1.14,y-.145,z,2.26,.29,.42,0x8a9b9e,concrete)
  tile(flight,-1.14,y+.002,z,2.25,.418,rubber,0xc2cccc)
  box(flight,-1.14,y+.004,z-.17,2.22,.015,.042,0xedd790)
  for(const x of [-2.18,-.12])if(j%2===0)rail(flight,x,y,z,x,y+.905,z,.017)
 }
 for(const x of [-2.18,-.12]){
  for(const h of [.45,.94])rail(flight,x,h,2.1,x,h-drop,-2.1,h===.94?.037:.014)
  if(x<-1)rail(flight,x,.94,2.1,x,.94,3.4,.035)
  if(x<-1)rail(flight,x,.94-drop,-2.1,x,.94-drop,-3.4,.035)
 }
 box(flight,0,-.13,3.36,4.64,.26,2.52,0x647586)
 tile(flight,0,.002,3.36,4.64,2.52,rubber,0x9bacaa)
 panel(flight,0,.18,4.59,4.8,3.4,wall,PI,0xccd8da)
 for(let k=0;k<2;k++)panel(flight,-2.31,.18,k*4.58-2.29,4.6,3.4,wall,PI/2,0xb3c4cb)
 for(const y of [1.4,1.55,1.63])rail(flight,-2.12,y,-4.54,-2.12,y,4.53,.042,y===1.4?0x8c2922:0x5e696b)
 const signFace=panel(flight,.05,.62,4.573,1.4,1.4,number(Math.floor(i/2)),PI)
 const red=light(flight,-.94,1.47,4.21,2.15,1.18,0xff280e,1.24)
 red.flags|=64;reds.push(red)
 box(flight,-.94,1.47,4.42,.4,.137,.22,0xff2609).flags|=64
 for(const x of [-1.55,1.55])rail(flight,x,0,4.321,x,1.74,4.321,.045,0xb82a22)
}
tile(stair,0,-13.599,3.36,4.63,2.53,rubber)
panel(stair,0,-12.04,4.58,4.62,3.23,wall,PI)
panel(stair,0,-12.012,4.56,2.04,2.04,number(3),PI)
for(const s of [-1,1]){
 for(let i=0;i<5;i++){
  panel(stair,s*2.34,1-i*3.4,0,9.4,3.43,wall,-s*PI/2,0x839499)
  panel(stair,0,1-i*3.4,s*4.61,4.8,3.43,wall,s===1?PI:0,0x839499)
 }
}
tile(stair,0,2.09,0,4.8,9.2,steel,0x57687a)
// Laboratory. The blue case light remains on the central sight line.
for(let i=0;i<7;i++){
 const z=8-i*4.24
 for(const x of [-4.2,0,4.2]){
  tile(lab,x,-.006,z,4.21,4.25,rubber,0x7792a4)
  tile(lab,x,4.15,z,4.21,4.25,steel,0x3d4f5a)
 }
 box(lab,0,4.02,z-2,12.6,.22,.22,0x2d3c48)
 for(const s of [-1,1]){
  const x=4.82*s
  panel(lab,s*6.23,2,z,4.24,4.14,wall,-s*PI/2,0x889ca1)
  panel(lab,s*5.92,1.66,z,3.9,3.32,uv(2048,0,2048,2048),-s*PI/2)
  box(lab,s*6,2,z-2,1.38,4,.25,0x384a50)
  rail(lab,s*3.26,3.73,z-2.12,s*3.26,3.73,z+2.12,.106,0x364555)
  box(lab,s*1.86,3.855,z,1.94,.18,.45,0x2a393f)
  led(lab,s*1.86,3.74,z,1.83,i===3?0xffb36a:0xbdeafa,.46)
  flat(lab,s*1.86,3.75,z,1.81,.33,0,0xe0ffff).gain=1.6
  box(lab,s*3.08,.001,z,.051,.014,4.23,0xa69a69)
  if(i===5)continue
  box(lab,x,.52,z,2.61,1.04,3.22,0x526c73)
  box(lab,x,1.03,z,2.82,.105,3.41,0x809aa2)
  panel(lab,x,.53,z+1.618,2.57,.98,uv(2048,1340,1024,648))
  panel(lab,s*3.504,.53,z,3.19,.98,uv(2048,1340,1024,648),-s*PI/2)
  box(lab,x,1.43,z,.072,.69,.14,0x2d414c)
  const rack=group(lab,x,1.758,z);rack.rotation.y=-s*.63
  box(rack,0,0,0,1.1,.68,.09,0x152128)
  panel(rack,0,0,.049,1.07,.65,uv(2048+1024*(i%2),3072,1024,692)).gain=1.38
  for(let j=0;j<6;j++){
   let h=.18+.134*Math.abs(sin(j+i))
   box(lab,x+s*(.24+j*.13),1.09+h*.5,z+1.1,.103,h,.173,j%3?0xc1cdcf:0x5d8991)
   box(lab,x+s*(.24+j*.13),1.103+h,z+1.1,.085,.043,.094,j%2?0x528788:0xb65a39)
  }
 }
}
for(let s of [-1,1]){
 panel(lab,4.11*s,2,-10.98,4.25,4.14,wall)
 box(lab,2.05*s,2,-10.97,.18,4,.23,0xdce7ed)
 led(lab,2.05*s,2.97,-10.81,.22,0xff3a13)
 panel(lab,3.64*s,1.95,-10.95,1.66,.5,sign(3))
}
box(lab,0,3.58,-10.97,4.2,1.15,.26,0x182c37)
panel(lab,0,3.56,-10.81,3.72,.89,sign(2))
panel(lab,0,2,-19.67,13,4.26,wall)
for(const s of [-1,1])panel(lab,s*3.59,1.84,-19.61,3.69,3.69,uv(2048,0,2048,2048))
const {tableHeight:h,tableWidth:w,tableDepth:d,tableZ:z,thickness}=labScale
box(lab,0,h-thickness/2,z,w,thickness,d,0x91a6a9)
for(const s of [-1,1]){
 const x=s*(w/2-.062)
 for(const face of [-1,1])box(lab,x,(h-thickness)/2,z+face*(d/2-.052),.045,h-thickness,.045,0x536775)
 box(lab,x,.165,z,.036,.032,d-.092,0x43545e)
}
box(lab,0,.165,z-.22,w-.12,.035,.035,0x43545e)
led(lab,0,h-.06,z+d*.5-.03,w-.18,0x428f9c,.08)
}
const data=await surfaceMesh('hospital/coldcase',false,35)
export const restY=caseRestY
export const cargo=group(lab,0,restY,labScale.tableZ)
const cooler=buildSurface(cargo,data,tex(art.coldcase),[PAINT])
for(const {o} of cooler.draws){o.resident=true;o.gain=.705}
light(cargo,0,.208,.22,.144,.06,0x32dafa,.64)
export const signal=light(cargo,0,.22,0,1.03,.86,0x38f6ea,.22)
function jacket(i){const u=i%2?.333:0;return [u+.002,.003,u+.33,.328]}
for(let i=0;i<6;i++){
 const z=7-i*5.4
 const asphalt=flat(town,0,.001,z,18,5.43,road,0x8ba2af,16384);asphalt.noReflect=true
 for(let s of [-1,1]){
  xy(town,7*s,2.1,z,5.44,4.2,street,0xbad8fa,-s*PI/2,jacket(i))
  xy(town,7*s,6.24,z,5.44,4.1,street,0x9ebacf,-s*PI/2,[.675,.002,.997,.325])
  box(town,s*6.94,1.98,z+2.68,.34,4.12,.3,0x1a272b)
  xy(town,7*s,13,z,5.44,9.7,facade,0xd6efff,-s*PI/2)
  box(town,s*5.21,2.04,z,.11,4.08,.11,0x23353c)
  led(town,s*5.21,4.16,z,.66,0xffdc9a)
 }
}
for(let i=-5;i<=5;i++)box(town,0,.006,i*.83,9.14,.014,.32,0x687482)
xy(town,0,6.84,-22.45,19,14,facade,0xd4d5d4)
