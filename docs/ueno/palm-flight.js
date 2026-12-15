// Time is the same spell clock used by the hit sound and the enemy's
// recoil. Coordinates are camera-relative, in units of viewport height.
export const palmImpact=.685
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function palmFlight(t,x,y,distance){
 const age=t-palmImpact
 if(age<=-.48||age>=.426)return null
 const form=ease((age+.48)/.23),push=ease((age+.253)/.253)
 const bloom=ease(age/.063),fall=ease((age-.066)/.36)
 // The height of a palm is asymmetrical about the point of contact.
 // Shorten the reach on a high target to leave room above the fingertips.
 const lift=ease((age+.48)/.32)
 const reach=1.92+push*(Math.max(2.53,distance)-1.92)
 const size=(.28+.69*form-.26*push+.087*bloom+.053*fall)
 const extent=Math.max(.59,Math.min(size,(.49-y)/.535))
 const scale=size+(extent-size)*push
 return {
  x:x*push-.082*(1-push),y:(-.31+.30*lift)*(1-push)+y*push,
  depth:reach,size:scale,alpha:form*(1-fall),
  yaw:Math.PI+.83*(1-push)-.23-.21*fall,
  pitch:-.33*(1-form)+.052+.065*bloom,roll:.17-.13*push+.084*fall,
  push,form,fall,age
 }
}
