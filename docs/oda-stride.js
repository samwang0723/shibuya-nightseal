// Convert travelled metres to the 19-frame run. The source support boot
// moves backwards at 5.623 m/s, with the right foot loaded near frame 17.
import {flights,stairs,tread,top} from './avenue-path.js?v=31'
import {Vector3,Quaternion,Matrix4} from './lib/three.core.min.js'
const period=19/30,reach=5.623*period
const end=flights[0]+stairs*tread
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function running(distance,cycle,phase=0){
 return {seconds:((distance/cycle+phase)%1+1)%1*period,scale:cycle/reach}
}
export function avenueRun(s){
 const climb=smooth((s-flights[0]+1.62)/1.12)*smooth((end+1.62-s)/1.12)
            +smooth((s-flights[1]+1.62)/1.12)*smooth((top+1.62-s)/1.12)
 // Match the leading knee on both sides of each crossover. The short
 // landing keeps the quicker cadence between the two flights.
 const motion=s<flights[0]?running(s-flights[0],2.76,.915):
  s<flights[1]?running(s-end,2.275,.79):running(s-top,2.76,.76)
 return {...motion,climb}
}

// Shorten the reach of a sprint to a jog without compressing the body or
// changing bone lengths. Preserve the captured knee plane and boot pitch.
export function fitStride(){
 const hip=new Vector3(),knee=new Vector3(),foot=new Vector3(),goal=new Vector3()
 const axis=new Vector3(),pole=new Vector3(),bend=new Vector3(),from=new Vector3(),to=new Vector3()
 const turn=new Quaternion(),rotation=new Matrix4()
 function rotate(bone,base){
  turn.setFromUnitVectors(from.normalize(),to.normalize())
  bone.world.premultiply(rotation.makeRotationFromQuaternion(turn)).setPosition(base)
 }
 return (bones,i,scale)=>{
  hip.setFromMatrixPosition(bones[i].world)
  knee.setFromMatrixPosition(bones[i+1].world)
  foot.setFromMatrixPosition(bones[i+2].world)
  const upper=hip.distanceTo(knee),lower=knee.distanceTo(foot)
  axis.subVectors(foot,hip).normalize()
  pole.subVectors(knee,hip)
  pole.addScaledVector(axis,-axis.dot(pole))
  if(pole.lengthSq()<1e-8)pole.set(0,0,1)
  goal.copy(foot)
  goal.z*=scale
  goal.y-=Math.max(0,foot.y-.13)*.52*(1-scale)
  axis.subVectors(goal,hip)
  const d=Math.min(upper+lower-.00001,Math.max(Math.abs(upper-lower)+.00001,axis.length()))
  axis.normalize()
  goal.copy(hip).addScaledVector(axis,d)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  const x=(upper*upper-lower*lower+d*d)/(2*d)
  bend.copy(hip).addScaledVector(axis,x).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-x*x)))
  from.subVectors(knee,hip);to.subVectors(bend,hip)
  rotate(bones[i],hip)
  from.subVectors(foot,knee);to.subVectors(goal,bend)
  rotate(bones[i+1],bend)
  const delta=goal.sub(foot)
  for(let j=i+2;j<=i+3;j++){
   const m=bones[j].world
   m.setPosition(to.setFromMatrixPosition(m).add(delta))
  }
 }
}
