import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3,Quaternion} from '../docs/lib/three.core.min.js'
import {boardingPose,boardingBeats,heroMetres,leave} from '../docs/sequence.js'
import {boardingGrip,cabinHands,fingerPose,reachRail,graspRail} from '../docs/hero-hands.js'

function model(){
 const bytes=readFileSync('docs/hero.bin')
 let offset=bytes.byteOffset
 function read(Type,count){
  const view=new Type(bytes.buffer,offset,count)
  offset+=view.byteLength
  return view
 }
 const [count,,n,frames]=read(Uint32Array,4)
 read(Uint32Array,7+n+9)
 const bind=read(Float32Array,16*n)
 const joints=Array.from({length:n},(_,i)=>new Vector3().setFromMatrixPosition(
  new Matrix4().fromArray(bind,i*16).invert()))
 read(Float32Array,7*n*(frames+1))
 const [points]=read(Uint32Array,1),digits=read(Int16Array,points*7)
 if(points%2)read(Int16Array,1)
 const rest=read(Int16Array,count*4),shaped=rest.slice()
 return {joints,rest,shaped,flex:fingerPose(rest,shaped,digits,joints)}
}

function rig(){
 const {joints,rest,shaped,flex}=model()
 const bones=joints.map(()=>({deform:new Matrix4().makeScale(100,100,100)}))
 const points=[],rotations=[]
 const solve=cabinHands(joints,bones,(i,p,q)=>{points[i]=p.clone();rotations[i]=q.clone()})
 function verify(i){
  for(let j=i;j<i+2;j++){
   const length=joints[j].distanceTo(joints[j+1])
   assert.ok(Math.abs(points[j].distanceTo(points[j+1])-length)<1e-7)
   const tip=joints[j+1].clone().sub(joints[j]).applyQuaternion(rotations[j]).add(points[j])
   assert.ok(tip.distanceTo(points[j+1])<1e-6)
  }
 }
 return {points,rotations,solve,bones,verify,flex,rest,shaped,joints}
}
const up=new Vector3(0,1,0)
test('Hero grips the physical rail through the second step and releases before turning',()=>{
 const {points,rotations,solve,bones,verify,flex,rest,shaped,joints}=rig()
 // Shoulder positions sampled from the scaled climb in aircraft space.
 for(const [s,x,y,z] of [[1.05,-1.437,2.162,-.347],[1.15,-1.329,2.147,-.306],[1.25,-1.209,2.248,-.281]]){
  const pose=boardingPose(boardingBeats[1]+s,true)
  const root=new Vector3(pose.x,pose.y,pose.z)
  const shoulder=new Vector3(x,y,z).sub(root).applyAxisAngle(up,-Math.PI/2).divideScalar(heroMetres)
  const shift=shoulder.sub(joints[9]).multiplyScalar(100)
  for(const i of [9,10,11])bones[i].deform.setPosition(shift)
  solve(pose)
  verify(9)
  assert.equal(points[15],undefined)
  assert.equal(reachRail(s),1)
  assert.equal(graspRail(s),1)
  flex(.94,.42,s,1,1)
  let gap=Infinity,near=0
  for(let i=0;i<rest.length;i+=4){
   if(rest[i]<.685*16000)continue
   const p=new Vector3().fromArray(shaped,i).divideScalar(16000).sub(joints[11])
    .applyQuaternion(rotations[11]).add(points[11]).multiplyScalar(heroMetres)
    .applyAxisAngle(up,Math.PI/2).add(root)
   const dist=Math.hypot(p.x-boardingGrip.x,p.z-boardingGrip.z)-boardingGrip.radius
   gap=Math.min(gap,dist)
   if(dist<.003)near++
  }
  assert.ok(gap>-.001&&gap<.001,'palm surface to rail '+gap)
  assert.ok(near>10)
 }
 assert.equal(graspRail(1.4),0)
 assert.equal(reachRail(1.94),0)
})
test('Both wrists settle on separate thighs and the exit never replays the boarding grip',()=>{
 const {points,solve,verify,bones}=rig()
 for(const i of [9,10,11,13,14,15])bones[i].deform.setPosition(0,-40,0)
 for(const pose of [boardingPose(boardingBeats[1]+3.5,true),leave(0,true)]){
  solve(pose)
  for(const i of [9,13]){
   verify(i)
   const p=points[i+2]
   assert.ok(Math.abs(p.x-(i===9?.139:-.139))<1e-6)
   assert.ok(p.y>.665&&p.y<.686&&p.z>.19&&p.z<.23)
  }
 }
 points.length=0
 solve(leave(2,true))
 assert.equal(points.length,0)
})
test('Welded fingers move at rest, reset on an open palm and replay without drift',()=>{
 const {flex,shaped,rest}=model()
 flex(.34,.37,.1,0,0)
 const idle=shaped.slice()
 flex(.34,.37,1.15,0,0)
 let changed=0
 for(let i=0;i<rest.length;i+=4)if(Math.abs(idle[i+1]-shaped[i+1])>5)changed++
 assert.ok(changed>80)
 flex(.94,.45,3,1,1)
 flex(0,0,4,0,0)
 assert.deepEqual(shaped,rest)
 flex(.34,.37,.1,0,0)
 assert.deepEqual(shaped,idle)
})
