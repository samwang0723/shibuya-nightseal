import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {masterMotion,stance} from '../docs/master-fall.js'
import {Vector3} from '../docs/lib/three.core.min.js'

const bytes=readFileSync('docs/master.bin')
let offset=bytes.byteOffset
function take(Type,count){
 const a=new Type(bytes.buffer,offset,count)
 offset+=a.byteLength
 return a
}
const [count,,n,...lengths]=take(Uint32Array,7)
const actions=lengths.map(length=>({length,frames:take(Float32Array,length*n*12)}))
const rest=take(Int16Array,count*4),skin=take(Uint8Array,count*8)
const pose=()=>new Float32Array(n*12)
const sample=masterMotion({n,actions})
function point(p,j,x,y,z){
 const k=j*12
 return new Vector3(
  x*p[k]+y*p[k+1]+z*p[k+2]+p[k+3],
  x*p[k+4]+y*p[k+5]+z*p[k+6]+p[k+7],
  x*p[k+8]+y*p[k+9]+z*p[k+10]+p[k+11])
}

test('Master enters the fall from the live stance and can restart the duel',()=>{
 const live=pose(),fall=pose()
 for(const time of [0,.62,1.26,1.89,8,50]){
  sample(live,1,stance(time))
  sample(fall,3,0,time)
  assert.deepEqual(fall,live)
  const wrists=p=>[point(p,9,.735,1.536,-.03),point(p,28,-.735,1.536,-.03)]
  let previous=wrists(live)
  for(let i=1;i<=24;i++){
   sample(fall,3,i/60,time+i/60)
   const current=wrists(fall)
   for(let j=0;j<2;j++)assert(current[j].distanceTo(previous[j])<.08)
   previous=current
  }
  sample(fall,3,5,time+5)
  sample(fall,1,stance(time))
  assert.deepEqual(fall,live)
 }
})

test('Both elbows and wrists stay connected throughout the 69-frame clip',()=>{
 const p=pose()
 for(let f=0;f<=68;f+=.5){
  sample(p,3,f/30,8+f/30)
  for(const [i,s] of [[7,1],[26,-1]]){
   const shoulder=point(p,i,.2375*s,1.54375,-.029688)
   const elbow=point(p,i+1,.475*s,1.521484,-.029688)
   const wrist=point(p,i+2,.734766*s,1.536328,-.029688)
   const fore=wrist.sub(elbow),upper=elbow.sub(shoulder)
   assert(Math.abs(upper.length()-.23854)<.002)
   assert(Math.abs(fore.length()-.26019)<.002)
   assert(upper.angleTo(fore)<1.85)
   // Relative rotation includes axial wrist twist as well as flexion.
   let trace=0
   for(let k=(i+1)*12,j=k;j<k+12;j++)if(j%4!==3)trace+=p[j]*p[j+12]
   assert(trace>1+2*Math.cos(f>=12?.78:1))
  }
 }
})

// Test the deformed hands, including their actual finger weights, against
// the same lowest-vertex ground reference used by the runtime.
test('Master rests on the road with both hands down and stays there',()=>{
 const p=pose(),end=pose()
 for(const t of [1.45,1.7,2,68/30,4.8]){
  sample(p,3,t,8+t)
  let floor=Infinity,left=Infinity,right=Infinity,head=Infinity
  for(let i=0;i<count;i++){
   const x=rest[i*4]/16000,y=rest[i*4+1]/16000,z=rest[i*4+2]/16000
   let h=0,total=0
   for(let j=i*8;j<i*8+4;j++){
    const k=12*skin[j]+4,w=skin[j+4]
    h+=w*(x*p[k]+y*p[k+1]+z*p[k+2]+p[k+3])
    total+=w
   }
   h/=total
   floor=Math.min(floor,h)
   const bone=skin[i*8]
   if(bone>=9&&bone<=24)left=Math.min(left,h)
   if(bone>=28&&bone<=43)right=Math.min(right,h)
   if(bone===5)head=Math.min(head,h)
  }
  assert(Math.max(left,right)-floor<.02)
  assert(head-floor<.08)
  if(t===68/30)end.set(p)
 }
 assert.deepEqual(p,end)
})
