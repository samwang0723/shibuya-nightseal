import {ink} from './ink.js?v=27'
import {view,group,project,mesh,tex,art,Vector3,smooth,ctx,dims,PI,clamp,lerp} from '../engine.js?v=27'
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
  const o=polish(mesh(root,v,indices,mat,0xffffff,CLOTH|32768|524288))
  o.resident=true
  return {o,sign,tip:new Vector3().fromArray(v,6*tip)}
 })
 return {hands,root}
}
const [word,palm]=await Promise.all(['kotodama','prajna'].map(readPair))
export const impact=strong=>strong?.685:1.32
export function gesture(show,strong,t,clock,hurt=0){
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
const brushes=new Map()
function script(letter,x,y,size,angle,progress,alpha){
 if(size<.001||alpha<.001)return
 if(!brushes.has(letter))brushes.set(letter,new Path2D(ink[letter]))
 const path=brushes.get(letter)
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 ctx.scale(size/1000,size/1000)
 ctx.globalCompositeOperation='source-over'
 ctx.globalAlpha=alpha
 // Reveal on a ragged diagonal, from the crown down to the last hook.
 const edge=-650+progress*1300
 ctx.beginPath();ctx.moveTo(-600,-700);ctx.lineTo(600,-700)
 for(let i=0;i<=48;i++)ctx.lineTo(600-25*i,edge-97+4*i+30*rand(i))
 ctx.clip()
 ctx.save();ctx.translate(14,18)
 ctx.shadowColor='#001209';ctx.shadowBlur=size*dims.h*.073
 ctx.fillStyle='#012c20';ctx.fill(path);ctx.restore()
 const dye=ctx.createLinearGradient(-220,-435,175,480)
 dye.addColorStop(0,'#9affe1');dye.addColorStop(.34,'#ffffe7')
 dye.addColorStop(.73,'#e7ffac');dye.addColorStop(1,'#57ffac')
 ctx.shadowColor='#0cff91';ctx.shadowBlur=size*dims.h*.068
 ctx.fillStyle=dye;ctx.fill(path)
 ctx.shadowBlur=0;ctx.clip(path)
 // Hairline gaps of dry ink following the lay of the brush.
 ctx.strokeStyle='#073f29';ctx.globalAlpha*=.39
 for(let j=0;j<65;j++){
  const a=rand(j)*980-490,b=rand(j+91)*980-490
  ctx.lineWidth=1+4*rand(65+j)
  ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(a-7,b+51,a-38,b+103);ctx.stroke()
 }
 ctx.restore()
}
function wash(x,y,t){
 const r=.061+.303*(1-exp(-4.9*t)),k=1-smooth(t/.83)
 ctx.save();ctx.translate(x,y)
 // A spreading ink stain behind the bright core. Layers share the same
 // lobes but vary the capillary edge as pigment travels into the wood.
 ctx.globalCompositeOperation='source-over'
 for(let j=0;j<10;j++){
  ctx.globalAlpha=k*.109
  ctx.fillStyle=j<3?'#003529':'#02271d'
  ctx.beginPath()
  for(let i=0;i<=180;i++){
   const a=PI*i/90,d=r*(1-j*.049)*(.83+.114*cos(5*a)+.082*sin(11*a+t*3)+.043*cos(19*a+j*.28)+.1*rand(i))
   ctx.lineTo(d*cos(a),d*sin(a)*.91)
  }
  ctx.fill()
 }
 ctx.globalCompositeOperation='lighter'
 ctx.globalAlpha=k
 for(let i=0;i<36;i++){
  const a=2.4*i,u=r*(.47+.52*rand(i)),X=u*cos(a),Y=u*sin(a)
  glow(X,Y,r*(.13+.23*rand(i+12)),jade,.104)
  const p=[]
  for(let j=0;j<16;j++){
   const v=j/15,theta=a+.122*sin(v*5+i+t)+v*.31
   p.push([cos(theta)*u*v,sin(theta)*u*v])
  }
  strand(p,i%4?.0011:.004,i%3?'#4dfbbb':'#b1ff7b',.43)
 }
 glow(0,0,.221,jade,.37)
 glow(0,0,.44,jade,.31*exp(-6*t),.024)
 ctx.restore()
}
function writing(t,tx,ty,letter,age,opacity){
 const {o,tip}=word.hands[0],[X,Y]=screen(o,tip)
 const u=X/dims.h,v=Y/dims.h,phase=clamp((t-.64)/.68)
 const position=s=>{
  const a=s*s
  return [lerp(u,tx,a)-.06*sin(PI*s),lerp(v,ty,a)-.178*sin(PI*s)]
 }
 const [x,y]=position(phase),size=(.209-.083*phase**2)*smooth((t-.135)/.32)
 const trail=1-smooth(age/.31)
 glow(u,v,.086,jade,.51*opacity*trail)
 if(age>=0)wash(tx,ty,age)
 for(let j=0;j<10;j++){
  const pts=[]
  for(let i=0;i<=29;i++){
   const a=i/29,s=clamp(phase-.73*a+Math.max(0,age)),[px,py]=position(s)
   const theta=j*2.399+s*9-t*5,r=(.017+.033*rand(j))*sin(PI*a)*sin(PI*s)
   pts.push([px+cos(theta)*r,py+sin(theta)*r])
  }
  strand(pts,j%3?.0013:.009,j%2?'#62ffe1':'#3bff74',trail*(j%3?.74:.21))
 }
 const aura=opacity*(1-smooth(age/.65))
 glow(x,y,size*1.11,jade,.25*aura)
 // Individual wisps orbit off-axis so the stroke is still legible.
 for(let j=0;j<7;j++){
  const pts=[]
  for(let i=0;i<=29;i++){
   const a=j*2.4+5*t+i*.085,r=size*(.61+.12*sin(a*3+t*4+j))
   pts.push([x+r*cos(a),y+.77*r*sin(a)])
  }
  strand(pts,j%2?.00096:.0038,j%3?'#43efa8':'#fff9be',aura*(j%2?.68:.27))
 }
 for(let i=0;i<84;i++){
  const a=2.4*i+t*(.6+rand(i)),r=size*(.44+.42*rand(i+9))
  const p=x+r*cos(a),q=y+r*sin(a)
  ctx.save();ctx.translate(p,q);ctx.rotate(a+1.16)
  ctx.globalAlpha=aura*(.34+.66*rand(i+36))
  ctx.fillStyle=i%5?'#61ffba':'#fffac9'
  ctx.fillRect(0,0,.001+rand(i+18)*.012,.001+rand(i+20)*.0028);ctx.restore()
 }
 script(letter,x,y,size,-.139+.16*phase,smooth((t-.18)/.386),opacity)
}
function palmFire(t,tx,ty,age,k){
 const push=smooth((t-.392)/.29),release=1-smooth((age+.01)/.39)
 const power=k*release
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
 glow(0,0,.38,amber,.43*exp(-age*5))
 glow(0,0,.72,amber,.83*exp(-age*8),.018)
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
export function cast(strong,t,target,answer){
 const {h}=dims,age=t-impact(strong),opacity=smooth(t/.28)*(1-smooth((t-1.55)/.48))
 ctx.save()
 if(age>0)debris(target,age,strong)
 ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter'
 const point=project(target.x,target.y,target.z)
 ctx.scale(h,h)
 if(strong)palmFire(t,point.x/h,point.y/h,age,opacity)
 else writing(t,point.x/h,point.y/h,answer,age,opacity)
 ctx.restore()
}
