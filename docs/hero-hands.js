// Distances in metres. The rail and the palm socket share one airframe anchor.
import {Vector3,Quaternion,Euler} from './lib/three.core.min.js'
import {heroMetres} from './sequence.js?v=31'
export const boardingGrip=Object.freeze({x:-1.16,y:2.26,z:-.798,radius:.017})
const {PI,min,max,sin}=Math
function ease(t){
 t=min(1,max(0,t))
 return t*t*(3-2*t)
}
export const reachRail=s=>ease((s-.48)/.50)*(1-ease((s-1.30)/.52))
export const graspRail=s=>ease((s-.91)/.14)*(1-ease((s-1.26)/.11))

// Use the welded digit morphs of the original model. A continuous weight from
// little finger to index lets the fingers close in sequence without seams.
export function fingerPose(rest,shaped,digits,joints){
 const bias=new Float32Array(digits.length/7),thumb=new Float32Array(bias.length),pad=new Float32Array(bias.length)
 for(let j=0;j<digits.length;j+=7){
  const i=(digits[j]&65535)*4
  const wrist=joints[rest[i]>0?11:15]
  if(rest[i]>0){
   const x=rest[i]/16000-wrist.x,y=rest[i+1]/16000-wrist.y,z=rest[i+2]/16000-wrist.z
   pad[j/7]=ease((z-.053)/.032)
   thumb[j/7]=ease((z-.029)/.037)*(1-ease((x-.089)/.025))*(1-ease((y-.0034)/.0152))
  }
  bias[j/7]=1-2*ease((rest[i+2]/16000-wrist.z+.036)/.084)
 }
 return function flex(left,right,time,grasp,rail){
  const motion=.055+.026*sin(time*3.1),lag=.025*sin(time*2.4+.6)
  const oppose=ease((rail-.67)/.26)
  const cx=(joints[11].x+.0342)*16000,cy=(joints[11].y+.010)*16000
  for(let j=0;j<digits.length;j+=7){
   const i=(digits[j]&65535)*4,isLeft=rest[i]>0
   const bend=isLeft?left:right,b=bias[j/7],hold=isLeft?grasp:0
   const curl=min(1,max(0,bend+b*min(1,bend*4)*(motion+(isLeft?lag:-lag))*(1-hold)))
   const grip=max(0,(curl-.42)/.58),loose=min(1,curl/.42)-grip
   for(let k=0;k<3;k++)shaped[i+k]=rest[i+k]+Math.round((loose*digits[j+k+1]+grip*digits[j+k+4])*.5)
   // Oppose the thumb around the return instead of closing it through the bar.
   if(oppose&&thumb[j/7]){
    const angle=oppose*thumb[j/7]*(.995+.1*hold),c=Math.cos(angle),s=sin(angle)
    const x=shaped[i]-cx,y=shaped[i+1]-cy
    const wrap=16000*angle*pad[j/7]*hold
    shaped[i]=Math.round(cx+c*x+s*y-.0208*16000*angle+.041*wrap)
    shaped[i+1]=Math.round(cy+c*y-s*x-.015*wrap)
    shaped[i+2]+=Math.round(.003*wrap)
   }
  }
 }
}

