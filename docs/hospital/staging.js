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
// Each mark pairs a ward actor with one civilian, including their
// shared ground position, light pool height and mouth in bind space.
export const streetPeople=[
 {name:'commuter',slot:0,changeAt:3.02,x:-.62,z:.18,yaw:.085,height:1.80,size:1,line:'hSaved',mouthY:1.588,mouthZ:.072},
 {name:'student',slot:1,changeAt:3.89,x:.65,z:-.02,yaw:-.09,height:1.60,size:.975,line:'hHome',mouthY:1.407,mouthZ:.076},
 {name:'staff',slot:3,changeAt:1.65,x:.055,z:-1.35,yaw:.02,height:1.65,size:1,line:'hTogether',mouthY:1.458,mouthZ:.088}
]
export function recovery(t,index){
 const dt=t-streetPeople[index].changeAt
 const calm=ease((dt+1.18)/1.09)
 const pulse=Math.exp(-((dt/.206)**2))
 return {human:dt>=0,rise:ease(dt/1.63),calm,pulse,dt}
}
