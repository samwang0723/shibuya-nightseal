import {boardingPose} from './sequence.js?v=31'
// Path coordinates in metres. s goes toward the trees, x crosses the footway.
const {min,max,PI,sin,cos,abs}=Math
const sat=x=>min(1,max(0,x))
const ease=x=>sat(x)**2*(3-2*sat(x))
export const flights=[5.65,18.85],tread=.326,riser=.166,stairs=18,height=stairs*riser
export const top=flights[1]+stairs*tread,ambush=32.75,finish=54.8
export const shots=[1.41,2.53,3.37],release=22.18
export const elevation=s=>flights.reduce((y,d)=>y+height*sat((s-d)/(tread*stairs)),-height*2)
export const stage=s=>s<flights[0]?'z02':s<12?'upstairs':s<18?'ticket':s<top?'hills':'trees'
export function walk(p,forward,right,yaw,dt,sprint=false){
 const stair=max(...flights.map(d=>ease((p.s+4.36-d)/1.28)*ease((d+stairs*tread-p.s+1)/2.61)))
 const v=dt*(sprint?4.16-1.86*stair:2.05-.66*stair)/max(1,Math.hypot(forward,right)),last=p.s
 p.s=max(p.fourth?escapeEnd:-.44,min(roadLimit(p),last+(forward*cos(yaw)+right*sin(yaw))*v))
 if(!p.safe)p.s=min(p.s,ambush)
 const width=p.s>top+1.9?1.35:abs(p.s-14.69)<1.11?.26:p.s>4.6?.842:1.05
 p.x=max(-width,min(width,p.x+(right*cos(yaw)-forward*sin(yaw))*v))
 p.distance+=abs(p.s-last)
 return p.s>=ambush&&!p.safe
}
export function streetAction(t){
 const raise=ease((t-.24)/.72)*(1-ease((t-3.64)/.75))
 const fall=ease((t-4.68)/1.61)*(1-ease((t-release+3.03)/2.18))
 const slump=ease((t-5.53)/1.49)*(1-ease((t-release+3.19)/.83))
 const kick=max(...shots.map(q=>t<q?0:Math.exp(-13*(t-q))))
 const tired=ease((t-3.53)/1.2)*(1-ease((t-release+1.53)/1.53))
 const turn=ease((t-3.63)/1.46)
 const flash=max(...shots.map(q=>t<q?0:1-ease((t-q)/.122)))
 return {raise,fall,slump,kick,tired,turn,flash}
}
// Independent progress, measured in metres along the path. Reaching
// the checkpoint never advances the player's encounter on its own.
export const leadStart=3.08,checkpoint=ambush+leadStart,lookout=finish+3.51
function guideGoal(p){
 return p.safe?roadLimit(p)+(p.extended&&!p.cleared?2.3:3.51):checkpoint
}
export function advanceGuide(p,dt){
 if(p.fight>=0)return
 const goal=guideGoal(p)
 const s=p.guide??leadStart
 const slope=flights.reduce((k,a)=>max(k,ease((s-a+1.2)/1.2)*ease((a+stairs*tread+.95-s)/.95)),0)
 const speed=(4.21-1.86*slope)*(.26+.74*ease((goal-s)/1.28))
 p.guide=min(goal,s+speed*dt)
 p.guideTime=(p.guideTime??0)+dt*(1-.095*slope)
}
// Blend a short rush, the clash and a recovery to running.
// Feet sample the slope independently. The front boot rises before the hip.
export function partnerFrame(p,time){
 const t=p.fight,active=t>=0
 const a=streetAction(t)
 const wave=p.wave
 if(wave){
  a.raise=ease(wave.time/.46)
  a.flash=1-ease(wave.since/.14)
  a.kick=Math.exp(-13*wave.since)
 }
 if(p.escape!=null){
  const t=p.escape,board=boardingPose(t),r=ease(board.run*7)*(1-board.blend)
  const along=roppongiEnd+8.4+board.x,point=avenuePoint(along,board.z-.2)
  return {...a,board,active:false,t:-1,run:r,drive:r,breath:sin(t*3),lean:.16*r,along,localX:-point.z,
   lane:point.x,y:0,incline:0,angle:board.heading-.4*Math.sin(PI*board.run)}
 }
 const {fall,turn,tired,raise,slump,kick}=a
 const breath=sin(time*2.91+.92*max(0,t)*tired)*(1+.7*tired)
 const stop=guideGoal(p)
 const base=active?checkpoint:p.cleared?barricade+2.3:p.safe?checkpoint+.43:leadStart
 const along=active?base+.43*ease(t/.44):min(stop,max(base,p.guide??base))
 const rest=active||p.wave||p.master?0:ease((stop-along)/1.46)
 const run=rest*ease((along-base)/.86)
 const s=along-leadStart
 // Keep each planted foot on a straight line up the flight. Steer on the
 // flats only, allowing half a metre before and after the outer risers.
 const straight=start=>ease((along-start+1.7)/1.2)*ease((start+stairs*tread+1.7-along)/1.2)
 const firstFlight=straight(flights[0]),secondFlight=straight(flights[1])
 const steer=1-firstFlight-secondFlight
 const free=1.97+.57*sin(s*.35+.2)*(1-ease((s-8)/5))+.57*ease((s-16)/5)-.61*ease((s-27)/3)
 const x=free*steer+2.42*firstFlight+2.54*secondFlight
 const road=ease((along-finish)/12)
 const flank=p.fourth&&(wave||p.master)?1:ease((along-bendEnd)/9)*(1-ease((along-barricade-2.3)/7))
 const offset=(-.13+.24*sin(s*.53))*(1-flank)-1.78*flank
 const lane=x-1.11*turn+.32*fall-(p.safe&&!active?1.11*(1-ease((s-ambush-.43)/6)):0)
 const point=avenuePoint(along,(lane-2.01)*(1-road)+offset*road)
 const y=elevation(along),incline=elevation(along+.44)-elevation(along-.44)
 const angle=PI*.5+heading(along)-(wave?.244:0)+(active?(1.01*ease(t/.87)+2.32*turn)*(1-ease((t-release+1.39)/1.37)):p.safe?0:.09*cos(s*.35)*run*steer)
 const drive=run
 const lean=.046+(.236+.18*incline)*drive+.073*raise+.022*breath+.29*tired-.57*fall+.31*slump+.43*sin(PI*fall)
 return {...a,active,t,run,drive,breath,lean,along,localX:-point.z,lane:point.x,y,incline,angle}
}

