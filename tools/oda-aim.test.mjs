import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Matrix4,Vector3} from '../docs/lib/three.core.min.js'
import {pairedPose} from '../docs/oda-pose.js'
import {fitJacket} from '../docs/officer-fit.js'
import {stairPose} from '../docs/hospital/stair-gait.js'

test('Oda keeps both wrists in the shared grip and releases the shoulders after aiming',()=>{
 const chest=new Group(),grip=new Group()
 chest.add(grip)
 const limbs=[-1,1].map(side=>{
  const arm=new Group(),elbow=new Group(),hand=new Group()
  chest.add(arm);arm.add(elbow);elbow.add(hand)
  arm.position.set(.193*side,.44531,-.04453)
  elbow.position.y=-.2234;hand.position.y=-.2451
  return {arm,elbow,hand,side,base:arm.position.clone()}
 })
 const {pose,reset}=pairedPose(grip,limbs)
 for(const stairs of [false,true])for(const breath of [-1,1])for(const kick of [0,.5,1]){
  pose(1,kick,breath,stairs)
  chest.updateMatrixWorld(true)
  for(const {side,arm,elbow,hand} of limbs){
   const anchor=new Vector3(side*.034,side<0?0:-.040,.006).applyMatrix4(grip.matrixWorld)
   const wrist=hand.getWorldPosition(new Vector3()),joint=elbow.getWorldPosition(new Vector3())
   assert(wrist.distanceTo(anchor)<1e-6)
   assert(arm.position.y>joint.y&&joint.y>arm.position.y-.19)
   assert(Math.abs(joint.distanceTo(arm.position)-.2234)<1e-6)
   assert(Math.abs(joint.distanceTo(wrist)-.2451)<1e-6)
  }
  reset()
  for(const {arm,base} of limbs)assert(arm.position.equals(base))
 }
})

test('Oda keeps his torso aligned through both stair directions and the landings',()=>{
 for(let i=0;i<7*19+10;i++)for(const stride of [0,1]){
  const hip=new Group(),chest=new Group(),head=new Group()
  stairPose(i+.5,stride)(hip,chest,head,[],{})
  assert(Math.abs(chest.rotation.x)<.11&&Math.abs(chest.rotation.y)<.14)
  assert(Math.abs(chest.rotation.z)<.04)
 }
})

// Move the sleeve bones alone and check the result on the actual uniform.
// Shoulder motion must not reappear in the reflective strip or the belt.
test('Oda jacket weights isolate the vest and pouches without freezing the sleeves',()=>{
 const bytes=readFileSync('docs/officer.bin')
 let offset=0
 function take(Type,n){
  const v=new Type(bytes.buffer,bytes.byteOffset+offset,n)
  offset+=v.byteLength
  return v
 }
 const [count,total]=take(Uint32Array,2),parts=[]
 take(Float32Array,15*16)
 const rest=take(Int16Array,7*count),skin=take(Uint8Array,8*count)
 for(let i=0;i<total;i++){
  const [type,n,length]=take(Uint32Array,3)
  parts.push({type,map:take(Uint16Array,n*3),faces:take(Uint16Array,length)})
  offset=(offset+3)&~3
 }
 assert.equal(offset,bytes.length)
 const arms=new Set([3,4,5,9,10,11])
 const transforms=Array.from({length:15},(_,j)=>({pose:new Matrix4().makeTranslation(0,0,arms.has(j)?.2:0)}))
 const fit=fitJacket({count,parts,rest,skin}),v=new Float32Array(6*count)
 const back=[],belt=[],sleeve=[]
 for(let i=0;i<count;i++){
  const k=7*i,x=Math.abs(rest[k])/30,y=rest[k+1]/30,z=rest[k+2]/30
  let weight=0
  for(let j=i*8;j<i*8+4;j++)if(arms.has(skin[j]))weight+=skin[j+4]/255
  for(let d=0;d<3;d++)v[6*i+d]=rest[k+d]/30000
  v[6*i+2]+=.2*weight
  if(x>110&&x<166&&y>190&&y<340&&z<-90)back.push(i)
  if(x>140&&x<225&&y>0&&y<100&&weight<.46)belt.push(i)
  if(x>260&&y>90&&y<160)sleeve.push(i)
 }
 const before=v.slice()
 fit(v,transforms,0)
 assert.deepEqual(v,before)
 fit(v,transforms,1)
 const drift=i=>Math.abs(v[6*i+2]-rest[7*i+2]/30000)
 assert(back.length>50&&belt.length>50&&sleeve.length>50)
 assert(Math.max(...back.map(drift))<.024)
 assert(Math.max(...belt.map(drift))<.003)
 assert(Math.min(...sleeve.map(drift))>.165)
})
