// Same ink, thumb and cuff atlas as the talisman grip, with a separately
// bound thumb. Hardware and screen artwork are all resolution-independent.
import {group,view,mesh,xy,glow,dims,smooth,PI,clamp} from './engine.js?v=12'
import {readRig} from './fingers.js?v=12'
import {switchOn} from './incident.js?v=12'
const pivot=group(view),body=group(pivot,-.164,.247,.009)
body.scale.set(.81,.81,1)
const response=await fetch('./phone-grip.bin?v=12')
if(!response.ok)throw Error('Missing grip binding')
const grip=readRig(pivot,2,new Int16Array(await response.arrayBuffer()))
const ico=group(body),led=group(body,0,-.047,0)
function panel(parent,x,y,z,w,h,r,tint,shine=0){
 const v=[0,0,0,0,0,1],idx=[]
 for(let corner=0;corner<4;corner++)for(let i=0;i<=10;i++){
  const a=(corner+i/10)*PI/2
  const px=(corner===0||corner===3?1:-1)*(w*.5-r)+r*Math.cos(a)
  const py=(corner<2?1:-1)*(h*.5-r)+r*Math.sin(a)
  const k=v.length/6
  v.push(px,py,0,0,0,1+shine*(.28+py/h-px/w*.37))
  idx.push(0,k,k===44?1:k+1)
 }
 const o=mesh(parent,v,idx,0,tint);o.position.set(x,y,z)
 return o
}
for(let i=0;i<9;i++)panel(body,0,0,-.019+i*.0022,.214,.435,.029,i===2?0xb68873:0x393a41,.85)
panel(body,0,0,.0001,.214,.435,.029,0x969ca0,.45)
panel(body,0,0,.001,.21,.431,.028,0x090b0c,.71)
panel(body,0,0,.0018,.197,.416,.022,0x081528,1.6)
panel(body,0,.189,.002,.064,.017,.0085,0x030507)
panel(body,.021,.189,.0024,.009,.009,.0045,0x26475a)
panel(body,0,-.199,.0025,.074,.003,.0014,0x91aec2)
panel(body,.078,.186,.0025,.024,.011,.002,0x96a7a9)
panel(body,.078,.186,.0029,.021,.008,.001,0x181826)
panel(body,.072,.186,.0033,.007,.006,.0008,0xff4933)
for(let i=0;i<4;i++)panel(body,-.086+i*.006,.183+i*.001,.0024,.004,.003+i*.002,.0005,0x9fadb5)
for(const [x,w,h] of [[-.109,.005,.039],[.109,.005,.062]])panel(body,x,.084,-.009,w,h,.002,0xa78f83)
const halo=xy(body,0,-.074,.0023,.19,.193,glow,0x35c8ff,0,undefined,4)
const button=panel(ico,0,0,.003,.065,.065,.0325,0x375369)
ico.position.y=-.074
const lamp=[]
for(const [y,w,h,r] of [[.019,.033,.007,.002],[.011,.028,.005,.002],[.006,.023,.006,.003],[-.009,.015,.03,.005]])
 lamp.push(panel(ico,0,y,.0033,w,h,r,0xc9e3f7))
panel(ico,0,-.005,.0038,.005,.009,.002,0x427498)
for(let j=-1;j<2;j++){
 const o=panel(led,.014*j,.011-.002*Math.abs(j),.004,.0026,.01,.0013,0xa4fcff)
 o.rotation.z=-j*.53
}
const screen=panel(body,0,0,.0045,.198,.419,.024,0x040507)
export function phone(ride){
 pivot.visible=!!ride&&ride.raise>0
 if(!pivot.visible)return
 const {t,beam,raise,aimX}=ride
 const turn=smooth((t-switchOn)/.86)
 pivot.scale.setScalar(.787)
 pivot.position.set(Math.min(.425,dims.aspect*.282)+.139*(1-raise)-.071*(1-turn)+aimX*.13,
  -.362-.8*(1-raise)+.067*(1-turn)+.006*Math.sin(t*2.21),-1+.075*(1-turn))
 pivot.rotation.set(.17-.4*(1-raise)-.09*turn,-.19+.1*raise,.51*(1-raise)+.087-.04*turn+.023*Math.cos(t*1.67),'ZXY')
 const stride=ride.stride||0
 pivot.position.x+=.012*stride
 pivot.position.y+=.013*Math.abs(stride)
 pivot.rotation.z+=stride*.026
 pivot.updateMatrixWorld(true)
 grip.sleeve()
 grip.shape.color=beam>.45?0xebae9b:0xed6041
 grip.shape.gain=.54+beam*.214
 screen.visible=raise<.86;halo.opacity=.48*beam
 button.color=beam>.5?0xa6f1ff:0x2c4567
 for(const m of lamp)m.color=beam>.5?0x092739:0xe1f1ff
 led.visible=beam>.1
}