// Gait coordinates measure alternating steps. Integer boundaries coincide
// with the first and last riser. Half-integers sit in the middle of a tread.
const landing=flights[0]+stairs*tread
const first=flights[0]/7,middle=(flights[1]-landing)/9
export function gaitClock(s){
 if(s<flights[0])return s/first
 if(s<landing)return 7+(s-flights[0])/tread
 if(s<flights[1])return 25+(s-landing)/middle
 if(s<top)return 34+(s-flights[1])/tread
 return 52+(s-top)/.816
}
function anchor(i){
 if(i<7)return i*first
 if(i<25)return flights[0]+(i-7)*tread
 if(i<34)return landing+(i-25)*middle
 if(i<52)return flights[1]+(i-34)*tread
 return top+(i-52)*.816
}
export function ground(s){
 if(s>=top)return .042*ease((s-top)/.39)
 return -height*2+flights.reduce((y,start)=>y+riser*max(0,min(stairs,Math.ceil((s-start)/tread))),0)
}
// During stance the world space target remains fixed. Lift the toe first
// before passing a riser, then extend the shin to meet the next support.
// On the escape route Oda takes two risers at a time. Centre each
// contact on the upper tread of the pair. Keep steps continuous over landings.
export function flightClock(s){
 if(s<flights[0])return s/first
 if(s<landing)return 7+(s-flights[0])/(2*tread)
 if(s<flights[1])return 16+(s-landing)/middle
 if(s<top)return 25+(s-flights[1])/(2*tread)
 return 34+(s-top)/1.075
}
export function flightAnchor(i){
 if(i<7)return i*first
 if(i<16)return flights[0]+(2*(i-7)+.5)*tread
 if(i<25)return landing+(i-16)*middle
 if(i<34)return flights[1]+(2*(i-25)+.5)*tread
 return top+(i-34)*1.075
}
export function footPlant(s,side,platform=false,rush=false){
 const clock=rush?flightClock:gaitClock,place=rush?flightAnchor:anchor
 const phase=(platform?s/.53:clock(s))-.5-(side>0?1:0)
 const i=Math.floor((phase+.32)/2)*2
 const t=phase-i,k=i+.5+(side>0?1:0)
 const a=platform?k*.53:place(k),b=platform?a+1.06:place(k+2)
 const y0=platform?0:ground(a),y1=platform?0:ground(b)
 const q=sat((t-.32)/1.36),swing=sin(PI*q),lift=y1-y0
 const x=a+(b-a)*ease(q)
 const y=y0+lift*ease(q*(rush?1.53:1.42))+swing*swing*(platform?.118:rush?.244:.193)
 const toe=swing*(platform?.38:.64)*cos(PI*(q-.17))
 return {x,y:rush?max(y,ground(x)):y,toe,planted:!q}
}
export function gait(s,run,platform=false,rush=false){
 const phase=(platform?s/.53:rush?flightClock(s):gaitClock(s))*PI
 const level=platform?0:elevation(s),step=platform?0:ground(s)
 const feet=[]
 let height=.871+(.039-.025*cos(2*phase))*run+(step-level)*(1-run)
 if(!platform&&s>=top)height+=step*run
 for(const side of [-1,1]){
  const a=footPlant(s,side,platform,rush)
  const ahead=(a.x-s)*run+side*.042*(1-run)
  const toe=a.toe*run
  const ankle=.074+(step-level)*(1-run)+(a.y-level)*run+.09*max(0,sin(toe))
  height=min(height,ankle+Math.sqrt(max(0,.833**2-ahead*ahead)))
  feet.push({ahead,ankle,toe})
 }
 // Counter-rotate shoulders and hips. The left arm trails as the
 // left foot lands. Transfer weight to the loaded side mid-stance.
 return {height,feet,beat:-cos(phase)*run,sway:-sin(phase)*run,phase}
}
export function bendLeg(ahead,drop,toe,a=.436,b=.399){
 const r=max(Math.abs(a-b)+.00003,min(a+b-.00003,Math.hypot(ahead,drop)))
 const hip=-Math.atan2(ahead,drop)-Math.acos((a*a+r*r-b*b)/(2*a*r))
 const knee=Math.acos((r*r-a*a-b*b)/(2*a*b))
 return [hip,knee,toe-hip-knee]
}

// Continue in metres of arc length. The pavement and the centre of the
// perpendicular road meet tangentially at both ends of this quarter turn.
export const radius=10,corner=finish+radius,bendEnd=finish+radius*PI/2
export const barricade=bendEnd+8,escapeEnd=bendEnd+39,roppongiEnd=bendEnd+55
export const heading=s=>-min(PI/2,max(0,(s-finish)/radius))
export function avenuePoint(s,offset=0){
 if(s<=finish)return {x:2.01+offset,z:-s}
 const angle=-heading(s),r=radius-offset
 return {x:2.01+radius-r*cos(angle)+max(0,s-bendEnd),z:-finish-r*sin(angle)}
}
export function roadLimit(p){
 if(!p.extended)return finish
 return p.fourth?roppongiEnd:p.cleared?escapeEnd:barricade
}
