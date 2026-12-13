import {mesh,group,PI,art,tex,skin} from './engine.js?v=6'
const palmMap=tex(art.claw,true)
const ring=24
// Continuous, capped rings. UVs stay just inside the photographed skin or
// fabric so neither the back of a finger nor a bent elbow samples the key.
function segment(parent,base,rows,map,scale,thickness,shade=1){
 const v=[],indices=[]
 const [ox,oy]=base
 const w=map===skin?1536:1254,h=map===skin?1024:1254
 for(let j=0;j<rows.length;j++){
  const [y,x,r,u=x,s=y,half=r*.78,depth=0]=rows[j]
  for(let k=0;k<ring;k++){
   const a=2*PI*k/ring,b=Math.sin(a),z=Math.cos(a)
   const l=(.66+.26*Math.abs(z)+.06*b)*shade
   v.push((x-ox+r*b)*scale,(oy-y)*scale,(depth+z*r*thickness)*scale,(u+half*b)/w,s/h,l)
   if(j){
    const i=j*ring+k,t=j*ring+(k+1)%ring
    indices.push(i-ring,t-ring,i,t-ring,t,i)
   }
  }
 }
 const end=(rows.length-1)*ring
 for(let i=1;i<ring-1;i++)indices.push(0,i,i+1,end,end+i+1,end+i)
 // No alpha testing on a closed anatomical volume.
 return mesh(parent,v,indices,map,0xffffff,0)
}
const fingers=[
 [[140,295,7],[153,314,30],[204,447,46],[251,533,51],[322,654,53],[330,708,39]],
 [[364,82,13],[365,106,33],[379,218,43],[403,351,51],[435,538,51],[439,626,43]],
 [[586,10,13],[578,47,41],[575,187,46],[578,325,52],[571,518,54],[572,609,45]],
 [[828,92,11],[819,124,36],[799,250,43],[765,363,47],[728,519,51],[701,606,44]],
 [[1130,550,9],[1110,578,29],[1018,661,61],[950,751,74],[856,825,96],[760,912,79]]
]
function claw(wrist,side){
 const palm=group(wrist),unit=.000108
 palm.scale.x=side===0?1:-1
 const center=[556,1150]
 segment(palm,center,[[522,585,147,580,555,157],[571,560,223,584,598,168],[636,515,265,567,649,195],[773,535,284,557,775,237],[881,598,299,593,870,240],[981,585,237,580,950,214],[1109,559,177,555,1104,146],[1229,556,161,554,1212,136],[1260,552,137,550,1247,104]],palmMap,unit,.377,.92)
 // The source outlines use x,y. The ring builder consumes height first.
 const joints=fingers.map((outline,i)=>{
  const rows=outline.map(([x,y,r])=>[y,x,r,x,y,r*.66])
  const origin=rows[4],hinge=rows[2]
  const first=group(palm,(origin[1]-center[0])*unit,(center[1]-origin[0])*unit,0)
  const second=group(first,(hinge[1]-origin[1])*unit,(origin[0]-hinge[0])*unit,0)
  const a=rows.slice(2)
  segment(first,[origin[1],origin[0]],[[hinge[0]-26,hinge[1],hinge[2]*.7,hinge[1],hinge[0]],...a],palmMap,unit,.95)
  segment(second,[hinge[1],hinge[0]],[...rows.slice(0,3),[hinge[0]+27,hinge[1],hinge[2]*.63,hinge[1],hinge[0]]],palmMap,unit,.96)
  return [first,second]
 })
 return (strike,curl,t)=>{
  const d=side?1:-1
  wrist.rotation.set(PI-.94*strike+.38*curl,d*(-.35+.26*strike),d*(.21+.17*strike),'XYZ')
  for(let i=0;i<joints.length;i++){
   const [a,b]=joints[i],v=1-.11*i
   const wave=.085*Math.sin(t*6+i*1.04)
   a.rotation.x=i===4?.16+.24*curl:.13+v*(.32-.24*strike+.64*curl)+wave
   b.rotation.x=i===4?.21+.37*curl:.29+v*(.4-.27*strike+.77*curl)+wave
   a.rotation.z=i===4?.08:.052*(1.5-i)*strike
  }
 }
}
const elbowUV=[
 [[109,83,62],[421,446,464]],
 [[632,606,579],[923,950,958]],
 [[1100,1074,1071],[1439,1468,1473]]
]
export function zombieArm(body,root,rows,type,side){
 const x=i=>(rows[i][1]+rows[i][2])/2,y=i=>rows[i][0]
 const a=[x(0),y(0)],b=[x(3),y(3)]
 const arm=group(body,(a[0]-root[0])*.001,(root[1]-a[1])*.001,0)
 const elbow=group(arm,(b[0]-a[0])*.001,(a[1]-b[1])*.001,0)
 const r=type===2?29:36
 const [u,v,w]=elbowUV[type][side]
 const topUV=type===0?[167,383][side]:type===1?[693,864][side]:[1180,1360][side]
 const upperU=[[[156,124],[394,411]],[[682,651],[886,903]],[[1161,1125],[1364,1417]]][type][side]
 segment(arm,a,[
  [y(0)-19,x(0),8,topUV,y(0)+25,6],[y(0)-6,x(0),r*.79,topUV,y(0)+24,10],
  [y(0)+22,x(0),r,topUV,y(0)+29,17],
  [y(1),x(1),r,upperU[0],y(1),14],[y(2),x(2),r*.94,upperU[1],y(2),13],
  [y(3),x(3),r,u,y(3),15],[y(3)+22,x(3),r*.81,u,y(3),11],[y(3)+32,x(3),6,u,y(3),4]
 ],skin,.001,.93)
 const wristY=type===2?483:501
 segment(elbow,b,[
  [b[1]-26,b[0],6,u,b[1],5],[b[1]-13,b[0],r*.82,u,b[1],13],
  [b[1]+14,b[0],r,u,b[1]+12,11],
  [y(4),x(4),r*.91,v,y(4),type===2?7:13],[wristY-20,w,21,w,wristY-12,6],
  [wristY,w,18,w,wristY-4,6],[wristY+13,w,14,w,wristY-3,6]
 ],skin,.001,.94)
 const wrist=group(elbow,(w-b[0])*.001,(b[1]-wristY)*.001,0)
 return [arm,elbow,claw(wrist,side)]
}
