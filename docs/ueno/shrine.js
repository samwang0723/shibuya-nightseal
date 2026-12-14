import {group,mesh,flat,xy,box,rod,light,tex,glow,art,city,PI,rnd,smooth,Vector3} from '../engine.js?v=27'
import {forest} from '../bluebird.js?v=27'
import {grid} from '../finish.js?v=27'
const {sin,cos,exp}=Math
const gate=tex(art.karamon),wood=tex(art.hinoki),grove=tex(art.grove),stone=tex(art.ishi)
const court=group(city),garden=group(city),lintel=group(court),doors=[],lights=[]
const black=0x13151c,bronze=0x674731,red=0x602220
const gold=[.752,.503,.998,.997],grain=[.002,.003,.497,.996],lacquer=[.503,.503,.748,.997]
function crop(o,[a,b,c,d]){
 const p=o.vertices
 for(let j=0;j<p.length;j+=6){p[j+3]=a+(c-a)*p[j+3];p[j+4]=b+(d-b)*p[j+4]}
 return o
}
function beam(g,x,y,z,w,h,d,c=0x714852,uv=lacquer){
 return crop(box(g,x,y,z,w,h,d,c,wood),uv)
}
function post(g,a,b,r,R,c=0xffffff,uv=grain,n=24){
 const o=rod(g,a,b,r,c,n,R)
 o.tex=wood
 return crop(o,uv)
}
// A measured front elevation in image units. Split the silhouette into
// curved eaves, soffits, capitals, posts, hinge leaves and the low wall.
const k=.013,X=x=>(x-445)*k,Y=y=>(678-y)*k+.435
function panel(p,points,c=0xffffff,offset=0){
 const va=points.flatMap(([x,y,z])=>[X(x)-offset,Y(y),z,x/890,y/712,1])
 const o=mesh(p,va,[0,1,2,0,2,3],gate,c,16);o.gain=.86;return o
}
function rectangle(p,a,b,c,d,z,offset){
 return panel(p,[[a,b,z],[c,b,z],[c,d,z],[a,d,z]],0xffffff,offset)
}
function karamon(){
 const edge=[[0,22,205],[30,29,190],[32,60,188],[49,51,179],[64,75,173],[94,78,177],[132,87,211],[164,106,240],[208,131,251],[244,154,258],[288,170,260],[328,180,260],[355,181,254],[382,180,215],[409,172,192]]
 for(const sign of [-1,1]){
  for(let j=1;j<edge.length;j++){
   const [l,u,a]=edge[j-1],[r,v,b]=edge[j],x=442+sign*l,y=442+sign*r
   const left=1.04-l*.00049,right=1.04-r*.00049
   panel(lintel,[[x,u,left],[y,v,right],[y,b,right],[x,a,left]])
   panel(lintel,[[x,a,left],[y,b,right],[442+sign*r*.63,345,.12],[442+sign*l*.63,345,.12]])
   panel(lintel,[[x,u,left],[y,v,right],[y,v,-.88],[x,u,-.88]],0x58443d)
   if(j>5)rod(lintel,[X(x),Y(u),.03],[X(y),Y(v),.03],.064,black)
  }
  const d=group(lintel,X(sign<0?326:565),0,.055)
  rectangle(d,sign<0?326:445,404,sign<0?445:565,657,0,d.position.x)
  beam(d,-sign*.027,Y(531),-.045,.049,3.28,.1,0xaf783a,gold)
  doors.push(d)
  const px=sign<0?294:598
  grid(lintel,28,1,(u,v)=>{
   const a=(u-.5)*PI
   return [X(px+14*sin(a)),Y(401+262*v),.24+.184*cos(a),.94+.12*cos(a),(px+14*sin(a))/890,(401+262*v)/712]
  },0xffffff,0,gate).flags=16
  for(const y of [399,663,670])rod(lintel,[X(px),Y(y+4),.232],[X(px),Y(y-4),.232],y===399?.234:.296,y===399?0xac7734:0x261e1a,28)
  for(const i of [0,1,2])for(let y=512;y<=647;y+=62)
   post(d,[X(445+sign*(12+50*i))-d.position.x,Y(y),.003],[X(445+sign*(12+50*i))-d.position.x,Y(y),.026],.018,.012,0xffda80,gold,8)
  light(lintel,sign*1.35,2.11,.82,3.2,4.8,0xff912c,.07)
  light(lintel,sign*.82,5.63,1.04,3.6,2.55,0xffb249,.15)
 }
 for(const [x1,x2] of [[0,184],[706,890]])rectangle(lintel,x1,345,x2,417,.174)
 rectangle(lintel,184,343,706,405,.18)
 rectangle(lintel,0,406,326,678,0)
 rectangle(lintel,565,406,890,678,0)
 rectangle(lintel,326,656,565,678,0)
 // Stone plinth, landing and three distinct granite nosings.
 for(let j=0;j<3;j++)box(lintel,0,.074+j*.145,0,11.65-j*.085,.148,3.28-.79*j,0x43464c,stone)
 for(const side of [-1,1])for(let i=0;i<6;i++)wall(lintel,side*(7.49+i*3.42),-.19)
}
function wall(g,x,z){
 const root=group(g,x,0,z)
 box(root,0,.29,0,3.45,.58,.91,0x596472,stone)
 beam(root,0,1.91,0,3.45,2.8,.26)
 xy(root,0,2.03,.145,3.17,1.6,wood,0x948672,0,[.503,.002,.998,.499])
 for(const a of [-1.6,0,1.6])beam(root,a,2,0,.16,3.1,.39)
 for(const y of [.59,1.18,2.86,3.33])beam(root,0,y,0,3.45,.15,.49)
 for(const y of [1.16,2.85,3.26])beam(root,0,y,0,3.45,.029,.51,0xb99475,gold)
 const roof=box(root,0,3.87,0,3.46,.24,1.61,0x212432)
 roof.rotation.x=.47
 for(let i=0;i<16;i++){
  const x=i*.214-1.61
  rod(root,[x,4.33,-.71],[x,3.62,.74],.081,0x222630)
  rod(root,[x,3.64,.73],[x,3.62,.752],.055,bronze)
 }
}
function lantern(p,x,z,small=false){
 const g=group(p,x,0,z)
 if(small)g.scale.setScalar(.68)
 const col=0x444241
 for(const [y,w,h] of [[.1,1,.2],[.27,.77,.17],[1.53,.76,.13],[1.64,.87,.084],[2.39,.85,.11]])box(g,0,y,0,w,h,w,col,stone)
 rod(g,[0,.33,0],[0,1.48,0],.216,col,8,.147)
 rod(g,[0,1.26,0],[0,1.51,0],.15,col,8,.383)
 box(g,0,2,0,.55,.65,.55,0xffbb63).gain=1.25
 for(const x of [-.29,.29]){
  for(const z of [-.29,.29])box(g,x,2,z,.068,.7,.068,black)
  for(const a of [-.145,0,.145]){
   box(g,x,2,a,.02,.67,.018,bronze)
   box(g,a,2,x,.018,.67,.02,bronze)
  }
 }
 for(const y of [1.8,2.1,2.25])box(g,0,y,0,.602,.025,.602,0x49321e)
 rod(g,[0,2.42,0],[0,2.66,0],.648,black,8,.161)
 rod(g,[0,2.66,0],[0,2.77,0],.14,bronze,8,.067)
 rod(g,[0,2.77,0],[0,2.92,0],.104,black,8,.009)
 lights.push(light(g,0,2,.36,2.45,2.53,0xff8729,.47))
 flat(g,0,.004,0,4.73,4.1,glow,0xff8939,4).opacity=.21
}
// A tapered central leader, alternating whorls and a feathered crown.
// Draw each tree as a single branch mesh and a single foliage mesh.
function cypress(g,x,z,size){
 const tree=group(g,x,0,z)
 const height=(13.4+7.1*rnd())*size,lean=(rnd()-.5)*2.25
 tree.rotation.y=rnd()*2*PI
 const bark=[],needles=[],twigs=[],leaves=[]
 function branch(x,y,z,X,Y,Z,r,R,n){
  const k=bark.length/6
  const axis=new Vector3(X-x,Y-y,Z-z).normalize()
  const u=new Vector3(0,0,1).cross(axis).normalize(),v=axis.clone().cross(u)
  for(let j=0;j<=n;j++){
   const theta=2*PI*j/n,a=cos(theta),b=sin(theta)
   const p=u.x*a+v.x*b,q=u.y*a+v.y*b,s=u.z*a+v.z*b
   const l=.73+.26*cos(theta+.51)
   for(const [cx,cy,cz,w,t] of [[x,y,z,r,.995],[X,Y,Z,R,.504]])
    bark.push(cx+w*p,cy+w*q,cz+w*s,.004+.49*j/n,t,l)
   const i=k+j*2
   if(j)twigs.push(i-2,i-1,i,i-1,i+1,i)
  }
 }
 function spray(x,y,z,w,h,a,pitch,shade){
  const k=needles.length/6
  const roll=.33*(rnd()-.5)
  for(const [i,j] of [[-1,1],[1,1],[1,-1],[-1,-1]]){
   const dx=w*.5*i,dy=h*.5*j+roll*dx,dz=sin(pitch)*dy
   needles.push(x+dx*cos(a)+dz*sin(a),y+dy*cos(pitch),z-dx*sin(a)+dz*cos(a),
    .75+.247*i,.241-.237*j,shade*(.83+j*.17))
  }
  leaves.push(k,k+1,k+2,k,k+2,k+3)
 }
 const trunk=t=>lean*t*t
 for(let j=0;j<4;j++){
  const l=j*.25,r=l+.25
  branch(trunk(l),height*l,0,trunk(r),height*r,0,size*(.52*(1-l)+.014),size*(.52*(1-r)+.014),10)
 }
 const width=(3.5+rnd()*1.5)*size
 for(let j=0;j<16;j++){
  const t=.32+(j+rnd()*.7)*.0415,a=j*2.4+.31*rnd()
  const h=t*height,d=width*(.73+.42*rnd())*(1.23-t)*.96
  const X=trunk(t)+cos(a)*d,Z=sin(a)*d
  branch(trunk(t),h-d*.38,0,X,h,Z,.043*d,.014,5)
  spray(X,h,Z,d*1.68,d*1.15,a+.62,.18+rnd()*.52,.83+rnd()*.42)
  spray(X*.82,h+.41*d,Z*.82,d*1.47,d*1.12,a-.84,-.29,.86+rnd()*.39)
 }
 for(let j=0;j<3;j++)spray(lean,height*.963,0,width*.55,height*.175,j*PI/3,.1,1.17)
 mesh(tree,bark,twigs,grove,0x374e61)
 mesh(tree,needles,leaves,grove,0x355869,1|268435456)
}
function surroundings(){
 for(let i=0;i<8;i++){
  const a=i*PI/4
  xy(city,40*sin(a),9,7-40*cos(a),33.22,34,forest,0xffffff,-a,undefined,16|536870912)
 }
 for(let i=-4;i<=3;i++)for(let j=-4;j<=4;j++){
  const o=flat(city,i*8+4,0,8*j+4,8,8,stone,0xffffff,2|134217728)
  o.noReflect=true
 }
 for(const s of [-1,1]){
  for(let j=0;j<8;j++)cypress(city,s*(5.8+2.4*j),-4.6-rnd()*6,.9+rnd()*.65)
  for(let j=0;j<8;j++)cypress(city,s*(24+rnd()*4),2.7+j*4,.92+rnd()*.66)
  for(let j=0;j<6;j++)cypress(city,s*(1.4+3.1*j),34+rnd()*3,1.15)
  for(let j=0;j<4;j++)lantern(court,s*(3.63+j*4.3),2.27)
  for(let j=0;j<3;j++)lantern(court,s*21.4,7.55+5.7*j)
  for(let j=0;j<4;j++)lantern(court,s*(3.73+j*3.42),29.42)
  for(let j=0;j<3;j++){
   wall(garden,s*(j+.5)*3.42,-2)
   lantern(garden,s*(1.86+j*3.5),-.88,true)
   const side=group(garden,s*5.4,0,j*3.42)
   side.rotation.y=-s*PI/2;wall(side,0,0)
   lantern(garden,s*4.53,j*3.42+.8)
   post(garden,[s*(1.51+j*3.4),0,-1.6],[s*(1.51+j*3.4),4.3,-1.6],.16,.16,0x984337,lacquer)
  }
 }
 for(let i=-1;i<=1;i++)cypress(city,i*3.7,-15+2*cos(i),1.03+.08*i)
 for(let j=0;j<5;j++)wall(garden,(j-2)*3.42,12)
 for(let j=0;j<4;j++)beam(garden,0,3.22+j*.18,-1.54,19,.155,.55,0x7a433c)
}
karamon()
surroundings()
export function shrine(inside,open,t){
 court.visible=!inside;garden.visible=inside
 doors.forEach((o,j)=>o.rotation.y=(j?-1:1)*smooth(open)*PI*.47)
 lights.forEach((o,j)=>o.opacity=.46+.039*sin(6*t+j*1.6)+.022*cos(10*t+j))
}

