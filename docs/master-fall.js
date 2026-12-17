// World-space skin matrices of the Grey Sentinel. Rotate about the actual
// bind pivots (metres), never the origin of the mesh or the sleeve cuff.
import {Matrix4,Quaternion,Vector3,Euler} from './lib/three.core.min.js'
const v=(x,y,z)=>new Vector3(x,y,z)
const waist=v(0,1.128125,-.007422)
const spine=[waist,v(0,1.269141,-.014844),v(0,1.432422,-.022266),v(0,1.610547,-.029688),v(0,1.669922,-.014844)]
const sides=[1,-1].map(s=>({
 s,base:s>0?6:25,
 arm:[v(s*.081641,1.580859,-.029688),v(s*.2375,1.54375,-.029688),
  v(s*.475,1.521484,-.029688),v(s*.734766,1.536328,-.029688)],
 leg:[v(s*.107,.935,-.008),v(s*.111328,.51211,s>0?-.014844:-.029688),
  v(s*.10391,.11875,-.022266),v(s*.12617,.022266,.12617)]
}))
function ease(x){
 x=Math.max(0,Math.min(1,x))
 return x*x*(3-2*x)
}
function sample({frames,length},t,out){
 const u=Math.min(length-1,Math.max(0,30*t)),a=Math.min(length-2,Math.floor(u))
 for(let i=0,j=a*out.length;i<out.length;i++,j++)out[i]=frames[j]+(frames[j+out.length]-frames[j])*(u-a)
}
export const stance=time=>.23+.079*Math.sin(2.5*time)
export function masterMotion({n,actions}){
 const mat=new Matrix4(),angles=new Euler()
 const a=new Quaternion(),b=new Quaternion(),turn=new Quaternion(),fromIdle=new Quaternion()
 const point=v(),offset=v(),origin=v(),target=v(),other=v(),start=v()
 const idle=new Float32Array(12*n)
 function read(p,i,q){
  const k=i*12
  mat.set(p[k],p[k+1],p[k+2],0,p[k+4],p[k+5],p[k+6],0,p[k+8],p[k+9],p[k+10],0,0,0,0,1)
  return q.setFromRotationMatrix(mat).normalize()
 }
 function position(p,i,r,out){
  for(let d=0,k=12*i;d<3;d++,k+=4)
   out.setComponent(d,p[k]*r.x+p[k+1]*r.y+p[k+2]*r.z+p[k+3])
  return out
 }
 function write(p,i,q,r,pos){
  const e=mat.makeRotationFromQuaternion(q).elements
  offset.copy(r).applyQuaternion(q)
  for(let d=0,k=12*i;d<3;d++,k+=4){
   p[k]=e[d];p[k+1]=e[d+4];p[k+2]=e[d+8];p[k+3]=pos.getComponent(d)-offset.getComponent(d)
  }
 }
 // Keep the original finger curls in palm space as the wrist rotates.
 function fingers(p,i,r,weight=1){
  turn.copy(a).multiply(b.invert())
  if(weight<1){
   fromIdle.copy(a).multiply(read(idle,i,b).invert())
   position(idle,i,r,start)
  }
  for(let j=i+1;j<=i+15;j++){
   position(p,j,r,target).sub(origin).applyQuaternion(turn)
   read(p,j,a).premultiply(turn)
   if(weight<1){
    position(idle,j,r,other).sub(start).applyQuaternion(fromIdle)
    target.lerp(other,1-weight)
    a.slerp(read(idle,j,b).premultiply(fromIdle),1-weight)
   }
   write(p,j,a,r,target.add(point))
  }
 }
 // The hit can arrive on any phase of the breathing cycle. Reattach each
 // segment to the blended parent to preserve bone lengths during the cut.
 function enter(p,t,time){
  const u=ease(t/.32)
  sample(actions[1],stance(time-t),idle)
  if(!u){p.set(idle);return}
  function join(i,parent,r,palm=false){
   position(p,i,r,origin)
   if(parent<0)point.copy(origin).lerp(position(idle,i,r,target),1-u)
   else position(p,parent,r,point)
   a.copy(read(p,i,b)).slerp(read(idle,i,turn),1-u)
   write(p,i,a,r,point)
   if(palm)fingers(p,i,r,u)
  }
  join(0,-1,waist)
  for(let i=1;i<=5;i++)join(i,i-1,spine[i-1])
  for(const {base,arm,leg,s} of sides){
   const hip=s>0?44:48
   for(let j=0;j<4;j++){
    join(base+j,j?base+j-1:3,arm[j],j===3)
    join(hip+j,j?hip+j-1:-1,leg[j])
   }
  }
 }
 function land(p,t){
  const f=Math.min(actions[3].length-1,t*30)
  const relax=ease((f-26)/15),reach=ease((f-12)/12),slide=ease((f-28)/17)
  // The pelvis sinks into the coat after the hips land. Use the hip
  // height in the source clip so the cuffs stay down through that motion.
  const floor=position(p,1,waist,point).y-(.190-.026*ease((f-35)/8)-.024*ease((f-47)/8))
  const heading=.87
  function aim(i,parent,r,x,z,w){
   position(p,parent,r,point)
   read(p,i,a).slerp(turn.setFromEuler(angles.set(x,heading,z,'YXZ')),w)
   write(p,i,a,r,point)
  }
  // The captured take starts to sit up again. Let the upper back, then
  // the head, settle while keeping the hip travel and leg contacts.
  if(relax){
   for(let i=1;i<=4;i++)aim(i,i-1,spine[i-1],-1.60,0,relax)
   aim(5,4,spine[4],-1.66,.24,ease((f-29)/15))
  }
  for(const {s,base,arm} of sides){
   if(relax)aim(base,3,arm[0],-1.60,0,relax)
   // Sweep out on the way down, turn each palm and soften the elbows.
   // Bind X follows the scan's T-pose. The last rotation compensates for
   // the small opposing slopes of the upper arm and forearm in that pose.
   const drop=ease((f-18)/12)
   function segment(j,angle,pitch,roll,trim){
    const i=base+j,r=arm[j]
    position(p,i-1,r,point)
    read(p,i,b)
    turn.setFromEuler(angles.set(0,heading+s*angle,0)).multiply(
     a.setFromEuler(angles.set(-pitch,-s*Math.PI/2,0,'XYZ')))
    turn.multiply(a.setFromEuler(angles.set(roll,0,trim)))
    a.copy(b).slerp(turn,reach)
    if(j===3)position(p,i,r,origin)
    write(p,i,a,r,point)
    if(j===3)fingers(p,i,r)
   }
   const shoulder=position(p,base,arm[1],point).y
   const elbowY=floor+.095
   const dip=Math.asin(Math.max(-.82,Math.min(.15,(elbowY-shoulder)/.23854)))
   segment(1,1.23-.47*slide+.10*s,-.36+drop*(dip+.36),-.42-.89*slide,.09348*s)
   const elbow=position(p,base+1,arm[2],point).y
   // Keep the fingertips above the road until the palm rolls out.
   const lift=.075*(1-ease((f-29)/6))
   const slope=Math.asin(Math.max(-.92,Math.min(.12,(floor+.066+lift-elbow)/.26019)))
   segment(2,.46-.19*slide+.14*s,.22+drop*(slope-.22),-.35-1.29*slide,-.0571*s)
   segment(3,.45-.13*slide+.14*s,.23+drop*(Math.max(-.49,slope)-.23),-.32-1.49*slide,0)
  }
 }
 return (p,action,t,time)=>{
  sample(actions[action],t,p)
  if(action!==3)return
  if(t<.32)enter(p,t,time)
  if(t>.4)land(p,t)
 }
}
