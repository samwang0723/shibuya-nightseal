// The walk has a 31-frame stride. Heel strike on frame 9 of its third
// cycle leaves 23 cm of travel to the staggered, two-footed resting pose.
import {Matrix4,Quaternion,Vector3,Euler} from './lib/three.core.min.js'
import {duelAt} from './sequence.js?v=31'
import {stance} from './master-fall.js?v=58'
import {monkHands} from './monk-hands.js?v=59'
const heel=2.5,stop=2.83,speed=3.72/((heel+stop)/2)
export function approach(t){
 return t<heel?3.72-speed*t:speed*Math.max(0,stop-t)**2/(2*(stop-heel))
}
function smooth(t){
 const x=Math.min(1,Math.max(0,t))
 return x*x*(3-2*x)
}
const {sin}=Math
const beat=(t,a,b)=>t>a&&t<b?sin(Math.PI*(t-a)/(b-a))**2:0

// Parent and pivot in the Grey Sentinel bind grid. Hips have independent
// translations in this capture, so interpolate their anchors like the root.
const joints=[[-1,0,152,-1],[0,0,152,-1],[1,0,171,-2],[2,0,193,-3],[3,0,217,-4],[4,0,225,-2]]
for(const s of [1,-1]){
 const i=joints.length,w=i+3
 joints.push([3,11*s,213,-4],[i,32*s,208,-4],[i+1,64*s,205,-4],[i+2,99*s,207,-4],
  [w,115*s,207,-2],[w+1,120*s,207,-2],[w+2,124*s,206,-2],
  [w,115*s,206,1],[w+4,119*s,206,1],[w+5,123*s,206,2],
  [w,115*s,s>0?206:207,-5],[w+7,119*s,206,-5],[w+8,123*s,206,-5],
  [w,114*s,206,-8],[w+10,s>0?117:-118,206,-8],[w+11,121*s,206,-8],
  [w,104*s,205,s>0?1:0],[w+13,108*s,204,4],[w+14,s>0?113:-112,203,7])
}
for(const s of [1,-1]){
 const i=joints.length
 joints.push([-1,14*s,126,-1],[i,15*s,69,s>0?-2:-4],[i+1,14*s,16,-3],[i+2,17*s,3,17])
}
const pivots=joints.map(([,x,y,z])=>new Vector3(x,y,z).multiplyScalar(1.9/256))