export function cabinHands(joints,bones,place){
 const up=new Vector3(0,1,0),shoulder=new Vector3(),elbow=new Vector3(),wrist=new Vector3()
 const direction=new Vector3(),pole=new Vector3(),target=new Vector3(),bend=new Vector3()
 const a=new Vector3(),b=new Vector3(),scale=new Vector3(),angles=new Euler()
 const hand=new Quaternion(),change=new Quaternion(),prior=new Quaternion()
 const follow=new Quaternion(),roll=new Quaternion()
 const frame=(i,out)=>out.copy(joints[i]).applyMatrix4(bones[i].deform).multiplyScalar(.01)
 function link(i,oldAxis,newAxis){
  bones[i].deform.decompose(a,prior,scale)
  change.setFromUnitVectors(oldAxis.normalize(),newAxis.normalize()).multiply(prior)
  return change
 }
 function reach(i,weight){
  frame(i,shoulder);frame(i+1,elbow);frame(i+2,wrist)
  // Blend the wrist before solving the elbow, so the sleeve and forearm
  // keep their original lengths right through the release.
  target.lerpVectors(wrist,target,weight)
  const upper=joints[i].distanceTo(joints[i+1]),lower=joints[i+1].distanceTo(joints[i+2])
  direction.subVectors(target,shoulder)
  const span=min(direction.length(),upper+lower-.0005)
  direction.normalize()
  target.copy(shoulder).addScaledVector(direction,span)
  const along=(span*span+upper*upper-lower*lower)/(2*span)
  // Transport the old elbow plane with the wrist, avoiding a pole flip
  // when reaching past the resting elbow.
  a.subVectors(wrist,shoulder).normalize()
  bend.subVectors(elbow,shoulder).addScaledVector(a,-bend.dot(a)).normalize()
  bend.applyQuaternion(change.setFromUnitVectors(a,direction))
  pole.addScaledVector(direction,-pole.dot(direction)).normalize()
  bend.lerp(pole,weight).normalize().multiplyScalar(Math.sqrt(max(0,upper*upper-along*along)))
   .addScaledVector(direction,along).add(shoulder)
  bones[i+2].deform.decompose(a,prior,scale)
  follow.copy(prior)
  place(i,shoulder,link(i,b.subVectors(elbow,shoulder),direction.subVectors(bend,shoulder)))
  link(i+1,b.subVectors(wrist,elbow),direction.subVectors(target,bend))
  // Turn the forearm with the palm. During the reach the wrist follows
  // the elbow first and settles onto the surface only at the end.
  follow.premultiply(prior.invert()).premultiply(change)
  b.subVectors(joints[i+2],joints[i+1]).normalize().applyQuaternion(hand)
  roll.setFromUnitVectors(b,direction).multiply(hand)
  const align=ease(weight/.86)
  place(i+1,bend,change.slerp(roll,align))
  follow.slerp(roll,align).slerp(hand,ease((weight-.58)/.42))
  place(i+2,target,follow)
 }
 return function support({s,sit,exiting,x,y,z}){
  const contact=exiting?0:reachRail(s)
  if(contact){
   // On the straight run the actor faces +X. Let the thumb stay above
   // the grip while the forearm pivots around it on the second step.
   const rail=boardingGrip,theta=.74+1.09*ease((s-.89)/.58)
   hand.setFromEuler(angles.set(-PI/2,theta-PI/2,0,'YXZ'))
   target.set(rail.x-x,rail.y-y,rail.z-z).applyAxisAngle(up,-PI/2).divideScalar(heroMetres)
   const release=ease((s-1.30)/.16)*(1-ease((s-1.46)/.24))
   const approach=ease((s-.72)/.12)*(1-ease((s-.85)/.115))
   // Lift the fingertips off the bar before drawing the elbow back.
   target.sub(a.set(.0561,-.023-.112*release-.036*approach,.009).applyQuaternion(hand))
   pole.set(.26,-1,-.47)
   reach(9,contact)
  }
  const lap=exiting?1-ease((s+.78)/.66):ease((s-2.37)/.94)
  if(lap){
   for(const side of [1,-1]){
    const y=.675+.004*side+.004*sin(5.7*s)*sit+.315*(1-sit)+.027*sin(PI*lap)
    target.set((.139+(exiting&&side>0?.34:.19)*(1-sit))*side,y,.207+.013*side)
    hand.setFromEuler(angles.set(.378+.018*side,-side*PI/2,0,'XYZ'))
    pole.set(.33*side,-1,-.65)
    reach(side>0?9:13,lap)
   }
  }
 }
}
