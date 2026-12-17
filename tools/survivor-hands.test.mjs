import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Quaternion,Euler} from '../docs/lib/three.core.min.js'
import {streetPeople,recovery} from '../docs/hospital/staging.js'
import {route} from '../docs/hospital/chapter.js'
import {survivorHands} from '../docs/hospital/survivor-hands.js'

function scan(i){
 const raw=readFileSync('docs/hospital/'+streetPeople[i].name+'.bin')
 const n=raw.readUInt32LE(8)
 const drivers=new Uint32Array(raw.buffer,raw.byteOffset+12,11)
 const parents=new Int32Array(raw.buffer,raw.byteOffset+56,n)
 const bind=new Float32Array(raw.buffer,raw.byteOffset+56+4*n,7*n)
 const bones=Array.from(parents,(parent,j)=>({
  parent,pivot:new Vector3().fromArray(bind,7*j),
  rest:new Quaternion().fromArray(bind,7*j+3),turn:new Euler(0,0,0,'YXZ')
 }))
 for(const b of bones)if(b.parent>=0)b.rest.premultiply(bones[b.parent].rest)
 const hands=survivorHands(bones,drivers)
 function frame(time,rise,key='heal',t=0){
  hands(i,rise,time,rise*Math.sin(time*(2.4+.2*i)+i*2.1),rise*Math.sin(time*1.45+2*i),key,t)
  return bones.map(b=>new Quaternion().setFromEuler(b.turn))
 }
 // Palm centers relative to the fixed chest, without the head or waist sway.
 function palm(turns,side){
  const w=drivers[side===1?7:10]
  const p=new Vector3(.067*side,0,0).applyQuaternion(bones[w].rest)
  const normal=new Vector3(0,-1,0).applyQuaternion(bones[w].rest)
  for(let j=w;j>=w-2;j--){
   p.applyQuaternion(turns[j]);normal.applyQuaternion(turns[j])
   if(j>w-2)p.add(bones[j].pivot.clone().sub(bones[j-1].pivot).applyQuaternion(bones[j-1].rest))
  }
  return {p:p.add(bones[w-2].pivot),normal}
 }
 return {frame,palm,bones,drivers}
}

for(const [i,{name,line,changeAt}] of streetPeople.entries()){
 test('hospital: '+name+' recovers, gestures and relaxes on cue',()=>{
  const {frame,palm,bones,drivers}=scan(i)
  const still=frame(0,0),raised=frame(6.2,1)
  const speaking=frame(7.1,1,line,.9),rest=frame(8,1,'end'),idle=frame(9,1,'end')
  const {seconds}=route.find(cue=>cue.key===line)
  assert(frame(20,0).every((q,j)=>q.equals(still[j])))
  assert.deepEqual(raised,frame(6.2,1,line,0))
  assert.deepEqual(rest,frame(8,1,line,seconds))
  for(const side of [1,-1]){
   const wrist=drivers[side===1?7:10]
   const roots=bones.filter(b=>b.parent===wrist)
   assert.equal(roots.length,name==='commuter'?1:5)
   for(const root of roots){
    const base=bones.indexOf(root)
    for(let j=base;j<base+3;j++){
     assert(still[j].angleTo(new Quaternion())===0)
     assert(raised[j].angleTo(speaking[j])>.0001)
     assert(rest[j].angleTo(idle[j])>.0001)
    }
   }
   const {p,normal}=palm(speaking,side)
   if(name==='commuter'&&side===-1){
    assert(Math.abs(p.x)<.04&&Math.abs(p.y-1.32)<.04)
    assert(p.z>.13&&p.z<.15&&normal.z<-.95)
   }else if(name==='student'||side===1&&name==='staff'){
    assert(p.y>.95&&p.z>.25&&normal.y>.4)
   }else assert(p.y<.94)
   assert(palm(rest,side).p.y<.94)
   let prev=palm(still,side).p
   for(let j=1;j<=60;j++){
    const pose=frame(4+j/30,recovery(changeAt+j/30,i).rise)
    const next=palm(pose,side).p
    assert(prev.distanceTo(next)<.04)
    assert(pose[wrist].angleTo(new Quaternion())<.56)
    prev=next
   }
  }
  assert.deepEqual(speaking,frame(7.1,1,line,.9))
 })
}
