// node tools/roppongi.cjs --flight
// A 4096 by 2304 night plate. All blocks, roads, windows and haze
// are rendered at final pixel size. Share the street's tower proportions.
module.exports=({c,canvas,rect,grad,line,glow,r,noise,beacon,tower})=>{
 const W=4096,H=2304,pi=Math.PI
 rect(0,0,W,H,grad(0,0,0,H,'#122940','#07192e','#030f20'))
 const curve=y=>1670+Math.sin(y*.0034-1.9)*339-y*.182
 function poly(a,col){
  c.fillStyle=col;c.beginPath();for(let p of a)c.lineTo(...p);c.closePath();c.fill()
 }
 const lights=['#ffdda1','#b5f3ff','#f8ad5b','#fff8ec','#8fc5f7','#ffe8be']
 function city(x,y,w,h,s,hero=false){
  const d=w*(.25+r()*.37),u=(x-2048)*.00021*h,dx=w*.24
  const X=x+u,Y=y-h
  const a=[X,Y],b=[X+w,Y-d*.4],l=[X-dx,Y-d*.84],e=[X+w-dx,Y-d*1.24]
  const cool=r(),lit=.13+r()*.37
  function facade(x1,y1,x2,y2,k){
   const n=Math.max(2,Math.ceil(Math.abs(x2-x1)/(s*6))),m=Math.ceil(h/(s*10))
   c.save();c.transform((x2-x1)/n,(y2-y1)/n,-u/m,h/m,x1,y1)
   rect(0,0,n,m,grad(0,0,n,0,k?'#091724':'#112539','#061122',k?'#0b1a29':'#162638'))
   for(let i=0;i<n;i++){
    if(i%4===0)rect(i,0,.14,m,'#49709255')
    for(let j=0;j<m;j++){
     let a=r()
     const color=a<lit?(r()<.72?lights[Math.floor(cool*6)]:lights[Math.floor(r()*6)]):'#455f7b'
     c.globalAlpha=(a<lit?.22+r()*.75:r()*.27)*(k?.57:1)
     rect(i+.09,j+.21,.77,.53,color)
     if(hero&&a<lit)rect(i+.04,j+.7,.94,.07,'#fcf3c4')
    }
   }
   c.restore()
  }
  facade(...l,...a,1);facade(...a,...b,0)
  poly([a,b,e,l],grad(...l,...b,'#132d46','#071725','#224764'))
  line(...a,...b,s*.68,'#577f9d')
  for(let j=0;j<6;j++){
   const p=r()*.74,q=r()*.64,xx=X+p*w-q*dx,yy=Y-d*(p*.4+q*.84)
   rect(xx,yy-w*.061,w*.143,w*.064,'#08121d')
   rect(xx,yy-w*.086,w*.143,w*.031,'#2d455b')
  }
  if(hero||h>170&&r()<.18){beacon(...a);beacon(...e);if(hero)beacon(...b)}
  if(h>140&&r()<.38)glow(X+w*.5,Y+h*.72,98,'#1c76d840')
 }
 function highway(y,s){
  const x=curve(y),u=curve(y-18),w=89*s
  for(let [k,col] of [[1.2,'#030814'],[1,'#da843e'],[.94,'#443236'],[.74,'#975737'],[.71,'#342c34'],[.1,'#ed912b']])
   line(x,y+1,u,y-19,w*k,col)
  for(let i=0;i<10;i++){
   const d=r(),p=(i%2?1:-1)*w*(.12+Math.floor(r()*3)*.13)
   line(x+(u-x)*d+p,y-18*d,x+(u-x)*(d+.25)+p,y-18*d-4.5,s*1.6,i%2?'#fff3bf':'#ff4923')
  }
  if(y%36===0)for(let sign of [-1,1]){
   glow(x+sign*w*.45,y,s*67,'#ff721273')
   rect(x+sign*w*.45,y,s*3,s*3,'#ffe7ae')
  }
 }
 for(let y=0;y<=H+240;y+=18){
  const s=.27+y*.00061
  for(let j=0;j<4;j++){
   let x=r()*W
   line(x,y,x+290,y-48,3*s,'#9b604280')
   for(let i=0;i<28;i++)rect(x+i*10,y-i*1.64,2*s,2*s,lights[i%6])
  }
  for(let j=0;j<Math.max(1,1.3/s);j++)for(let x=-180+r()*62;x<W+200;){
   const w=(19+r()*46)*s,h=(15+r()**3*103)*s
   if(Math.abs(x+w*.5-curve(y))>w*.7+58*s)city(x,y+r()*14,w,h,s)
   x+=w+5*s
  }
  highway(y,s)
  if(y%126===0){
   let x=r()*W
   glow(x,y,112*s,'#ff732c6f')
   for(let i=0;i<26;i++)rect(x+42*r()-21,y+r()*18,4,3,'#ffeeae')
  }
  if(y===1260){
   for(let k=0;k<16;k++)if(k!==4&&k!==5&&k!==3)city(70+k*269,1260,99+r()*88,190+r()*392,1)
   c.save();c.translate(2980,66);c.scale(.84,.74)
   glow(0,1170,571,'#ff550746');tower();c.restore()
  }
  if(y===2016){
   for(let x of [60,2080,3580,3920])city(x,y,205+r()*95,340+r()*397,1.41,true)
  }
 }
 city(220,2710,578,1460,2,true);city(589,2770,349,1010,1.66,true)
 city(3364,2570,382,764,1.63,true)
 const field=c.getImageData(0,0,W,H),p=field.data
 const layers=[510,215,98,48,21,9,4].map(noise)
 for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
  let fog=0
  for(let j=0,w=1;j<layers.length;j++,w*=.66)fog+=layers[j](x,(y+x*.13)*1.3)*w
  const a=Math.max(0,fog+.21)**2*(.64+.36*Math.cos(.003*x))+.47*(1-y/H),n=(r()-.5)*7
  p[k]+=15*a+n;p[k+1]+=49*a+n;p[k+2]+=75*a+n
 }
 c.putImageData(field,0,0)
 const {execFileSync}=require('child_process'),base='production/concepts/v21/',m=base+'aerial.webp'
 execFileSync('magick',['png:-','-crop','4096x2304+0+0','+repage','-quality','97',m],{input:canvas.toBuffer('image/png')})
 for(let [name,w] of [['preview',1024],['mobile/aerial',2048]])
  execFileSync('magick',[m,'-resize',String(w),'-quality','94',base+name+'.webp'])
}
