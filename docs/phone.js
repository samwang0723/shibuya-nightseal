// Same ink, thumb and cuff atlas as the talisman grip, with a separately
// bound thumb. Hardware and screen artwork are all resolution-independent.
import {tex,art,group,view,mesh,xy,glow,dims,smooth,PI,clamp} from './engine.js?v=18'
import {readRig} from './fingers.js?v=18'
import {switchOn} from './incident.js?v=18'
const pivot=group(view),body=group(pivot,-.164,.247,.009)
body.scale.set(.81,.81,1)
const response=await fetch('./phone-grip.bin?v=18')
if(!response.ok)throw Error('Missing grip binding')
const grip=readRig(pivot,2,new Int16Array(await response.arrayBuffer()))
// Only the thumb's island moves. Keep the curled fingers behind the
// glass and sample inside the nail boundary of the shared grip painting.
const thumb=[]
const skin=grip.shape.vertices
for(let i=0;i<skin.length;i+=6){
 const u=skin[i+3]*4096-1880,h=skin[i+4]*2732-12
 if(u<223||u>480||h<680||h>1000)continue
 // The contour also contains the back of a curled finger behind
 // the device. Move the entire thickness of the rim together where
 // the surface passes through the glass, or the bridging triangles
 // form a sharp point over the nail.
 const pad=smooth((441-u)/56)
 const w=smooth((465-u)/143)*smooth((994-h)/146)*Math.max(pad,smooth((skin[i+2]+.046)/.062))
 const arc=778+.95*Math.max(u-289,0)+.31*Math.max(278-u,0)
 const rim=.00056*(1128-arc)*.966
 skin[i+1]-=Math.max(0,skin[i+1]-rim)*pad
 const top=smooth((832-h)/48)*w
 skin[i+4]+=top*(17+Math.abs(u-282)*.19)/2732
 skin[i+3]+=smooth((268-u)/25)*11/4096
 thumb.push([i,skin[i],skin[i+1],skin[i+2],w])
}
const ico=group(body),led=group(ico,0,.029,0)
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
// The lock UI is authored at 2160 x 4096, rotated in the streaming
// atlas. Apply the inverse rotation inside the rounded glass boundary.
const display=panel(body,0,0,.0018,.199,.419,.024,0xffffff)
display.tex=tex(art.lock)
for(let i=0;i<display.vertices.length;i+=6){
 const v=display.vertices
 v[i+3]=.5+v[i+1]/.419;v[i+4]=.5+v[i]/.199
}
for(const [x,w,h] of [[-.109,.005,.039],[.109,.005,.062]])panel(body,x,.084,-.009,w,h,.002,0xa78f83)
const halo=xy(body,-.067,-.169,.0023,.106,.106,glow,0x35c8ff,0,undefined,4)
const button=panel(ico,0,0,.005,.065,.065,.0325,0x375369)
ico.position.set(-.067,-.169,0)
const lamp=[]
for(const [y,w,h,r] of [[.019,.033,.007,.002],[.011,.028,.005,.002],[.006,.023,.006,.003],[-.009,.015,.03,.005]])
 lamp.push(panel(ico,0,y,.008,w,h,r,0xc9e3f7))
panel(ico,0,-.005,.01,.005,.009,.002,0x427498)
for(let j=-1;j<2;j++){
 const o=panel(led,.014*j,.011-.002*Math.abs(j),.008,.0026,.01,.0013,0xa4fcff)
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
 screen.visible=raise<.84
 display.gain=.72+.24*raise-.15*turn
 const hold=smooth((t-switchOn+.36)/.31)*(1-smooth((t-switchOn-.065)/.44))
 const press=1-.12*Math.sin(PI*smooth((t-switchOn+.14)/.26))
 for(const [i,x,y,z,w] of thumb){
  skin[i]=x+w*(.004-.061*hold)
  skin[i+1]=y-w*(.013+.031*hold)
  skin[i+2]=z-w*.003*hold
 }
 ico.scale.setScalar(.52*press)
 halo.opacity=.47*beam
 button.color=beam>.5?0xe8f5ff:0x324558
 for(const m of lamp)m.color=beam>.5?0x092739:0xe1f1ff
 led.visible=beam>.1
}
