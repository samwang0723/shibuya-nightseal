import {lacquer} from './oda.js?v=15'
import {patrol} from './patrol.js?v=15'
// A continuous walk in the local frame of the platform. Local X runs
// along the route, local Z is the passenger's right. Y=0 at street level.
import {box,city,main,view,group,xy,flat,mesh,art,tex,rod,light,glow,PI,cam,smooth} from './engine.js?v=15'
import {road,storm} from './city.js?v=15'
import {surfaces} from './interior.js?v=15'
import {transferHall} from './arrival.js?v=15'
import {witness} from './witness.js?v=15'
import {flights,tread,riser,stairs,height,top,shots,streetAction} from './avenue-path.js?v=15'
const U=PI/2,{sin,cos,min,max}=Math
const paint=tex(art.keyaki)
const rect=(a,b,c,d)=>[a/4096,b/4096,c/4096,d/4096]
const stone=rect(5,1353,2033,2714),a2=rect(2053,1353,4090,1626),ticket=rect(2053,1648,4090,1920)
const hills=rect(2053,1940,4090,2167),mark=rect(2055,2190,3073,2718)
const office=rect(3043,3,4094,1330)
const steel=0x839198
function surface(p,x,y,z,w,h,uv,tint=0xffffff,tx=paint){
 const patch=xy(p,x,y,z,w,h,tx,tint,0,uv)
 patch.rotation.x=-U
 return patch
}
function sign(p,x,y,z,w,uv,h=w*.139){
 box(p,x,y,z,.117,h+.049,w+.045,0x1b2730)
 xy(p,x-.063,y,z,w,h,paint,0xfff8ec,-U,uv).gain=1.18
}
function stairsWell(p,start,h,last){
 const len=stairs*tread
 for(let i=0;i<stairs;i++){
  const x=start+tread*i,y=h+(i+1)*riser
  surface(p,x+tread/2,y,2.01,tread+.004,3.07,stone,0x939eab)
  xy(p,x,y-riser/2,2.01,3.07,riser+.003,paint,0x929fa3,-U,stone)
  box(p,x+.022,y+.003,2.01,.047,.012,3.064,0xded3ad)
  box(p,x+.091,y+.003,2.01,.016,.011,3.064,0x233043)
  box(p,x+.161,y+.007,2.01,.142,.012,.202,0xd6aa53)
 }
 for(const d of [-1,1]){
  const z=2.01+d*1.541
  for(let i=0;i<3;i++){
   const x=start+len*(i+.5)/3
   xy(p,x,h+.5*height+(last?0:1.4),z,len/3+.004,last?3.2:6.42,paint,0xbcc4bd,d<0?0:PI,stone)
  }
  for(const r of [.775,.96]){
   const Z=z-.116*d
   rod(p,[start-.36,h+r,Z],[start,h+r,Z],.027,steel,12)
   rod(p,[start,h+r,Z],[start+len,h+r+height,Z],.027,0xdce0df,12)
   rod(p,[start+len,h+r+height,Z],[start+len+.428,h+r+height,Z],.027,steel,12)
   for(let i=0;i<=6;i++){
    const x=start+len*i/6,y=h+r+height*i/6
    rod(p,[x,y,Z],[x,y-.102,z],.014,0x454e54)
   }
  }
  for(let i=0;i<4;i++){
   const x=start+len*(i+.48)/4,y=h+height*(i+.48)/4
   box(p,x,y+.409,z-d*.018,.42,.093,.042,0xffedb0).gain=1.39
   light(p,x,y+.41,z-d*.058,1.16,.6,0xffcc82,.45)
  }
 }
 if(!last){
  const ceiling=box(p,start+len/2,h+height/2+3.19,2,.01+Math.hypot(len,height),.16,3.15,0x35445a)
  ceiling.rotation.z=Math.atan2(height,len)
  for(let i=1;i<=3;i++)box(p,start+len*i/4,h+height*i/4+2.94,2,.211,.074,1.926,0xf3f8e6).gain=1.6
 }else{
  for(const d of [-1,1]){
   const z=2.01+1.56*d
   box(p,start+len*.51,.36,z,len+.34,.72,.151,0x475862)
   for(let i=0;i<=5;i++)box(p,start+len*i/5,1.532,z,.111,3.12,.14,steel)
   box(p,start+len*.5,2.953,z,len+.27,.236,.169,0x436f69)
   box(p,start+len*.5,2.821,z,len,.042,.098,0xfff3d5).gain=1.44
  }
  for(let i=0;i<16;i++){
   const a=-PI*.5+i*PI/16,b=a+PI/16
   const z=t=>2.01+1.56*sin(t),y=t=>3.06+.618*cos(t)
   const x=start+len+.117
   rod(p,[x,y(a),z(a)],[x,y(b),z(b)],.069,steel)
   box(p,start+len/2,(y(a)+y(b))/2,(z(a)+z(b))/2,len+.211,.025,Math.hypot(y(a)-y(b),z(a)-z(b))+.008,0x224343).rotation.x=Math.atan2(y(a)-y(b),z(b)-z(a))
  }
  sign(p,top,2.656,2.01,2.28,a2)
 }
}
function concourse(p){
 const b=flights[0]+stairs*tread,end=flights[1]
 stairsWell(p,flights[0],-2*height,false)
 stairsWell(p,end,-height,true)
 sign(p,4.055,-2*height+2.48,2,2.58,a2)
 sign(p,b+.98,-height+2.493,2,2.653,ticket)
 sign(p,end-.33,-height+2.471,2,2.45,a2)
 // Close the return walls on both sides where the stairs narrow.
 const apron=group(p,0,-height*2)
 for(const d of [-1,1]){
  const z=2.01+2.29*d
  for(const [x,y] of [[5.65,0],[b,height],[end,height]]){
   xy(apron,x,y+1.56,z,1.52,3.16,paint,0xb1c3c3,-U,stone)
   box(apron,x-.036,y+.28,z,.074,.56,1.52,0x233746)
   box(apron,x-.039,y+1.53,z,.08,.13,1.52,0x245047)
   box(apron,x-.072,y+1.53,z-.693*d,.157,3.11,.138,steel)
  }
 }
 box(apron,5.62,2.907,2.01,.148,.503,3.07,0x334452)
 // End of the platform behind the player.
 box(apron,-9.54,1.55,1.83,.14,3.13,7.2,0x2b3547)
 box(apron,-1.93,2.91,-.112,15.11,.827,.157,0x2b3547)
 const q=group(p,0,-height)
 for(let i=0;i<4;i++){
  const x=b+(end-b)*(i+.5)/4
  surface(q,x,0,2.01,(end-b)/4+.006,4.48,stone,0x899092)
  box(q,x,3.08,2.01,(end-b)/4+.006,.12,4.53,0x5f686c)
  for(const d of [-1,1]){
   xy(q,x,1.547,2.01+d*2.216,(end-b)/4+.003,3.13,paint,0xbcc3bf,d<0?0:PI,stone)
   box(q,x,2.986,2+d*.915,1.592,.079,.163,0xfcf9dd).gain=1.47
   box(q,x,1.45,2.01+d*2.18,(end-b)/4+.01,.122,.1,0x267c6e)
   if(i===0||i===3)xy(q,x,1.625,2.01+d*2.099,1.538,.806,paint,0xebffd8,d<0?0:PI,mark)
  }
 }
 for(let i=0;i<35;i++)box(q,b+.212*i,.009,2,.166,.012,.29,0xffbb53)
 for(const d of [-1,1])for(let i=0;i<2;i++){
  const z=2+d*(.608+1.068*i)
  box(q,14.69,.466,z,1.785,.931,.269,0x70858c)
  box(q,14.69,.863,z,1.824,.203,.317,0x243546)
  box(q,13.768,.808,z,.02,.079,.178,0x49ffc9).gain=1.51
  box(q,14.21,.97,z,.304,.014,.222,0x51d3ee)
  light(q,13.726,.83,z,.61,.48,0x4ef7b6,.51)
 }
 // The stopped silver train stays behind the tactile strip.
 for(let i=-5;i<=1;i++){
  const x=3.22*i
  box(p,x,-2*height+1.25,-1.609,3.221,2.49,3.005,0x737f87)
  box(p,x,-2*height+.79,-.09,3.221,.184,.044,0x378276)
  for(const d of [-1,1]){
   box(p,x+d*.782,-2*height+1.568,-.091,1.311,1.038,.09,0x0c1b28)
   xy(p,x+d*.782,-2*height+1.568,-.038,1.243,.946,surfaces,0x445567,0,[.045,.52,.452,.958])
   box(p,x+d*.782,-2*height+1.904,-.025,1.128,.023,.025,0xe3e4c8)
  }
 }
}
const grove=tex(art.grove),paving=tex(art.paving),showcase=tex(art.showcase)
function rail(p,a,b,r){
 const o=rod(p,a,b,r,0xe0ebff,16)
 o.tex=lacquer
 const v=o.vertices
 for(let i=0;i<v.length;i+=6){
  const u=v[i+3]
  v[i+3]=u;v[i+4]=.002+.492*v[i+4]
  v[i+5]*=.84+1.26*sin(PI*u)**2+3.2*cos(PI*u+.51)**48
 }
 return o
}
// Root and every branch have one continuous cambium and a tapering section.
// The tree silhouette comes from the wood, not a single billboard.
function tree(p,x,z,rand){
 const root=group(p,x,0,z),wood=[],indices=[],sprays=[],leaves=[]
 const ht=2.37+rand()*.92,skew=(rand()-.5)*.61,side=(rand()-.5)*.53
 function limb(X,Y,Z,dx,dy,dz,r,tip,n,h){
  const angle=Math.atan2(dz,dx),a=cos(angle),b=sin(angle)
  const curl=rand()-.5,phi=rand()*6.28
  for(let j=0;j<=h;j++){
   const f=j/h,t=f*(.58+.42*f),w=sin(PI*f),slope=Math.atan2((.58+.84*f)*Math.hypot(dx,dz),dy)
   const u=X+dx*t+b*curl*w*.39,v=Z+dz*t-a*curl*w*.39
   const radius=tip+(r-tip)*(1-f)**.76
   for(let i=0;i<=n;i++){
    const g=i/n,th=g*PI*2,k=wood.length/6
    const ridge=cos(5*th+phi+2*f)*.075+sin(8*th+phi-2.1*f)*.041
    const rad=radius*(1+ridge*(1+2*(1-f)**4))
    const A=cos(th)*rad,B=sin(th)*rad
    wood.push(u+a*A*cos(slope)-b*B,Y+f*dy-A*sin(slope),v+b*A*cos(slope)+a*B,
     .001+g*.498,.999-f*.498,.64+.23*sin(th+angle-.65)+ridge+.16*(1-f))
    if(i&&j)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
  }
 }
 limb(0,.12,0,skew,ht,side,.305,.159,18,14)
 const wind=group(root,skew,ht,side)
 for(let i=0;i<7;i++){
  const angle=i*2.4+rand()*.53,x1=cos(angle),z1=sin(angle)
  const len=1.37+rand()*2.16,H=.52+rand()*2.84
  limb(skew,ht-.24,side,x1*len,H+.25,z1*len,.119+rand()*.043,.037,10,7)
  for(let j=-1;j<=1;j++){
   const a=angle+j*.93,run=.75+rand()*.67,h=.68+rand()*1.42
   const X=x1*len,Z=z1*len
   limb(skew+X,ht+H-.08,side+Z,cos(a)*run,h,sin(a)*run,.049,.009,6,4)
   for(let k=0;k<2;k++){
    const t=rand()*PI+k*1.3,size=1.41+rand()*2.48,lean=.86+rand()*1.36
    const y0=H-.15+k*.48+rand()*.41
    const base=sprays.length/6
    for(const [u,v] of [[0,1],[1,1],[1,0],[0,0]]){
     const offset=(u-.5)*size
     sprays.push(X+cos(t)*offset+cos(a)*lean*(1-v),y0+size*(1-v)*(.61+.21*k)+(1-v)*(u-.5)*sin(a*17+t)*1.29,
      Z+sin(t)*offset+sin(a)*lean*(1-v),.001+.498*u,.001+.498*v,.77+.16*k-.14*v)
    }
    leaves.push(base,base+1,base+2,base,base+2,base+3)
   }
  }
 }
 mesh(root,wood,indices,grove,0xbccada)
 mesh(wind,sprays,leaves,grove,0x91b29b,262145)
 return wind
}
function plantBed(hedge,rand){
 for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
  const a=j*.27-.28
  const bush=xy(hedge,i*.411,.217+rand()*.081,a,.87+rand()*.283,.65+rand()*.24,grove,
   j===1?0x95b598:0x809b83,(rand()-.5)*.78,rect(2050,4,4094,2044),262145)
  bush.rotation.x=(1-j)*.61
 }
 for(const side of [-1,1])xy(hedge,side*.93,.221,0,.98,.746,grove,0x90a799,U,rect(2050,4,4094,2044),262145)
}
// Cloth is fixed at the hanger. The lower hem trails in the wind.
function pennant(p,v,phase){
 const va=[],tri=[],width=9
 const start=v<0?.501:.751
 for(let row=0;row<=12;row++)for(let i=0;i<=width;i++){
  const q=row/12,u=i/width,n=va.length/6
  va.push(0,3.76-q*1.323,v*.399+(u-.5)*.653,start+u*.248,.501+q*.498,1)
  if(i&&row)tri.push(n-width-2,n-width-1,n,n-width-2,n,n-1)
 }
 const o=mesh(p,va,tri,grove,0xb7ccdc),a=o.vertices
 return time=>{
  for(let n=0;n<a.length;n+=6){
   const q=(a[n+4]-.501)*2,u=a[n+2]
   const f=u*24+phase+time*2.8-q*6.7
   a[n]=q*(.071*sin(time*1.6-q*3.8+phase)+.023*cos(f)+.081)
   a[n+5]=.82+q*.122*cos(f)+.054*cos(f*2.3)
  }
 }
}
function street(root){
 let seed=21041
 const random=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 const street=group(root),trees=[],flags=[]
 // Surface level is y=0, so the real reflected camera follows the road.
 for(let i=-2;i<=6;i++){
  const x=top+5+i*10
  const wet=flat(street,x,0,-9,10.01,16,road,0xffffff,2);wet.noReflect=true
  for(const z of [-15.62,-12.14,-8.78,-5.79,-2.21])for(const d of [-1,1]){
   box(street,x+2.5*d,.011,z,3.08,.014,.064,0xaebcb8)
  }
  for(const d of [-1,1]){
   const z=d<0?-20:2
   if(i>=0||d<0){
    for(let j=0;j<3;j++){
     const f=x+(j-1)*3.333
     for(let k=0;k<2;k++){
      const pavement=surface(street,f,.042,z+(k-.5)*3,3.335,3.001,[j%2, k,1-j%2,1-k],0x8e9fad,paving)
      pavement.flags=16384;pavement.noReflect=true
     }
     if(d>0){
      const line=z-.71
      const guide=surface(street,f,.052,line,3.331,.306,[.09,.23,.991,.312],0xeda340,paving)
      guide.gain=1.49
      for(let w=-2;w<=2;w++)box(street,f,.059,line+w*.057,3.31,.012,.025,0xb48d48)
      for(let k=-5;k<6;k++)box(street,f+.303*k,.061,line,.016,.013,.308,0x69573a)
     }
    }
   }
   box(street,x,.035,z-d*3.01,10,.12,.237,0x516069)
   const front=group(street,x,0,z+3.14*d)
   front.rotation.y=d===1?PI:0
   const tall=10+8*random()
   box(front,0,tall*.5,-2.866,9.992,tall,4,0x253442)
   xy(front,0,tall*.5+2.53,-.078,9.969,tall-5.06,paint,i%3?0x8caebb:0x7b869b,0,office)
   const design=((i+(d>0?0:1))%4+4)%4
   const v=[1,0,3,2][design]*.25
   const panel=xy(front,0,2.226,-.818,9.979,4.426,showcase,0xfff6ec,0,[.002,v+.001,.998,v+.249],131072)
   panel.gain=(d>0?1:.74)*[.92,1.02,.84,.87][design]
   for(const side of [-1,1]){
    box(front,side*4.987,2.24,-.416,.059,4.47,.907,0x36322f)
    box(front,side*.062,1.36,.103,.035,2.71,.097,0x50483d)
   }
   box(front,0,.05,-.376,9.98,.029,.978,0x917057)
   box(front,0,4.38,-.327,9.98,.043,1.12,0x97765d)
   box(front,0,2.719,.087,2.592,.051,.117,0x514337)
   for(let j=-4;j<=4;j+=2)rod(front,[j,4.32,-.35],[j,4.385,-.35],.11,0xffd997,16).gain=1.5
   for(const shift of [-4.955,-3.455,-1.296,1.296,3.455,4.955]){
    box(front,shift,2.237,.039,.055,4.37,.206,0x2b2b2d)
    box(front,shift-.022,2.238,.146,.009,4.34,.007,0xebca96)
   }
   for(const u of [-1,1]){
    box(front,u*.123,1.286,.087,.028,.862,.07,0xd8c097)
    box(front,u*1.91,.137,.021,3.8,.134,.191,0x151920)
   }
   box(front,0,4.348,.114,9.98,.045,.229,0xffdaad).gain=1.4
   for(let j=0;j<4;j++){
    const v=(j-1.5)*2.47
    light(front,v,3.911,.234,3.41,2.78,0xffc684,.262)
    const pool=flat(front,v,.065,1.02,3.003,4.4,glow,0xffb14e,4)
    pool.opacity=.289
   }
   box(front,0,4.877,.164,10.026,.944,.634,0x33343e)
   box(front,0,4.37,.21,10.13,.075,.722,0xe1c8aa)
   const id=[0,3,2,1][design],flag=i===2&&d>0
   xy(front,0,4.88,.488,flag?7.99:4.383,.823,paint,0xfce2ad,0,flag?hills:rect(3091,2187+id*135,4091,2310+id*135)).gain=1.243
   if(flag){
    // Stone corner pier, projecting store sign and the landmark's vertical ribs.
    const pier=group(front,4.09,0,.883)
    box(pier,0,4.94,0,1.81,9.89,1.42,0x696e70)
    for(let y=.29;y<9.9;y+=.475)box(pier,0,y,0,1.815,.013,1.429,0x383439)
    for(let j=0;j<4;j++)box(pier,-.862+.58*j,4.94,0,.024,9.89,1.444,0x343c45)
    for(const side of [-1,1]){
     box(pier,.919*side,3.46,0,.149,5.04,1.19,0x171f24)
     box(pier,1.01*side,3.46,0,.021,5.01,1.13,0xecc89d).gain=1.51
     const print=xy(pier,1.04*side,3.45,0,4.87,.99,paint,0xfef2db,side*U,hills)
     print.rotation.order='YXZ';print.rotation.z=-U
     light(pier,1.19*side,2.4,0,1.7,3.8,0xffb952,.5)
    }
   }else if(i%2===0){
    box(front,-.09,3.46,.54,5.35,.089,1.11,0x1e2631)
    box(front,-.09,3.41,1.057,5.35,.027,.059,0xffd585).gain=1.4
    for(const side of [-1,1])box(front,side*1.01,1.7,.241,.052,3.41,.146,0x263746)
   }
   for(let j=1;j<9;j++)box(front,j*1.16-5.18,(tall+5.342)/2,-.025,.066,tall-5.34,.273,0x5c6269)
   if(i>=0||d<0){
    const curb=z-d*2.385
    // Keep the sightline from the stair landing to the first car clear.
    const centre=x+(d>0&&i%2===0?-2.23:i===1?.46:-1.14)
    trees.push(tree(street,centre,curb,random))
    box(street,centre,.194,curb,2.35,.309,.861,0x35484b)
    box(street,centre,.362,curb,2.411,.048,.962,0x736f63)
    // Low groundcover inside each planter.
    const hedge=group(street,centre,.366,curb)
    plantBed(hedge,random)
    const pole=group(street,x+(d>0&&i%2===0?4.29:1.82),0,curb)
    rod(pole,[0,0,0],[0,4.91,0],.071,0x324854,10,.041)
    rod(pole,[0,4.91,0],[0,4.94,-d*1.341],.055,0x5d6767)
    box(pole,0,4.874,-d*1.33,.41,.075,.714,0xb9e8ff).gain=1.55
    light(pole,0,4.74,-d*1.33,3.21,2.41,0xbae4ff,.78)
    for(const v of [-1,1]){
     rod(pole,[0,3.77,0],[0,3.77,v*.779],.021,steel)
     flags.push(pennant(pole,v,random()*6.28))
    }
    const railZ=curb+.592*d
    // Interrupt the rail for the zebra crossing. Cap each post and pin
    // both horizontal tubes to the same posts.
    const start=i===2?x+3.2:x-4.99,end=i===1?x+2.31:x+4.99
    for(const y of [.32,.756])rail(street,[start,y,railZ],[end,y,railZ],.029)
    const count=Math.ceil((end-start)/2.52)
    for(let j=0;j<=count;j++){
     const b=start+(end-start)*j/count
     if(j===0&&i>0&&i!==2)continue
     rail(street,[b,.041,railZ],[b,.803,railZ],.052)
     rod(street,[b,.801,railZ],[b,.827,railZ],.054,0x253641,12,.002)
     for(const y of [.618,.677])rod(street,[b,y,railZ],[b,y+.036,railZ],.053,0xcdcec3,12)
     rod(street,[b,.044,railZ],[b,.095,railZ],.084,0x293039,12,.074)
    }
   }
  }
 }
 for(let i=0;i<13;i++)box(street,45,.018,-1.74-1.194*i,5.384,.009,.527,0xb3bfbe)
 for(let k=0;k<2;k++){
  const x=40.48+k*10
  rod(street,[x,0,-.64],[x,5.03,-.64],.077,0x26343e)
  rod(street,[x,4.67,-.64],[x,4.67,-5.29],.064,0x535e68)
  box(street,x,4.446,-5.11,.321,.449,1.313,0x142232)
  for(let h=0;h<=2;h++){
   const z=-5.52+.41*h
   rod(street,[x-.168,4.446,z],[x-.222,4.446,z],.124,h?0x22322e:0xff372e,16)
   if(!h)light(street,x-.241,4.466,z,1.57,1.25,0xff2c1c,.852)
  }
 }
 const cars=[[32.6,-4.4,.34],[40,-13,.52],[53,-4,.294],[69,-10,-.3]]
  .map(([x,z,yaw])=>patrol(street,x,z,yaw))
 for(const d of [-1,1])for(let i=0;i<6;i++){
  const x=d>0?89:4
  xy(street,x,8+.5*i,-28+7*i,7.12,18+1.04*i,paint,0x798a99,-d*U,office)
 }
 return (s,time)=>{
  street.visible=s>15
  if(!street.visible)return
  for(const flap of flags)flap(time)
  for(const [i,tree] of trees.entries())tree.rotation.z=.017*sin(time*1.69+i)
  for(const update of cars)update(s,time)
 }
}
let root,walkway,scene,saved,skyMount
export function leaveAvenue(){
 if(!saved)return
 transferHall(null);root.visible=false
 skyMount.add(storm)
 for(const [o,v] of saved)o.visible=v
 saved=null
}
export function onAvenue(path,time,mobs){
 if(!root){
  root=group(city);root.rotation.y=U;root.visible=false
  walkway=group(root,0,-2*height)
  concourse(root);scene=street(root)
 }
 if(!saved){
  saved=[...city.children,...main.children,view].map(o=>[o,o.visible])
  for(const [o] of saved)o.visible=false
  skyMount=storm.parent;city.add(storm)
  root.visible=true
 }
 transferHall(walkway,path,time)
 witness({seated:true},{},time)
 scene(path.s,time)
 storm.position.copy(cam.position);storm.rotation.y=.023*sin(time*.18)
 const t=path.fight
 for(let i=0;i<mobs.length;i++){
  const m=mobs[i],dead=t>=0?smooth((t-shots[i])/.69):0
  m.p.visible=path.s>23&&!path.safe&&dead<1
  if(!m.p.visible)continue
  const x=-1.98-i*1.25+min(1.93,max(0,t)*.48),z=-38.76-i*.62+max(0,t)*.82
  m.p.position.set(x,0,z)
  m.p.rotation.y=Math.atan2(1.56-x,-36-z)
  m.pose(time,.87,t>shots[i]-.6?.68:0,dead)
 }
 return streetAction(t)
}
