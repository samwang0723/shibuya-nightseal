// One textured sedan, four independent transforms. The roof lights live
// on the original lightbar mesh, so only their glow is camera-facing.
import {Group,group,quality,flat,light,glow,tex,art,PI} from './engine.js?v=18'
import {GLASS,PAINT} from './finish.js?v=18'
import {surfaceMesh,buildSurface} from './surface-mesh.js?v=18'
const {cos,max,abs}=Math
const [data,distant]=await Promise.all(['sedan','sedan-far'].map(name=>surfaceMesh(name)))
const paint=tex(art.sedan)
function beacon(p,s,lens){
 const bar=group(p,.404,1.68,s*.31)
 const aura=light(bar,0,.022,.144*s,3.43,1.95,0xff1d0a)
 const core=light(bar,0,.002,.214*s,.83,.49,0xff5e49)
 const streak=light(bar,0,.012,.214*s,4.25,.084,0xff5138)
 const pool=flat(p,.398,.027,s*1.62,3.63,3.283,glow,0xff291b,4)
 return t=>{
  const a=max(0,cos(t+s*PI*.5))**5+.81*max(0,cos(t+s*PI*.5-1.05))**12
  lens.gain=.89+a*2.31
  pool.opacity=.076+.486*a
  core.opacity=.11+2.45*a
  aura.opacity=.031+1.37*a
  streak.opacity=.024+.53*a
 }
}
let master,proxy
export function instance(parent,source){
 const o=group(parent).copy(source,false)
 for(const key of ['v','i','n','count','tex','flags','vertices','indices','normals','color','gain','opacity'])o[key]=source[key]
 o.resident=true;o.geometryKey=source
 return o
}
export function patrol(parent,x,z,yaw){
 const car=group(parent,x,0,z)
 car.rotation.y=yaw
 if(!master){
  const build=asset=>buildSurface(new Group(),asset,paint,[PAINT,0,0,GLASS]).draws.map(d=>d.o)
  master=build(data);proxy=build(distant)
 }
 const parts=master.map(source=>instance(car,source))
 const far=proxy.map(source=>instance(car,source))
 for(const [i,part] of parts.entries())part.reflectionMesh=far[i]
 flat(car,0,.02,0,7.5,3.79,glow,0x010408,8).opacity=.95
 for(const ax of [-1.433,1.373])for(const side of [-1,1])
  flat(car,ax,.022,.735*side,1.17,.58,glow,0x000104,8).opacity=.99
 const flashes=[beacon(car,-1,parts[1]),beacon(car,1,parts[2])]
 return (s,t)=>{
  car.visible=abs(s-x)<36
  if(!car.visible)return
  const reduced=quality==='auto'&&Math.hypot(s-x,2-z)>16
  for(const flash of flashes)flash(t*8.36+x*1.47)
  for(const [i,part] of parts.entries()){
   part.visible=!reduced;far[i].visible=reduced;far[i].gain=part.gain
  }
 }
}
