// Gestures relative to each scan's walking stance, in the same axes as
// the upper-body drivers. The three rotations are shoulder, elbow, wrist.
import {Quaternion,Vector3} from '../lib/three.core.min.js'
import {streetPeople} from './staging.js?v=41'
import {route} from './chapter.js?v=36'
const sequence=route.map(cue=>cue.key)
const q=new Quaternion()
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
const gesture=(...keys)=>keys.map(key=>{
 const axis=new Vector3(...key),angle=axis.length()
 return new Quaternion().setFromAxisAngle(axis.normalize(),angle)
})
const coat=gesture([.095,.929,-.108],[-1.651,-.221,.851],[.337,-.22,.365])
const inspectLeft=gesture([-.292,-.037,-.133],[-.7,.831,-1.259],[.209,.318,-.12])
const inspectRight=gesture([-.269,.081,.263],[-.946,-.709,.799],[-.105,-.192,.154])
const rain=gesture([-.839,.461,-.228],[-.352,1.142,-1.233],[.233,.371,-.028])

export function survivorHands(bones,drivers){
 // The commuter has one linked finger chain on each hand. The student
 // and staff have five separate chains. Sort by thumb-side position
 // because the index and ring bone numbers differ between the scans.
 function palm(id,side){
  const roots=bones.filter(b=>b.parent===id)
  roots.sort((a,b)=>b.pivot.z-a.pivot.z||Math.abs(a.pivot.x)-Math.abs(b.pivot.x))
  const digits=roots.map((b,k)=>{
   const thumb=roots.length===5&&k===0
   const hinge=new Vector3(thumb?.57:0,0,-side*(thumb?.82:1))
   hinge.normalize().applyQuaternion(bones[id].rest)
   const base=bones.indexOf(b)
   return {thumb,hinge,joints:bones.slice(base,base+3)}
  })
  const chain=bones.slice(id-2,id+1)
  return (pose,amount,rise,breath,shift,accent)=>{
   if(amount)for(let j=0;j<3;j++){
    const turn=chain[j].turn
    turn.setFromQuaternion(q.setFromEuler(turn).slerp(pose[j],amount))
   }
   const close=(digits.length===1?.39:.13)-.36*amount
   for(let k=0;k<digits.length;k++){
    const {thumb,hinge,joints}=digits[k]
    const delay=ease((rise-.08*k)/.66)
    const curl=delay*(close+.055*breath+.039*Math.sin(shift+k*.65)-.06*accent)
    const bend=thumb?.42*curl:curl
    for(let j=0;j<3;j++){
     const angle=bend*(j===0?.66:j===1?.52:.32)
     joints[j].turn.setFromQuaternion(q.setFromAxisAngle(hinge,angle))
    }
   }
  }
 }
 const [left,elbow,wrist,right,forearm,hand]=Array.from(drivers.subarray(5),i=>bones[i].turn)
 const poseLeft=palm(drivers[7],1),poseRight=palm(drivers[10],-1)
 return (i,rise,time,breath,shift,key,t)=>{
  // Counter-rotate the shoulders as the spine rises. Reset to the
  // relaxed pose each frame so scrubbing and replay give the same pose.
  const slump=1-rise,lift=rise*slump*4,open=i===1?.06*rise:0
  left.set(-.29*slump+.014*breath,0,-.09+open+.025*lift+(i===2?.04*rise:0))
  elbow.set(-.24*lift-.09*rise,0,.075)
  wrist.set(.038*shift,0,open*.4)
  right.set(-.34*slump-.02*breath,0,.145-open-.045*lift)
  forearm.set(-.22*lift-.12*rise,0,-.035)
  hand.set(-.03*shift,0,-open*.4)
  // Lower each pair of hands as its owner's line ends, even on mute.
  const line=sequence.indexOf(streetPeople[i].line),cue=sequence.indexOf(key)
  const hold=cue===line?ease((route[line].seconds-t)/1.24):cue>line?0:1
  const accent=cue===line?ease(t/.72)*hold:0
  // A hand finds the lapel, the student checks her two palms in
  // succession, and the last survivor tests the rain with one hand.
  const reach=ease((rise-.04)/.95)*hold
  const l=i===0?0:i===1?.82+.04*breath+.09*accent:.71+.048*shift+.128*accent
  const r=i===0?1:i===1?.74-.06*shift+.12*accent:0
  poseLeft(i===2?rain:inspectLeft,l*reach,rise,breath,1.8*time+i,accent)
  poseRight(i===0?coat:inspectRight,r*ease((rise-.24)/.76)*hold,rise,-shift,1.6*time+i+.9,accent)
 }
}
