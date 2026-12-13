import {ctx as c,dims,PI,art,rnd,smooth,lerp,clamp,main,view,hand,group,xy,light,mesh,flat,tex,canvas,Vector3,project,cam} from './engine.js'
const TAU=2*PI,palette=[0xffb52e,0x46baff,0xff4010],tones=['#ffab20','#56bfff','#ff460d']
export const flashColors=[[255,166,44],[107,181,255],[255,63,7]]
const glyph=canvas(768,768,(x,w)=>{
 x.translate(w/2,w/2);x.strokeStyle='#ffffff';x.fillStyle='#ffffff'
 const circle=(r,k)=>{x.lineWidth=k;x.beginPath();x.arc(0,0,r,0,TAU);x.stroke()}
 for(let [r,s] of [[164,2],[212,1],[270,4],[286,2],[339,3],[348,1],[370,2]])circle(r,s)
 for(let j=0;j<96;j++){
   x.rotate(TAU/96);x.fillRect(-1,350,2,j%4?7:17)
 }
 for(let i=0;i<8;i++){
  x.rotate(TAU/8)
  for(let j=0;j<3;j++){
   let y=223+j*13
   if(i&(1<<j)){x.fillRect(-44,y,88,8)}else{x.fillRect(-44,y,38,8);x.fillRect(6,y,38,8)}
  }
 }
 x.lineWidth=3;x.beginPath()
 for(let j=0;j<=5;j++){let a=j*TAU*2/5;x.lineTo(Math.sin(a)*267,-Math.cos(a)*267)}x.stroke()
 x.font='bold 30px serif';x.textAlign='center'
 for(let k of '臨兵鬥者皆陣列在前急急如律令天地玄黃宇宙洪荒日月'){
   x.fillText(k,0,-301);x.rotate(TAU/24)
 }
})
const magic=tex(glyph)
const root=group(),circle=xy(root,0,0,0,2,2,magic,0xffffff,0,undefined,4),ground=flat(root,0,0,0,2,2,magic,0xffffff,4),hitGlow=light(root,0,0,0,3.9,3.9,0xffba32,1)
const seal=xy(view,0,.004,-.62,.37,.37,magic,0xffffff,0,undefined,4)
const cards=Array.from({length:9},()=>{
 const p=mesh(root,[-.09,.27,0,933/1536,10/1024,1,.09,.27,0,1125/1536,34/1024,1,.09,-.27,0,1041/1536,631/1024,1,-.09,-.27,0,850/1536,606/1024,1],[0,1,2,0,2,3],hand,0xffef97,1)
 light(p,0,0,.04,.62,.99,0xffae11,.62)
 return p
})
const fire=Array.from({length:14},(_,i)=>{
 let l=light(root,0,0,0,.88,.9,i<3?0xffda6a:0xff2810,1);return l
})
let origin=new Vector3(),dest=new Vector3()
export function ritual(clock,spell,target){
 const t=clock
 root.visible=t>0;seal.visible=root.visible
 if(!t)return 0
 const join=smooth((t-.26)/.42)*(1-smooth((t-.89)/.4)),flight=smooth((t-.88)/.54),burst=smooth((t-1.3)/.23)*(1-smooth((t-1.66)/.65)),color=palette[spell]
 origin.set(.07,-.042,-.58).applyQuaternion(cam.quaternion).add(cam.position)
 dest.copy(target).y=1.2
 seal.opacity=join*.97;seal.rotation.z=-t*1.73;seal.scale.setScalar(.25+.8*join+flight*.94);seal.color=color
 circle.position.copy(dest);circle.position.z+=.13;circle.quaternion.copy(cam.quaternion);circle.rotateZ(t*1.43)
 circle.scale.setScalar(.6+.62*smooth((t-1.14)/.73));circle.opacity=spell?burst*.35:burst;circle.color=color
 ground.position.copy(target);ground.position.y=.026;ground.rotation.z=t*2.41
 ground.opacity=smooth((t-.56)/.58)*(1-smooth((t-1.74)/.61));ground.scale.setScalar(.5+.93*flight);ground.color=color
 hitGlow.position.lerpVectors(origin,dest,flight);hitGlow.color=color
 hitGlow.opacity=(.42*join+burst*1.4);hitGlow.scale.setScalar(.15+.86*flight)
 for(let i=0;i<9;i++){
  const card=cards[i]
  card.visible=!spell&&t>.94&&t<2.03
  if(!card.visible)continue
  let a=i*TAU/8+t*3,d=i===8?0:(.44+.51*flight)*(1-smooth((t-1.47)/.43))
  card.position.lerpVectors(origin,dest,flight)
  card.position.x+=Math.cos(a)*d;card.position.y+=Math.sin(a)*d;card.position.z+=.13+d*.32*Math.sin(2*a)
  card.quaternion.copy(cam.quaternion);card.rotateZ(i===8?-.16:-a);card.rotateY(Math.cos(a)*.59)
  card.scale.setScalar((i===8?1.4:.83)*smooth((t-.94)/.22)*(1-smooth((t-1.78)/.25)))
 }
 for(let i=0;i<fire.length;i++){
   let f=fire[i];f.visible=spell===2&&t>.63
   if(!f.visible)continue
   const s=smooth((t-.89-i*.016)/.53)
   f.position.lerpVectors(origin,dest,s);f.position.y+=Math.sin(s*PI)*.15+i*.068*burst
   f.position.x+=Math.sin(i*31+t*13)*(.013+.41*burst)
   f.scale.setScalar((.31+.57*s+burst*.46)*(1-.032*i));f.opacity=(2.2-i*.062)*smooth((t-.65)/.29)*(1-smooth((t-1.64)/.65))
 }
 return join*.09+burst*(spell===1?.42:.21)+(spell===1&&t>1.02&&t<1.4?Math.max(0,.31*Math.sin(39*t)):0)
}
const streak=Array.from({length:670},()=>[rnd(),rnd(),rnd()*.8+.25])
const spark=Array.from({length:140},()=>[rnd()*TAU,rnd(),rnd(),rnd()])
function orb(x,y,r,col,a){
 if(r<=0||a<=0)return
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffdf');g.addColorStop(.18,col);g.addColorStop(1,col+'00')
 c.fillStyle=g;c.globalAlpha=clamp(a);c.fillRect(x-r,y-r,r*2,r*2)
}
function bolt(x,y,x2,y2,r,w,b=1){
 let a=[[x,y]]
 for(let i=1;i<15;i++){
   let k=i/15,amp=Math.sin(k*PI)*r
   a.push([lerp(x,x2,k)+(rnd()-.5)*amp,lerp(y,y2,k)+(rnd()-.5)*amp*.66])
 }
 a.push([x2,y2])
 for(let [s,col,alpha] of [[7,'#166bff',.32],[2.8,'#58baff',.77],[1,'#ecffff',1]]){
   c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=s*w;c.beginPath()
   for(let p of a)c.lineTo(...p);c.stroke()
 }
 if(b)for(let i of [4,8,12])bolt(...a[i],a[i][0]+r*(rnd()-.5)*2,a[i][1]+r*.9,r*.4,w*.37,0)
}
export function layers(time,clock,spell,outside,target,weather=true){
 let {w,h}=dims;c.save();c.globalCompositeOperation='lighter'
 if(outside&&weather){
  for(let k=0;k<3;k++){
    c.globalAlpha=[.105,.16,.18][k];c.lineWidth=h*(.00053+.00027*k);c.strokeStyle='#afcee8';c.beginPath()
    for(let j=k;j<streak.length;j+=3){
      const [dx,dy,s]=streak[j],x=((dx+50-time*.12*s)%1)*w,y=((dy+time*s*1.84)%1)*h,L=s*.048*h
      c.moveTo(x,y);c.lineTo(x-L*.113,y+L)
    }c.stroke()
  }
  c.lineWidth=h*.001;c.strokeStyle='#9bcee4'
  for(let i=0;i<82;i++){
    const [u,v,s]=streak[i],a=(s+time*2.3)%1,y=(.51+.5*v)*h,r=(.003+.018*v)*a*h
    c.globalAlpha=.24*(1-a);c.beginPath();c.ellipse(u*w,y,r,r*(.08+v*.14),0,0,TAU);c.stroke()
  }
 }
 const t=clock
 if(t>0){
   let {x,y,k}=project(target.x,1.18,target.z),col=tones[spell]
   let boom=t-1.3
   c.lineCap='round';c.lineJoin='round'
   if(t<1.27){
    let j=smooth((t-.15)/.6)*(1-smooth((t-.84)/.42))
    for(let i=0;i<51;i++){
      let [a,f,s]=spark[i],r=h*(.026+.38*((f+1.8-t*.97)%1)),angle=a+t*2.9
      orb(w*.5+r*Math.cos(angle),h*.5+r*Math.sin(angle),h*.009*s,col,j)
    }
    orb(w*.5,h*.48,h*.15,col,j*.63)
   }
   if(spell===1&&t>.92&&t<1.74){
    bolt(x+Math.sin(t*23)*.16*h,-.05*h,x,y,.22*h,.006*h)
    for(let k of [-1,1])bolt(w*.5+k*.32*h,h*.56,x,y,h*.145,.0026*h)
   }
   if(spell===2&&t>.78){
    for(let i=0;i<90;i++){
      let [a,f,u,q]=spark[i],j=smooth((t-.82-u*.13)/.5),s=clamp((t-1.1-f*.34)*1.6),r=(.018+.07*j+.21*s)*h*q
      let X=lerp(w*.5,x,j)+Math.cos(a+t*5)*r,Y=lerp(h*.55,y,j)+Math.sin(a+t*4)*r-h*s*u*.39
      orb(X,Y,(.022+.064*f)*h,i%3?'#ff2900':'#ff9000',(.5-.29*u)*(1-s)*smooth((t-.78)/.37))
    }
   }
   if(boom>0){
     let a=1-smooth(boom)
     c.save();c.translate(x,y);c.rotate(-boom*2)
     const r=h*(.06+smooth(boom*1.43)*.51)
     c.strokeStyle=col;c.lineWidth=h*.003*a;c.globalAlpha=.83*a;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.restore()
     for(let i=0;i<spark.length;i++){
      let [angle,s,u,d]=spark[i],R=(.03+boom*(.16+s)*.79)*h
      let X=x+Math.cos(angle)*R,Y=y+Math.sin(angle)*R+h*boom*(spell===2?-.4:boom*.4)
      c.globalAlpha=clamp(a*1.67-u*.62);c.strokeStyle=d<.33?'#fff9ce':col;c.lineWidth=h*.004*u
      c.beginPath();c.moveTo(X,Y);c.lineTo(X-Math.cos(angle)*s*.04*h,Y-Math.sin(angle)*s*.04*h);c.stroke()
      if(i%4===1)orb(X,Y,h*.015*u,col,a*.76)
     }
   }
 }
 c.restore()
}
