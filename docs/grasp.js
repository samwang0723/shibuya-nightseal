import {mesh,lerp} from './engine.js?v=9'
// Only the isolated MPFB wrist and three baked deformations are shipped.
// Keep the UV fixed and interpolate both position and lighting from rest.
export async function readMesh(name){
 const result=await fetch('./'+name+'.bin?v=9')
 if(!result.ok)throw Error('Missing mesh '+name)
 return result.arrayBuffer()
}
const handData=await readMesh('crimson-hand')
const [nv,nt]=new Uint32Array(handData,0,2)
const palette=new Float32Array(handData,8,nv*14)
const topology=new Uint16Array(handData,8+nv*56,nt*3)
export function makeClutch(parent,side,material,decay=false){
 const va=new Float32Array(nv*6)
 for(let i=0;i<nv;i++){
  va[i*6+3]=decay?.52+palette[i*14+2]*4.7:palette[i*14]
  va[i*6+4]=decay?.808+palette[i*14+3]*4.07:palette[i*14+1]
 }
 const skin=mesh(parent,va,topology,material).vertices
 return amount=>{
  const half=amount>.5?1:0,t=2*amount-half,offset=2+4*half
  for(let j=0,k=offset;j<skin.length;j+=6,k+=14){
   skin[j]=side*lerp(palette[k],palette[k+4],t)
   skin[j+1]=lerp(palette[k+1],palette[k+5],t)
   skin[j+2]=lerp(palette[k+2],palette[k+6],t)
   skin[j+5]=lerp(palette[k+3],palette[k+7],t)
  }
 }
}
