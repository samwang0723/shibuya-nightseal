// Split the two supplied scans along their painted lip lines, before the
// UV charts are uploaded. Both sides of a cut start at the same point.
import {group,mesh,smooth} from './engine.js?v=27'
const {abs,exp,max,sqrt}=Math
const bell=x=>exp(-x*x)

function cutLips(data,stride,unit,half,line){
 const {rest,count,skin}=data
 const distance=new Float32Array(count)
 for(let i=0;i<count;i++){
  const j=stride*i
  if(rest[j+2]>.047*unit&&abs(rest[j]/unit+.005)<.038)
   distance[i]=rest[j+1]/unit-line(abs(rest[j]/unit+.005))
 }
 const cut=new Map(),points=[],rows=[],links=[]
 const corner=i=>{
  const slot=rows.length
  rows.push({top:i,bottom:i})
  return slot
 }
 for(const part of data.parts){
  const {faces,map,n}=part,indices=[],chart=[]
  // Adjacent triangles can have different UVs at the same welded point.
  // The weighted position is shared; the interpolated UV is per triangle.
  function crossing(a,b){
   const i=map[a*3],j=map[b*3],u=distance[i]/(distance[i]-distance[j])
   const mix=(r,s)=>r+(s-r)*u
   const x=mix(rest[i*stride],rest[j*stride])
   if(abs(x/unit+.005)>=half)return null
   const key=Math.min(i,j)*65536+max(i,j)
   let row=cut.get(key)
   if(row===undefined){
    const top=count+points.length/stride
    row=rows.length
    cut.set(key,row)
    rows.push({top,bottom:top+1,source:i})
    const value=[x,mix(rest[i*stride+1],rest[j*stride+1]),mix(rest[i*stride+2],rest[j*stride+2])]
    if(skin)value.push(0)
    points.push(...value,...value)
   }
   const {top,bottom}=rows[row],near=n+chart.length/3
   const s=Math.round(mix(map[a*3+1],map[b*3+1])),t=Math.round(mix(map[a*3+2],map[b*3+2]))
   chart.push(distance[i]>0?top:bottom,s,t,distance[i]>0?bottom:top,s,t)
   return {near,far:near+1,row}
  }
  for(let k=0;k<faces.length;k+=3){
   const i=faces[k],j=faces[k+1],l=faces[k+2]
   const x=distance[map[3*i]],y=distance[map[3*j]],z=distance[map[3*l]]
   if(!x||!y||!z||x*y>0&&x*z>0)continue
   // Rotate so the lone vertex on one side of the seam is first.
   const a=x*y>0?l:x*z>0?j:i,b=a===i?j:a===j?l:i,c=a===i?l:a===j?i:j
   const left=crossing(a,b),right=crossing(a,c)
   if(!left&&!right)continue
   if(left&&right){
    faces.set([a,left.near,right.near],k)
    indices.push(left.far,b,c,left.far,c,right.far)
   }else if(left){
    faces.set([a,left.near,c],k)
    indices.push(left.far,b,c)
   }else{
    faces.set([a,b,right.near],k)
    indices.push(right.far,b,c)
   }
   links.push([left?.row??corner(map[3*b]),right?.row??corner(map[3*c])])
  }
  if(!indices.length)continue
  part.n+=chart.length/3
  part.map=new Uint16Array(map.length+chart.length)
  part.map.set(map);part.map.set(chart,map.length)
  part.faces=new Uint16Array(faces.length+indices.length)
  part.faces.set(faces);part.faces.set(indices,faces.length)
 }
 data.count+=points.length/stride
 // Round-tripping to the body's integer grid would collapse short edges.
 data.rest=new Float32Array(data.count*stride)
 data.rest.set(rest);data.rest.set(points,rest.length)
 if(skin){
  data.skin=new Uint8Array(data.count*8)
  data.skin.set(skin)
  for(const {top,bottom,source} of rows)if(top!==bottom){
   // Both endpoints on this scan are attached to the head at full weight.
   const bone=skin.subarray(source*8,source*8+8)
   data.skin.set(bone,top*8);data.skin.set(bone,bottom*8)
  }
 }
 return {rows,links,count}
}

