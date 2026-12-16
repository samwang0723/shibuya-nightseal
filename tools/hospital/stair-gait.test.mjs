import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from '../../docs/lib/three.core.min.js'
import {leadPoint,stepSeconds,stairFrame,settleStep,flightSeconds,leadTime} from '../../docs/hospital/path.js'
import {stairPose} from '../../docs/hospital/stair-gait.js'

test('hospital: Oda pins alternate boots to all 80 treads and turns without foot sliding',()=>{
 // The officer rig uses ankle pivots behind the centre of each sole.
 function child(parent,x=0,y=0,z=0){
  const bone=new Group()
  parent.add(bone)
  bone.position.set(x,y,z)
  return bone
 }
 const root=new Group(),hip=child(root),chest=child(hip),head=child(chest),contact=child(root)
 const legs=[-1,1].map(side=>{
  const thigh=child(hip,.104*side,-.0594,.0223),shin=child(thigh,0,-.4351)
  return {side,thigh,shin,foot:child(shin,0,-.367),shade:child(root)}
 })
 const last=stairFrame(7,flightSeconds(7)).guide
 const levels=new Set()
 let previousHeight
 for(let n=0;n<last;n++){
  const centre=leadPoint(n+.5)
  let pinned
  for(let j=0;j<=12;j++){
   const step=n+j/12,p=leadPoint(step)
   root.position.set(p.x,p.y,p.z)
   root.rotation.y=Math.PI+p.angle
   stairPose(step,1)(hip,chest,head,legs,contact)
   root.updateMatrixWorld()
   const height=hip.matrixWorld.elements[13]
   if(previousHeight!==undefined)assert(Math.abs(height-previousHeight)<.9*stepSeconds/12)
   previousHeight=height
   const foot=legs[n%2].foot.matrixWorld
   const sole=new Vector3(0,-.111,.068).applyMatrix4(foot)
   const up=new Vector3(0,1,0).transformDirection(foot)
   const level=Math.ceil(-centre.y/.17-1e-7)
   levels.add(level)
   assert(Math.abs(sole.y+.17*level)<1e-6 && up.y>.999999)
   assert(Math.hypot(sole.x-centre.x,sole.z-centre.z)<.12)
   if(pinned)assert(sole.distanceTo(pinned)<1e-6)
   pinned=sole
   if(j===0)assert(legs.every(l=>l.shade.visible))
  }
 }
 assert.equal(levels.size,80)
})

test('hospital: releasing movement holds the camera and settles both boots before resuming',()=>{
 assert(stepSeconds>=.3 && stepSeconds<.36)
 for(const i of [0,1,7]){
  const start=i===0?-leadTime:0
  for(let t=start+.043;t<flightSeconds(i);t+=.27){
   const frame=stairFrame(i,t)
   let ahead=0,last=frame.guide
   for(let j=0;j<48;j++){
    const speed=j<24?0:1.34,dt=1/60
    ahead=settleStep(t-start,ahead,dt,speed)
    const now=stairFrame(i,t+Math.max(0,j-23)*dt*speed,ahead)
    if(!speed){
     assert.deepEqual(now.camera,frame.camera)
     assert.equal(now.pitch,frame.pitch)
     assert.equal(now.heading,frame.heading)
    }
    if(j===23)assert(Math.abs(now.guide-Math.ceil(frame.guide-1e-7))<1e-6)
    assert(now.guide>=last-1e-7 && now.guide-last<=dt*1.34/stepSeconds+1e-7)
    last=now.guide
   }
   assert.equal(ahead,0)
  }
 }
})
