import {flights,stairs,tread,flightClock,flightAnchor,elevation,ground,bendLeg} from './avenue-path.js?v=31'

const {max,min,PI,sin,cos,sqrt}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const length=stairs*tread
const onFlight=s=>flights.some(h=>s>h&&s<h+length)
// A slightly shorter takeoff from the flat keeps the rear leg in reach
// when the other boot first lands two risers up.
const centre=s=>s+(flights.some(h=>s<h&&s>h-.5)?.12:0)

function boot(clock,side){
 const offset=side>0?1.5:.5
 const phase=clock-offset
 const i=Math.floor((phase+.32)/2)*2,k=i+offset
 const a=flightAnchor(k),b=flightAnchor(k+2),h=ground(a),rise=ground(b)-h
 const q=min(1,max(0,(phase-i-.32)/1.36)),arc=sin(PI*q)
 // Lift the toe before moving forward. On narrow treads the toe already
 // sits within a centimetre of the following riser during stance.
 const delay=onFlight(a)&&rise>.15?.18:0
 const x=centre(a)+(centre(b)-centre(a))*ease((q-delay)/(1-delay))
 return {x,y:h+rise*ease(q)+.15*arc,toe:-.23*arc,plant:1-ease(arc*4)}
}

// The scripted rig takes over from the running clip across each landing.
// Both ankles are solved in metres relative to the same unrolled root.
export function ascend(s,hip,limbs,contact){
 const clock=flightClock(s),phase=clock*PI,level=elevation(s)
 const sway=-.014*sin(phase)
 const ramp=flights.reduce((m,h)=>max(m,ease((s-h+.35)/.6)*ease((h+length+.15-s)/.4)),0)
 let height=.901+.049*ramp+(.013+.014*ramp)*cos(2*phase)
 const boots=limbs.map(({side})=>{
  const {x,y,toe,plant}=boot(clock,side)
  const ahead=x-s-.081,ankle=y-level+.111
  height=min(height,.0594+ankle+sqrt(max(0,.799**2-(ahead-.0223)**2-sway*sway)))
  return {ahead,ankle,toe,plant}
 })
 hip.position.set(sway,height,0)
 hip.rotation.set(0,0,0)
 for(const [i,{side,thigh,shin,foot,shade}] of limbs.entries()){
  const {ahead,ankle,toe,plant}=boots[i]
  const drop=height-.0594-ankle,roll=Math.atan2(-sway,drop)
  const [a,b]=bendLeg(ahead-.0223,Math.hypot(drop,sway),0,.4351,.367)
  thigh.rotation.set(a,0,roll,'ZXY')
  shin.rotation.set(b,0,0)
  foot.rotation.set(-a-b,0,-roll,'XZY')
  foot.rotateX(toe)
  shade.visible=!contact.visible&&plant>0
  shade.position.set(.104*side,ground(s+ahead+.081)-level+.011,ahead+.081)
  shade.scale.set(.52,.31,1)
  shade.opacity=.92*plant
 }
}
