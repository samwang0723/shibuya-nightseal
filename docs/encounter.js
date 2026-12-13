// World distances in metres relative to the passenger. The time warp also
// drives breathing, the cloth and the camera so a held frame never drifts.
import {womanAt,spacing} from './crossing.js?v=11'
const {PI,sin,max,min}=Math
function ease(t){t=max(0,min(t,1));return t*t*(3-2*t)}
const mix=(x,y,t)=>x+(y-x)*t
export const guardTime=5.65,clearTime=38.68,reachZ=2.28
// Integrate a smooth speed ramp from real time down to 8% and back.
function ramp(t,start,length){
 const x=(t-start)/length
 return x<0?0:x>=1?t-start-length*.5:length*x*x*x*(1-.5*x)
}
export function motionTime(t){
 return t-.92*(ramp(t,1.91,.24)-ramp(t,3.79,.24))
}
export function encounter(s,age,time,spellClock,hits,origin){
 const entry=s==='ambush',ending=s==='relief'||s==='win'
 const a=entry?motionTime(age):guardTime,exit=ending?(s==='win'?clearTime:age):0
 const actorTime=time-(entry?age-a:guardTime-motionTime(guardTime))
 const turn=ease((a-.53)/.63),twist=ease((a-.91)/.72)
 const rise=ease((a-1.27)/.732)
 const rush=ease((a-1.59)/.565),retreat=ease((a-2.208)/.852)
 const flinch=rush*(1-ease((a-2.192)/.512))
 const stow=ease((a-2.18)/.49),ready=ease((a-2.59)/.74)
 const strike=s==='strike'||s==='bite',fatal=s==='bite'
 const pounce=strike?ease((age-.049)/(fatal?.78:.33))*(fatal?1:1-ease((age-.46)/.6)):0
 const lunge=flinch+pounce,contact=fatal?ease((age-.63)/.25):0
 const cut=entry?ease((a-2.176)/.334):strike?ease((age-(fatal?.71:.265))/.262):0
 const recoil=ease((spellClock-1.286)/.19)*(1-ease((spellClock-1.59)/.71))
 const last=hits===10&&(spellClock>1.28||ending)
 const fall=last?ease(((ending?1.08+exit:spellClock-1.28)-.126)/1.26):0
 const stop=1-fall
 const focus=ease(a/.485),stagger=sin(retreat*PI*3.23)*sin(retreat*PI)
 const walk=rise*(1-flinch)*stop
 const flicker=sin(exit*34.3)*.5+.5
 const restored=ease((exit-2.72)/.78)+.67*ease((exit-2.35)/.192)*(1-ease((exit-2.542)/.18))*flicker
 const speed=ease((exit-3.6)/2.93)*(1-ease((exit-16.75)/4.36))
 const kneel=ease(exit/2.42),approach=ease((exit-.27)/3.61)
 const tap=ease((exit-11.43)/1.82),look=tap*(1-ease((exit-16.77)/1.3))
 const close=look*(1-ease((exit-13.73)/1.61))
 const speaking=ending?[[.28,2.76],[3.88,6.55],[7.68,10.91]].reduce((v,[i,j])=>v+ease((exit-i)/.12)*ease((j-exit)/.12),0):0
 const reach=reachZ*rush+flinch*(womanAt-origin.s-reachZ-.582)+pounce*(fatal?2.112:1.798)-.492*recoil-.83*fall-1.34*kneel
 const pose={turn,cut,twist,rise:rise*(1-fall*.83),lunge,flinch,contact,recoil,fall,walk,actorTime,exit,look,speaking,
   dx:mix(-.227,0,twist)-.097*fall+.039*walk*sin(actorTime*1.74),
   z:reach,stow,ready,focus,restored,speed,
   x:mix(origin.x,0,focus)+.046*stagger-.051*approach+.651*look-.202*close,
   yaw:-.088*look+.462*close,
   s:mix(origin.s,womanAt-4.985,retreat)+3.62*approach+.707*look+.941*close,
   pitch:mix(-.251,-.097,rise)+.025*flinch-.066*stagger-.132*fall-.158*contact+.024*approach-.655*look-.19*close,
   y:.027*stagger-.058*flinch-.056*contact-.535*approach-.59*look+.138*close,
   roll:-.067*flinch+.039*stagger+.091*pounce-.132*contact,
   lift:3.12*(1-ready+ease(exit/1.08))+2.8*contact,
   beam:(1-.53*stow)*(1-restored),red:(1-restored)*(.93+.07*sin(actorTime*3.4)),
   eyes:(.1+.9*turn)*stop,lit:restored+.133*ready+.32*recoil+.124*lunge,
   track:53.1+12*(ramp(exit,3.6,2.93)-ramp(exit,16.75,4.36)),step:sin(actorTime*3.8)*walk}

 if(exit>=16.78)platformShot(pose,exit)
 return pose
}

// The train advances to a fixed stopping point. The camera stays inside
// until the edit between Oda's call for help and the two survivors resting.
function platformShot(p,t){
 const pan=ease((t-16.78)/2.46),step=ease((t-22.05)/2.31)
 const slow=ease((t-18.72)/2.32)
 p.platform=t>=17.18
 p.remaining=max(0,53.1+12*(16.75+4.36/2-3.6-2.93/2)-p.track)
 p.open=ease((t-21.31)/1.15)
 p.seated=t>=26.35
 p.fade=ease((t-25.76)/.53)*(1-ease((t-26.49)/.59))
 p.yaw=mix(p.yaw,PI*.5-.27*(1-slow),pan)
 p.pitch=mix(p.pitch,-.181+.093*step,pan)
 p.x=mix(p.x,-.163-.412*step,pan)
 p.s=mix(p.s,spacing*2,pan)
 p.y=mix(p.y,-.095+.057*step,pan)
 p.roll+=.014*sin(t*8.3)*p.speed
 if(!p.seated)return
 const walk=ease((t-26.41)/4.16),up=ease((t-30.64)/1.94)
 const push=ease((t-31.1)/1.44),settle=ease((t-35.37)/1.28)
 // Track the change in eyeline as he rises. The final dolly settles
 // back on all three characters before the chapter title.
 const angle=.12+.233*push-.33*settle
 p.yaw=PI*.5+angle
 p.pitch=-.198-.018*walk+.294*up-.286*settle
 p.x=-2.42-.59*walk-.981*push+1.88*settle
 p.s=spacing*2+.29-.635*walk-.585*push+.774*settle
 p.y=-.226-.144*walk+.306*up-.325*settle
}
