// Grey Sentinel and Golden Stillness both store 52 row-major skin matrices.
// Wrist and phalanx pivots measured in the two bind poses, in 1.9/256 m.
// Each triplet of joints runs knuckle to tip. The middle finger is first.
import {Matrix4,Vector3} from './lib/three.core.min.js'
const master=[
 [99,207,-4],
 [115,207,-2],[120,207,-2],[124,206,-2],
 [115,206,1],[119,206,1],[123,206,2],
 [115,206,-5],[119,206,-5],[123,206,-5],
 [114,206,-8],[117,206,-8],[121,206,-8],
 [104,205,1],[108,204,4],[113,203,7]
]
const abbot=[
 [98,205,-6],
 [116,205,-4],[120,205,-4],[124,205,-4],
 [115,204,-1],[119,204,-1],[123,204,-1],
 [115,205,-7],[119,205,-7],[123,205,-7],
 [114,205,-10],[117,205,-10],[120,205,-10],
 [103,204,-1],[107,203,3],[111,203,6]
]
function mirror(points,overrides){
 return points.map(([x,y,z],i)=>overrides[i]||[-x,y,z])
}
const rigs={
 master:[master,mirror(master,{7:[-115,207,-5],11:[-118,206,-8],13:[-104,205,0],15:[-112,203,7]})],
 abbot:[abbot,mirror(abbot,{0:[-98,205,-5],10:[-113,205,-10]})]
}
const shoulders=[[31,205,-7],[-31,205,-8]],elbows=[[66,205,-8],[-66,205,-9]]
const {sin}=Math
const accent=(t,a,b)=>t>a&&t<b?sin(Math.PI*(t-a)/(b-a))**2:0
const delay=[.09,0,.17,.24,.12],flex=[.86,.56,1,1.19,.44]

export function monkHands(role){
 const teacher=role==='abbot',hands=rigs[role]
 const rot=new Matrix4(),axis=new Vector3()
 // Rotate the entire branch about the existing joint. The parent carries
 // the child pivots, so a curled finger cannot pull away from its palm.
 function turn(p,bone,last,bind,frame,column,radians){
  const j=12*bone,k=12*frame+column
  axis.set(p[k],p[k+4],p[k+8]).normalize()
  const m=rot.makeRotationAxis(axis,radians).elements
  const u=1.9/256,x=bind[0]*u,y=bind[1]*u,z=bind[2]*u
  const px=p[j]*x+p[j+1]*y+p[j+2]*z+p[j+3]
  const py=p[j+4]*x+p[j+5]*y+p[j+6]*z+p[j+7]
  const pz=p[j+8]*x+p[j+9]*y+p[j+10]*z+p[j+11]
  for(let i=j;i<=last*12;i+=12)for(let d=0;d<4;d++){
   const a=p[i+d]-(d===3?px:0),b=p[i+d+4]-(d===3?py:0),c=p[i+d+8]-(d===3?pz:0)
   p[i+d]=m[0]*a+m[4]*b+m[8]*c+(d===3?px:0)
   p[i+d+4]=m[1]*a+m[5]*b+m[9]*c+(d===3?py:0)
   p[i+d+8]=m[2]*a+m[6]*b+m[10]*c+(d===3?pz:0)
  }
 }
 return (pose,action,t,clock,key)=>{
  // Keep combat (including the transition into the fall), the full bow
  // and the turn exactly as captured. Teaching uses only the bow's lead-in.
  if(teacher?action===3||key==='bow':action!==0)return
  const lesson=teacher&&action===1
  const walk=teacher?+(action===0):Math.max(0,Math.min(1,(2.83-clock)/.38))
  // Source clip time follows the instruction shot. The master's four
  // speech beats use the summons clock, independent of audio playback.
  const cue=lesson?accent(t,key==='uScar'?.46:.16,key==='uScar'?.93:1.2):
   teacher?0:accent(clock,4.55,7.85)+accent(clock,12.1,16.28)+accent(clock,21,25.5)+accent(clock,26.8,28.8)
  for(let h=0;h<2;h++){
   const side=h?-1:1,wrist=h?28:9,end=wrist+15,pivots=hands[h]
   const phase=clock+(h?.38:0),breath=sin(phase*1.91),swing=sin(phase*6.08)*side
   const lead=teacher?(key==='uPalm'?1:h?.95:.28):h?.34:1
   const open=lead*cue
   if(teacher){
    // Ease the hanging sleeves away from the wide sash, then lift from the
    // elbow on the teaching beat. Keep the original listening gesture.
    const spread=lesson?.148+.024*sin(phase*1.7):.063+.027*walk
    turn(pose,wrist-2,end,shoulders[h],3,2,side*spread)
    if(lesson)turn(pose,wrist-1,end,elbows[h],3,0,-.13-.035*breath-.79*open)
   }
   const idle=1-.5*walk
   turn(pose,wrist,end,pivots[0],wrist,0,-(teacher?.27:.51)*open+.048*breath)
   turn(pose,wrist,end,pivots[0],wrist,2,side*(.046*breath+.081*open+.031*walk*swing))
   for(let digit=0;digit<5;digit++){
    const start=1+digit*3,first=wrist+start,last=first+2
    const beat=phase-delay[digit]
    const curl=flex[digit]*(idle*(.081*sin(beat*1.91)+.047*sin(beat*3.03))+
     (teacher?.074:0)-open*(teacher?.18:.23))
    turn(pose,first,last,pivots[start],wrist,2,-side*.73*curl)
    turn(pose,first+1,last,pivots[start+1],first,2,-side*curl)
    turn(pose,last,last,pivots[start+2],first+1,2,-side*.46*curl)
   }
  }
 }
}