export function masterDialogue(clip,motion){
 const hands=monkHands('master'),target=new Float32Array(clip.n*12)
 // Before the hit, the actor is upright with both soles flat and relaxed arms.
 const rest=clip.actions[3].frames.subarray(0,target.length)
 const mat=new Matrix4(),angles=new Euler(),a=new Quaternion(),b=new Quaternion()
 const center=new Vector3(),offset=new Vector3()
 function point(p,i,r,out){
  for(let d=0,k=i*12;d<3;d++,k+=4)out.setComponent(d,p[k]*r.x+p[k+1]*r.y+p[k+2]*r.z+p[k+3])
  return out
 }
 function read(p,k,q){
  mat.set(p[k],p[k+1],p[k+2],0,p[k+4],p[k+5],p[k+6],0,p[k+8],p[k+9],p[k+10],0,0,0,0,1)
  return q.setFromRotationMatrix(mat).normalize()
 }
 // Slerp joint axes, then reattach to the blended parent. A direct blend
 // of skin matrices would shorten the arms as they leave the walk cycle.
 function blend(p,to,u){
  for(let i=0;i<joints.length;i++){
   const k=i*12,parent=joints[i][0],r=pivots[i]
   if(parent<0)point(p,i,r,center).lerp(point(to,i,r,offset),u)
   else point(p,parent,r,center)
   read(p,k,a).slerp(read(to,k,b),u)
   const e=mat.makeRotationFromQuaternion(a).elements
   center.sub(offset.copy(r).applyQuaternion(a))
   for(let d=0,j=k;d<3;d++,j+=4){
    p[j]=e[d];p[j+1]=e[d+4];p[j+2]=e[d+8];p[j+3]=center.getComponent(d)
   }
  }
 }
 function turn(p,i,last,x,y,z){
  point(p,i,pivots[i],center)
  const e=mat.makeRotationFromEuler(angles.set(x,y,z,'YXZ')).elements
  for(let j=i*12;j<=last*12;j+=12)for(let d=0;d<4;d++){
   const k=j+d,w=+(d===3)
   const X=p[k]-w*center.x,Y=p[k+4]-w*center.y,Z=p[k+8]-w*center.z
   p[k]=e[0]*X+e[4]*Y+e[8]*Z+w*center.x
   p[k+4]=e[1]*X+e[5]*Y+e[9]*Z+w*center.y
   p[k+8]=e[2]*X+e[6]*Y+e[10]*Z+w*center.z
  }
 }
 function speak(p,t){
  // Separate shifts of attention from small breathing motions. The four
  // spoken lines correspond to caller, trainMother, oldBell and the whisper.
  const ask=beat(t,4.45,7.9),doubt=beat(t,11.9,16.5),recall=beat(t,20.6,25.9)
  const warn=beat(t,26.45,29.1),listen=beat(t,8.1,11.7)-beat(t,16.7,20.5)
  const breath=sin(t*1.79+.22*sin(t*.79)),weight=sin(.78*t)+.31*sin(1.24*t)
  const lean=.026+.014*breath+.025*ask+.072*warn-.019*recall
  const yaw=.046*weight+.069*doubt-.048*recall
  turn(p,1,43,lean,yaw,.018*weight-.018*doubt)
  turn(p,3,43,-.014-.012*breath,.016*sin(t*1.32),0)
  const nod=.063*beat(t,5.3,6.46)+.054*beat(t,13.8,15)+.064*beat(t,23.4,24.8)
  turn(p,4,5,nod+.088*recall+.052*warn-.036*doubt+.019*sin(t*2.1),
   -.72*yaw+.049*listen-.072*recall,-.032+.056*listen-.066*doubt+.022*sin(t*.86))
  for(const side of [1,-1]){
   const arm=side===1?7:26,last=arm+17
   const cue=side===1?.78*ask+.93*doubt+.48*recall+1.03*warn:.16*ask+.32*recall
   const sway=sin(t*1.64+side*.83)
   turn(p,arm,last,-.115-.20*cue+.035*sway,0,side*(-.046+.018*breath+.069*cue))
   turn(p,arm+1,last,-cue-.057*sin(t*1.72+side*.32),-.34*side*cue,-side*(side>0?.094:.18))
   turn(p,arm+2,last,0,0,-side*(.18+.12*cue))
  }
 }
 return (p,t,time)=>{
  if(t<stop){
   const f=((3.72-approach(t))*71/(speed*heel))%31
   motion(p,0,f/30)
   if(t>heel){
    target.set(rest);speak(target,t)
    blend(p,target,smooth((t-heel)/(stop-heel)))
    // Flex the trailing knee through toe-off so the back shoe clears
    // the ground as the leading leg takes the weight.
    const lift=beat(t,heel+.04,stop)
    turn(p,48,51,-.14*lift,0,0)
    turn(p,49,51,.28*lift,0,0)
    turn(p,50,51,-.14*lift,0,0)
   }
  }else{p.set(rest);speak(p,t)}
  hands(p,0,0,t)
  if(t>duelAt-.82){
   motion(target,1,stance(time))
   blend(p,target,smooth((t-duelAt+.82)/.82))
   // Combat samples linearly between frames. Restore that exact sampling
   // near the cut, once the rotations already agree.
   const end=smooth((t-duelAt+.15)/.15)
   if(end)for(let i=0;i<p.length;i++)p[i]+=(target[i]-p[i])*end
  }
 }
}
