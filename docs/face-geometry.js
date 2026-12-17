// Landmarks measured in millimetres on the unposed scans, +Z facing forward.
// Mouth seam height, half width, corner lift, eye line, pupil spacing from
// centre, front depth cutoff, centre X and half aperture.
const marks={
 master:[1689,26,1,1761,33,65,0,5],
 abbot:[1709,34,2.4,1786,36,46,0,3.6],
 oda:[665,25,-1,745,32,92,0,4.7],
 satsuki:[579,20,-1,640,29,58,0,5.6],
 yuta:[559,24,1,626,33,55,0,4],
 commuter:[1588,25,0,1659,31,34,-1,5],
 student:[1407,23,1,1473,30,34,-1,5.6],
 staff:[1458,23,1,1525,30,48,-1,5.5],
 hero:[1524.1,25,0,1595,31,47,-5,4.5],
 ronin:[1527.15,21,0,1594,29.2,47,-5,4.7]
}
const {abs,exp,max,min,hypot}=Math
const bell=x=>exp(-x*x)
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const edge=(a,b)=>min(a,b)*65536+max(a,b)

// Split long edges locally. Both triangles sharing an edge see the same
// midpoint, even at UV islands. Never split the rest of the costume.
function refine(data,role,mouth,eyes,front){
 const {rest,skin,parts}=data,points=Array.from(rest),weights=Array.from(skin)
 const charts=parts.map(p=>({uv:Array.from(p.map),tri:p.faces}))
 const near=role==='abbot'
 for(let pass=0;pass<(near?5:3);pass++){
  const split=new Map()
  function midpoint(a,b){
   const key=edge(a,b)
   if(split.has(key))return split.get(key)
   const i=4*a,j=4*b
   const x=(points[i]+points[j])/32,y=(points[i+1]+points[j+1])/32,z=(points[i+2]+points[j+2])/32
   if(abs(x)>74||y<mouth-55||y>eyes+56||z<front-12)return -1
   const detail=abs(y-eyes)<16&&abs(x)>9||abs(y-mouth)<15&&abs(x)<44
   const limit=detail?(near?2.4:4.8):10
   if(hypot(points[i]-points[j],points[i+1]-points[j+1],points[i+2]-points[j+2])<16*limit)return -1
   const id=points.length/4
   split.set(key,id)
   points.push(x*16,y*16,z*16,0)
   // Prefer the more strongly bound endpoint on the edge of the skull.
   const source=8*(weights[8*a+4]>=weights[8*b+4]?a:b)
   for(let k=0;k<8;k++)weights.push(weights[source+k])
   return id
  }
  for(const chart of charts){
   const {uv,tri}=chart,indices=[],cache=new Map()
   function cut(i,j){
    const id=midpoint(uv[i*3],uv[j*3])
    if(id<0)return -1
    const key=edge(i,j)
    if(!cache.has(key)){
     cache.set(key,uv.length/3)
     uv.push(id,(uv[i*3+1]+uv[j*3+1])/2,(uv[i*3+2]+uv[j*3+2])/2)
    }
    return cache.get(key)
   }
   for(let i=0;i<tri.length;i+=3){
    let a=tri[i],b=tri[i+1],c=tri[i+2],p=cut(a,b),q=cut(b,c),r=cut(c,a)
    if(p<0&&q<0&&r<0){indices.push(a,b,c);continue}
    if(p>=0&&q>=0&&r>=0){indices.push(a,p,r,p,b,q,r,q,c,p,q,r);continue}
    // Rotate a partially split triangle to put the uncut edge last.
    while(p<0||r>=0){[a,b,c]=[b,c,a];[p,q,r]=[q,r,p]}
    indices.push(a,p,c)
    if(q<0)indices.push(p,b,c)
    else indices.push(p,b,q,p,q,c)
   }
   chart.tri=indices
  }
  if(!split.size)break
 }
 data.count=points.length/4
 data.skin=new Uint8Array(weights)
 data.rest=new Float32Array(points)
 for(const [i,{uv,tri}] of charts.entries()){
  if(data.count>=65536||uv.length/3>=65536)throw Error('Face exceeds the 16-bit mesh limit')
  Object.assign(parts[i],{map:new Uint16Array(uv),faces:new Uint16Array(tri),n:uv.length/3})
 }

}

