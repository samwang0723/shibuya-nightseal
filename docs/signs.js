// Control points traced from the two palm studies in production/concepts.
// Coordinates in the left half of the drawing; the right skeleton is mirrored.
// Each digit has its own MCP, PIP and DIP with independent flex and spread.
// Reuse the skin, nail, thread and cuff UVs of the first chapter.
import {view,group,hand,mesh,clamp,lerp,smooth,PI,dims} from './engine.js?v=8'
const {sin,cos,hypot}=Math
const thunder=[
 // little, ring, middle, hooked index and opposing thumb
 [[408,465,-60,60],[535,409,-49,52],[510,359,-21,45],[470,397,15,41]],
 [[401,386,-48,67],[527,308,-39,61],[552,372,6,52],[492,428,44,43]],
 [[386,356,-9,69],[555,276,27,65],[515,366,83,59],[463,393,65,48]],
 [[344,309,7,61],[428,191,61,58],[490,225,99,49],[462,305,121,39]],
 [[268,592,37,88],[356,484,83,77],[465,445,108,55],[612,434,105,50]]
]
const tiger=[
 [[494,487,-25,48],[566,370,-60,52],[562,457,-29,43],[523,503,15,41]],
 [[470,441,-10,56],[550,301,-64,54],[588,393,-18,48],[551,459,23,43]],
 [[535,404,-12,64],[561,234,-42,54],[581,113,-31,47],[592,43,-21,39]],
 [[456,433,7,63],[417,283,42,60],[472,162,44,50],[526,82,20,38]],
 [[476,655,37,91],[526,578,77,78],[569,470,108,60],[581,385,95,56]]
]
const palms=[
 [[255,734,0,101],[264,678,0,117],[310,574,-10,143],[371,462,-22,151],[389,354,-35,125],[413,283,-27,80],[425,259,-28,12]],
 [[495,834,0,113],[495,780,0,119],[493,667,0,136],[502,551,-9,141],[497,440,-22,134],[498,372,-25,81],[499,358,-28,16]]
]
// The last three values are uv centre, radius and row in the right cuff.
const fabric=[
 [0,0,112,480,130,1018],[-15,73,127,509,140,1085],
 [-32,117,129,528,143,1137],[-44,135,128,541,147,1154],
 [-51,153,128,547,145,1175],[-56,175,129,556,149,1202],
 [-69,227,133,562,145,1252],[-72,242,137,566,150,1274],
 [-79,266,136,580,153,1301],[-86,280,133,587,155,1316],
 [-95,311,192,595,179,1345],[-108,365,205,616,207,1399],
 [-120,415,202,612,214,1460],[-125,437,193,617,213,1481],
 [-128,470,182,612,208,1512],[-137,529,184,612,216,1575],
 [-158,618,175,610,222,1670],[-198,720,163,610,231,1755],
 [-235,820,161,612,209,1648],[-283,910,165,615,206,1562],
 [-370,1110,159,621,206,1757],[-462,1380,148,621,206,1543]
]
const N=32
const curve=(a,b,c,d,t)=>b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)))
function line(nodes,u){
 const k=Math.min(nodes.length-2,Math.floor(u)),a=nodes[Math.max(0,k-1)],b=nodes[k],c=nodes[k+1],d=nodes[Math.min(k+2,nodes.length-1)]
 return b.map((n,j)=>curve(a[j],n,c[j],d[j],u-k))
}
function rig(side){
 const parent=group(view),va=[],ia=[]
 function shell(steps){
  const start=va.length
  for(let j=0;j<=steps;j++)for(let i=0;i<=N;i++){
    const k=va.length/6
    va.push(0,0,0,0,0,1)
    if(i&&j)ia.push(k-N-2,k-N-1,k,k,k-1,k-N-2)
  }
  return start
 }
 const palm=shell(30),cuff=shell((fabric.length-1)*2)
 const bones=thunder.map(()=>shell(36))
 const model=mesh(parent,va,ia,hand,0xffffff,1),out=model.vertices
 let magnify,wy,wx
 function row(start,n,node,dx,dy,rz,uv,power){
   const [x,y,z,r]=node,k=1/(hypot(dx,dy)||1)
   for(let i=0;i<=N;i++){
     const a=2*PI*i/N,u=sin(a),v=cos(a),q=(n*(N+1)+i)*6+start
     const depth=(z+rz*v)*magnify
     out[q]=side*(wx-(x+dy*k*r*u))*magnify
     out[q+1]=(wy-y+dx*k*r*u)*magnify
     out[q+2]=depth
     out[q+3]=(uv[0]+u*uv[1])/4096
     out[q+4]=uv[2]/2732
     const rim=Math.max(0,1-Math.abs(v)*3)
     out[q+5]=power*(.71+.28*v+.095*u+.078*rim)
   }
 }
 function loft(start,lineup,n,uvAt,flatten,light){
   let prev=lineup[0]
   for(let j=0;j<=n;j++){
     const t=(lineup.length-1)*j/n
     const q=line(lineup,t),next=line(lineup,Math.min(lineup.length-1,t+.08))
     row(start,j,q,next[0]-prev[0],next[1]-prev[1],q[3]*flatten,uvAt(q,j/n),light(j/n))
     prev=q
   }
 }
 function finger(id,points,flex,fan,fire){
   const path=points.map(p=>p.slice())
   // Rotate the child links around each knuckle, preserving segment lengths.
   for(let j=2;j>=0;j--){
     const p=path[j],angle=flex*[[.15,.54,.37],[.11,.49,.35],[.08,.36,.35],[-.12,-.52,-.53],[-.28,-.21,.1]][id][j]+(!j?fan:0)
     const cs=cos(angle),sn=sin(angle),a=flex*[.26,.2,.09,.22,-.16][id],b=cos(a),d=sin(a)
     for(let i=j+1;i<4;i++){
       const q=path[i],x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],h=sn*x+cs*y
       q[0]=p[0]+cs*x-sn*y;q[1]=p[1]+b*h-d*z;q[2]=p[2]+d*h+b*z
     }
   }
   const nail=id===4||id===3
   let prev=path[0]
   for(let j=0;j<=36;j++){
     const t=j/12,q=line(path,t),next=line(path,Math.min(3,t+.065)),u=j/36
     // Rounded tips, flexion creases at PIP/DIP. The nail UV is confined
     // to the last phalanx; wrapped silk sits on the proximal phalanx.
     const end=clamp((u-.813)/.187),tip=Math.sqrt(1-end*end)
     const fold=Math.cos(t*PI*2),pad=id===4
     // Flesh rises out of the palm at the thenar mound. Submerge the
     // proximal cap inside the wrist, including during a palm rotation.
     const emerge=smooth(u/(pad?.37:.25))
     q[2]-=(pad?86:61)*(1-emerge)
     q[3]*=Math.max(.001,tip)*(.98+.036*fold)*(.43+.57*Math.sqrt(emerge))
     let y=lerp(492,274,u),x=383+(y-351)*.106
     if(id===3||id===2&&fire){
       y=lerp(421,11,u)
       if(!nail&&u>.761)y=lerp(110,182,(u-.761)/.239)
       x=357+.084*y
     }
     if(id===4){
       y=lerp(212,11,u**1.5)
       x=357+.084*y
     }
     const uv=[960+x,38*tip,12+y]
     row(bones[id],j,q,next[0]-prev[0],next[1]-prev[1],q[3]*.93,uv,
        (.88+.055*u-.1*smooth((.2-u)/.2))*(1-.065*Math.max(0,fold)**8))
     prev=q
   }
   return path
 }
 return function update(spell,t,tip){
   parent.visible=spell>0&&t>.164&&t<1.56
   if(!parent.visible)return
   const fire=spell===2,set=fire?tiger:thunder,idx=fire?1:0
   const up=smooth((t-.164)/.305),sink=smooth((t-1.26)/.3)
   const seal=smooth((t-.33)/.32),split=smooth((t-.943)/.251)
   const apart=1-seal+split,lock=1-apart
   const snap=smooth((t-.871)/.12)*(1-smooth((t-.99)/.15))
   magnify=(fire?.000474:.000508)*(1+.044*snap)
   wx=fire?495:265;wy=fire?790:682
   const x=side*((625-wx)*magnify+apart*(fire?.224:.187)+.15*sink)
   const y=(fire?-.192:-.138)-.95*(1-up+sink)+.028*snap-.082*split+.005*sin(t*19)*apart
   const z=-1.012-.205*split+.031*snap
   parent.position.set(x,y,z)
   parent.rotation.set(-.23*split,.19*side*apart,side*(apart*(fire?-.56:.36)+.21*split),'ZXY')
   // Perspective along each wrist's sightline keeps opposing joints aligned.
   parent.matrixAutoUpdate=false;parent.updateMatrix()
   const m=parent.matrix.elements
   for(let j=0;j<12;j+=4){m[j]+=m[j+2]*x/z;m[j+1]+=m[j+2]*y/z}
   loft(palm,palms[idx],30,(_,u)=>[1880+411+side*5-33*u,42,12+1082-148*u],.746,u=>.961-.13*u)
   const sleeve=fabric.map(([a,b,r,...uv])=>[wx+a,wy+b,4,r,...uv])
   loft(cuff,sleeve,(sleeve.length-1)*2,q=>[960+q[4],q[5],12+q[6]],.75,u=>1-.57*smooth((u-.4)/.52))
   for(let j=0;j<5;j++){
    const curl=(1-smooth((t-.3-.045*j)/.255))+split*.88
    const points=finger(j,set[j],curl*(fire?.72:1),apart*[.14,.03,-.18,-.27,.23][j],fire)
    if(j===2){
     tip.x=dims.w*.5+dims.h*(x+side*(wx-points[3][0])*magnify)/-z
     tip.y=dims.h*(.5+(y+(wy-points[3][1])*magnify)/z)
    }
   }
   model.gain=1.012+.032*lock
 }
}
const pair=[rig(-1),rig(1)]
export function paired(spell,t,tips){
 pair[0](spell,t,tips[0]);pair[1](spell,t,tips[1])
}
