import {mesh} from './engine.js?v=27'

// Locate the lash line on the original 4096 × 2732 cast chart. Keep
// barycentric anchors on the moving eyelids, including when they close.
export function eyelashes(parent,{map,faces},rest){
 const anchors=[],verts=[],indices=[]
 function attach(x,y){
  const u=(1065+x)/4096*65535,v=(153+y)/2732*65535
  let best=-Infinity,root
  for(let k=0;k<faces.length;k+=3){
   const a=3*faces[k],b=3*faces[k+1],c=3*faces[k+2]
   const s=map[c+1],t=map[c+2]
   if(Math.abs(s-u)>830||Math.abs(t-v)>1120)continue
   const ax=map[a+1]-s,ay=map[a+2]-t,bx=map[b+1]-s,by=map[b+2]-t
   const det=ax*by-ay*bx
   if(!det)continue
   const l=((u-s)*by-(v-t)*bx)/det,r=(ax*(v-t)-ay*(u-s))/det,w=1-l-r
   if(Math.min(l,r,w)<-.0001)continue
   const i=map[a],j=map[b],h=map[c]
   const z=l*rest[7*i+2]+r*rest[7*j+2]+w*rest[7*h+2]
   if(z>best){best=z;root=[6*i,6*j,6*h,l,r,w]}
  }
  return root
 }
 const {sin,cos}=Math
 for(const side of [-1,1])for(let j=0;j<43;j++){
  const t=(j+.24*sin(17*j+side))/42
  const x=side>0?294-t*170:472+t*166
  const y=331-15*t-158*t*(1-t)+1.5*sin(6*t)+(side<0?3:0)
  const root=attach(x,y)
  if(!root)continue
  const length=(.95+2.45*t+.8*sin(t*3.14))*(1+.21*cos(6.79*j+side))
  const fan=side*(t*.8-.25+.18*sin(19*j))
  const start=verts.length/6
  anchors.push([...root,length,fan])
  for(let k=0;k<=4;k++){
   for(let i=0;i<2;i++)verts.push(0,0,0,0,0,.64+.31*sin(k*.8))
   if(k){
    const a=start+2*k
    indices.push(a-2,a-1,a,a,a-1,a+1)
   }
  }
 }
 const lashes=mesh(parent,verts,indices,0,0x251a1a,128)
 lashes.radius=1.2
 const p=lashes.vertices
 return (v,m,blink)=>{
  let cursor=0
  for(const [a,b,c,l,r,w,length,fan] of anchors){
   for(let d=0;d<3;d++){
    const base=l*v[a+d]+r*v[b+d]+w*v[c+d]
    for(let k=0;k<=4;k++){
     const t=k*.25,x=t*fan,y=t*(.48*t-.18-.99*blink),z=.075+t*(.91-.27*blink)
     const mid=base+.001*length*(m[d]*x+m[4+d]*y+m[8+d]*z)
     const width=(1-t*.97)*.000122*m[d]
     p[cursor+12*k+d]=mid-width
     p[cursor+12*k+d+6]=mid+width
    }
   }
   cursor+=60
  }
 }
}
