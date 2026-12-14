// A shared origin inside the seal keeps the knuckles registered through
// the forward stroke. The hands separate as rigid objects on recovery.
import {sealPhase} from './poses.js?v=25'
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function thunderPose(t,i){
 const {palm,dip}=sealPhase(t,i)
 if(!palm)return null
 const side=i?1:-1
 const approach=1-smooth((t-(i?.387:.27))/(i?.264:.37))
 const push=smooth((t-.865)/.157)*(1-smooth((t-1.035)/.225))
 const release=smooth((t-1.017)/.274)
 const apart=approach+release
 return {
  x:side*(.224*approach+.267*release+.102*dip),
  y:.005-.779*dip-.068*approach-.028*push-.133*release,
  z:-1.028-.092*push-.085*release+.034*approach,
  pitch:-.058*release, yaw:-side*.105*apart, roll:side*(.164*approach+.205*release),
  size:.409
 }
}

export function readThunder(buffer){
 const data=new DataView(buffer)
 if(data.getUint32(0)!==0x54485231)throw Error('Invalid thunder mesh')
 let offset=4
 const hands=[0,1].map(()=>{
  const [n,count,tip]=new Uint32Array(buffer,offset,3)
  offset+=12
  if(!n||n>=65536||tip>=n||!count||count%6)throw Error('Invalid thunder hand')
  const vertices=new Float32Array(n*6)
  for(let j=0;j<n;j++,offset+=18){
   const k=j*6
   vertices[k]=data.getFloat32(offset,true)
   vertices[k+1]=data.getFloat32(offset+4,true)
   vertices[k+2]=data.getFloat32(offset+8,true)
   vertices[k+3]=data.getUint16(offset+12,true)/65535
   vertices[k+4]=data.getUint16(offset+14,true)/65535
   vertices[k+5]=data.getUint16(offset+16,true)/32767
  }
  const indices=new Uint16Array(buffer,offset,count)
  offset=(offset+count*2+3)&~3
  return {vertices,indices,tip}
 })
 if(offset!==buffer.byteLength)throw Error('Unexpected thunder mesh length')
 return hands
}
