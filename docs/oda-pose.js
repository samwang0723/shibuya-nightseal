// Torso-local anchors at the two wrist sections of tools/oda-pair.py.
// Both sleeves follow the same animated prop pose, including on switchbacks.
import {Vector3,Quaternion} from './lib/three.core.min.js'
const down=new Vector3(0,-1,0)
export function pairedPose(root,limbs){
 const arms=limbs.map(({arm,elbow,hand,side})=>({
  arm,elbow,hand,side,base:arm.position.clone(),
  // The left clavicle sits 14.84 mm forward of the right in the scan.
  forward:side<0?.01484+.037:.042,
  u:-elbow.position.y,v:-hand.position.y,
  anchor:new Vector3(side*.034,side<0?0:-.040,.006)
 }))
 const axis=new Vector3(),upper=new Vector3(),lower=new Vector3()
 const a=new Quaternion(),b=new Quaternion()
 // The same arm nodes carry the other performances after the prop is hidden.
 const reset=()=>{for(const {arm,base} of arms)arm.position.copy(base)}
 function pose(raise,kick,breath,stairs=false,weight=1){
  const ease=1-raise
  const height=stairs?.512:.62
  root.position.set(.002,height-(height-.244)*ease+.003*breath,
    (stairs?.379:.385)-.11*ease-.018*kick)
  root.rotation.set(.75*ease-.083-.083*kick+(stairs?.223:0),.035,-.025+.014*breath)
  for(const {arm,elbow,hand,side,base,forward,u,v,anchor} of arms){
   // Let the clavicles move with the sleeves without lifting the neck.
   const reach=weight*(.42+.58*raise)
   arm.position.set(base.x-side*.008*reach,base.y+.044*reach,
     base.z+reach*(forward-.004*kick))
   axis.copy(anchor).applyQuaternion(root.quaternion).add(root.position).sub(arm.position)
   const span=Math.min(axis.length(),u+v-.0001)
   axis.normalize()
   const along=(u*u-v*v+span*span)/(2*span)
   upper.set(.53*side,-1,-.12)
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
 return {pose,reset}
}
