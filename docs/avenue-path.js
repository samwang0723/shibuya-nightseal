// Path coordinates in metres. s goes toward the trees, x crosses the footway.
const {min,max,PI,sin,cos,abs}=Math
const sat=x=>min(1,max(0,x))
const ease=x=>sat(x)**2*(3-2*sat(x))
export const flights=[5.65,18.85],tread=.326,riser=.166,stairs=18,height=stairs*riser
export const top=flights[1]+stairs*tread,ambush=32.75,finish=54.8
export const shots=[1.41,2.53,3.37],release=13.43
export const elevation=s=>flights.reduce((y,d)=>y+height*sat((s-d)/(tread*stairs)),-height*2)
export const stage=s=>s<flights[0]?'z02':s<12?'upstairs':s<18?'ticket':s<top?'hills':'trees'
export function walk(p,forward,right,yaw,dt){
 const v=dt*3.19/max(1,Math.hypot(forward,right)),last=p.s
 p.s=max(-.44,min(finish,last+(forward*cos(yaw)+right*sin(yaw))*v))
 if(!p.safe)p.s=min(p.s,ambush)
 const width=p.s>top+1.9?1.35:abs(p.s-14.69)<1.11?.26:p.s>4.6?.842:1.05
 p.x=max(-width,min(width,p.x+(right*cos(yaw)-forward*sin(yaw))*v))
 p.distance+=abs(p.s-last)
 return p.s>=ambush&&!p.safe
}
export function streetAction(t){
 const raise=ease((t-.24)/.72)*(1-ease((t-3.64)/.75))
 const fall=ease((t-4.68)/1.61)*(1-ease((t-10.4)/2.18))
 const slump=ease((t-5.53)/1.49)*(1-ease((t-10.24)/.83))
 const kick=max(...shots.map(q=>t<q?0:Math.exp(-13*(t-q))))
 const tired=ease((t-3.53)/1.2)*(1-ease((t-11.9)/1.53))
 const turn=ease((t-3.6)/2.79)
 const flash=max(...shots.map(q=>t<q?0:1-ease((t-q)/.122)))
 return {raise,fall,slump,kick,tired,turn,flash}
}
// Blend a following stride, a short rush, the clash and a recovery to walking.
// Feet sample the slope independently. The front boot rises before the hip.
export function partnerFrame(p,time){
 const t=p.fight,active=t>=0
 const a=streetAction(t)
 const {fall,turn,tired,raise,slump,kick}=a
 const breath=sin(time*2.91+.92*max(0,t)*tired)*(1+.7*tired)
 const run=p.pace*(active?1-ease(t/.48):1)
 const phase=p.distance*4.16,beat=sin(phase)*run
 const along=p.s+3.08+(active?.43*ease(t/.44):p.safe?.43:0)
 const x=1.97+.57*sin(p.s*.35+.2)*(1-ease((p.s-8)/5))+.57*ease((p.s-16)/5)-.61*ease((p.s-27)/3)
 const lane=x-1.11*turn+.32*fall-(p.safe&&!active?1.11*(1-ease((p.s-ambush)/6)):0)
 const y=elevation(along),incline=elevation(along+.44)-elevation(along-.44)
 const angle=PI*.5+(active?(1.01*ease(t/.87)+2.32*turn)*(1-ease((t-12.04)/1.37)):p.safe?0:.09*cos(p.s*.35))
 const lean=.083+.217*run+.073*raise+.022*breath+.36*tired-.29*fall+.207*slump+.32*sin(PI*fall)
 return {...a,active,t,run,beat,phase,breath,lean,along,lane,y,incline,angle}
}
