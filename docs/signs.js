// Control points traced from the two palm studies in production/concepts.
// Coordinates in the left half of the drawing; the right skeleton is mirrored.
// Each digit has its own MCP, PIP and DIP with independent flex and spread.
// Reuse the skin, nail, thread and cuff UVs of the first chapter.
import {view,group,hand,mesh,clamp,lerp,smooth,PI,dims} from './engine.js?v=9'
import {sealPhase} from './poses.js?v=9'
const {sin,cos,hypot}=Math
const thunder=[
 // little, ring, middle, hooked index and opposing thumb
 [[368,492,-63,60],[487,461,-54,54],[512,420,-22,40],[467,438,14,36]],
 [[382,377,-54,69],[488,326,-39,60],[502,368,4,51],[456,413,32,42]],
 [[406,341,-28,64],[553,271,20,61],[495,361,61,55],[458,408,53,44]],
 [[326,318,0,65],[427,196,57,58],[499,237,101,47],[472,324,120,36]],
 [[278,593,14,96],[346,492,65,87],[465,451,123,60],[592,443,139,45]]
]
const tiger=[
 [[494,487,-25,48],[566,370,-60,52],[562,457,-29,43],[523,503,15,41]],
 [[470,441,-10,56],[550,301,-64,54],[588,393,-18,48],[551,459,23,43]],
 [[523,410,-20,64],[561,239,-39,59],[577,128,-31,48],[599,46,-18,42]],
 [[458,438,-11,63],[415,279,27,55],[459,161,38,49],[523,83,17,35]],
 [[477,647,21,91],[510,581,67,78],[553,473,114,57],[569,376,117,54]]
]
const palms=[
 [[255,734,0,101],[260,677,0,117],[298,578,-11,143],[340,470,-24,153],[354,372,-38,118],[396,279,-34,115],[426,228,-37,94],[444,177,-34,24]],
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
     out[q+5]=power*(.68+.29*v+.076*u+.095*rim)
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
     const roll=id===4?.136:.159,end=clamp((u-1+roll)/roll),tip=Math.sqrt(1-end*end)
     const fold=Math.cos(t*PI*2),pad=id===4
     // Flesh rises out of the palm at the thenar mound. Submerge the
     // proximal cap inside the wrist, including during a palm rotation.
     const emerge=smooth(u/(pad?.37:.25))
     q[2]-=(pad?63:51)*(1-emerge)
     q[3]*=Math.max(.001,tip)*(.98+.036*fold)*(.12+.88*Math.sqrt(emerge))
     let y=lerp(492,274,u),x=383+(y-351)*.106
     if(id===3||id===2&&fire){
       y=lerp(418,18,u)
       if(!nail&&u>.761)y=lerp(110,182,(u-.761)/.239)
       x=357+.084*y
     }
     if(id===4){
       y=lerp(211,13,u**1.78)
       x=357+.084*y
     }
     // Inside of a folded finger shows a pad instead of a second nail.
     if(!fire&&id===3){y=lerp(418,32,u);x=357+.084*y}
     const uv=[960+x,32*tip,12+y]
     const occlusion=id<2?.56:id===2&&!fire?.84:id===3?.94:1
     row(bones[id],j,q,next[0]-prev[0],next[1]-prev[1],q[3]*.93,uv,
        occlusion*(.845+.1*u-.22*smooth((.28-u)/.28))*(1-.065*Math.max(0,fold)**8))
     prev=q
   }
 }
 return function update(spell,t,tip){
   const phase=sealPhase(t,side>0?1:0)
   parent.visible=spell>0&&phase.palm
   if(!parent.visible)return
   const fire=spell===2,set=fire?tiger:thunder,idx=fire?1:0
   const {dip}=phase
   const seal=smooth((t-(side<0?.276:.393))/(side<0?.38:.279)),split=smooth((t-.943)/.29)
   const apart=1-seal+split,lock=1-apart
   const snap=smooth((t-.871)/.12)*(1-smooth((t-.99)/.15))
   magnify=(fire?.000474:.000508)*(1+.044*snap)
   wx=fire?495:265;wy=fire?790:682
   const x=side*((625-wx)*magnify+apart*(fire?.231:.162)+.124*dip)
   const y=(fire?-.192:-.138)-(fire?.681:.721)*dip+.028*snap-.082*split+.005*sin(t*19)*apart
   const z=-1.012-.161*split+.031*snap
   parent.position.set(x,y,z)
   parent.rotation.set(-.15*split,side*(.24*apart+.26*dip),side*(apart*(fire?-.33:.32)+.11*split),'ZXY')
   // Perspective along each wrist's sightline keeps opposing joints aligned.
   parent.matrixAutoUpdate=false;parent.updateMatrix()
   const m=parent.matrix.elements
   for(let j=0;j<12;j+=4){m[j]+=m[j+2]*x/z;m[j+1]+=m[j+2]*y/z}
   loft(palm,palms[idx],30,(_,u)=>[1880+411+side*5-33*u,42,12+1082-148*u],.746,u=>.91-.34*u)
   const sleeve=fabric.map(([a,b,r,...uv])=>[wx+a,wy+b,4,r,...uv])
   loft(cuff,sleeve,(sleeve.length-1)*2,q=>[960+q[4],q[5],12+q[6]],.75,u=>1-.57*smooth((u-.4)/.52))
   for(let j=0;j<5;j++){
    const curl=(1-smooth((t-.331-.029*j)/.206))*.76+split*.66
    finger(j,set[j],curl*(fire?.65:.46),apart*[.14,.03,-.092,-.128,.147][j],fire)
   }
   // Track the actual nail after wrist roll and finger flex, including depth.
   const off=bones[fire?2:4]+36*(N+1)*6
   const tx=out[off],ty=out[off+1],tz=out[off+2]
   const rz=-(tx*m[2]+ty*m[6]+tz*m[10]+m[14])
   tip.x=dims.w*.5+dims.h*(tx*m[0]+ty*m[4]+tz*m[8]+m[12])/rz
   tip.y=dims.h*(.5-(tx*m[1]+ty*m[5]+tz*m[9]+m[13])/rz)
   model.gain=1.012+.032*lock
 }
}
const pair=[rig(-1),rig(1)]
export function paired(spell,t,tips){
 pair[0](spell,t,tips[0]);pair[1](spell,t,tips[1])
}
