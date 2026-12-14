// Chapter 6, drawn directly at 4096². UV rectangles are read by scenery.js.
async function paintWard(){
const canvas=document.createElement('canvas'),n=4096
canvas.width=canvas.height=n
const c=canvas.getContext('2d'),tau=Math.PI*2
let seed=721
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function edge(x,y,w,h,col,k=3){c.lineWidth=k;c.strokeStyle=col;c.strokeRect(x,y,w,h)}
function wash(x,y,w,h,...colors){
 const g=c.createLinearGradient(x,y,x,y+h)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));rect(x,y,w,h,g)
}
function text(x,y,size,label,col='#d5eceb',align='center'){
 c.textAlign=align;c.textBaseline='middle';c.font='bold '+size+'px "Noto Sans CJK JP", sans-serif'
 c.fillStyle=col;c.fillText(label,x,y)
}
function halo(x,y,r,col){
 let g=c.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(x-r,y-r,2*r,2*r,g)
}
function frame(x,y,w,h){
 wash(x,y,w,h,'#34454b','#bccacc','#a1b2bb','#6d838d','#3d535a')
 edge(x,y,w,h,'#162b31',8);edge(x+7,y+7,w-14,h-14,'#eefbfd99')
 for(const dx of [19,w-19])for(const dy of [20,h-20]){
  rect(x+dx-5,y+dy-5,11,11,'#2d4347');rect(x+dx-3,y+dy-1,7,3,'#d1d2ba')
 }
}
rect(0,0,n,n,'#0b1924')
// Helipad deck
rect(0,0,2048,2048,'#39575b')
for(let i=0;i<16;i++){
 rect(i*128,0,2,2048,'#132734');rect(0,i*128,2048,1,'#163141')
 for(let j=0;j<16;j++)for(let dx of [5,123])for(let dy of [6,122])rect(i*128+dx,j*128+dy,2,2,'#bbccc0')
}
for(let i=0;i<650;i++)halo(190+1680*rng(),190+1680*rng(),25+rng()*161,rng()>.5?'#9bc3d629':'#0b191d5a')
c.save();c.translate(1024,1024)
for(let i=0;i<3;i++){
 c.beginPath();c.arc(0,0,[866,836,963][i],0,tau)
 c.strokeStyle=i===0?'#ffbe40':'#d1ded3';c.lineWidth=[38,10,6][i];c.stroke()
}
for(let i=0;i<36;i++){
 c.rotate(tau/36);rect(-4,783,8,i%3?26:46,'#f6c566')
}
rect(-338,-426,145,852,'#ecebe0');rect(193,-426,145,852,'#ecebe0');rect(-338,-79,676,158,'#ecebe0')
text(0,556,80,'T G H    •    0 7','#dde4de')
c.restore()
for(let i=0;i<42000;i++)rect(rng()*2048,rng()*2048,rng()*8,rng()*2.5,'#1c333952')
// Wall, aluminium emergency doors, rubber floor and a brushed trim
wash(0,2048,2048,1024,'#253238','#aab7b7','#d7dfd2','#a5b0ab','#819599','#17292b')
for(let i=0;i<4;i++){
 let x=i*512
 rect(x,2048,4,1024,'#263641');rect(x+4,2048,2,1024,'#afb9b1')
 for(let dy of [70,410,650,929]){
  for(let dx of [39,477]){rect(x+dx-5,2048+dy-5,10,10,'#4d6264');rect(x+dx-4,2048+dy-4,6,7,'#75817d')}
 }
}
rect(0,2630,2048,118,'#1d6569');rect(0,2759,2048,9,'#1d6569')
for(let x=0;x<2048;x+=4)rect(x,2912-rng()*535,2,160*rng(),'#19343725')
for(let y=3072;y<4096;y+=256)for(let x=0;x<1024;x+=256){
 frame(x,y,256,256);rect(x+5,y+5,246,246,'#586a71')
 edge(x+8,y+8,240,240,'#364048',2)
}
frame(1024,3072,1024,1024)
for(let i=0;i<2100;i++)rect(1024,3072+rng()*1023,1024,1,rng()>.47?'#0f162517':'#e9eeed11')
// Laboratory cabinetry, stainless roll shutters and glass shelves
for(let x=2048;x<4096;x+=1024){
 frame(x,0,1024,2048)
 for(let j=0;j<2;j++){
  let l=x+24+j*494
  frame(l,36,483,1280);wash(l+32,84,419,1146,'#324958','#609493','#244353','#0b1720')
  for(let k=0;k<4;k++){
   let y=375+k*275
   wash(l+34,y-225,415,221,'#a8eeff77','#06243355','#071823ee')
   let pos=l+46
   while(pos<l+362){
    let w=28+~~(rng()*41),h=57+rng()*134
    let col=['#cccfcc','#b2cfcb','#c48148','#6badae','#bbd6df'][~~(rng()*5)]
    wash(pos,y-h,w,h,col,'#3b565c');rect(pos+3,y-h+14,w-6,h*.37,'#9faeaa')
    rect(pos+w*.13,y-h-11,w*.74,19,rng()>.5?'#c77347':'#3c6869')
    for(let i=0;i<5;i++)rect(pos+9,y-h+19+i*4,w*.5,2,'#445761')
    pos+=w+7
   }
   wash(l+33,y,417,19,'#b9d5ce','#274553','#455557')
  }
  c.save();c.beginPath();c.rect(l+32,84,419,1146);c.clip();c.rotate(.29);rect(l+238,-1463,139,2560,'#a8efe619');c.restore()
  rect(l+38,85,6,1142,'#c7eff887');edge(l+32,84,419,1146,'#0b212b',8)
  frame(l+213,1255,87,24)
  for(let k=0;k<4;k++){const y=1342+161*k;frame(l,y,483,158);rect(l+152,y+36,179,20,'#1b2f38');rect(l+152,y+38,179,6,'#d3dfdc')}
 }
}
// Exit signs, stencilled landings and research suite
for(const [i,s] of ['東京総合病院','非常階段   ↓','中央研究室','隔離区画'].entries()){
 let y=2048+i*256
 wash(2048,y,1024,256,'#092932','#145367','#082234')
 edge(2058,y+10,1004,236,'#85bab4',4)
 text(2560,y+98,110,s)
 text(2560,y+197,42,['TOKYO GENERAL HOSPITAL','FIRE EXIT   /   STAIR B','RESEARCH   /   08','ISOLATION   •   07'][i],'#b4dfd3')
}
for(let i=0;i<4;i++){
 let x=3072+(i%2)*512,y=2048+(i>>1)*512
 rect(x,y,512,512,'#203a42');edge(x+9,y+9,494,494,'#96a5a0',7)
 text(x+256,y+187,232,(11-i)+'F');text(x+256,y+396,61,i===3?'研究室  →':'非常階段','#ffb280')
}
// An oscilloscope with distinct traces
for(let i=0;i<2;i++){
 let x=2048+i*1024,y=3072
 frame(x,y,1024,692);rect(x+23,y+24,978,622,'#041b21')
 text(x+59,y+82,49,i?'TGH   /   07     ARCHIVE':'ICU    /   08    MONITOR','#76d8cd','left')
 for(let k=0;k<3;k++){
  let yy=y+199+k*170,col=['#4cfedb','#8de0ef','#ffb655'][k]
  for(let j=0;j<30;j++)rect(x+56+22*j,yy-76,1,144,'#19403f')
  for(let j=0;j<7;j++)rect(x+56,yy-76+22*j,640,1,'#19403f')
  c.beginPath();c.strokeStyle=col;c.lineWidth=4
  for(let j=0;j<640;j++){
   let a=(j+20*k)%141-52
   c.lineTo(x+58+j,yy+9*Math.sin(.045*j+k)-(k?17*Math.sin(j*.022+k):70*Math.exp(-.028*a*a)-31*Math.exp(-.025*(a-9)**2)))
  }
  c.stroke();text(x+846,yy,126,['87','98','16'][k],col)
 }
 wash(x,3770,1024,326,'#162632','#596365','#758487','#344251')
 for(let i=0;i<48;i++){rect(x+27+i*20,3810,12,243,'#132531');rect(x+27+i*20,3810,3,243,'#64757b')}
}
const image=c.getImageData(0,0,n,n),pixels=image.data
for(let i=0;i<pixels.length;i+=4){
 let a=(rng()+rng()-1)*22
 for(let j=i;j<i+3;j++)pixels[j]+=a
}
c.putImageData(image,0,0)
return [4096,2048,1024].map(w=>{
 let copy=document.createElement('canvas');copy.width=copy.height=w
 let ctx=copy.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,0,0,w,w)
 return copy.toDataURL('image/webp',w===4096?.94:.9).split(',')[1]
})
}
