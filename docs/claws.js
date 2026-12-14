import {group,art,tex} from './engine.js?v=20'
import {makeClutch} from './grasp.js?v=20'
const palmMap=tex(art.claw)
// Palm and all five fingers form one continuous deformed surface, even
// when the wrist swings towards the lens. The parent scale is character size.
function claw(wrist,side,type){
 const d=side?1:-1,palm=group(wrist)
 const flex=makeClutch(palm,d,palmMap,true)
 const scale=type===1?.525:.548
 palm.scale.set(scale*(type===1?1:1.14),scale,scale)
 return (strike,curl,t)=>{
  wrist.rotation.set(-.19+.78*strike-.41*curl,d*(-.42+.24*strike),d*(-.08+.107*strike),'XYZ')
  const open=.48+.11*Math.sin(t*5.2+side)-.355*strike
  flex(Math.min(1,open+.79*curl))
 }
}
export function zombieArm(body,root,rows,type,side,handPoint,upper,lower){
 const a=[(rows[0][1]+rows[0][2])*.5,rows[0][0]]
 const b=[(rows[3][1]+rows[3][2])*.5,rows[3][0]]
 const arm=group(body,(a[0]-root[0])*.001,(root[1]-a[1])*.001,0)
 const elbow=group(arm,(b[0]-a[0])*.001,(a[1]-b[1])*.001,0)
 upper(arm,palmMap)
 lower(elbow,palmMap)
 const wrist=group(elbow,(handPoint[0]-b[0])*.001,(b[1]-handPoint[1])*.001,0)
 return [arm,elbow,claw(wrist,side,type)]
}
