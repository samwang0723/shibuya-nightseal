import {ctx as c,dims,PI,lerp,smooth,clamp} from './engine.js?v=26'
import {tips} from './actors.js?v=26'
const tau=PI*2,colors=['#ffab31','#469fff','#fe4610']
const hash=n=>{let v=Math.sin(n*17.833+1.37)*44562;return v-Math.floor(v)}
function line(points,col,w,alpha){
 c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.lineWidth=w;c.strokeStyle=col;c.globalAlpha=clamp(alpha);c.stroke()
}
function band(points,hue,width,alpha){
 line(points,hue,12*width,.067*alpha)
 line(points,hue,5*width,.18*alpha)
 line(points,hue,2.2*width,.413*alpha)
 line(points,'#fff9d8',width,.89*alpha)
}
// Midpoint displacement preserves the main lightning channel for several
// frames, with smaller branches dancing faster than the trunk.
function arc(ax,ay,bx,by,seed,thickness,alpha,fork=0){
 const dx=bx-ax,dy=by-ay
 let points=[[ax,ay],[bx,by]]
 for(let m=0;m<(fork?6:4);m++){
  const row=[points[0]]
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],r=(hash(i+seed*431+m*79)-.5)*.427/Math.pow(1.68,m)
   row.push([.5*(a[0]+b[0])+r*dy,.5*(a[1]+b[1])-r*dx],b)
  }
  points=row
 }
 band(points,'#398dff',thickness,alpha)
 if(fork)for(let j=0;j<9;j++){
  const idx=6+j*6,[x,y]=points[idx],sign=j%2?1:-1,k=.11+hash(seed+j)*.26
  arc(x,y,x+k*(dx+sign*dy*.8),y+k*(dy-sign*dx*.8),seed+j+54,thickness*(.17+.22*hash(j+9)),alpha*.73)
 }
}
export function trails(t,s,x,y){
 const {w,h}=dims,ox=.5*w,oy=.493*h,hue=colors[s]
 const charge=smooth((t-(s?.444:.23))/(s?.282:.48))*(1-smooth((t-.94)/.28))
 const launch=smooth((t-.893)/.407),flare=smooth((t-1.24)/.13)*(1-smooth((t-1.47)/.57))
 const cx=lerp(ox,x,launch),cy=lerp(oy,y,launch)
 c.save();c.lineCap='round';c.lineJoin='round'
 if(charge>.01){
  for(let i=0;i<2;i++){
   const tip=tips[i]
   if(s===1)arc(tip.x,tip.y,cx,cy,Math.floor(t*13)+i*71,.00135*h,charge*.58)
   else for(let n=0;n<2;n++){
    const curve=[]
    for(let j=0;j<26;j++){
     const f=j/25,amp=h*Math.sin(f*PI)*(.043+n*.016)
     curve.push([lerp(tip.x,cx,f)+amp*Math.cos(t*10+i*PI+f*3),lerp(tip.y,cy,f)+amp*Math.sin(t*10+i*PI+f*3)])
    }
    band(curve,hue,.0011*h,charge*.73)
   }
   const r=(s===1?.033:.062)*h
   const g=c.createRadialGradient(tip.x,tip.y,0,tip.x,tip.y,r)
   g.addColorStop(0,'#fff6df');g.addColorStop(.21,hue);g.addColorStop(1,hue+'00')
   c.fillStyle=g;c.globalAlpha=(s===1?.19:.43)*charge;c.fillRect(tip.x-r,tip.y-r,r*2,r*2)
  }
 }
 if(s===1&&t>.912&&t<1.94){
  const power=smooth((t-.912)/.18)*(1-smooth((t-1.45)/.49)),step=Math.floor(t*10)
  arc(x+h*.115,-h*.032,x,y,step,.005*h,power,1)
  for(let i=0;i<2;i++){
   const tip=tips[i]
   const attached=1-smooth((t-1.179-i*.091)/.134)
   if(attached)arc(tip.x,tip.y,x,y,step+i*99,.0023*h,power*.79*attached,1)
  }
 }
 // Eight golden writing trails, three electric orbits, or a pair of
 // concentric fire helices enclosing the core of the spell.
 const spin=s===0?8:s===1?3:2
 if(t>.37&&t<1.91){
  const power=smooth((t-.37)/.4)*(1-smooth((t-1.51)/.4))
  for(let n=0;n<spin;n++){
   const points=[]
   for(let j=0;j<29;j++){
    const u=j/28,a=n*tau/spin+u*(s===0?.69:2.23)+t*(s===0?3:6)
    const r=h*((.11+.062*u)*charge+(.165+.105*u)*launch)*(1-.51*flare)
    points.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r*(s===2?.53:.89)+(s===2?(u-.5)*r*.83:0)])
   }
   band(points,hue,h*.0013,power*(s===1?.5:.86))
  }
 }
 if(flare>0){
  const lens=c.createLinearGradient(x-w*.35,y,x+w*.35,y)
  lens.addColorStop(0,hue+'00');lens.addColorStop(.45,hue);lens.addColorStop(.5,'#fffdf3');lens.addColorStop(.55,hue);lens.addColorStop(1,hue+'00')
  c.fillStyle=lens
  for(let j=0;j<3;j++){
   const r=h*[.0014,.006,.022][j];c.globalAlpha=flare*[.78,.19,.069][j]
   c.fillRect(x-w*.35,y-r,.7*w,r*2)
  }
 }
 if(t>1.09){
  for(let i=0;i<93;i++){
   const life=t-1.09-hash(i*7)*.65
   if(life<=0||life>.58)continue
   const a=hash(i+520)*tau,v=.21+hash(i+402)*.67
   const dx=v*Math.cos(a),dy=v*Math.sin(a)-.16
   const point=u=>[x+h*dx*u,y+h*(dy*u+(s===2?-.58:.82)*u*u)]
   const q=point(life),tail=point(life-.02)
   line([q,tail],i%3?hue:'#fff6ce',h*(.0009+.002*hash(i+33)),(1-life/.58)*.97)
  }
 }
 c.restore()
}
