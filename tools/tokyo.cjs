// node tools/tokyo.cjs path/to/originals   -- ImageMagick, @napi-rs/canvas
// The filenames, photographers and source licences are in docs/flight/credits.html.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {execFileSync}=require('node:child_process')
const {join}=require('node:path')
const root=process.argv[2],art='docs/art/',base=art+'chapter04/'
const source=name=>join(root,name+'.jpg')
const convert=(...args)=>execFileSync('magick',args)
function exportLevel(name,input,...ops){
 const f=name+'.webp'
 convert(input,...ops,'-strip','-quality','91',base+f)
 for(const [dir,w] of [['mobile/',2048],['',name==='cement'?512:1024]])
  convert(base+f,'-resize',String(w),'-quality','89',art+dir+f)
}
function project(name,canvas){
 const path=join(root,name+'.png')
 require('node:fs').writeFileSync(path,canvas.toBuffer('image/png'))
 exportLevel(name,path)
}
async function skyline(){
 // Night exposure for a blue-hour plate. Keep the tungsten lattice apart
 // from the cooler skyline, retaining the original photographic silhouette.
 const canvas=createCanvas(4096,2304),c=canvas.getContext('2d')
 c.drawImage(await loadImage(source('mori36')),0,0,4096,2304)
 const frame=c.getImageData(0,0,4096,2304),d=frame.data
 for(let i=0;i<d.length;i+=4){
  const x=i/4%4096,y=i>>14,r=d[i],g=d[i+1],b=d[i+2]
  const glow=Math.max(0,Math.min(1,(r-b-12)/43))*(Math.abs(x-1321)<310?1:.5)
  const win=Math.max(0,(r-159)/96)**2
  const night=.135+.104*Math.min(y/1400,1)+.41*win
  d[i]=r*(night*.66+glow*1.34)+74*win
  d[i+1]=g*(night+glow*1.14)+57*win
  d[i+2]=b*(night*1.3+glow*.45)+46*win
 }
 c.putImageData(frame,0,0)
 project('roppongi',canvas)
}
async function main(){
 if(process.argv[3]==='cabin')return cabin()
 if(process.argv[3]==='neon')return neon()
 exportLevel('aerial',source('mori32'),'-crop','4096x2304+460+1071','+repage')
 for(const [file,key] of Object.entries({n0:'hakata',n14:'karaoke',n24:'marche',n30:'bars',cement:'cement'}))
  exportLevel(key,source(file),'-resize','4096x4096>')
 await skyline()
}
main().catch(e=>{console.error(e);process.exitCode=1})
// Four square UV islands. Bake the wet glazing, stitched trim, insulated
// bulkhead, and painted sliding panel at native resolution before export.
async function cabin(){
 const canvas=createCanvas(4096,4096),c=canvas.getContext('2d')
 let state=224
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const rect=(x,y,w,h,fill,r=0)=>{
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 const grad=(y,h,...colors)=>{
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f))
  return g
 }
 const bolt=(x,y,r)=>{
  for(const [size,col,dy] of [[1.32,'#060914',3],[1,'#adb0ab',0],[.87,'#353f45',2],[.57,'#13181d',1]]){
   c.fillStyle=col;c.beginPath();c.arc(x,y+dy,r*size,0,2*Math.PI);c.fill()
  }
 }
 const img=async n=>loadImage(source(n))
 const leather=await img('fabric_leather_012')
 const fabric=await img('denim_fabric_042')
 const tokyo=await img('mori32')
 c.drawImage(fabric,2048,0,2048,2048)
 c.drawImage(leather,0,2048,2048,2048)
 const frame=c.getImageData(0,0,4096,4096),d=frame.data
 for(let y=0;y<4096;y++)for(let x=0;x<4096;x++){
  const i=(4096*y+x)*4,l=(d[i]*.3+d[i+1]*.56+d[i+2]*.14)
  const noise=(random()-.5)*11
  let a
  if(y<2048){
   if(x<2048)continue
   a=l*.37+noise+(x%4<2?4:-4)+(y%5<2?4:-4)
   d[i]=a*.86;d[i+1]=a;d[i+2]=a*1.17
  }else if(x<2048){
   const s=(x+y+12*Math.sin(y/138)+5*Math.sin(x/54))*Math.PI/380
   const t=(x-y+6*Math.cos(y/155))*Math.PI/380
   const f=Math.abs(Math.sin(s)*Math.sin(t))
   const q=Math.pow(f,.34),top=Math.exp(-(y-2048)/480)
   a=(l*.52+noise)*(.24+.76*q)+14*Math.sin(2*s+2*t)*q+11*Math.sin(2*s-2*t)*q
   if(f<.027&&x%18<9)a+=22
   d[i]=a*(.67+1.96*top);d[i+1]=a*(.8+.87*top);d[i+2]=a*(1+.21*top)
  }else{
   a=187+noise+25*Math.sin((y-2048)/612)-44*((y-2048)/2048)**6
   d[i]=a*.96;d[i+1]=a*.99;d[i+2]=a;d[i+3]=255
  }
 }
 c.putImageData(frame,0,0)
 for(const x of [2165,2184,3960,3979]){
  c.setLineDash([19,11]);c.lineWidth=6;c.strokeStyle='#c6b290'
  c.beginPath();c.moveTo(x,0);c.lineTo(x,2048);c.stroke()
 }
 c.setLineDash([])
 for(const x of [0,1930]){
  rect(x,2048,118,2048,'#11191d')
  rect(x+11,2048,89,2048,grad(2048,2048,'#997452','#41484e','#18252d'))
  for(let y=2120;y<4096;y+=174)bolt(x+55,y,15)
 }
 rect(0,0,2048,2048,'#10141c')
 for(const [a,col] of [[28,'#60646b'],[33,'#212932'],[100,'#05070c'],[136,'#717984'],[140,'#131822'],[168,'#010810']])
  rect(a,a,2048-2*a,2048-2*a,col,384-a)
 for(let x=290;x<1830;x+=149)for(let y of [68,1980]){bolt(x,y,12);bolt(y,x,12)}
 c.save();c.beginPath();c.roundRect(186,186,1676,1676,200);c.clip()
 c.filter='blur(12px)';c.drawImage(tokyo,1970,1470,1690,1690,180,180,1676,1676);c.filter='none'
 rect(180,180,1690,1690,grad(180,1690,'#2955778f','#14274536','#090e1c92'))
 for(let i=0;i<6500;i++){
  const x=random()*2048,y=random()*2048,r=.4+random()**6*6
  rect(x,y,1.65*r,r*2.6,'#050c1a9a',r*.74)
  rect(x,y+.46*r,1.3*r,.7*r,'#b9edffba',r*.3)
  if(r>5.1)rect(x,y-r*random()*36,1.1,35*r,'#b9dcff44')
 }
 c.restore()
 // The sill stripe meets the original Meshy airframe at both ends.
 c.save();c.translate(2048,2048)
 c.fillStyle=grad(1680,390,'#1a3556','#0e223d','#061321')
 c.beginPath();c.moveTo(0,1741);c.lineTo(2048,1668);c.lineTo(2048,2048);c.lineTo(0,2048);c.fill()
 c.fillStyle=grad(1510,230,'#ea4a17','#de581a','#ca3814')
 c.beginPath();c.moveTo(0,1688);c.lineTo(2048,1510);c.lineTo(2048,1644);c.lineTo(0,1721);c.fill()
 c.fillStyle='#122846';c.font='bold 155px "Noto Sans CJK JP"'
 c.fillText('警 視 庁',365,1397);c.font='bold 154px sans-serif';c.fillText('POLICE',1216,1394)
 for(const x of [131,1050]){
  for(const [r,col] of [[26,'#f1e8d7'],[22,'#697278'],[17,'#11151b'],[4,'#3e3e43'],[0,'#070e16']])
   rect(x-r,156-r,860+2*r,827+2*r,col,99+r)
  c.save();c.beginPath();c.roundRect(x+25,181,810,777,83);c.clip()
  c.drawImage(tokyo,x===131?80:1100,1320,1030,1090,x,152,850,860)
  rect(x,156,860,827,grad(156,827,'#1e2c3ae1','#060e16eb','#15191de1'))
  c.rotate(-.28)
  rect(x-350,510,1490,241,grad(510,241,'#66859e00','#8396b329','#afb9cc08'))
  c.restore()
 }
 c.restore()
 for(let i=2100;i<4040;i+=82)for(let j of [2096,4048]){bolt(i,j,6);bolt(j,i,6)}
 project('airliner',canvas)
}
function neon(){
 const canvas=createCanvas(4096,4096),c=canvas.getContext('2d')
 c.fillStyle='#0c0f16';c.fillRect(0,0,4096,4096)
 c.textAlign='center';c.textBaseline='middle'
 const texts=['六本木','カラオケ','焼肉','居酒屋','薬局','串焼き','ホテル','寿司']
 texts.forEach((s,i)=>{
  const x=i*512,col=['#ff1709','#008eff','#ff4729','#ffe8ac','#04dfb3','#ffb43f','#a595ff','#fd475f'][i]
  c.save();c.beginPath();c.rect(x,0,512,3000);c.clip()
  c.strokeStyle='#585356';c.lineWidth=9;c.strokeRect(x+11,12,490,2976)
  c.fillStyle='#121820';c.fillRect(x+32,36,448,2928)
  c.shadowColor=col;c.strokeStyle=col;c.lineWidth=7;c.shadowBlur=60
  c.strokeRect(x+47,70,418,2860)
  c.font='360px "Noto Sans CJK JP"'
  for(const [j,t] of [...s].entries()){
   c.save();c.translate(x+256,1500+(j+.5-s.length/2)*2490/s.length)
   c.scale(1,Math.min(2,2000/s.length/370));c.strokeStyle='#fff4db'
   for(const b of [132,69,29,15]){c.shadowBlur=b;c.fillStyle=b>20?col:'#fff8dc';c.fillText(t,0,0)}
   c.restore()
  }
  c.restore()
 })
 c.fillStyle='#0a4434';c.fillRect(0,3000,4096,1096)
 c.lineWidth=19;c.strokeStyle='#c7e2d6';c.strokeRect(46,3048,4004,1000)
 c.fillStyle='#eff8ef'
 for(const [i,dir,en] of [[0,'← 渋谷','Shibuya'],[1,'六本木 ↑','Roppongi'],[2,'赤坂 →','Akasaka']]){
  const x=(i+.5)*4096/3
  c.font='bold 273px "Noto Sans CJK JP"';c.fillText(dir,x,3420)
  c.font='bold 172px sans-serif';c.fillText(en,x,3790)
 }
 project('neon',canvas)
}
