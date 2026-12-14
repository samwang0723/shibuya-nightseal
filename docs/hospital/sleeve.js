import {grid,CLOTH} from '../finish.js?v=27'
import {atlas} from '../oda.js?v=36'
import {ink} from './maps.js?v=36'
import {extendHand} from './wrist.js?v=34'
// Camera-local duplicate of Oda's actual hand rig. Mark follows the skin and shrinks as it clears.
import {group,view,rod,box,light,PI,smooth} from '../engine.js?v=33'
import {costumeHand} from '../grasp.js?v=27'
const root=group(view),arm=group(root),other=group(root),band=group(arm),tool=group(other)
const leading=costumeHand(arm,1,true),palm=arm.children.at(-1)
const pulling=costumeHand(other,-1,true)
const {sin}=Math
function sleeve(base){
 grid(base,48,36,(u,t)=>{
  const a=u*PI*2,y=.005+t*.285
  const fold=smooth((y-.045)/.028)
  const r=.044+.023*t+fold*(.0035*sin(146*y+2.4*sin(3*a+t))+.0019*sin(104*y-3*a))
  return [Math.cos(a)*r,y,sin(a)*r*.9,.86+.14*sin(a-.3),.508+.182*u,.016+.51*t]
 },0xffffff,CLOTH,atlas)
 for(const y of [.006,.051]){
  const edge=rod(base,[0,y,0],[0,y+.0024,0],y>.03?.049:.0448,0x253345,48)
  edge.scale.z=.91
 }
 const lip=rod(base,[0,.006,0],[0,.042,0],.0439,0x0e1422,48,.045)
 lip.scale.z=.91
 for(let i=0;i<2;i++)rod(base,[0,.029,.038+.002*i],[0,.029,.041+.002*i],i?.0062:.008,i?0x30303a:0x9a855a,24)
}
sleeve(band);sleeve(other)
leading(0)
const stain=extendHand(arm,palm,ink)
other.children.find(o=>o.vertices).gain=.85
const vial=rod(tool,[0,-.088,0],[0,.078,0],.018,0xd2dbd6,24)
rod(tool,[0,-.04,0],[0,.007,0],.019,0x00948e,24)
rod(tool,[0,-.098,0],[0,-.087,0],.016,0xf47f34,24)
const pulse=light(tool,0,-.096,.015,.25,.25,0x73ffdf)
export function detail(show,cure,t,time){
 root.visible=show
 if(!show)return
 view.visible=true
 root.position.set(-.04,-.02+.003*sin(time*3),-.30)
 arm.rotation.set(-.13,.04,1.88,'ZXY')
 arm.position.set(.025,-.005,0)
 const drawn=smooth((t-1.89)/1.11),press=smooth((t-(cure?.32:1.44))/(cure?1.03:.61))*(1-smooth((t-2.52)/1.36))
 const growth=cure?1-smooth((t-2.21)/2.88):.18+.81*smooth(t/1.49)
 band.position.y=cure?.126:.104-.16*drawn
 leading(.08+.09*sin(2*t)**2+.22*(cure?press:drawn))
 pulling(cure?.91:.27+.49*press)
 other.rotation.set(.1,.26,cure?-.54:-1.08,'ZXY')
 other.position.set(cure?.058+.245*(1-press):-.006+.159*drawn+.475*(1-press),
  .04+.183*(1-press)+(cure?.062:.003),cure?.097:.059)
 tool.visible=cure
 tool.position.set(-.021,-.075,-.043)
 tool.rotation.set(.37,0,-.19)
 pulse.opacity=.35*smooth((t-1.33)/.51)*(1-smooth((t-2.42)/.48))
 stain(growth)
}
