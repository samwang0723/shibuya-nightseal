import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from '../docs/lib/three.core.min.js'
import {passengerHands,indexTap,lastKnock} from '../docs/yuta-hands.js'

const bytes=readFileSync('docs/passenger.bin')
let offset=bytes.byteOffset
function take(Type,n){
 const v=new Type(bytes.buffer,offset,n)
 offset+=v.byteLength
 return v
}
const [count]=take(Uint32Array,2),bind=take(Float32Array,15*16)
const rest=take(Int16Array,count*7),skin=take(Uint8Array,count*8)
const hands=passengerHands({count,bind,rest,skin})
function pose(time,bench=false,tap=0,awake=0){
 const vertices=new Float32Array(6*count)
 Object.assign(hands,{time,bench,tap,awake})
 hands.apply(vertices,Array.from({length:15},()=>({world:new Matrix4()})))
 return vertices
}
function motion(a,b,i){
 const k=6*i
 return Math.hypot(a[k]-b[k],a[k+1]-b[k+1],a[k+2]-b[k+2])
}

test('The two index landings match the train knock, including after seeking',()=>{
 assert.ok(Math.abs(lastKnock-15.99-.264)<1e-10)
 for(const hit of [lastKnock,15.99]){
  assert.equal(indexTap(hit),0)
  assert.equal(indexTap(hit+.02),0)
  assert.ok(indexTap(hit-.1155)>.9999)
  assert.ok(indexTap(hit-.18)<indexTap(hit-.12))
  assert.ok(indexTap(hit-.09)>indexTap(hit-.04))
 }
 assert.equal(indexTap(0),0)
 assert.equal(indexTap(19),0)
})

test('Yuta rests between knocks and lifts the bracelet-side index from the knuckle',()=>{
 const asleep=pose(0),knock=pose(1,false,1)
 assert.deepEqual(pose(9),asleep)
 let tips=0
 for(let i=0;i<count;i++){
  if(skin[8*i]!==11)assert.equal(motion(knock,asleep,i),0)
  // The original passenger asset marked the tapping fingertip in channel 6.
  if(rest[7*i+6]>750){
   tips++
   assert(knock[6*i]-asleep[6*i]>.02)
   assert(Math.abs(knock[6*i+2]-asleep[6*i+2])<.001)
  }
 }
 assert(tips>10)
})

test('Both hands relax and flex independently without moving the wrists or other body parts',()=>{
 const seated=pose(0,true),later=pose(2.1,true),asleep=pose(0),awake=pose(2.1,false,0,1)
 const joints=[5,11],peak=[0,0],wake=[0,0],point=new Vector3(),inverse=new Matrix4()
 for(let i=0;i<count;i++){
  const id=skin[i*8],j=joints.indexOf(id)
  if(j>=0){
   point.fromArray(rest,i*7).multiplyScalar(1/30000).applyMatrix4(inverse.fromArray(bind,id*16))
   if(point.y<-.052){
    peak[j]=Math.max(peak[j],motion(seated,later,i))
    wake[j]=Math.max(wake[j],motion(asleep,awake,i))
    continue
   }
  }
  for(const state of [seated,later,asleep,awake]){
   const k=i*6
   assert.equal(Math.hypot(state[k],state[k+1],state[k+2]),0)
  }
 }
 for(const amount of peak)assert(amount>.005&&amount<.03)
 for(const amount of wake)assert(amount>.002&&amount<.018)
})