// Carved training post. Arms, shoulders, pegs and the head recoil about
// different joints. The stone footing and its brass collar never move.
const base=group(garden,0,0,1.6),trunk=group(base,0,.22,0),head=group(trunk,0,1.33,0)
const arms=[],seal=group(trunk,0,1,.207)
function circle(g,y,h,r,c,uv=grain,R=r){
 post(g,[0,y,0],[0,y+h,0],r,R,c,uv,44)
}
function dummy(){
 circle(base,0,.157,.48,0x686469,grain,.411)
 circle(base,.157,.04,.425,0xbc9468,gold)
 circle(base,.196,.142,.274,0x775436,gold,.232)
 circle(trunk,0,1.34,.166,0xdcab77,grain,.215)
 circle(trunk,.72,.59,.215,0xedc49a,grain,.239)
 for(const y of [.08,.29,.635,.711,1.283])circle(trunk,y,.029,y<.6?.19:y<.7?.204:.245,0x774b22,gold)
 for(let j=0;j<16;j++)circle(trunk,.31+j*.019,.017,.197+.004*sin(j),0x906f51,grain)
 circle(head,-.035,.121,.107,0xa37650)
 circle(head,.08,.28,.15,0xffe1ab,grain,.155)
 circle(head,.36,.04,.155,0xf6c88d,grain,.13)
 circle(head,.4,.002,.13,0xbe8842,grain,0)
 for(let j=0;j<3;j++)circle(head,.12+j*.025,.023,.162,0x851317,lacquer)
 for(const s of [-1,1]){
  const a=group(trunk,s*.206,1.14,0)
  arms.push(a)
  post(a,[-s*.07,0,0],[s*.355,.06,.153],.072,.059,0xf5c88e)
  post(a,[s*.322,.055,.147],[s*.46,.196,.455],.068,.055,0xe9b480)
  for(let j=0;j<9;j++)post(a,[s*(.33+j*.007),.06+j*.007,.15+j*.016],[s*(.338+j*.007),.068+j*.007,.166+j*.016],.072,.072,0x85592d,gold)
  post(a,[s*.452,.184,.44],[s*.46,.196,.461],.06,.057,0x9c702d,gold)
  post(a,[s*.46,.196,.461],[s*.461,.197,.465],.056,.0001,0xebc795)
 }
 post(seal,[0,0,0],[0,0,.04],.172,.167,0x613d1e,gold,48)
 post(seal,[0,0,.04],[0,0,.042],.168,.0001,0x71201b,lacquer,48)
 for(let j=0;j<2;j++)grid(seal,72,1,(u,v)=>{
  const a=u*PI*2,r=.154-j*.036-v*.007-.009*j*cos(8*a)
  return [r*cos(a),r*sin(a),.044,1,u,v*.4+.54]
 },0xffc256,0)
 for(let i=0;i<3;i++){
  const a=group(seal,0,0,.046);a.rotation.z=i*PI*2/3
  grid(a,30,1,(u,v)=>{
   const t=u*PI,r=.045*(1-u*.8)
   return [.013+cos(t)*r*v+.039*u,.057+sin(t)*r*(v?1:-1),0,1,u,v]
  },0xf7bf54,0)
 }
 flat(base,0,.015,-.02,1.86,1.28,glow,0x0b0806,8).noReflect=true
}
dummy()
const bounce=flat(base,0,.013,.27,4.72,3.29,glow,0xffffff,4)
bounce.noReflect=true
const pulse=light(seal,0,0,.09,.95,.95,0xffc142)
export function recoil(t,strong,time){
 const m=Math.max(0,t),hit=Math.sin(m*18)*Math.exp(-4.75*m)
 trunk.rotation.x=-hit*(strong?.43:.063)
 head.rotation.x=-Math.sin(m*23)*Math.exp(-4*m)*.32
 for(const arm of arms)arm.rotation.x=-hit*(strong?.69:.093)
 pulse.opacity=.12+.08*sin(time*5)+(t<0?0:Math.exp(-3*m))
 pulse.color=strong?0xffb12f:0x64fff1
 bounce.color=pulse.color;bounce.opacity=t<0?0:.65*exp(-m*5)
 bounce.scale.setScalar(.44+.77*(1-exp(-8*m)))
 seal.rotation.z=time*.26+m*2
 return seal.localToWorld(new Vector3(0,0,.1))
}
