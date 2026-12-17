import {prepareFace,expression} from './face-geometry.js?v=53'
import {group,mesh,smooth} from './engine.js?v=27'
const {abs,exp,max}=Math
const bell=x=>exp(-x*x)

// Connect the deformed edges with a recessed inner lip, a shaded tongue
// and a narrow ridge of enamel visible under the upper lip on open vowels.
function lining(parent,{rows,links,rest,stride,unit,half,centre}){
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
 const inner=ribbon(5,0x803e3b),teeth=ribbon(2,0xc5b2a0)
 const height=[0,.14,.5,.79,1],depth=[0,.004,.008,.003,0],light=[.88,.39,.18,.52,.87]
 for(const [i,row] of rows.entries()){
  const a=abs(rest[row.top*stride]/unit-centre)
  row.width=max(0,1-(a/half)**2)
  row.exposure=smooth((.017-a)/.008)
  for(let j=0;j<5;j++)inner[30*i+6*j+5]=light[j]*(.55+.45*row.width)
  const enamel=row.exposure*(1-.20*bell(a/.0012)-.16*bell((a-.0084)/.0014))
  teeth[12*i+5]=.32*enamel
  teeth[12*i+11]=(.53+.15*row.width)*enamel
 }
 root.visible=false
 return (v,m,turn=0)=>{
  root.visible=!!v
  if(!root.visible)return
  const s=Math.sin(turn),c=Math.cos(turn)
  for(let d=0;d<3;d++){
   const axis=(m[d]*s+m[8+d]*c)/(Math.hypot(m[8],m[9],m[10])||1)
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


// The closed-eye scan has no sclera or iris. A curved strip between the
// real eyelid edges stays in place in both the floor and bench poses.
function eyeball(parent,{rest,stride,unit},{rows,links,x,lightMap}){
 const n=17,idx=[]
 for(const [a,b] of links)for(let j=0;j<n-1;j++){
  const i=n*a+j,k=n*b+j
  idx.push(i,k,i+1,k,k+1,i+1)
 }
 const globe=mesh(parent,new Float32Array(n*rows.length*6),idx,0,0xe2d0c1,128)
 globe.visible=false
 const painted=lightMap?.length===rows.length*n
 const local=rows.map(({top})=>1000*(rest[top*stride]/unit-x))
 // The mesh's edge list is in triangle order. Search in local X so
 // the iris and its catchlight track the same fixation through blinks.
 const order=painted?rows.map((_,i)=>i).sort((a,b)=>local[a]-local[b]):null
 return (v,m,{blink,gaze})=>{
  globe.visible=blink<.995
  if(!globe.visible)return
  const p=globe.vertices
  for(let i=0;i<rows.length;i++){
   const {top,bottom}=rows[i]
   const dx=local[i]-gaze*1.85
   let left,right,blend
   if(painted){
    let a=0,b=order.length-1
    while(b-a>1){
     const mid=(a+b)>>1
     if(local[order[mid]]<dx)a=mid
     else b=mid
    }
    left=order[a];right=order[b]
    blend=Math.min(1,max(0,(dx-local[left])/max(.0001,local[right]-local[left])))
   }
   for(let j=0;j<n;j++){
    const t=j/(n-1),k=6*(i*n+j),dy=(t-.44)*7.8*(1-blink)
    const r=Math.hypot(dx,dy)
    const bulge=.00094*4*t*(1-t)*max(0,1-(local[i]/15)**2)
    for(let d=0;d<3;d++)p[k+d]=(1-t)*v[6*top+d]+t*v[6*bottom+d]+m[8+d]*bulge
    const light=.15+.85*Math.sin(Math.PI*t)**.43
    if(painted){
     const row=Math.round((.5+(t-.5)*(1-blink))*(n-1))
     const tone=((1-blend)*lightMap[left*n+row]+blend*lightMap[right*n+row])/255
     const edge=.38+.62*Math.sin(Math.PI*t)**.32
     const glint=bell((dx-1.54)/.89)*bell((dy+1.2)/.79)
     const iris=1-smooth((Math.hypot(dx,dy-.42)-5.05)/.95)
     const pupil=bell(r/2.32)
     p[k+5]=edge*(tone*(1.28-.30*iris-.60*pupil)+.022+.91*glint+.081*(1-iris))
     continue
    }
    p[k+5]=light*(.044+.16*smooth((r-2.25)/1.35)*smooth((5.7-r)/1.25)+.63*smooth((r-5.1)/1.1)+
      .86*bell((dx-1.5)/.88)*bell((dy+1.47)/.73)+.35*bell((dx+2.7)/.62)*bell((dy-1)/.52))
   }
  }
 }
}

// Prepare once per scan, bind once per actor (including Oda's two lenses).
export {prepareFace,expression}
export function bindFace(parent,face){
 const draw=lining(parent,face)
 const eyes=face.sockets.map(s=>eyeball(parent,face,s))
 let active=false,look
 return {
  pose(voice,eye,target){
   look=eye
   face.pose(voice,eye,target)
   active=!!voice?.open
   if(!active)draw(null)
  },
  finish(v,m,turn){
   if(active)draw(v,m,turn)
   for(const show of eyes)show(v,m,look)
  }
 }
}
export function rigFace(parent,data,role){
 const face=prepareFace(data,role)
 if(data.eyeLight)face.sockets.forEach((s,i)=>{s.lightMap=data.eyeLight[i]})
 return bindFace(parent,face)
}