// Connect the deformed edges with a recessed inner lip, a shaded tongue
// and a narrow ridge of enamel visible under the upper lip on open vowels.
function lining(parent,rows,links,rest,stride,unit,half){
 const root=group(parent)
 function ribbon(n,color){
  const indices=[]
  for(const [a,b] of links)for(let k=0;k<n-1;k++){
   const i=a*n+k,j=b*n+k
   indices.push(i,j,i+1,j,j+1,i+1)
  }
  const o=mesh(root,new Float32Array(6*n*rows.length),indices,0,color,128)
  o.radius=2.1
  return o.vertices
 }
 const inner=ribbon(5,0x803e3b),teeth=ribbon(2,0xdbc3af)
 const height=[0,.14,.5,.79,1],depth=[0,.004,.008,.003,0],light=[.88,.39,.18,.52,.87]
 for(const [i,row] of rows.entries()){
  const a=abs(rest[row.top*stride]/unit+.005)
  row.width=max(0,1-(a/half)**2)
  row.exposure=smooth((.017-a)/.008)
  for(let j=0;j<5;j++)inner[30*i+6*j+5]=light[j]*(.55+.45*row.width)
  const enamel=row.exposure*(1-.20*bell(a/.0012)-.16*bell((a-.0084)/.0014))
  teeth[12*i+5]=.32*enamel
  teeth[12*i+11]=(.59+.13*row.width)*enamel
 }
 root.visible=false
 return (v,m,turn=0)=>{
  root.visible=!!v
  if(!root.visible)return
  const s=Math.sin(turn),c=Math.cos(turn)
  for(let d=0;d<3;d++){
   const axis=.01*(m[d]*s+m[8+d]*c)
   for(let i=0;i<rows.length;i++){
    const {top,bottom,width,exposure}=rows[i]
    const a=v[top*6+d],span=v[bottom*6+d]-a,inward=axis*width
    for(let j=0;j<5;j++)inner[i*30+j*6+d]=a+span*height[j]-inward*depth[j]
    teeth[i*12+d]=a+span*.08-inward*.0025
    teeth[i*12+6+d]=a+span*(.08+.19*exposure)-inward*.003
   }
  }
 }
}

export function heroMouth(parent,data){
 const packed=!!data.skin,unit=packed?16000:1,stride=packed?4:3
 const half=packed ? .025 : .021
 const line=packed?a=>1.5241+.00065*bell((a-.009)/.004):a=>1.52715+.00066*bell((a-.007)/.005)
 const {rows,links,count}=cutLips(data,stride,unit,half,line)
 const {rest}=data,draw=lining(parent,rows,links,rest,stride,unit,half)
 // Fit only the front of the lower face. The cheeks follow the jaw,
 // but nose, eyelids, throat and collar keep their original transforms.
 const edits=[]
 for(let i=0;i<data.count;i++){
  const k=i*stride,x=rest[k]/unit+.005,y=rest[k+1]/unit,z=rest[k+2]/unit
  const a=abs(x)
  if(a>.068||z<.008||y<1.463||y>1.545)continue
  const d=i>=count?0:y-line(a)
  const upper=i>=count?(i-count)%2===0:d>0
  const front=smooth((z-.008)/.044)*smooth((.068-a)/.024)*smooth((y-1.463)/.03)*smooth((1.545-y)/.006)
  const hinge=front*smooth((.014-d)/.032)*bell(a/.055)
  const rim=max(0,1-(a/half)**2)*bell(d/(upper ? .0075 : .009))*front
  const muscle=smooth((half+.013-a)/.017)*bell(d/.012)*front
  const drop=-.0068*hinge+(upper ? .0041 : -.0055)*rim
  const retreat=-.0018*hinge-.0007*rim
  edits.push([k,rest[k],rest[k+1],rest[k+2],unit*drop,unit*retreat,
              unit*muscle*x*-.19,unit*muscle*.0035])
 }
 let active=false
 function pose(voice,target=rest){
  const open=voice?.open||0
  if(!open&&!active)return
  active=!!open
  if(!active)draw(null)
  const round=(voice?.round||0)*sqrt(open)
  for(let i=0;i<edits.length;i++){
   const e=edits[i],k=e[0]
   target[k]=e[1]+round*e[6]
   target[k+1]=e[2]+open*e[4]
   target[k+2]=e[3]+open*e[5]+round*e[7]
  }
 }
 return {pose,finish(v,m,turn){if(active)draw(v,m,turn)}}
}
