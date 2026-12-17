import {digitWeights,fingerFlex,tips} from './clutch-motion.js?v=59'
import {polish,SKIN} from './finish.js?v=27'
import {mesh,lerp,portrait} from './engine.js?v=27'
// Only the isolated MPFB wrist and three baked deformations are shipped.
// Keep the UV fixed and interpolate both position and lighting from rest.
export async function readMesh(name){
 const result=await fetch('./'+name+'.bin?v=18')
 if(!result.ok)throw Error('Missing mesh '+name)
 return result.arrayBuffer()
}
export function handData(data){
 const [nv,nt]=new Uint32Array(data,0,2)
 return {nv,palette:new Float32Array(data,8,nv*14),topology:new Uint16Array(data,8+nv*56,nt*3)}
}
const [street,satsuki,officerHand]=await Promise.all(['crimson-hand','satsuki-hand','oda-hand'].map(async name=>handData(await readMesh(name))))
const {digit,weight}=digitWeights(satsuki)
export function makeClutch(parent,side,material,decay=false,rig=satsuki){
 const {nv,palette,topology}=decay?street:rig
 const va=new Float32Array(nv*6)
 for(let i=0;i<nv;i++){
  va[i*6+3]=decay?.52+palette[i*14+2]*4.7:palette[i*14]
  va[i*6+4]=decay?.808+palette[i*14+3]*4.07:palette[i*14+1]
 }
 const sheet=mesh(parent,va,topology,material),skin=sheet.vertices
 const flex=new Float32Array(5)
 return (amount,power,clock,freedom)=>{
  if(freedom&&!decay)fingerFlex(flex,clock,side,rig===officerHand,freedom)
  for(let j=0,i=0;j<skin.length;j+=6,i++){
   const u=freedom&&!decay?Math.max(0,Math.min(1,amount+weight[i]*flex[digit[i]])):amount
   const half=u>.5?1:0,t=2*u-half,k=14*i+2+4*half
   skin[j]=side*lerp(palette[k],palette[k+4],t)
   skin[j+1]=lerp(palette[k+1],palette[k+5],t)
   skin[j+2]=lerp(palette[k+2],palette[k+6],t)
   skin[j+5]=lerp(palette[k+3],palette[k+7],t)
  }
  if(!decay)polish(sheet,SKIN)
 }
}

// Nail beds on the reach mesh. Morph all five tip anchors with the skin,
// including the thumb, and grow curved, glossy tips only during possession.
export function costumeHand(parent,side,officer){
 const {nv,palette}=satsuki
 const grip=makeClutch(parent,side,portrait,false,officer?officerHand:satsuki)
 const skin=parent.children.at(-1)
 skin.flags=128|SKIN
 skin.gain=1.25
 // The finger beds retain their bind-space texels as the joints flex.
 const rig=officer?officerHand:satsuki
 for(let i=0;i<rig.nv;i++){
  const k=14*i,x=rig.palette[k+2],y=rig.palette[k+3]
  skin.vertices[i*6+3]=(2720+x*7360)/4096
  skin.vertices[i*6+4]=((officer?1597:231)-y*5930)/2732
 }
 if(officer)return grip
 const fingers=skin.vertices
 const nails=tips.map((anchor,id)=>{
  // Match endpoints in bind space, independent of subdivision numbering.
  let tip=0,min=Infinity
  for(let i=0;i<nv;i++){
   let q=0
   for(let d=2;d<5;d++)q+=(palette[14*i+d]-street.palette[14*anchor+d])**2
   if(q<min){min=q;tip=i}
  }
  const v=[],t=[],bases=[]
  const dx=[-.57,-.14,-.01,.105,.13][id]
  for(let i=0;i<nv;i++){
   const d=palette[14*i+3]-palette[14*tip+3]
   if(d>.013&&d<.018&&Math.abs(palette[14*i+2]-palette[tip*14+2]+dx*d)<.009)bases.push(6*i)
  }
  const rows=9,n=12
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
   const a=i/n*Math.PI*2
   v.push(0,0,0,0,0,.42+.73*Math.cos(a)**2+2.61*Math.max(0,Math.cos(a-.49))**17)
   const k=j*(n+1)+i
   if(i&&j)t.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
  const o=mesh(parent,v,t,0,0x291928,128)
  const s=o.vertices
  return power=>{
   o.visible=power>.003
   if(!o.visible)return
   const p=tip*6,x=fingers[p],y=fingers[p+1],z=fingers[p+2]
   let u=0,w=0,h=0
   for(const k of bases){u+=x-fingers[k];w+=y-fingers[k+1];h+=z-fingers[k+2]}
   const size=1/Math.max(.0001,Math.hypot(u,w,h))
   u*=size;w*=size;h*=size
   const len=(id===0?.026:id===2?.046:.039)*power
   for(let j=0,k=0;j<=rows;j++){
    const q=j/rows,along=-.009+q*(len+.009),curve=.004-.019*q*q*power
    const rad=.0066*(1-q**1.47)*power
    for(let i=0;i<=n;i++,k+=6){
     const a=i/n*Math.PI*2,A=Math.sin(a)*rad*side,B=Math.cos(a)*rad*.45+curve
     s[k]=x+along*u+A
     s[k+1]=y+along*w+B*h
     s[k+2]=z+along*h-B*w
    }
   }
  }
 })
 return (amount,power,clock,freedom)=>{grip(amount,power,clock,freedom);for(const nail of nails)nail(power)}
}
