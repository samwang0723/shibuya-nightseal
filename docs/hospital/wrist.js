import {mesh,smooth,accelerated} from '../engine.js?v=33'
import {cuffBoundary,inkCoordinates,coverage} from './binding.js?v=35'
import {polish,SKIN} from '../finish.js?v=27'
// The open ring of the MPFB hand is stable through all three morph targets.
// Extrude that exact loop to avoid a ledge where the sleeve crosses the wrist.
export function extendHand(arm,palm,ink){
 const v=palm.vertices,loop=cuffBoundary(v,palm.indices)
 const wrist=new Map(loop.map(([p],i)=>[p,i])),n=wrist.size
 const va=[],tri=[]
 for(let row=0;row<=10;row++){
  const t=row/10
  for(const p of wrist.keys()){
   const j=6*p
   const x=v[j]*(1+.66*t),y=v[j+1]+.154*t,z=(v[j+2]+.008)*(1+.72*t)-.008+.005*t
   va.push(x,y,z,v[j+3],v[j+4]+t*.107,v[j+5]*(1-.08*t))
  }
  if(row)for(const [p,q] of loop){
   const a=wrist.get(p)+row*n,b=wrist.get(q)+row*n
   tri.push(b-n,a-n,a,b-n,a,b)
  }
 }
 const gpu=accelerated()
 const forearm=polish(mesh(arm,va,tri,palm.tex,0xffffff,128),SKIN)
 // A second UV set in bind space. Only the positions are reskinned.
 function imprint(skin){
  const data=skin.vertices,o=mesh(arm,data,skin.indices,ink,0xffffff,16|8)
  const dst=o.vertices,weight=new Float32Array(o.n)
  o.coverage=new Float32Array(o.n)
  for(let j=0;j<data.length;j+=6){
   const [u,v,facing]=inkCoordinates(data[j],data[j+1],data[j+2])
   dst[j+3]=u;dst[j+4]=v;weight[j/6]=facing
   dst[j+5]=1
  }
  return growth=>{
   o.visible=growth>0
   if(!o.visible)return
   o.opacity=smooth(growth*4)
   for(let j=0;j<data.length;j+=6){
    const alpha=coverage(growth,dst[j+4],weight[j/6])
    o.coverage[j/6]=alpha
    dst[j]=data[j];dst[j+1]=data[j+1]
    // CPU rendering supports only global alpha. Hide the unreached portion
    // below the skin there instead of showing the full mark on the first frame.
    dst[j+2]=data[j+2]+(gpu||alpha>.25?.000091:-.00024)
   }
  }
 }
 const back=imprint(palm),wristInk=imprint(forearm)
 palm.gain=forearm.gain=.85
 return growth=>{back(growth);wristInk(growth)}
}
