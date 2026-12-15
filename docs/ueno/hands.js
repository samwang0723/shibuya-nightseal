import {pressure,waveImpact} from './shockwave.js?v=41'
import {palmFlight,palmImpact} from './palm-flight.js?v=41'
import {view,cam,indexedVariant,group,project,mesh,tex,art,Vector3,smooth,ctx,dims,PI,clamp,lerp} from '../engine.js?v=27'
import {WARM_HANDS} from '../gpu.js?v=27'
import {polish,CLOTH} from '../finish.js?v=27'
const {sin,cos,exp}=Math
async function readPair(name){
 const r=await fetch('./'+name+'.bin?v=27')
 if(!r.ok)throw Error('Missing hand model '+name)
 const bytes=await r.arrayBuffer(),d=new DataView(bytes),mat=tex(art[name]),root=group(view)
 if(d.getUint32(0)!==0x54485231)throw Error('Invalid hand mesh')
 let pos=4
 const hands=[-1,1].map(sign=>{
  const [n,k,tip]=new Uint32Array(bytes,pos,3),v=new Float32Array(6*n)
  pos+=12
  for(let i=0;i<n;i++,pos+=18){
   const j=i*6
   for(let c=0;c<3;c++)v[j+c]=d.getFloat32(pos+c*4,true)
   v[j+3]=d.getUint16(pos+12,true)/65535
   v[j+4]=d.getUint16(pos+14,true)/65535
   v[j+5]=d.getUint16(pos+16,true)/32767
  }
  const indices=new Uint16Array(bytes,pos,k)
  pos=(pos+2*k+3)&~3
  const o=polish(mesh(root,v,indices,mat,0xffffff,CLOTH|32768|524288|WARM_HANDS))
  o.handSide=sign
  o.resident=true
  return {o,sign,tip:new Vector3().fromArray(v,6*tip)}
 })
 return {hands,root}
}
const [word,palm]=await Promise.all(['kotodama','prajna'].map(readPair))
export const impact=strong=>strong?palmImpact:waveImpact

