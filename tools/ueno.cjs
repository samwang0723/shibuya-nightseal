// From game/ with @napi-rs/canvas and ImageMagick. The two inputs are the
// full, licensed gate photograph and Poly Haven's untreated 4K concrete.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {writeFileSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const path=require('node:path'),os=require('node:os')
const W=4096,folder='docs/art/'
let seed=552175
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const sat=v=>Math.max(0,Math.min(1,v))
function save(canvas,name,q=94){
 const file=path.join(os.tmpdir(),name+'.png')
 writeFileSync(file,canvas.toBuffer('image/png'))
 const master=folder+'chapter05/'+name+'.webp'
 execFileSync('magick',[file,'-strip','-quality',String(q),master])
 for(const [dir,w] of [['mobile/',2048],['',1024]]){
  execFileSync('magick',[master,'-resize',String(w),'-quality','91',folder+dir+name+'.webp'])
 }
 console.log(name,canvas.width,canvas.height)
}
async function karamon(){
 // CC BY-SA 4.0 Basile Morin, see docs/ueno/credits.html
 const raw=await loadImage(process.argv[2])
 if(raw.width!==4462||raw.height!==3570)throw Error('Unexpected Karamon source')
 const h=3277,canvas=createCanvas(W,h),c=canvas.getContext('2d')
 c.drawImage(raw,0,0,W,h)
 const f=c.getImageData(0,0,W,h),p=f.data
 for(let y=0;y<h;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,u=x/W,v=y/h
  const a=p[i],b=p[i+1],d=p[i+2]
  const leaf=sat((a-d-5)/44)*sat((b-19)/72)
  const key=.35+.44*Math.exp(-(((u-.5)*4.8)**2))+.23*Math.exp(-(((v-.62)*7)**2))
  const lantern=.46*Math.exp(-(((Math.abs(u-.5)-.165)*18)**2+((v-.8)*3.4)**2))
  const k=(key+lantern)*(.16+.84*leaf)
  const top=.23+.18*sat((.47-v)*3)
  p[i]=a*(.105+1.12*k)+6
  p[i+1]=b*(.119+.875*k)+9
  p[i+2]=d*(top+.28*k)+15
 }
 c.putImageData(f,0,0)
 save(canvas,'karamon',97)
}
function gradient(c,coords,colors){
 const g=c.createLinearGradient(...coords)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
}
function pool(c,x,y,r,h,col){
 c.save();c.translate(x,y);c.scale(r,h)
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function stroke(c,x,y,X,Y,w,color){
 c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function grove(){
 const H=2304,canvas=createCanvas(W,H),c=canvas.getContext('2d')
 c.fillStyle=gradient(c,[0,0,0,H],['#12243b','#456485','#69849e','#213c57','#0c1f30'])
 c.fillRect(0,0,W,H)
 pool(c,1510,924,1410,1320,'#86b6cd9d')
 function limb(x,y,dx,dy,w,n,col){
  const u=x+dx,v=y+dy
  stroke(c,x,y,u,v,w,col)
  if(n<1){
   const tilt=Math.atan2(dy,dx)
   for(let i=0;i<11;i++){
    const a=R(),xx=x+a*dx,yy=y+a*dy
    const r=tilt+(i%2?-1:1)*(.42+.86*R())
    const d=(.2+.74*R())*(Math.abs(dx)+22)
    stroke(c,xx,yy,xx+Math.cos(r)*d,yy+Math.sin(r)*d,w*.65+R()*2,col)
   }
   return
  }
  for(let j=0;j<3;j++){
   const a=.35+.65*R()
   limb(x+a*dx,y+a*dy,dx*(.18+R()*.42),dy*.47+(R()-.52)*Math.abs(dx)*.61,w*.56,n-1,col)
  }
 }
 for(let layer=0;layer<4;layer++){
  const col=['#415f78','#2d4b64','#182f44','#0b2031'][layer]
  const size=[.35,.57,1,1.45][layer]
  for(let j=0;j<Math.floor(29/size);j++){
   const x=R()*W,y=(.82+R()*.17)*H,h=(.72+R()*.69)*H*size,w=(21+R()*55)*size
   const slope=(R()-.5)*h*.094
   c.fillStyle=col;c.beginPath();c.moveTo(x-w*1.22,y);c.lineTo(x-w*.55+slope*.09,y-.09*h)
   c.lineTo(x-w*.13+slope,y-h);c.lineTo(x+w*.13+slope,y-h);c.lineTo(x+w*.55+slope*.09,y-.09*h);c.lineTo(x+w*1.22,y);c.fill()
   for(let i=0;i<18;i++){
    const a=.12+R()*.84,xx=x+slope*a,yy=y-h*a,dx=(R()>.5?1:-1)*(.026+R()*.123)*h*(1.22-a)
    limb(xx,yy,dx,-(R()-.41)*Math.abs(dx)*.78,w*.093,2,col)
   }
  }
  if(layer<3)for(let i=0;i<13;i++)pool(c,W*R(),H*(.49+R()*.36),450+R()*810,142+R()*410,'#85accc25')
 }
 for(let i=0;i<260;i++)pool(c,R()*W,H*(.74+.32*R()),R()*480,90+R()*120,'#06121d74')
 for(let i=0;i<68;i++)pool(c,R()*W,H*(.66+.19*R()),300+R()*660,12+R()*116,'#9cc0e20a')
 const f=c.getImageData(0,0,W,H)
 for(let i=0;i<f.data.length;i+=4){
  const k=(R()+R()-1)*5
  for(let j=0;j<3;j++)f.data[i+j]+=k
 }
 c.putImageData(f,0,0)
 save(canvas,'cedars',94)
}
async function ground(){
 const raw=await loadImage(folder+'chapter04/cement.webp')
 const canvas=createCanvas(W,W),c=canvas.getContext('2d');c.drawImage(raw,0,0)
 const f=c.getImageData(0,0,W,W),p=f.data
 // R = roughness for the planar reflection. G/B carry a pair of micro-normals.
 const tones=Array.from({length:128},()=>R()*32-16)
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){
  const i=4*(W*y+x),a=y>>8,b=x+((a%2)*256),r=b%512,v=y%256
  const seam=Math.min(r,v,512-r,256-v)
  const noise=(p[i]-142)*.74+(R()-.5)*11
  const wet=Math.sin(x*.007+y*.002)+.66*Math.sin(x*.004-y*.013)+.24*Math.sin(x*.035+y*.017)
  p[i]=Math.min(153,63+noise+wet*12+tones[8*a+(b>>9)%8]-(seam<5?60:0)+(seam<10?4:0))
  p[i+1]=p[i]+R()*8;p[i+2]=p[i]+R()*8
 }
 c.putImageData(f,0,0)
 for(let i=0;i<15500;i++){
  const x=R()*W,y=R()*W,r=3+R()*22
  c.lineWidth=R()*1.6+.6;c.strokeStyle='rgba(75,112,97,'+R()*.5+')'
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
 }
 save(canvas,'ishi')
}
function joinery(){
 const canvas=createCanvas(W,W),c=canvas.getContext('2d')
 // Wood and gold, 2048 x 4096 on the left. Fine rain streaks flow with grain.
 c.fillStyle='#ad6842';c.fillRect(0,0,W,W)
 for(let j=0;j<2;j++)for(let i=0;i<15000;i++){
  const x=R()*W,y=R()*W-1400,h=190+R()*2850
  c.lineWidth=j?.4+R()*1.65:2+R()*12
  c.strokeStyle=R()>.46?'#391d1022':'#fed38f23'
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+R()*28,y+h*.27,x-R()*23,y+h*.54,x,y+h);c.stroke()
 }
 for(let i=0;i<106;i++){
  const x=R()*2048,y=R()*4096
  for(let j=1;j<21;j++){
   c.beginPath();c.ellipse(x,y,1+j*R()*2,9+j*12,.017,0,Math.PI*2)
   c.strokeStyle='#33170734';c.stroke()
  }
 }
 // Kumiko, beetle-green lacquer, gilded fittings and vermilion frames.
 c.fillStyle='#251b26';c.fillRect(2048,0,2048,2048)
 for(let j=-15;j<55;j++)for(const d of [-1,1]){
  const x=2048+j*124
  for(const [k,w,col] of [[7,20,'#040610'],[0,15,'#33766a'],[-4,3,'#82aea0']]){
   const a=Math.max(0,Math.min(2048,(2048-x)/d*3))
   const b=Math.max(0,Math.min(2048,(4096-x)/d*3))
   stroke(c,x+k+d*a/3,a,x+k+d*b/3,b,w,col)
  }
 }
 c.fillStyle=gradient(c,[2048,0,4096,0],['#3d1618','#bd4d27','#661c16','#481618'])
 c.fillRect(2048,2048,1024,2048)
 for(let i=0;i<5400;i++){
  const x=R()*1024+2048
  stroke(c,x,2048+R()*1853,x,4096,.2+R()*2,R()>.5?'#ffbd8040':'#2506043f')
 }
 c.fillStyle=gradient(c,[3072,0,4096,0],['#341d10','#99662d','#ffdb84','#d3943f','#432714'])
 c.fillRect(3072,2048,1024,2048)
 for(let i=0;i<24000;i++){
  const x=R()*1024+3072,y=R()*2048+2048
  c.fillStyle=R()>.47?'#4c2c1421':'#fbe2ab22';c.fillRect(x,y,R()*12,R()*13)
 }
 save(canvas,'hinoki',95)
}
;(async()=>{await karamon();grove();await ground();joinery()})().catch(e=>{console.error(e);process.exitCode=1})
