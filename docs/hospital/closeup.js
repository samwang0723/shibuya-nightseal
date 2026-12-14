// Camera-local duplicate of Oda's actual hand rig. Mark follows the skin and shrinks as it clears.
import {group,view,rod,box,light,PI,smooth,clamp} from '../engine.js?v=33'
import {costumeHand} from '../grasp.js?v=27'
const root=group(view),arm=group(root),other=group(root),band=group(arm),tool=group(other)
const leading=costumeHand(arm,1,true),palm=arm.children.at(-1)
const pulling=costumeHand(other,-1,true)
const {cos,sin}=Math
function sleeve(base,col){
 rod(base,[0,.012,0],[0,.45,0],.047,col,32,.09)
 for(let i=0;i<10;i++){
  const y=.006+.021*i
  rod(base,[0,y,0],[0,y+.025,0],.049+.002*i,col,28,.051+i*.002)
 }
 for(let y of [.009,.048])rod(base,[0,y,0],[0,y+.004,0],.052,0x38414c,32)
 box(base,0,.032,.053,.021,.018,.005,0xbba47b)
}
sleeve(band,0x192333);sleeve(other,0x151c29)
rod(arm,[0,-.004,0],[0,.3,0],.039,0xc08b70,34,.054)
const veins=[]
for(let i=0;i<8;i++){
 const angle=.76*sin(i*4.12),path=[]
 let x=sin(angle)*.032
 for(let j=0;j<15;j++){
  const y=.12-j*.014,xx=x+.005*sin(i*13.3+j*2.31)+.005*sin(j*.61+i)
  const z=(y>0?.04+y*.05:.026)*Math.sqrt(Math.max(.12,1-(xx/.046)**2))
  const p=[xx,y,z]
  if(j){
   const o=rod(arm,path.at(-1),p,.0034*(1-j*.046),i%3?0x17111f:0x391727,6,.0013)
   veins.push({o,at:(j+i*.32)/18})
  }
  path.push(p);x=xx*.9
 }
}
const vial=rod(tool,[0,-.088,0],[0,.078,0],.018,0xd2dbd6,24)
rod(tool,[0,-.04,0],[0,.007,0],.019,0x00948e,24)
rod(tool,[0,-.098,0],[0,-.087,0],.016,0xf47f34,24)
const pulse=light(tool,0,-.096,.015,.25,.25,0x73ffdf)
export function detail(show,cure,t,time){
 root.visible=show
 if(!show)return
 view.visible=true
 root.position.set(-.04,-.02+.003*sin(time*3),-.335)
 arm.rotation.set(-.13,.04,1.88,'ZXY')
 arm.position.set(.025,-.005,0)
 const drawn=smooth((t-1.67)/1.22),press=smooth((t-.32)/1.03)*(1-smooth((t-2.52)/1.36))
 const growth=cure?1-smooth((t-2.21)/2.88):.18+.81*smooth(t/1.94)
 band.position.y=cure?.126:.104-.165*drawn
 leading(.17+.16*sin(2*t)**2+.39*(cure?press:drawn))
 pulling(cure?.91:.27+.49*press)
 other.rotation.set(.1,.26,cure?-.54:-1.08,'ZXY')
 other.position.set(cure?.058+.245*(1-press):.052+.145*drawn+.39*(1-press),
  .04+.183*(1-press)+(cure?.062:0),.097)
 tool.visible=cure
 tool.position.set(-.04,-.075,-.028)
 tool.rotation.set(.37,0,-.19)
 pulse.opacity=1.14*smooth((t-1.33)/.51)*(1-smooth((t-2.42)/.48))
 for(const {o,at} of veins){
  o.visible=growth>at
  o.scale.y=clamp((growth-at)*16)
 }
 const v=palm.vertices
 for(let j=0;j<v.length;j+=6){
  const x=v[j],y=v[j+1],stripe=Math.abs(sin(168*x+11*sin(y*38)+.34*sin(y*126)))
  v[j+5]*=1-(.21+.69*(1-smooth(stripe*3.8)))*smooth((growth+y*5.7-.25)*5)
 }
}
