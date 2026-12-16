export {leave} from '../sequence.js?v=31'
const {PI,sin,cos,min,max}=Math

// A route position is an arc length, including the semicircular landing.
// The outside lane keeps Oda clear of the centre rail at each switchback.
const radius=1.14,straight=4.2,turnLength=radius*PI
export const flightLength=straight+turnLength
// Ten 42 cm treads and nine longer steps around the outer lane. The guide
// reaches a double-support pose at each encounter and at the exit.
export const stepSeconds=.32,flightSteps=19
const leadSteps=4
export const leadTime=leadSteps*stepSeconds
export const flightSeconds=i=>(i===7?10:flightSteps)*stepSeconds
export function stairsPoint(i,d,lane=0){
 if(d>=flightLength&&i<7)return stairsPoint(i+1,d-flightLength,lane)
 const s=i%2?-1:1,r=radius-lane
 if(d<=straight||i===7){
  const run=max(0,min(d,straight))
  return {x:-s*r,y:-1.7*(i+run/straight),z:s*(2.1-d),angle:-i*PI,slope:d>=0&&d<straight?.405:0}
 }
 const a=(d-straight)/radius
 return {x:-s*r*cos(a),y:-1.7*(i+1),z:-s*(2.1+r*sin(a)),angle:-i*PI-a,slope:0}
}
function distance(i,step){
 return step<=10||i===7?step*.42:straight+(step-10)*turnLength/(flightSteps-10)
}
export function leadPoint(step){
 const i=max(0,min(7,Math.floor(step/flightSteps)))
 return stairsPoint(i,distance(i,step-i*flightSteps),-.64)
}
// When input stops the camera must stay put. Let only Oda complete the
// current step. On resuming the player closes that small gap first.
export function settleStep(t,extra,dt,speed){
 if(speed)return max(0,extra-dt*speed)
 const next=Math.ceil(t/stepSeconds-.000001)*stepSeconds
 return min(max(0,next-t),extra+dt)
}
export function stairFrame(i,t,extra=0){
 const step=min(t,flightSeconds(i))/stepSeconds,d=distance(i,step)
 const phase=i*flightSteps+step,guide=phase+leadSteps+extra/stepSeconds
 const camera=stairsPoint(i,d,.19)
 const lead=leadPoint(guide)
 const look=stairsPoint(i,d+1.73,.2)
 const heading=Math.atan2(camera.x-look.x,camera.z-look.z)
 const pitch=.25+.58*(camera.y-(extra?leadPoint(phase+leadSteps):lead).y)
 return {camera,lead,heading,pitch,phase,guide}
}
