// Additive sprites in world space share the scene's depth buffer, so the
// far plume passes behind the fuselage. Batch the two trails in one draw.
import {mesh,glow,cam,Vector3,smooth} from '../engine.js?v=33'
const {sin,cos}=Math
export function spray(hull,seeds){
 const ix=[],v=new Float32Array(24*seeds.length)
 for(let j=0;j<seeds.length;j++){
  const k=j*4
  ix.push(k,k+1,k+2,k,k+2,k+3)
  for(let l=0;l<4;l++){
   v[(k+l)*6+3]=+(l===1||l===2)
   v[(k+l)*6+4]=+(l>=2)
  }
 }
 const mist=mesh(hull,v,ix,glow,0x9cfbf8,4)
 mist.noReflect=true
 const up=new Vector3(),right=new Vector3()
 return (active,t)=>{
  mist.visible=active
  if(!active)return
  const orientation=hull.quaternion.clone().invert().multiply(cam.quaternion)
  up.set(0,1,0).applyQuaternion(orientation)
  right.set(1,0,0).applyQuaternion(orientation)
  for(let j=0;j<seeds.length;j++){
   const [a,b,c,d]=seeds[j],haze=j<132
   const f=(b+t*(.38+c*.09))%1
   const spread=f*(.46+f)
   const x=(j%2?1:-1)*(1.19+5.43*f+(a-.5)*4.6*spread+.21*spread*sin(f*21+t))
   const y=.86-3.08*f-9.85*f*f+(d-.5)*2.4*spread
   const z=.18+4*f+(c-.5)*5*spread+.41*f*cos(f*12+t)
   const size=haze?.61+3.9*f:.042+d*.086+f*.062
   const fade=smooth((t-2.11*f)*3.6)*(1-smooth((f-.49)/.51))
   const l=fade*(haze?.20:.74+d*.65)
   for(let q=0;q<4;q++){
    const k=24*j+6*q,p=mist.vertices
    const w=(p[k+3]-.5)*size,h=(.5-p[k+4])*size*(haze?.86:1.52)
    p[k]=x+w*right.x+h*up.x
    p[k+1]=y+w*right.y+h*up.y
    p[k+2]=z+w*right.z+h*up.z
    p[k+5]=l
   }
  }
 }
}
