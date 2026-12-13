// The car, audio and lamps all sample the same time in simulation seconds.
// Integrate the brake curve exactly so slow frames cannot move a stopped car.
export const brake=3.1, halt=5.65, trip=6.24, reserve=7.18, reach=8.68, switchOn=9.92, control=11.4
const clip=t=>Math.max(0,Math.min(1,t))
const ease=t=>clip(t)**2*(3-2*clip(t))
export function incident(t){
 const dt=halt-brake,b=clip((t-brake)/dt)
 const speed=1-ease(b)
 const distance=12*(Math.min(t,brake)+dt*(b-b*b*b+.5*b**4))
 const after=Math.max(0,t-halt)
 const sway=Math.exp(-1.62*after)*Math.sin(after*7.9)
 const inertia=ease((t-brake)/.6)*(1-ease((t-halt+.14)/.48))
 const jolt=inertia*.41+ease((t-halt+.41)/.34)*(1-ease(after/.48))*.48-sway*.29
 const light=1-ease((t-trip)/.09)
 const red=ease((t-reserve)/.28)*(.95+.05*Math.sin((t-reserve)*3.3))
 const raise=ease((t-reach)/1.1)
 const beam=ease((t-switchOn)/.082)
 const lift=ease((t-switchOn)/1.31)
 const scan=Math.sin(lift*Math.PI)
 const ride=speed*(.014*Math.sin(distance*.77)+.005*Math.sin(distance*3.7))
 return {t,speed,distance,jolt,light,red,raise,beam,
   swing:-.41*inertia+.29*sway+speed*.054*Math.sin(t*4.2),
   pitch:-.105-.109*jolt+ride*.23-.18*raise+.185*lift+.004*Math.sin(t*2.6),
   yaw:-.026-.28*(1-ease((t-.8)/2.2))+.027*Math.sin(2.1*t)*speed-.099*raise+.106*lift,
   roll:ride-.031*jolt-.028*scan,
   x:ride+.032*Math.sin(t*2.8)*speed, y:.003*Math.sin(distance*2.3)*speed-.06*jolt,
   z:-.22*jolt, aimX:.13*(1-lift)-.16*scan+.008*Math.sin(2.2*t),
   aimY:-.31*(1-lift)+.011*Math.cos(1.81*t),
   travelLight:speed*(.5+.5*Math.cos(distance*.7854))**4}
}
