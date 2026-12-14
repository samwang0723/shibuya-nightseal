import {view,group,mesh,tex,art,Vector3,smooth,ctx,dims,PI,clamp,lerp} from '../engine.js?v=26'
import {polish,CLOTH} from '../finish.js?v=26'
const {sin,cos,exp}=Math
async function readPair(name){
 const r=await fetch('./'+name+'.bin?v=26')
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
export function gesture(show,strong,t,clock){
 view.visible=show;word.root.visible=show&&!strong;palm.root.visible=show&&strong
 if(!show)return
 const lift=smooth(t/.35)*(1-smooth((t-1.56)/.49))
 const press=smooth((t-.39)/.29)*(1-smooth((t-1)/.66))
 const rise=1-lift
 for(const {o,sign} of (strong?palm:word).hands){
  if(strong){
   o.rotation.set(.075-.116*press,-sign*(.14-.12*press),sign*.018)
   o.scale.setScalar(.458)
   o.position.set(sign*(.146-.108*press+.13*rise),-.236-.064*press-.73*rise,-1-.223*press)
  }else{
   const draw=sign<0?smooth((t-.25)/.46):0
   o.rotation.set(.125,-sign*.035,sign*.024+.045*sin(clock*2))
   o.scale.setScalar(.519)
   o.position.set(sign*(.129+.055*rise)-.074+.061*draw-.106*(sign<0?1:0)*smooth((t-.76)/.44),-.305+.011*draw-.078*smooth((t-.79)/.45)+.007*sin(clock*3+sign)-.74*rise,-1-.021*draw)
  }
 }
}
function screen(o,p){
 const a=o.localToWorld(p.clone())
 return [dims.w/2-dims.h*a.x/a.z,dims.h/2+dims.h*a.y/a.z]
}
function mist(x,y,r,rgb,alpha){
 if(r<.01||alpha<=0)return
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 for(const [u,a] of [[0,1],[.21,.68],[.54,.23],[1,0]])g.addColorStop(u,'rgba('+rgb+','+alpha*a+')')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
const jade='32,255,126',amber='255,172,35'
function spread(x,y,r,age,strong){
 const a=clamp(age/.85),fade=(1-a)**1.7
 ctx.save()
 ctx.translate(x,y)
 ctx.globalAlpha=fade
 if(strong){
  for(let j=0;j<3;j++){
   ctx.beginPath()
   ctx.ellipse(0,0,r*(1-.1*j),r*(.84-.12*j),.12,0,PI*2)
   ctx.lineWidth=dims.h*(.004-j*.001)
   ctx.strokeStyle=j?'#ffa633':'#fff4c5';ctx.stroke()
  }
 }else{
  // Uneven capillary fronts, with translucent pools at the outer edges.
  for(let j=0;j<8;j++){
   ctx.beginPath()
   for(let i=0;i<=160;i++){
    const theta=i/80*PI,rad=r*(.86-j*.07+.086*cos(theta*7+age*4)+.063*sin(theta*11-j*.35)+.047*cos(theta*23+2*j)+.03*sin(theta*49+age*9))
    ctx.lineTo(rad*cos(theta),.93*rad*sin(theta))
   }
   ctx.fillStyle='rgba(10,213,87,.065)';ctx.fill()
   ctx.strokeStyle='rgba(71,252,118,.28)';ctx.lineWidth=dims.h*.0016;ctx.stroke()
  }
 }
 for(let i=0;i<104;i++){
  const theta=i*2.39996,b=.54+.64*(sin(34*i)*.5+.5),d=r*b
  const u=cos(theta)*d,v=sin(theta)*d+age*age*d*.42
  ctx.lineWidth=dims.h*(.0007+.002*(.5+.5*cos(i*29)))
  ctx.strokeStyle=i%5?(strong?'#ffc552':'#67ffab'):'#fff9da'
  ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u*(1+.14*b),v*(1+.14*b));ctx.stroke()
  if(!strong&&i%3===1)mist(u,v,dims.h*.07,jade,.23)
 }
 ctx.restore()
}
function character(glyph,x,y,size,alpha){
 ctx.save();ctx.globalAlpha=alpha
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold '+size+'px Ueno,Iansui,serif'
 ctx.lineWidth=size*.053;ctx.lineJoin='round'
 ctx.strokeStyle='#062a19';ctx.shadowColor='#11ff81';ctx.shadowBlur=size*.18
 ctx.strokeText(glyph,x,y);ctx.fillStyle='#f4fff2';ctx.shadowBlur=size*.032;ctx.fillText(glyph,x,y)
 ctx.restore()
}
export function cast(strong,t,point,answer){
 const {h}=dims,age=t-impact(strong),k=smooth(t/.28)*(1-smooth((t-1.55)/.48))
 const tx=point.x,ty=point.y
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 if(!strong){
  const {o,tip}=word.hands[0], [u,v]=screen(o,tip)
  const phase=clamp((t-.63)/.69)
  function path(s){
   const f=s*s
   return [lerp(u,tx,f)-.03*h*sin(s*PI*1.14)*(1-s),lerp(v,ty,f)-.172*h*sin(PI*s)]
  }
  const [x,y]=path(phase)
  const size=h*(.152-.063*phase**3)*smooth((t-.16)/.38)
  mist(u,v,h*.14,jade,.69*k)
  for(let j=0;j<30;j++){
   const d=clamp(phase-j*.011),[a,b]=path(d)
   mist(a,b,.081*h*(1-j/35),jade,.082*k*(1-smooth(age/.18)))
  }
  for(let j=0;j<9;j++){
   ctx.beginPath()
   for(let i=0;i<30;i++){
    const s=clamp(phase-i*.013),[a,b]=path(s)
    const r=h*(.009+.026*sin(s*PI))*sin(i*PI/30)
    const theta=2.4*j+s*15+t*6
    ctx.lineTo(a+r*cos(theta),b+r*sin(theta))
   }
   ctx.strokeStyle='rgba(75,248,145,'+(.53*k*(1-smooth(age/.19)))+')'
   ctx.lineWidth=.0015*h;ctx.stroke()
  }
  mist(x,y,size*1.26,jade,.83*k)
  if(age>=0)spread(tx,ty,h*(.085+.35*(1-exp(-age*4))),age,false)
  ctx.globalCompositeOperation='source-over'
  if(size>.1)character(answer,x,y,size,k)
 }else{
  for(const {o,sign} of palm.hands){
   const [u,v]=screen(o,new Vector3(sign*.475,.165,-.164))
   const f=smooth((t-.49)/.195)
   mist(u,v,h*.255,amber,.38*k)
   mist(u,v,h*.085,amber,.26*k)
   for(let j=0;j<52;j++){
    const a=j*2.4+t*1.46,r=h*(.145+.022*cos(15*j+t*9))
    const x=u+r*cos(a),y=v+r*sin(a)
    mist(x,y,.014*h,amber,.71*k)
    if(f>0&&f<1){
     ctx.beginPath();ctx.moveTo(x,y)
     ctx.lineTo(lerp(x,tx,f),lerp(y,ty,f))
     ctx.strokeStyle='rgba(255,190,58,.33)';ctx.lineWidth=.0017*h;ctx.stroke()
    }
   }
  }
  if(age>=0){
   mist(tx,ty,h*.44,amber,.94*exp(-age*5))
   spread(tx,ty,h*(.042+.48*(1-exp(-age*4))),age,true)
  }
 }
 ctx.restore()
}
