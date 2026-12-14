import {isBattle} from './chapter.js?v=36'
import {flightSeconds,leadTime} from './path.js?v=36'
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// Exploration uses the phone. All encounters, including Oda's assists
// and the second wave's entrance, keep the selected pair of hands ready.
export function equipment(key,t,i,spell,clock,elapsed=t,lost=false){
 const ready=!lost&&(isBattle(key)||key==='cover'||key==='rush')
 const classic=ready&&spell<3,learned=ready&&!classic
 let phone=0
 if(key==='torch')phone=1
 if(key==='lead')phone=ease((leadTime-t)/.27)
 if(key==='descend'){
  // Elapsed keeps advancing when the player releases the stick. Travel t
  // is spatial, so stopping on a landing can't strand a half-raised phone.
  const raise=i===7?1:ease(elapsed/.32)
  const stow=i<6?ease((flightSeconds(i)-t)/.32):1
  phone=raise*stow
 }
 return {classic,learned,phone,lower:classic?(clock>0?0:.55):3}
}

// The two rigs never share a silhouette or draw translucently. Infection
// recedes before the glint, then the civilian straightens and looks up.
const changeAt=[3.02,3.89,2.24,1.48]
export function recovery(t,index){
 const dt=t-changeAt[index]
 const calm=ease((dt+1.18)/1.09)
 const pulse=Math.exp(-((dt/.206)**2))
 return {human:dt>=0,rise:ease(dt/1.63),calm,pulse,dt}
}
