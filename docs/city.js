import {main,city,art,canvas,tex,store,far,train,PI,rnd,clamp,group,xy,flat,light,rod,box,glow,smooth} from './engine.js'
const outdoor=group(city),building=group(city),station=group(city),asphalt=group(main),S=PI/2
export const doorZ=-6.7
const mat=0x243842, edge=0x5c7479,steel=0x142631
const rect=(x,y,w,h)=>[x/1536,y/1024,(x+w)/1536,(y+h)/1024]
const road=tex(canvas(768,768,(g,w,h)=>{
 const noise=Array.from({length:65536},rnd)
 function f(x,y,s){
   x/=s;y/=s;let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
   const n=(x,y)=>noise[((x&255)+(y&255)*256)]
   return ((1-a)*n(i,j)+a*n(i+1,j))*(1-b)+(n(i,j+1)*(1-a)+a*n(i+1,j+1))*b
 }
 let im=g.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let i=4*(y*w+x),k=f(x,y,32)*.35+f(x,y,13)*.3+f(x,y,74)*.45+rnd()*.17
   let detail=rnd()-.5,rough=clamp((k-.39)*1.4,.06,.72)
   im.data[i]=clamp(rough*.8+detail*.21)*255;im.data[i+1]=128+(f(x+100,y,7)-.5)*65+detail*84;im.data[i+2]=128+(f(y*2,x,5)-.5)*82+(rnd()-.5)*55
   if((x>66&&x<74||x>694&&x<702)&&rnd()>.18)im.data[i]=230+rnd()*25
   im.data[i+3]=255
 }
 g.putImageData(im,0,0)
 for(let i=0;i<600;i++){
   let x=rnd()*w,y=rnd()*w,r=rnd()*6+1
   g.strokeStyle='rgba(60,120,205,.67)';g.beginPath();g.arc(x,y,r,0,2*PI);g.stroke()
 }
}))
function label(text,bg,fg,vertical=false,style=0){
 return tex(canvas(vertical?140:512,vertical?128*text.length:120,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h)
   c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(5,5,w-10,h-10)
   c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='900 '+(vertical?103:Math.min(88,450/text.length))+'px '+(style?'serif':'sans-serif')
   c.shadowColor=fg;c.shadowBlur=8
   if(vertical)[...text].forEach((v,i)=>c.fillText(v,w/2,(i+.52)*128,128));else c.fillText(text,w/2,h*.54,w-25)
   c.shadowBlur=0
   let v=c.createLinearGradient(0,0,w,0);v.addColorStop(0,'#05080b70');v.addColorStop(.2,'#0000');v.addColorStop(.83,'#0000');v.addColorStop(1,'#05080b80');c.fillStyle=v;c.fillRect(0,0,w,h)
   for(let i=0;i<w*h*.03;i++){c.fillStyle='rgba(0,0,0,'+rnd()*.34+')';c.fillRect(rnd()*w,rnd()*h,1,2)}
 }))
}
const tile=tex(canvas(512,512,(g,w,h)=>{
 for(let x=0;x<8;x++)for(let y=0;y<8;y++){
   g.fillStyle='hsl(199,10%,'+(73+rnd()*13)+'%)';g.fillRect(x*64,y*64,64,64)
   g.strokeStyle='#45545a';g.lineWidth=1.4;g.strokeRect(x*64,y*64,64,64)
 }
 for(let n=0;n<26000;n++){g.fillStyle='rgba(0,0,0,'+rnd()*.24+')';g.fillRect(rnd()*w,rnd()*h,2,2)}
}))
const glowBall=tex(canvas(256,256,g=>{
 const gr=g.createRadialGradient(126,129,28,128,128,128);gr.addColorStop(0,'#ffe68e');gr.addColorStop(.56,'#ff4219');gr.addColorStop(1,'#a20b09')
 g.beginPath();g.ellipse(128,128,112,123,0,0,PI*2);g.clip();g.fillStyle=gr;g.fillRect(0,0,256,256)
 for(let h=0;h<=256;h+=9){g.fillStyle='#35050044';g.fillRect(0,h,256,2)}
 g.font='bold 117px serif';g.textAlign='center';g.fillStyle='#2a0101';g.fillText('酒',128,167)
}))
for(let i=-5;i<4;i++){
 let o=flat(asphalt,0,0,i*10,10,10,road,0xffffff,2);o.noReflect=true
}
function skyline(x,z,ry){
 const p=group(outdoor,x,0,z);p.rotation.y=ry
 const o=xy(p,0,6.2,0,48,27,far);o.gain=1.5
}
skyline(0,-44,0);skyline(0,32,PI)
function sign(parent,x,y,z,dir,text,bg,fg,sz=1){
 const h=sz*text.length*.92,p=group(parent,x,y+h*.5,z),cold=bg.startsWith('#0')||bg.startsWith('#1')
 box(p,0,0,0,sz+.074,h+.07,.23,0x34404a)
 const pic=label(text,bg,fg,true)
 for(let i of [-1,1]){
  xy(p,0,0,i*.118,sz,h,pic,0xffffff,i<0?PI:0).gain=1.13
  box(p,dir*(sz*.5+.14),h*.37*i,0,.42,.07,.12,mat)
  light(p,0,0,i*.21,sz*2.1,h*1.53,cold?0x219cff:0xff2222,.22)
 }
}
function lamp(x,z,d){
 const p=group(outdoor,x,0,z)
 rod(p,[0,0,0],[0,5,0],.078,0x425564,8,.043)
 for(let h of [.23,1.1,3.2,4])rod(p,[0,h,0],[0,h+.14,0],.086,0x6d8289)
 rod(p,[0,5,0],[-d*.38,5.27,0],.047,mat)
 rod(p,[-d*.38,5.27,0],[-d*1.23,5.27,0],.044,mat)
 rod(p,[-d*1.23,5.27,0],[-d*1.23,5,0],.046,mat)
 const a=-d*1.23
 rod(p,[a,4.92,0],[a,5.16,0],.32,0x405863,12,.08)
 rod(p,[a,4.85,0],[a,4.93,0],.23,0xffffff,12,.25)
 light(p,a,4.84,0,3,3,0x99dfff,.92)
 light(p,a,4.84,0,5,.11,0xc3edff,.76)
 light(p,a,3.65,0,2,5,0x99dfff,.14)
}
function details(p,i){
 // Drain pipes, deep window ledges, condenser grates and wiring.
 box(p,0,4.4,-.106,4.4,8.8,.2,mat)
 for(const x of [-2.14,2.11]){
  rod(p,[x,0,.08],[x,14.5,.08],.063,0x475359)
  for(let h=1;h<9;h+=2.3)rod(p,[x,h,.08],[x,h+.075,.08],.081,edge)
 }
 for(let h of [3.62,6.55,9.77,12.8]){
  box(p,0,h,.11,4.33,.078,.27,mat)
  if((i+h|0)%2)continue
  box(p,-1.42,h+.39,.24,.95,.68,.44,mat)
  xy(p,-1.42,h+.39,.469,.94,.68,store,0xbab9c2,0,rect(828,131,78,60))
 }
}
const flickers=[]
function facade(x,z,id,index,d){
 const p=group(outdoor,x,0,z);p.rotation.y=-d*S
 const l=[0,295,619,926,1243,1536]
 const t=rect(l[id]+1,0,l[id+1]-l[id]-2,1023)
 xy(p,0,4.5,0,4.42,9,store,id===2?0xb7daea:0xdfeaf5,0,t)
 for(let j=0;j<3;j++)xy(p,0,11.02+j*4.03,0,4.42,4.05,store,j?0x688191:0x9babbb,0,rect(l[(id+1)%5],0,285,441))
 details(p,index)
 if(id===1||id===3){
   box(p,0,3.26,.38,4.34,.15,.77,0x24191b)
   xy(p,0,3.23,.78,4.36,.28,store,0xffffff,0,rect(id===1?312:940,id===1?589:655,275,34))
   for(let j=0;j<(id===1?5:2);j++){
     const x=id===1?j*.79-1.58:1.7-j*3.42
     rod(p,[x,2.37,.68],[x,3.25,.68],.09,0x341d18)
     xy(p,x,2.81,.79,.56,.73,glowBall,0xffffff,0,undefined,1)
     light(p,x,2.76,.88,1.7,2,0xff360e,.43)
   }
   light(p,0,1.49,.61,3,3.6,0xf4511d,.14)
 }
 if(id===2||id===4){
   let c=light(p,0,2.87,.51,3.6,2.5,id===2?0xa0dcff:0xee165a,.33);if(index%2)flickers.push(c)
   box(p,0,3,.18,4.35,.085,.41,mat)
   xy(p,0,2.91,.41,3.8,.035,0,id===2?0xe1ffff:0xefa1f0)
 }
 if(index%2===0){
   const q=group(p,1.42,0,1);q.rotation.y=(rnd()-.5)*1.1
   box(q,0,.56,0,.68,1.1,.14,0x541e12)
   xy(q,0,.61,.08,.6,.94,store,0xffe3b2,0,rect(986,791,92,169))
   box(q,0,.04,0,.8,.08,.47,mat)
 }
}
const signs=[['カラオケ','#d20a19','#fff5dc'],['麺処','#fff1cf','#400903'],['居酒屋','#b90713','#fff2ce'],['ホテル','#081e39','#b4eaff'],['ゲーム','#00639c','#e0ffff'],['まんが','#0c324a','#5fcfff'],['焼肉','#b21113','#ffe688'],['薬','#ffe6b5','#da2118'],['喫茶店','#0e112c','#15deff']]
for(let d of [-1,1]){
 for(let i=-7;i<=9;i++){
   const z=doorZ+4.4*i,shop=d===1&&i===0
   let id=(i*7+40+(d<0?1:3))%5
   if(d<0&&i===1)id=3
   if(!shop)facade(d*(5.32+rnd()*.35),z,id,i,d)
   if(i%3!==0||d===-1){
     const signIdx=i===0&&d<0?0:i===-1&&d>0?4:i===1&&d>0?3:(i*5+d+45)%9
     sign(outdoor,4.58*d,i===1?3.35:2.67+rnd()*.67,z-1.75,d,...signs[signIdx],i===0?1.05:.77+rnd()*.25)
   }
   if(i%2===0)sign(outdoor,4.81*d,8.45+rnd(),z+1.2,d,...signs[(i*2+40)%9],.88)
   if(!shop){
    const q=box(outdoor,d*4.94,.025,z,1.49,.07,4.404,0x525865,tile)
    box(outdoor,d*4.19,.045,z,.08,.097,4.394,edge)
   }
   if((i+(d<0?1:0))%3===0)lamp(4.02*d,z-1.99,d)
   if(i%3===0){
     for(let k=0;k<4;k++){
      let a
      for(let j=0;j<=14;j++){
        let s=j/14,v=[-5.32+s*10.65,7.65+k*.37-(1.2+k*.21)*4*s*(1-s),z+2*k*s]
        if(a)rod(outdoor,a,v,.014+(k===0?.015:0),0x08141a,4)
        a=v
      }
     }
   }
 }
}
for(let i=0;i<110;i++){
 let x=(rnd()-.5)*8,z=(rnd()-.6)*40
 if(Math.abs(x)<1&&Math.abs(z)<3)continue
 let f=flat(outdoor,x,.01,z,.08+rnd()*.16,.14+rnd()*.26,store,0x8d8e82)
 f.rotation.z=rnd()*PI*2
 for(let k=0;k<4;k++){f.vertices[k*6+3]=.02+(k%3?.045:0);f.vertices[k*6+4]=.71+(k>1?.1:0)}
}
// Right-side shop with a working entrance, stairs and platform.
building.position.set(5.33,0,doorZ);building.rotation.y=-S
const shop=building
for(let d of [-1,1]){
 box(shop,1.72*d,1.6,-.1,.99,3.2,.25,steel)
 xy(shop,1.72*d,1.58,.031,.99,3.13,store,0x85a8bc,0,rect(d>0?825:630,664,77,354))
 box(shop,1.21*d,1.53,.04,.1,3.08,.24,edge)
}
xy(shop,0,9.71,-.01,4.48,13,store,0xb4dcff,0,rect(620,0,298,571))
box(shop,0,3.26,.29,4.54,.97,.62,0x214254)
xy(shop,0,3.27,.612,4.42,.84,label('みどり商店','#123e3b','#cbffdf'))
light(shop,0,3.23,.77,5.4,2,0x44ffba,.4)
xy(shop,0,2.625,.07,2.37,.29,label('地下鉄  渋谷駅','#003d30','#edfff3'))
const doors=[]
for(let d of [-1,1]){
 const p=group(shop);doors.push(p)
 box(p,0,1.24,0,1.195,2.48,.085,0x66787c)
 xy(p,0,1.24,.046,1.14,2.41,store,0x526576,0,rect(d>0?760:637,705,121,292))
 box(p,0,1.07,.05,1.19,.098,.02,0x00b793)
 box(p,-d*.53,1.22,.09,.039,.4,.065,0xc0d3d9)
}
const lock=xy(shop,0,1.53,.18,1.14,.4,label('封 鎖 中','#8b050a','#ffeeba'))
const guide=light(shop,0,1,.45,3,4,0x32ffc1,.47)
const shelf=tex(canvas(384,512,(g,w,h)=>{
 g.fillStyle='#171719';g.fillRect(0,0,w,h)
 for(let j=0;j<5;j++){
   for(let i=0;i<14;i++){
    const x=i*27.4,y=j*101+91,k=48+rnd()*31
    g.fillStyle=['#d18417','#008960','#e5e1cf','#a21b13','#164577'][rnd()*5|0];g.fillRect(x+1,y-k,25,k);g.fillStyle='#fff7dd';g.fillRect(x+4,y-k+11,18,11);g.fillRect(x+4,y-23,14,4)
   }g.fillStyle='#bcb8a7';g.fillRect(0,j*101+91,w,8)
 }
}))
for(let d of [-1,1]){
 box(shop,d*2.21,1.69,-2.9,.12,3.41,6,0x819091,tile)
 for(let i=0;i<3;i++){
  box(shop,d*1.81,1,-1.4-i*1.45,.59,2,1.47,0x5d645e)
  xy(shop,d*1.505,1.07,-1.4-i*1.45,1.42,1.8,shelf,0xa9a691,-d*S)
 }
 box(shop,d*1.82,.93,-5.56,1,3.93,.32,0x545957,tile)
 const stairWall=box(shop,d*1.44,-1.08,-8.08,.2,4.8,5.77,0x577272,tile);stairWall.rotation.x=-.49
 rod(shop,[d*1.25,.99,-5.43],[d*1.25,-1.9,-10.8],.047,0xceac76)
}
box(shop,0,3.14,-3,4.4,.12,6.1,0x647175,tile)
flat(shop,0,.014,-2.72,4.4,5.49,tile,0x777e79)
for(let i=0;i<16;i++){
 const h=-i*.18,z=-5.45-i*.33
 box(shop,0,h-.1,z-.155,2.8,.2,.36,0x454c4c)
 box(shop,0,h,z-.3,2.8,.024,.041,0xe4b653)
}
const roof=box(shop,0,1.63,-8.06,3,.2,6.11,0x374a55,tile);roof.rotation.x=-.49
for(let i=0;i<5;i++){
 let z=-1-i*2.2,y=i<=2?2.965:3-(i-2)*1.19
 box(shop,0,y,z,1.3,.07,.21,0xdcfff9);light(shop,0,y-.11,z,3.2,1.55,0x9affee,.48)
}
xy(shop,0,2.25,-5.2,2.82,.52,label('避難所  B1  ↓','#075140','#ecffdb'))
station.position.set(5.33,-2.88,doorZ);station.rotation.y=-S
for(let i=-4;i<=4;i++){
 let x=i*5.93
 xy(station,x,1.84,-16.8,5.95,3.96,train)
 flat(station,x,0,-13.54,5.95,5.96,tile,0x83817c)
 box(station,x,3.54,-13.5,5.96,.1,6.5,0x3b4142,tile)
 box(station,x,.016,-15.88,5.95,.028,.32,0xe8ae35)
 box(station,x,3.32,-14.3,3,.063,.27,0xffedb8)
 light(station,x,2.6,-15,6,4,0xff9447,.18)
 if(i)box(station,x*.58,1.76,-12.83,.66,3.52,.6,0x86a199,tile)
}
xy(station,0,2.79,-13,3,.58,label('渋谷    SHIBUYA','#0a5448','#e8fff0'))
export function environment(time,open,x){
 const s=smooth(open)
 doors.forEach((o,i)=>o.position.x=(i?1:-1)*(.6+1.21*s))
 guide.opacity=(.37+Math.sin(time*3)*.12)*s;lock.visible=open<.08
 asphalt.visible=outdoor.visible=x<6.3;station.visible=x>7
 for(let f of flickers)f.opacity=.28+.16*(Math.sin(time*13)>.93)
}
export const floorAt=x=>-2.88*clamp((x-10.78)/5.28)
