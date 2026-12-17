import {mesh,Vector3} from '../engine.js?v=27'
import {polish,METAL} from '../finish.js?v=27'

// A single rigid draw in the abbot's bind space. Dimensions in millimetres.
export function spectacles(parent){
 const vertices=[],indices=[],sides=8,tau=2*Math.PI
 const front=new Vector3(0,0,1),up=new Vector3(0,1,0)
 // Each station stores x, y, z, wire radius and bronze tint. Use a fixed
 // reference axis perpendicular to the plane of each bend to avoid twists.
 function wire(path,axis,loop=false){
  const base=vertices.length/6,count=path.length
  const tangent=new Vector3(),u=new Vector3(),v=new Vector3()
  for(let i=0;i<count;i++){
   const [x,y,z,r,tint=1]=path[i]
   const a=path[i-1]??(loop?path[count-1]:path[i])
   const b=path[i+1]??(loop?path[0]:path[i])
   tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   u.crossVectors(tangent,axis).normalize()
   v.crossVectors(tangent,u)
   for(let j=0;j<sides;j++){
    const c=Math.cos(tau*j/sides),s=Math.sin(tau*j/sides)
    const dx=c*u.x+s*v.x,dy=c*u.y+s*v.y,dz=c*u.z+s*v.z
    // A narrow highlight also reads on the software renderer.
    const shine=Math.max(0,.78*dy+.62*dz)
    vertices.push((x+r*dx)*.001,(y+r*dy)*.001,(z+r*dz)*.001,0,0,
     tint*(.63+.21*dy+.14*dz+1.06*shine**12))
    if(!loop&&i===count-1)continue
    const p=base+i*sides,q=base+(i+1)%count*sides,k=(j+1)%sides
    indices.push(p+j,p+k,q+j,q+j,p+k,q+k)
   }
  }
  if(!loop)for(let j=1,end=base+(count-1)*sides;j<sides-1;j++)
   indices.push(base,base+j+1,base+j,end,end+j,end+j+1)
 }
 for(const sign of [-1,1]){
  // Slight wrap toward the temples and forward tilt above the cheeks.
  const rim=Array.from({length:56},(_,i)=>{
   const a=tau*i/56,c=Math.cos(a),s=Math.sin(a)
   return [sign*(36+24*c),1780+24*s,90.6-2.6*c+1.3*s,.96+.09*s,1+.11*Math.cos(7*a)]
  })
  wire(rim,front,true)
  const side=path=>wire(path.map(([x,...rest])=>[x*sign,...rest]),up)
  // Nose pad, curved endpiece, hinge barrel and temple over the ear.
  side([[12.6,1775,92.9,.81],[11.9,1774,90,.77],[11.7,1772,88,1.55,.78]])
  side([[59.6,1784,88.2,1.36],[63,1784.2,87.6,1.66],[70,1784.5,85,1.23],
   [76,1784.8,81,1.36],[79,1785,76,1.68],[80,1785,72,1.55]])
  side([[79.8,1785,73,1.97,1.27],[80.7,1785,69,1.97,1.27],
   [81.4,1785,66,1.26,.74],[85,1786,48,1.1,.69],[89,1787,16,1.06,.66],
   [93,1789,-9,1.04,.72],[97,1792,-27,1.3,.65],[99,1792,-40,1.58,.56],
   [99,1790,-51,1.79,.5],[97,1781,-60,1.92,.45],[94,1767,-67,1.59,.46]])
 }
 wire(Array.from({length:17},(_,i)=>{
  const t=i/8-1
  return [12.5*t,1790-5.6*t*t,95-1.6*t*t,1.17-.25*t*t,1.06]
 }),front)
 const frame=polish(mesh(parent,vertices,indices,0,0x986037,128|524288),METAL)
 frame.resident=true
 frame.matrixAutoUpdate=false
 return (pose,heightOffset)=>{
  // Joint 5, same row-major 3x4 transform and grounding as the face.
  frame.matrix.set(pose[60],pose[61],pose[62],pose[63],
   pose[64],pose[65],pose[66],pose[67]+heightOffset,
   pose[68],pose[69],pose[70],pose[71],0,0,0,1)
  frame.matrixWorldNeedsUpdate=true
 }
}
