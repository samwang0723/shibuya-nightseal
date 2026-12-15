// A single envelope drives the lens distortion, travelling rings, sound
// and recoil. Coordinates are measured in units of viewport height.
export const waveImpact=1.32
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function pressure(t,u,v,tx,ty){
 const age=t-waveImpact
 if(t<=.09||age>=.77)return null
 const charge=ease((t-.09)/.42)
 const flight=ease((t-.55)/(waveImpact-.55))
 const ring=1-Math.exp(-Math.max(0,age)*4.35)
 const trail=1-ease((age+.05)/.36)
 const power=charge*(1-ease(age/.77))
 const x=u+(tx-u)*flight,y=v+(ty-v)*flight-.063*Math.sin(Math.PI*flight)
 return {u,v,x,y,radius:.018+.07*charge+.129*flight+.48*ring,
  age,charge,flight,trail,power,ring}
}
