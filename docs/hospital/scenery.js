import {labScale,caseRestY} from './binding.js?v=35'
import {gate,laboratory,flights} from './sets.js?v=36'
import {group,main,tex,art,xy,PI,rod,flat,box,light,glow} from '../engine.js?v=33'
import {PAINT} from '../finish.js?v=27'
import {surfaceMesh,buildSurface} from '../surface-mesh.js?v=27'
const ward=tex(art.ward),concrete=tex(art.cement),facade=tex(art.bars),street=tex(art.keyaki),road=tex(art.paving)
const {sin,cos}=Math
const uv=(x,y,w,h)=>[(x+4)/4096,(y+4)/4096,(x+w-4)/4096,(y+h-4)/4096]
const panel=(p,x,y,z,w,h,map,a=0,col=0xffffff,flags=0)=>xy(p,x,y,z,w,h,ward,col,a,map,flags)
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
export const hatch=gate(roof,3.3,-11.94,true)
export const push=gate(lab,0,10.3,false)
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
export const reds=flights(stair)
laboratory(lab)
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
