// Torso-local anchors at the two wrist sections of tools/oda-pair.py.
// Both sleeves follow the same animated prop pose, including on switchbacks.
import {Vector3,Quaternion} from './lib/three.core.min.js'
const down=new Vector3(0,-1,0)
export function pairedPose(root,limbs){
 const arms=limbs.map(({arm,elbow,hand,side})=>({
  arm,elbow,hand,side,u:-elbow.position.y,v:-hand.position.y,
  anchor:new Vector3(side*.034,side<0?0:-.040,.006)
 }))
 const axis=new Vector3(),upper=new Vector3(),lower=new Vector3()
 const a=new Quaternion(),b=new Quaternion()
 return (raise,kick,breath,stairs=false,weight=1)=>{
  const ease=1-raise
  const height=stairs?.453:.62
  root.position.set(-.009,height-(height-.244)*ease+.003*breath,
    (stairs?.350:.339)-.087*ease-.019*kick)
  root.rotation.set(.75*ease-.089-.071*kick+(stairs?.17:0),.052,-.025+.014*breath)
  for(const {arm,elbow,hand,side,u,v,anchor} of arms){
   axis.copy(anchor).applyQuaternion(root.quaternion).add(root.position).sub(arm.position)
   const span=Math.min(axis.length(),u+v-.0001)
   axis.normalize()
   const along=(u*u-v*v+span*span)/(2*span)
   upper.set(.56*side,-1,-.16)
   upper.addScaledVector(axis,-upper.dot(axis)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0,u*u-along*along))).addScaledVector(axis,along)
   lower.copy(axis).multiplyScalar(span).sub(upper)
   a.setFromUnitVectors(down,upper.normalize())
   b.setFromUnitVectors(down,lower.normalize())
   arm.quaternion.slerp(a,weight)
   elbow.quaternion.slerp(a.invert().multiply(b),weight)
   hand.quaternion.slerp(b.identity(),weight)
  }
 }
}