// Reuse the right-hand vertices, UVs and normals. A second set of indices
// ends at the wrist so no sleeve or duplicate texture enters the projection.
const apparition=group(view)
function lightHand(source){
 const {vertices,indices,normals}=source,faces=[]
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  if(Math.min(vertices[a*6+1],vertices[b*6+1],vertices[c*6+1])>-.06)faces.push(a,b,c)
 }
 const o=indexedVariant(source,faces)
 apparition.add(o)
 o.position.set(-.465,-.301,.258)
 o.resident=true;o.normals=normals
 o.flags=1073741824|8|16
 o.color=0xffb631
 return o
}
const gold=lightHand(palm.hands[1].o)
const sight=new Vector3()
apparition.visible=false
export function summon(strong,t,target){
 // Use this frame's camera, including stair yaw, lens and impact shake.
 // The view pass has focal length h. Convert the actual contact point
 // once so its projection and the world-space impact always coincide.
 cam.worldToLocal(sight.copy(target))
 if(sight.z>=-.05)return
 const d=-sight.z*dims.h/dims.f
 if(!strong){
  const {o,tip}=word.hands[0],[a,b]=screen(o,tip)
  return pressure(t,a/dims.h,b/dims.h,dims.w/(2*dims.h)+sight.x/d,.5-sight.y/d)
 }
 const path=palmFlight(t,sight.x/d,sight.y/d,d)
 if(!path)return
 const {x,y,depth,size,alpha,yaw,pitch,roll}=path
 apparition.visible=true
 apparition.position.set(x*depth,y*depth,-depth)
 apparition.scale.setScalar(size*depth)
 apparition.rotation.set(pitch,yaw,roll,'ZXY')
 gold.opacity=alpha
 // The red channel is the material clock. On the software path this
 // instance uses the source atlas with the same warm tint and geometry.
 gold.gain=1.28+t
}
export function gesture(show,strong,t,clock,hurt=0){
 apparition.visible=false
 view.visible=show;word.root.visible=show&&!strong;palm.root.visible=show&&strong
 if(!show)return
 const lift=smooth(t/.35)*(1-smooth((t-1.56)/.49))
 const press=smooth((t-.39)/.29)*(1-smooth((t-1)/.66))
 // Both hands wait outside the answer card. Animate the very same
 // meshes into the seal, retaining the original contact poses and timing.
 const rise=1-lift,spread=Math.min(.366*dims.aspect,.822)
 for(const {o,sign} of (strong?palm:word).hands){
  if(strong){
   o.rotation.set(.075-.116*press,-sign*(.14-.12*press),sign*.018)
   o.scale.setScalar(.458)
   o.position.set(sign*(.146-.108*press+.13*rise),-.236-.064*press,-1-.223*press)
  }else{
   const draw=sign<0?smooth((t-.25)/.46):0
   o.rotation.set(.125,-sign*.035,sign*.024+.045*sin(clock*2))
   o.scale.setScalar(.519)
   o.position.set(sign*(.129+.055*rise)-.074+.061*draw-.106*(sign<0?1:0)*smooth((t-.76)/.44),-.305+.011*draw-.078*smooth((t-.79)/.45)+.007*sin(clock*3+sign),-1-.021*draw)
  }
  if(rise>0){
   const breathe=.007*Math.sin(clock*1.98+sign)
   o.position.x=lerp(o.position.x,sign*(spread-(strong?.186:.164))-(strong?0:.049),rise)
   o.position.y=lerp(o.position.y,(strong?-.345:-.337)+breathe-.066*hurt,rise)
   o.position.z=lerp(o.position.z,-1.045,rise)
   o.rotation.z+=sign*(.087+.011*Math.sin(clock*1.52))*rise
   o.scale.multiplyScalar(1-.163*rise)
  }
 }
}
function screen(o,p){
 const a=o.localToWorld(p.clone())
 return [dims.w/2-dims.h*a.x/a.z,dims.h/2+dims.h*a.y/a.z]
}
// All sizes below are fractions of the view height. Particles are seeded
// analytically so slowing the frame rate does not change their paths.
const rand=i=>{const v=sin(i*78.233+11)*43758.5453;return v-Math.floor(v)}
const jade=['#e4ffba','#40ffa7','#03c776','#00946d00']
const amber=['#fff4be','#ffc545','#fa6a04','#cb4a0000']
function glow(x,y,r,colors,k,ratio=1){
 if(k<.002||r<=0)return
 ctx.save()
 ctx.globalAlpha*=k
 ctx.translate(x,y);ctx.scale(r,r*ratio)
 const g=ctx.createRadialGradient(0,0,0,0,0,1)
 for(const [i,s] of [0,.115,.32,1].entries())g.addColorStop(s,colors[i])
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2)
 ctx.restore()
}
function strand(points,width,light,alpha){
 if(alpha<=0)return
 ctx.save()
 ctx.globalAlpha*=alpha;ctx.fillStyle=light
 ctx.beginPath()
 for(const side of [-1,1])for(let i=0;i<points.length;i++){
  const j=side<0?i:points.length-1-i,[x,y]=points[j]
  const [a,b]=points[j+1]||points[j],[c,d]=points[j-1]||points[j]
  const s=side*width*sin(j*PI/(points.length-1))/(Math.hypot(a-c,b-d)||1)
  ctx.lineTo(x+s*(b-d),y-s*(a-c))
 }
 ctx.fill();ctx.restore()
}
// The main pressure front also refracts the 3D scene. Draw its uneven
// leading edge and delayed echoes in the same coordinates on both paths.
function shockwave(t,wave){
 if(!wave)return
 const {x,y,u,v,radius,age,charge,flight,trail,power,ring}=wave
 glow(u,v,.17,jade,.49*power*trail)
 glow(x,y,.34*charge,jade,power*(.24+.18*(1-flight)))
 const hit=age<0?0:exp(-age*9)
 glow(x,y,.69,jade,hit*.79,.038)
 glow(x,y,.37,jade,hit*.64)
 for(let j=0;j<3;j++){
  const echo=j/3,lag=trail*echo*.86
  const cx=lerp(x,u,lag),cy=lerp(y,v,lag)
  const r=radius*(1-.32*j+.08*ring*j)
  const k=power*(j===0?1:(.73-.10*j)*smooth((t-.36-.112*j)/.32))
  if(k<.002)continue
  ctx.save()
  ctx.translate(cx,cy)
  ctx.rotate(-.34*(1-flight))
  ctx.scale(1-(.24+.15*echo)*(1-flight),1)
  const band=ctx.createRadialGradient(0,0,0,0,0,r*1.22)
  band.addColorStop(0,'#003f2400');band.addColorStop(.51,'#028d4d09')
  band.addColorStop(.75,'#05ed6761');band.addColorStop(.812,'#61ffaf8c')
  band.addColorStop(.848,'#00d06738');band.addColorStop(1,'#00db5000')
  ctx.globalAlpha=k*.65;ctx.fillStyle=band
  ctx.fillRect(-1.22*r,-1.22*r,2.44*r,2.44*r)
  ctx.globalAlpha=k
  const at=a=>r*(1+.016*sin(7*a+t*7+j)+.007*cos(17*a-8*t)+.006*sin(25*a+t*14))
  for(let i=0;i<7;i++){
   const angle=i*PI*2/7+1.05*t+j*1.33
   const pts=[]
   for(let h=0;h<=32;h++){
    const a=angle+(h/32-.5)*1.31,d=at(a)
    pts.push([cos(a)*d,sin(a)*d])
   }
   strand(pts,.013,'#12ff73',.36)
   strand(pts,.0041,'#5bff93',.67)
   strand(pts,.0017,'#d9fff0',.95)
  }
  // Rippling filaments and short radial streaks break the surface tension.
  for(let i=0;i<15;i++){
   const pts=[],a0=i*2.4+(i%2?.91:-.56)*t+j
   for(let h=0;h<=22;h++){
    const a=a0+h*.021,d=at(a)*(1-.085*rand(i)+.067*sin(h*.15+i+t*6))
    pts.push([cos(a)*d,sin(a)*d])
   }
   strand(pts,i%2?.0012:.0023,i%3?'#2fff83':'#dbff98',.62)
  }
  if(!j)for(let i=0;i<145;i++){
   const a=i*2.399+t*.45,d=at(a)
   const f=(rand(i+33)+t*.87)%1
   const r0=d*(.84+.19*f),r1=r0+(.011+.086*rand(i+8))*(.5+.5*ring)*charge
   ctx.strokeStyle=i%4?'#46ff88':'#e7ff9e'
   ctx.globalAlpha=k*sin(f*PI)*(.12+.57*rand(i+9))
   ctx.beginPath();ctx.moveTo(cos(a)*r0,sin(a)*r0);ctx.lineTo(cos(a)*r1,sin(a)*r1)
   ctx.lineWidth=.0007+.0014*rand(i);ctx.stroke()
  }
  ctx.restore()
 }
}
// The aura is tied to the moving wrist and finger bases rather than to
// the screen centre. Leave the interior clear for the 3D palm creases.
function corona(t,age){
 if(!apparition.visible)return
 const h=dims.h,k=gold.opacity
 const [x,y]=screen(gold,new Vector3(.47,.29,-.26)).map(v=>v/h)
 const [wx,wy]=screen(gold,new Vector3(.504,.039,-.25)).map(v=>v/h)
 const size=apparition.scale.x/-apparition.position.z
 const burst=1-Math.exp(-Math.max(0,age)*8)
 const sweep=smooth((t-.31)/.375)
 glow(x,y,.54*size,amber,k*.094,1.23)
 glow(wx,wy,.246*size,amber,k*.31,.6)
 // Rising tongues of light rake the lower palm. Each starts at a
 // different depth on the wrist and shreds into a fine point.
 for(let j=0;j<19;j++){
  const sign=j%2?1:-1
  const phase=(rand(j+27)+t*(1.05+.47*rand(j)))%1
  const e=k*sin(phase*PI),length=.19+rand(99+j)*.29
  const pts=[]
  for(let i=0;i<24;i++){
   const s=i/23,u=s*length+phase*.25
   const theta=u*5.9+j*.43-t*.96
   const radius=.09+.14*u+.13*rand(j+6)+burst*.12
   pts.push([wx+size*(radius*sign*sin(theta)-.09*s),wy+size*(.17-u*.69+.045*cos(theta))])
  }
  strand(pts,size*.013,j%3?'#ff530c':'#ff9d16',e*.21)
  strand(pts,size*.0018,j%3?'#ffbf31':'#ffffa4',e*.76)
 }
 // Broken gold arcs race along the two sides of the hand and then
 // flare out from the point of contact. Their path stays stable at 30 Hz.
 for(let i=0;i<8;i++){
  const phase=(rand(i+98)+t*.91)%1
  const pts=[],side=i%2?1:-1
  const radius=size*(.217+.126*rand(i+71)+.08*phase+burst*.32)
  for(let j=0;j<=34;j++){
   const s=j/34,a=(phase-.51)*2.5+(s-.5)*1.45
   const r=radius*(1+.064*sin(22*a+11*t)+.085*(rand(i*36+j)-.5))
   pts.push([x+side*r*cos(a),y+1.28*r*sin(a)])
  }
  const e=k*sin(phase*PI)*(.47+.48*sweep)
  strand(pts,.009,'#ff5404',e*.15)
  strand(pts,.0015,'#ffb016',e*.93)
  strand(pts,.00058,'#fff8bb',e*.86)
 }
 // Hot flecks accelerate past the rim with the thrust.
 for(let i=0;i<96;i++){
  const f=(rand(i)+t*(.62+.5*rand(i+17)))%1
  const a=i*2.4+.38*f,r=size*(.21+.28*f+.21*burst)
  const dx=cos(a)*r,dy=sin(a)*r*1.26
  const px=x+dx,py=y+dy+.07-.138*f
  const u=sin(PI*f)*k
  if(i%4===0)glow(px,py,.023,amber,.64*u)
  ctx.save();ctx.translate(px,py);ctx.rotate(a)
  ctx.globalAlpha=u*(.42+.57*rand(i+66))
  ctx.fillStyle=i%4?'#ffb422':'#ffffc1'
  ctx.fillRect(0,0,.002+rand(i+36)*.018*sweep,.0012+rand(i+9)*.002)
  ctx.restore()
 }
}
function palmFire(t,tx,ty,age,k){
 corona(t,age)
 const push=smooth((t-.392)/.29),release=1-smooth((age+.01)/.39)
 const power=k*release*(1-.56*push)
 for(const {o,sign} of palm.hands){
  const [X,Y]=screen(o,new Vector3(sign*.475,.165,-.164))
  const x=X/dims.h,y=Y/dims.h
  glow(x,y,.19,amber,.31*power)
  // Narrow the two separate streams from the knuckles to a common point.
  for(let j=0;j<16;j++){
   const pts=[]
   for(let i=0;i<24;i++){
    const s=i/23,a=s*push,theta=j*2.4+t*5+s*3
    const r=(.083+.043*rand(j))*(1-.91*a)
    pts.push([lerp(x,tx,a)+cos(theta)*r,lerp(y,ty,a)+sin(theta)*r-.041*sin(PI*s)])
   }
   strand(pts,j%4?.0015:.0075,j%3?'#ff991f':'#fff0af',power*(j%4?.69:.21))
  }
  for(let j=0;j<55;j++){
   const s=(rand(j)+t*.9)%1,a=j*2.4+sign*s*1.4,r=.075+rand(j+22)*.07
   const u=x+r*cos(a),v=y+r*sin(a)-s*.065
   glow(u,v,.0015+.009*rand(j+83),amber,sin(PI*s)*power)
  }
 }
 if(age<0)return
 const a=1-exp(-6*age),fade=1-smooth(age/.75)
 ctx.save();ctx.translate(tx,ty);ctx.globalAlpha=fade
 // A lotus opens out of the impact instead of concentric targeting circles.
 for(let row=0;row<2;row++){
  for(let i=0;i<12;i++){
   const angle=i*PI/6+row*PI/12+age*.27
   const l=(.09+a*.29)*(row?.72:1),w=.145*l
   ctx.save();ctx.rotate(angle)
   ctx.beginPath();ctx.moveTo(0,.012)
   ctx.bezierCurveTo(-w,-l*.25,-w*1.34,-l*.61,0,-l)
   ctx.bezierCurveTo(w*1.34,-l*.61,w,-l*.25,0,.012)
   const g=ctx.createLinearGradient(0,0,0,-l)
   g.addColorStop(0,'#ffae2370');g.addColorStop(.67,'#ff8a0b08');g.addColorStop(1,'#ffc42946')
   ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#ffae4077';ctx.lineWidth=.0019;ctx.stroke()
   ctx.restore()
  }
 }
 glow(0,0,.38,amber,.24*exp(-age*5))
 glow(0,0,.72,amber,.56*exp(-age*8),.014)
 ctx.restore()
}
function debris(p,t,strong){
 // Splinters and luminous droplets follow ballistic arcs in metres.
 const dt=.017,fade=1-smooth(t/.76)
 for(let i=0;i<122;i++){
  const a=i*2.4,v=(strong?5.75:3.66)*(.26+.87*rand(i)),g=strong?4.91:2.4
  const z=rand(i+223)*3.25-.72
  const point=s=>project(p.x+cos(a)*v*s,p.y+sin(a)*v*s-g*s*s,p.z+z*s)
  const b=point(t),c=point(Math.max(0,t-dt*rand(i+97)))
  if(b.k<=0||b.k>dims.h*2)continue
  ctx.globalAlpha=fade*(.31+.69*rand(i+12))
  const hot=i%3!==0
  ctx.globalCompositeOperation=hot?'lighter':'source-over'
  ctx.strokeStyle=hot?(i%4?(strong?'#ffc23b':'#71ffad'):'#fffad1'):(strong?'#9f551c':'#002d20')
  ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(b.x,b.y)
  ctx.lineWidth=Math.max(.65,b.k*(hot?.004:.009)*(.38+rand(i+28)));ctx.stroke()
 }
}
export function cast(strong,t,target,wave){
 const {h}=dims,age=t-impact(strong),opacity=smooth(t/.28)*(1-smooth((t-1.55)/.48))
 ctx.save()
 if(age>0)debris(target,age,strong)
 ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter'
 const point=project(target.x,target.y,target.z)
 ctx.scale(h,h)
 if(strong)palmFire(t,point.x/h,point.y/h,age,opacity)
 else shockwave(t,wave)
 ctx.restore()
}