function cutSeam(data,stride,unit,half,line,centre,front){
 const {rest,count,skin}=data
 const distance=new Float32Array(count)
 for(let i=0;i<count;i++){
  const j=stride*i
  if(rest[j+2]>front*unit&&abs(rest[j]/unit-centre)<half+.014)
   distance[i]=rest[j+1]/unit-line(abs(rest[j]/unit-centre))||1e-8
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
   if(abs(x/unit-centre)>=half)return null
   const key=Math.min(i,j)*65536+max(i,j)
   let row=cut.get(key)
   if(row===undefined){
    const top=count+points.length/stride
    row=rows.length
    cut.set(key,row)
    rows.push({top,bottom:top+1,source:i})
    const value=[x,mix(rest[i*stride+1],rest[j*stride+1]),mix(rest[i*stride+2],rest[j*stride+2])]
    while(value.length<stride)value.push(0)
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
  if(part.n>=65536)throw Error("UV batch too large")
  part.map=new Uint16Array(map.length+chart.length)
  part.map.set(map);part.map.set(chart,map.length)
  part.faces=new Uint16Array(faces.length+indices.length)
  part.faces.set(faces);part.faces.set(indices,faces.length)
 }
 data.count+=points.length/stride
 if(data.count>=65536||!links.length)throw Error("Invalid facial seam")
 // Round-tripping to the body's integer grid would collapse short edges.
 data.rest=new Float32Array(data.count*stride)
 data.rest.set(rest);data.rest.set(points,rest.length)
 if(skin){
  data.skin=new Uint8Array(data.count*8)
  data.skin.set(skin)
  for(const {top,bottom,source} of rows)if(top!==bottom){
   // Keep both rims on the same skull transform when the mouth closes.
   const bone=skin.subarray(source*8,source*8+8)
   data.skin.set(bone,top*8);data.skin.set(bone,bottom*8)
  }
 }
 return {rows,links,count}
}

// Seconds on the shot clock. Short closing stroke, slower reopening,
// independent fixation changes and occasional paired blinks.
export function expression(t,seed,voice,closed=0){
 const phase=t+seed*.743
 const pulse=d=>ease((d+.088)/.084)*(1-ease((d-.02)/.138))
 const cycle=phase%13.7
 const blink=max(closed,pulse(cycle-1.34),pulse(cycle-5.92),pulse(cycle-8.95),pulse(cycle-9.24)*.74,pulse(cycle-12.52))
 const fix=phase*.81,step=Math.floor(fix),u=ease((fix-step)*11)
 const look=k=>Math.sin(k*2.27+seed)*.86
 const gaze=((1-u)*look(step)+u*look(step+1))*(voice?.open ? .76 : 1)
 return {blink,gaze,lift:Math.sin(phase*1.83)*.31+(voice?.open||0)*.58}
}

export function prepareFace(data,role){
 const [mouth,half,lift,eyes,span,front,cx,aperture]=marks[role]
 const stride=data.bind?7:data.skin?4:3,unit=stride===7?30000:stride===4?16000:1
 if(stride===4&&role!=='hero'&&role!=='master')refine(data,role,mouth,eyes,front)
 const line=a=>(mouth+lift*(1000*a/half)**2+
  (role==='hero'||role==='ronin'||role==='master' ? .65*bell((a*1000-8)/4):0))*.001
 const seam=cutSeam(data,stride,unit,half/1000,line,cx/1000,front/1000)
 // The passenger was scanned unconscious. Separate both lashes so the
 // reopened eyes have an actual aperture when he responds to the taps.
 const lashLine=a=>.626+.00145*(a/.014)**2
 const sockets=role==='yuta'?[-1,1].map(sign=>{
  const x=sign*.033
  return {...cutSeam(data,stride,unit,.014,lashLine,x,.061),x}
 }):[]
 const r=data.rest,scale=unit/1000,muscles=[],lids=[]
 // Precompute the sparse deformation masks once. Centres are bind-space
 // values, so neither head turns nor dropped frames accumulate drift.
 for(let i=0;i<data.count;i++){
  const k=i*stride,x=r[k]/scale-cx,y=r[k+1]/scale,z=r[k+2]/scale,a=abs(x)
  if(z<front-14||a>71||y<mouth-65||y>eyes+36)continue
  const mask=ease((z-front+14)/14)
  const d=i>=seam.count&&i<(sockets[0]?.count??data.count)?0:y-line(a*.001)*1000
  if(d<21){
   const upper=i>=seam.count?(i-seam.count)%2===0:d>0
   const falloff=mask*ease((69-a)/24)*ease((d+65)/29)*ease((21-d)/7)
   const hinge=falloff*ease((14-d)/32)*bell(a/55)
   const rim=max(0,1-(a/half)**2)*bell(d/(upper?7.5:9))*falloff
   const muscle=ease((half+13-a)/17)*bell(d/12)*falloff
   muscles.push([k,r[k],r[k+1],r[k+2],scale*(-7.5*hinge+(upper?4.2:-6.4)*rim),
    scale*(-1.8*hinge-.7*rim),scale*muscle*x*-.19,scale*muscle*3.5])
  }
  const dx=a-span,dy=y-eyes-.045*dx
  if(abs(dx)>27||abs(dy)>30)continue
  const w=mask*ease((18-abs(dx))/6)
  const lid=w*ease((aperture+6-abs(dy))/5.6)
  const iris=role==='yuta'?0:w*ease((aperture+.5-abs(dy))/2.5)*ease((12-abs(dx))/6)
  const brow=mask*bell(dx/20)*bell((dy-15)/5)
  let travel=lid*(dy+aperture*.44)*.974
  if(role==='yuta'){
   const socket=sockets[+(x>0)]
   const gap=y-lashLine(abs(dx)/1000)*1000
   const upper=i>=sockets[0].count?(i-socket.count)%2===0:gap>0
   travel=(upper?4.6:-1.65)*max(0,1-(dx/14)**2)*bell(gap/6.5)*mask
  }
  lids.push([k,r[k],r[k+1],r[k+2],scale*travel,scale*iris,scale*brow,scale*lid])
 }
 function pose(voice,eye,target=r){
  const open=voice?.open||0,round=(voice?.round||0)*Math.sqrt(open)
  for(let i=0;i<muscles.length;i++){
   const e=muscles[i],k=e[0]
   target[k]=e[1]+round*e[6]
   target[k+1]=e[2]+open*e[4]
   target[k+2]=e[3]+open*e[5]+round*e[7]
  }
  const {blink,gaze,lift}=eye
  const closure=role==='yuta'?blink-1:blink
  for(let i=0;i<lids.length;i++){
   const e=lids[i],k=e[0]
   target[k]=e[1]+1.9*e[5]*gaze*(1-blink)
   target[k+1]=e[2]-closure*e[4]+lift*(1.65*e[6]+.74*e[5]*(1-blink))
   target[k+2]=e[3]+.63*closure*e[7]+.38*lift*e[6]
  }
 }
 return {...seam,sockets,rest:r,stride,unit,half:half*.001,centre:cx*.001,pose}
}
