// Render from geometry, vector type and procedural atmospheric lighting at 1:1.
// node tools/roppongi.cjs   (@napi-rs/canvas, Noto Sans CJK JP, ImageMagick)
const {createCanvas}=require('@napi-rs/canvas')
const {execFileSync}=require('node:child_process')
const {mkdirSync}=require('node:fs')
// Preserve this historical study separately from the live photography.
mkdirSync('production/concepts/v21/mobile',{recursive:true})
const canvas=createCanvas(4096,4096),c=canvas.getContext('2d')
let seed=794
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
function line(x,y,u,v,w,col){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function grad(x,y,u,v,...cols){
 const g=c.createLinearGradient(x,y,u,v)
 cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a))
 return g
}
function glow(x,y,size,col){
 const g=c.createRadialGradient(x,y,0,x,y,size)
 g.addColorStop(0,col);g.addColorStop(.32,col.slice(0,7)+'38');g.addColorStop(1,col.slice(0,7)+'00')
 c.save();c.globalCompositeOperation='lighter';rect(x-size,y-size,size*2,size*2,g);c.restore()
}
function text(x,y,h,col,msg){
 c.fillStyle=col;c.textAlign='center';c.font='bold '+h+'px "Noto Sans CJK JP"';c.fillText(msg,x,y)
}
function noise(size){
 const n=Math.ceil(4096/size)+2,a=Float32Array.from({length:n*n},()=>r()-.5)
 return (x,y)=>{
  x/=size;y/=size
  const i=Math.floor(x)+Math.floor(y)*n
  x%=1;y%=1;x*=x*(3-2*x);y*=y*(3-2*y)
  return ((1-x)*a[i]+x*a[i+1])*(1-y)+((1-x)*a[i+n]+x*a[i+n+1])*y
 }
}
if(process.argv.includes('--flight')){
 require('./aerial.cjs')({c,canvas,rect,grad,line,glow,r,noise,beacon,tower})
 return
}
// Cloud layers over the Minato skyline.
const sky=c.createImageData(4096,2160),oct=[660,290,160,81,40,18,8,3].map(noise)
for(let y=0,i=0;y<2160;y++)for(let x=0;x<4096;x++,i+=4){
 const k=y/2160
 let n=0
 for(let j=0,w=.9;j<oct.length;j++,w*=.69)n+=w*oct[j](x,y*1.42)
 const a=(.34+n*.48)*(.55+1.12*k)+r()*.036
 sky.data[i]=3+28*a+13*k*k;sky.data[i+1]=9+54*a+42*k*k;sky.data[i+2]=19+65*a+48*k*k;sky.data[i+3]=255
}
c.putImageData(sky,0,0)
function beacon(x,y){glow(x,y,24,'#ff1111ad');rect(x-2,y-2,4,5,'#ffe2c1')}
function block(x,base,w,h,layer){
 const y=base-h,dx=layer?9:6,dy=layer?16:11
 c.save()
 rect(x,y,w,h,grad(x,0,x+w,0,'#0a1926','#233444','#10202d','#06101a'))
 for(let i=2;i<w-2;i+=dx){
  rect(x+i-1,y,1,h,'#64718453')
  for(let j=5;j<h-2;j+=dy){
   let a=r(),lit=a>.79
   const col=lit?(a>.90?'#ffdea3':'#c6efff'):a<.25?'#446073':'#081929'
   c.globalAlpha=lit?.44+r()*.55:.25+.5*r()
   rect(x+i,y+j,dx-2,dy*.55,col)
   if(lit)rect(x+i,y+j+1,dx-2,1.3,'#ffffff')
   rect(x+i,y+j+dy*.32,dx-2,2+r()*4,'#0b1b2466')
  }
 }
 c.globalAlpha=1
 for(let j=0;j<h;j+=dy*6)rect(x,y+j,w,2,'#061621')
 rect(x+w*.73,y,w*.27,h,'#0313236e')
 rect(x+w*.21,y-12,w*.52,12,'#102432')
 for(let j=0;j<6;j++)rect(x+r()*w,y-28*r(),2,30,'#122535')
 if(!layer)rect(x,y,w,h,'#25618266')
 if(layer&&w>126){rect(x,y,w,2.4,'#d1ebef');beacon(x+6,y-1);beacon(x+w-5,y-1)}
}
for(let x=-64;x<4100;){
 let w=47+r()*87
 block(x,2160,w,383+r()*548,0);x+=w*.85
}
glow(2048,1370,940,'#ff632d45')
// Radiused tower legs with two offset lattice faces, illuminated lifts and antenna.
c.save();c.translate(2048,0)
function tower(){
const legs=y=>15+.000042*(y-380)**2+.000000000105*(y-380)**4
for(let y=350;y<1720;y+=4){
 const w=legs(y)
 rect(-w,y,2*w,4,grad(-w,0,w,0,'#fc4408aa','#660e00bb','#ef460581','#6d1606cc','#ff6f0aaa'))
}
function girder(x,y,u,v,w){
 line(x,y,u,v,w+5,'#fc420490');line(x,y,u,v,w,'#ffa429');line(x,y,u,v,w*.35,'#ffefa2')
}
for(let j=0;j<2;j++){
 for(let y=360;y<1670;){
  const v=y+Math.min(113,23+(y-350)*.076),a=legs(y),b=legs(v)
  const face=[-1,-.4,.52,1]
  for(let i=0;i<4;i++){
   const l=face[i],k=face[i+1]
   if(j)girder(l*a,y,l*b,v,3.2+y*.0018)
   if(!j&&i<3){
    line(l*a,y,k*b,v,4,'#540e04');line(k*a,y,l*b,v,5,'#692006')
    girder(l*a,y,k*b,v,1.7);girder(k*a,y,l*b,v,1.7)
   }
  }
  if(j){girder(-a,y,a,y,2);girder(-a-1,y+6,a+1,y+6,1)}
  y=v
 }
}
for(const [y,w,h] of [[1170,253,82],[705,113,58],[376,74,48]]){
 rect(-w/2,y,w,h,'#301e1c')
 for(let i=4;i<w-4;i+=7)rect(i-w/2,y+7,5,h-16,r()<.26?'#4d3326':'#ffc96f')
 for(let k of [0,h-6,h*.64]){
  rect(-w*.54,y+k-3,w*1.08,9,'#fc5209')
  rect(-w*.54,y+k,w*1.08,4,'#ffefb0')
 }
 glow(0,y,w,'#ff96033a')
}
for(let i=0;i<14;i++){
 const w=3+i*1.32
 rect(-w,66+i*23,2*w,23,i%2?'#ffad3b':'#ff4715')
 rect(-w*.7,67+i*23,w*.46,22,'#fff5bc')
}
for(const y of [62,125,198,309,356,421,550,800,1137,1323,1480]){
 glow(0,y,y<350?41:y*.23,'#ff520440')
 beacon(-legs(y)*.8,y);beacon(legs(y)*.8,y)
}
}
tower()
c.restore()
for(let x=-110;x<4140;){
 const w=75+r()*168, gap=Math.abs(x+w*.5-2048)
 if(gap>w*.5+258)block(x,2160,w,790+r()*630,1)
 x+=w*.93
}
for(let x=-92;x<4100;){
 const w=65+r()*121
 block(x,2160,w,169+r()*328,1);x+=w*.87
}
for(let i=0;i<800;i++){
 const x=r()*4096,y=1920+r()*240
 glow(x,y,4+r()*22,r()>.6?'#ff852397':'#71eaff6a')
}
rect(0,1800,4096,360,grad(0,1800,0,2160,'#36617900','#42647b77'))
// Fade the skyline into the live storm dome, leaving the beacon untouched.
c.save();c.globalCompositeOperation='destination-out'
rect(0,0,4096,450,grad(0,0,0,450,'#000','#0000'))
c.restore()
// Four independent elevations, with office mullions, ducts and lit interiors.
for(let f=0;f<4;f++){
 c.save();c.translate(f*1024,2160)
 c.beginPath();c.rect(0,0,1024,1536);c.clip()
 rect(0,0,1024,1536,grad(0,0,1024,0,'#141922','#46464d','#0f1420'))
 const cold=f%2===0
 for(let j=0;j<5;j++){
  const y=j*235
  for(let i=0;i<8;i++){
   const x=i*128,lit=r()>.58
   rect(x+3,y+5,121,201,grad(0,y,0,y+205,...(lit?['#171f2b','#8da9b0','#ede5cb','#455662','#162236']:['#092438','#162634','#364e61','#1b2939','#0f131d'])))
   if(lit){
    rect(x+28,y+56,72,5,'#fff7dd')
    for(let q=0;q<6;q++)rect(x+7+104*r(),y+117+50*r(),r()*26+3,62,'#071020db')
   }
   for(let h=0;h<15;h++)rect(x+4,y+h*12+9,120,2,'#080e1c4d')
   rect(x,y,6,228,'#0a0f17');rect(x+6,y,2,226,'#697583')
   rect(x,y+189,128,46,'#0d1520');rect(x,y+189,128,3,'#50616e')
  }
  if(!cold){
   for(let y0=y+109;y0<y+185;y0+=11)rect(0,y0,1024,3,'#151822')
   for(let k=0;k<29;k++)rect(k*36,y+106,4,90,'#242531')
   for(let k=0;k<3;k++){
    const x=622+k*107
    rect(x,y+119,102,69,'#59616b')
    for(let j=0;j<14;j++)rect(x+6,y+126+j*4,90,2,'#0e1821')
   }
  }
 }
 for(let k=0;k<6;k++){
  const x=170*k
  rect(x,1168,170,368,'#0a0c14')
  rect(x+8,1194,155,311,grad(0,1188,0,1515,...(cold?['#163443','#6ea6ab','#e5ece1','#478597','#121c2b']:['#391706','#ba5721','#f7ad48','#863d10','#211008'])))
  if(f===2||k===2||k===3){
   rect(x+10,1202,148,302,grad(x,0,x+160,0,'#060d1bed','#14283fb0','#0b0e19e9'))
   for(let j=0;j<4;j++)rect(x+22+j*32,1223+j*5,12,4,'#faecdd')
   rect(x+18,1370,135,8,cold?'#56cdb9':'#d75c27')
   if(k===2||k===3)rect(x+(k===2?134:27),1350,6,74,'#f5cc99')
   if(f===2&&k<2)text(x+80,1415,28,'#a2e0ed',k?'DINER':'24H')
  }else for(let j=0;j<3;j++){
   for(let i=0;i<12;i++){
    let y=1279+j*88
    const h=r()*36+16
    rect(x+15+i*12,y-h,9,h,r()<.37?'#f0d9ac':'#261509')
    rect(x+15+i*12,y-18,8,10,'#b35523')
   }
   rect(x+8,1279+j*88,154,8,'#201a1a')
  }
  rect(x+8,1194,154,311,grad(x+8,0,x+162,0,'#00091eee','#1a365066','#2c668330','#081522bb'))
  rect(x+15,1198,140,5,'#ffe8b8')
  glow(x+86,1211,113,cold?'#89fbff61':'#ff89209c')
  rect(x,1194,5,328,'#4a4c51')
 }
 rect(0,1060,1024,128,'#100f16')
 const hue=['#89d8ff','#ffae52','#cfefea','#ff4730'][f]
 text(512,1151,75,hue,['青山書房   BOOKS','炭火焼　とり吉','ROPPONGI  24','六本木　酒場'][f])
 rect(0,1182,1024,4,hue)
 c.restore()
}
for(let i=0;i<4;i++){
 const x=i*512,col=['#fa3641','#3095ff','#ffd88e','#72ffdc'][i]
 rect(x,3696,512,400,'#101421')
 rect(x+5,3701,502,390,col);rect(x+12,3708,488,376,'#12151b')
 c.save();c.translate(x+256,3896);c.scale(1,1)
 text(0,40,119,col,['六本木','カラオケ','居酒屋','薬局'][i]);c.restore()
}
rect(2048,3696,2048,400,'#0b493f')
rect(2060,3707,2024,378,'#e5f9e6');rect(2070,3717,2004,358,'#094338')
text(3060,3910,119,'#f4fff2','←  渋谷　　六本木  ↑　　赤坂  →')
text(3060,4025,58,'#f4fff2','Shibuya                 Roppongi                 Akasaka')
const dst='production/concepts/v21/roppongi.webp'
execFileSync('magick',['png:-','-quality','96',dst],{input:canvas.toBuffer('image/png')})
for(const [f,w] of [['preview-',1024],['mobile/',2048]])
 execFileSync('magick',[dst,'-resize',String(w),'-quality','92','production/concepts/v21/'+f+'roppongi.webp'])
