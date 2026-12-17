import {masterDialogue,approach} from '../docs/master-idle.js'
import {duelAt} from '../docs/sequence.js'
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

const dialogue=masterDialogue({n,actions},sample)
const shoes=[[],[]]
for(let i=0;i<count;i++){
 const j=skin[8*i]
 if(j===46||j===47)shoes[0].push(i)
 if(j===50||j===51)shoes[1].push(i)
}
function sole(p,ids){
 let floor=Infinity
 for(const i of ids){
  const x=rest[4*i]/16000,y=rest[4*i+1]/16000,z=rest[4*i+2]/16000
  let h=0,weight=0
  for(let j=i*8;j<i*8+4;j++){
   const w=skin[j+4],k=skin[j]*12+4
   h+=w*(x*p[k]+y*p[k+1]+z*p[k+2]+p[k+3]);weight+=w
  }
  floor=Math.min(floor,h/weight)
 }
 return floor
}

test('Both soles are planted during the entire spoken exchange',()=>{
 const p=pose()
 dialogue(p,2.83,2.83)
 const legs=p.slice(44*12)
 assert(Math.abs(sole(p,shoes[0])-sole(p,shoes[1]))<.002)
 for(let i=85;i<=1137;i++){
  const t=i/30
  dialogue(p,t,t)
  assert.deepEqual(p.subarray(44*12),legs)
  assert.equal(approach(t),0)
 }
})

test('Listening and speaking move the head and both hands without detaching wrists',()=>{
 const p=pose(),ref=pose(),delta=[0,0,0]
 const joints=[[5,0,235,9],[9,99,207,-4],[28,-99,207,-4]]
 dialogue(ref,3,3)
 for(let i=90;i<=1137;i++){
  const t=i/30,u=1.9/256
  dialogue(p,t,t)
  for(const [idx,[j,x,y,z]] of joints.entries()){
   const pt=point(p,j,x*u,y*u,z*u)
   if(j!==5)assert(pt.distanceTo(point(p,j-1,x*u,y*u,z*u))<.00001)
   delta[idx]=Math.max(delta[idx],pt.distanceTo(point(ref,j,x*u,y*u,z*u)))
  }
 }
 assert(delta[0]>.04&&delta[1]>.16&&delta[2]>.05)
})

test('The arms settle alongside the coat and the first line brings one hand forward',()=>{
 const p=pose(),u=1.9/256
 const wrist=side=>point(p,side>0?9:28,side*99*u,207*u,-4*u)
 dialogue(p,3.6,3.6)
 const relaxed=wrist(1)
 for(const side of [1,-1]){
  const hand=wrist(side)
  assert(side*hand.x>.23&&side*hand.x<.32)
  assert(hand.y<1.10)
 }
 dialogue(p,6.2,6.2)
 assert(wrist(1).z-relaxed.z>.15&&wrist(1).y-relaxed.y>.12)
 assert(wrist(-1).y<1.10)
})

test('The approach decelerates and the duel begins in the live combat stance',()=>{
 const p=pose(),target=pose()
 let d=approach(0)
 assert.equal(d,3.72)
 for(let i=1;i<=300;i++){
  const t=i/100
  assert(approach(t)<=d&&d-approach(t)<.015)
  d=approach(t)
 }
 for(const t of [2.5,2.83,duelAt-.82,duelAt]){
  dialogue(p,t-.00001,t-.00001)
  if(t===duelAt)sample(target,1,stance(t))
  else dialogue(target,t,t)
  for(let k=0;k<p.length;k++)assert(Math.abs(p[k]-target[k])<.001)
 }
})
