// Local, in metres relative to the passenger. All motion and lighting use
// the same simulation clock, including on a resume or a dropped frame.
import {womanAt} from './crossing.js?v=9'
const {PI,sin,max,min}=Math
function ease(t){t=max(0,min(t,1));return t*t*(3-2*t)}
const mix=(x,y,t)=>x+(y-x)*t
export const guardTime=3.92,clearTime=8.26,reachZ=2.28
export function encounter(s,age,time,spellClock,hits,origin){
 const entry=s==='ambush',ending=s==='relief'||s==='win'
 const a=entry?age:guardTime,exit=ending?(s==='win'?clearTime:age):0
 const turn=ease((a-.53)/.63),twist=ease((a-.91)/.72)
 const rise=ease((a-1.27)/.79)
 const rush=ease((a-1.69)/.54),retreat=ease((a-1.946)/.98)
 const flinch=rush*(1-ease((a-2.23)/.57))
 const stow=ease((a-2.18)/.49),ready=ease((a-2.59)/.74)
 const strike=s==='strike'||s==='bite',fatal=s==='bite'
 const pounce=strike?ease((age-.049)/(fatal?.78:.33))*(fatal?1:1-ease((age-.46)/.6)):0
 const lunge=flinch+pounce,contact=fatal?ease((age-.63)/.25):0
 const recoil=ease((spellClock-1.286)/.19)*(1-ease((spellClock-1.59)/.71))
 const last=hits===10&&(spellClock>1.28||ending)
 const fall=last?ease(((ending?1.08+exit:spellClock-1.28)-.126)/1.26):0
 const stop=1-fall
 const focus=ease(a/.485),stagger=sin(retreat*PI*3.23)*sin(retreat*PI)
 const walk=rise*(1-flinch)*stop
 const flicker=sin(exit*34.3)*.5+.5
 const restored=ease((exit-2.72)/.78)+.67*ease((exit-2.35)/.192)*(1-ease((exit-2.542)/.18))*flicker
 const speed=ease((exit-3.6)/2.93)
 const reach=reachZ*rush+flinch*.234+pounce*(fatal?2.112:1.798)-.492*recoil-.83*fall
 return {turn,twist,rise:rise*(1-fall*.83),lunge,flinch,contact,recoil,fall,walk,
   dx:mix(-.227,0,twist)-.097*fall+.039*walk*sin(time*1.74),
   z:reach,stow,ready,focus,restored,speed,
   x:mix(origin.x,0,focus)+.046*stagger,
   s:mix(origin.s,womanAt-4.985,retreat),
   pitch:mix(-.251,-.097,rise)+.036*flinch-.066*stagger-.132*fall-.158*contact,
   y:.027*stagger-.064*flinch-.056*contact,
   roll:-.089*flinch+.039*stagger+.091*pounce-.132*contact,
   lift:3.12*(1-ready+ease(exit/1.08))+2.8*contact,
   beam:(1-.53*stow)*(1-restored),red:(1-restored)*(.93+.07*sin(time*3.4)),
   eyes:(.1+.9*turn)*stop,lit:restored+.133*ready+.32*recoil+.334*lunge,
   track:53.1+12*max(0,exit-5.065)*speed,step:sin(time*3.8)*walk}
}
