import {mesh,PI} from './engine.js?v=26'
const {sin,cos}=Math
// Rings [height, width, thickness, lateral centre, front centre].
export function garment(cloth,p,uv,rows,crease=.035,n=32,start=-PI,end=PI){
 const v=[],t=[]
 for(let j=0;j<rows.length;j++){
  const [y,w,d,x=0,z=0]=rows[j]
  for(let i=0;i<=n;i++){
   const u=i/n,b=start+(end-start)*u,k=v.length/6
   const wrinkle=sin(b*13+y*27)+sin(b*21-y*34)*.44
   const r=1+wrinkle*crease
   v.push(x+w*sin(b)*r,y,z+d*cos(b)*r,uv[0]+(uv[2]-uv[0])*u,
    uv[1]+(uv[3]-uv[1])*j/(rows.length-1),.82+.26*cos(b-.35)+.14*sin(2*b)+wrinkle*crease*2)
   if(j&&i)t.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
 }
 return mesh(p,v,t,cloth,0xffffff,128)
}
