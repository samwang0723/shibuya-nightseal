import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from '../docs/lib/three.core.min.js'
import {flights,stairs,tread,ground,flightClock,partnerFrame} from '../docs/avenue-path.js'
import {avenueRun} from '../docs/oda-stride.js'
import {ascend} from '../docs/oda-ascent.js'

test('Oda clears each pair of risers and plants the same boot throughout stance',()=>{
 const root=new Group(),hip=new Group(),contact=new Group()
 root.add(hip)
 const limbs=[-1,1].map(side=>{
  const thigh=new Group(),shin=new Group(),foot=new Group()
  hip.add(thigh);thigh.add(shin);shin.add(foot)
  thigh.position.set(side*.104,-.0594,.0223)
  shin.position.y=-.4351;foot.position.y=-.367
  return {side,thigh,shin,foot,shade:new Group()}
 })
 // Heel, sole and toe profile in ankle space, measured from officer.bin.
 const probes=[[-.072,-.106],[-.012,-.11],[.119,-.111],[.211,-.098],[.231,-.087]]
 for(const start of flights){
  let lastKnees
  for(let i=0;i<stairs/2;i++){
   const support=(flightClock(start)+i)%2
   const centre=start+(2*i+1.5)*tread
   let anchor
   const frames=100
   for(let j=0;j<=frames;j++){
    const s=start+2*(i+j/frames)*tread
    const {localX,y,lane,angle}=partnerFrame({guide:s,fight:-1},0)
    assert.equal(avenueRun(s).climb,1)
    root.position.set(localX,y,lane);root.rotation.y=angle
    ascend(s,hip,limbs,contact)
    root.updateMatrixWorld()
    const knees=limbs.map(l=>l.shin.rotation.x)
    for(const [k,{foot}] of limbs.entries()){
     assert(knees[k]>.15 && knees[k]<2.3)
     if(lastKnees)assert(Math.abs(knees[k]-lastKnees[k])<.05)
     for(const [z,h] of probes){
      const p=new Vector3(0,h,z).applyMatrix4(foot.matrixWorld)
      assert(p.y>ground(p.x)-.001)
     }
    }
    lastKnees=knees
    if(j<20||j>80)continue
    const sole=new Vector3(0,-.111,.081).applyMatrix4(limbs[support].foot.matrixWorld)
    assert(Math.abs(sole.x-centre)<1e-6)
    assert(Math.abs(sole.y-ground(centre))<1e-6)
    if(anchor)assert(sole.distanceTo(anchor)<1e-6)
    anchor=sole
   }
  }
 }
})
