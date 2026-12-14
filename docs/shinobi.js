// First-person derivative of the supplied 24-bone T pose. Wrist, wraps,
// palm and thumb come from its surface. Four welded fingers are re-lofted
// along anatomical chains, each with three independent knuckle rotations.
import {art,tex,group,mesh,PI,smooth,Vector3} from './engine.js?v=15'
import {polish,SKIN} from './finish.js?v=15'
const response=await fetch('./shinobi.bin?v=15')
if(!response.ok)throw Error('Missing hero rig')
const raw=await response.arrayBuffer(),paint=tex(art.shinobi)
let cursor=0
const palms=[0,1].map(()=>{
 const [n,m]=new Uint32Array(raw,cursor,2);cursor+=8
 const positions=new Float32Array(raw,cursor,n*3);cursor+=12*n
 const indices=new Uint16Array(raw,cursor,m);cursor+=(m+m%2)*2
 return {positions,indices}
})
const {cos,sin,max,min}=Math
export function freeHand(mount,which){
 const {positions,indices}=palms[which]
 const dir=which?-1:1,unit=.00203,root=group(mount)
 const origin=which?27:10
 const va=[],ix=Array.from(indices)
 function add(x,y,z,u,h,l){
  va.push(x*unit*dir,(y-711)*unit,z*unit,(2048*which+min(2046,max(1,(u+58)/.086)))/4096,
   min(.999,max(.001,(950-h)/(.105*4096))),l)
 }
 for(let i=0;i<positions.length;i+=3){
  let u=positions[i],h=positions[i+1],z=positions[i+2]
  const half=smooth((h-691)/98)
  let x=u-origin-(which?-4:9)*half
  const arm=smooth((640-h)/82),thumb=smooth((x-28)/26)*smooth((h-733)/46)
  x+=arm*8-24*arm
  const height=h-15*thumb-147*arm-160*smooth((572-h)/77)
  add(x,height,(z-8)*(.91-.45*arm),u,h,.83+min(.19,z*.005))
 }
 // Rounded metacarpal pad closes the old fused finger boundary.
 const pad=va.length/6
 for(let j=0;j<=16;j++)for(let i=0;i<=32;i++){
  const a=2*PI*i/32,b=PI*(j/16-.5)
  const x=43.6*sin(a)*cos(b),h=782+35*sin(b),z=19*cos(a)*cos(b)-1
  const k=va.length/6
  add(x,h,z,x+20,h,.84+.16*cos(a))
  if(j&&i)ix.push(k-34,k-33,k,k-34,k,k-1)
 }
 const fingers=[]
 for(let f=0;f<4;f++){
  const axis=-31.5+21*f,ux=-12+f*21.45
  const end=(which?[888,910,921,913]:[893,912,921,910])[f]
  const top=801+(end-799)*.86,radius=[9.05,10,10.35,10][f]
  const start=va.length/6
  for(let j=0;j<=32;j++){
   const t=j/32,y=780+(top-780)*t
   const ring=radius*(1.25-.49*t+.084*cos(t*PI*6))*Math.sqrt(1-smooth((t-.92)/.08)**2)
   for(let i=0;i<=16;i++){
    const a=2*PI*i/16,k=va.length/6
    const x=axis+sin(a)*ring
    add(x,y,ring*cos(a),ux+sin(a)*ring,780+(end-780)*t,.77+.25*cos(a))
    if(j&&i)ix.push(k-18,k-17,k,k-18,k,k-1)
   }
  }
  fingers.push({axis,start,top})
 }
 const shape=mesh(root,va,ix,paint,0xb2bed2,128),out=shape.vertices
 const contact=new Vector3(),tip=new Vector3()
 function pose(flex,time,reach,seal=false){
  // Flex the thumb around its web, never disconnect it from the palm.
  for(let k=0;k<pad*6;k+=6){
   const x=va[k],y=va[k+1],z=va[k+2]
   const t=smooth((x*dir-.056)/.078)*smooth((y-.04)/.058)
   const a=t*(seal?1.34:.13+.47*flex)
   out[k]=dir*(.053+(x*dir-.053)*cos(a)+z*sin(a))
   out[k+2]=z*cos(a)-(x*dir-.053)*sin(a)
  }
  for(let f=0;f<4;f++){
   const {start,axis,top}=fingers[f]
   const relax=.548+[.32,.21,.03,-.08][f]
   const curl=seal?(f<2?1.56:.012+flex*.38):relax+.71*flex+.047*sin(time*2.47+f*.73)-.42*reach
   const spread=(seal?(f<2?.005:-.065):.126+reach*.105)*(f-1.54)
   const joints=[798,798+(top-798)*.46,798+(top-798)*.758]
   const angles=[curl*.76,curl*1.02,curl*.63]
   for(let j=0;j<=32;j++){
    const h=780+(top-780)*j/32
    let along=h,z0=0,angle=0
    for(let m=2;m>=0;m--){
     const a=angles[m]*smooth((h-joints[m]+9)/18),u=along-joints[m]
     along=joints[m]+u*cos(a)+z0*sin(a);z0=z0*cos(a)-u*sin(a);angle+=a
    }
    for(let i=0;i<=16;i++){
     const k=(start+17*j+i)*6,z=va[k+2]
     out[k]=va[k]+dir*unit*spread*max(0,along-790)
     out[k+1]=(along-711)*unit+z*sin(angle)
     out[k+2]=z*cos(angle)+unit*z0
    }
   }
  }
  polish(shape,SKIN)
  tip.fromArray(out,(fingers[2].start+32*17)*6)
  contact.fromArray(out,(fingers[3].start+32*17)*6).add(tip).multiplyScalar(.5)
 }
 return {root,shape,contact,tip,pose,sleeve(){}}
}
