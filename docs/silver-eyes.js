// Silver Vein has painted irises. Follow their vertices across UV islands
// and shade the sclera as it passes behind the upper lid.
const clamp=x=>Math.min(1,Math.max(0,x))
export function glints(draws,rest){
 const groups=[]
 for(const {o,map} of draws){
  const points=[]
  for(let k=0;k<map.length;k+=3){
   const i=map[k]*3,x=rest[i]*1000,y=rest[i+1]*1000-1760.9
   const dx=x-Math.sign(x)*31.35
   if(rest[i+2]<.088||Math.abs(dx)>16||Math.abs(y)>10)continue
   const r=Math.hypot(dx,y)
   const key=Math.exp(-((dx+1.91)**2+(y-1.05)**2)/.45)
   const rim=Math.exp(-((dx-2.7)**2+(y+2)**2)/.38)
   const ring=Math.exp(-((r-4.94)**2)/1.25)
   const u=Math.abs(x)-31.35,h=y-.108*u
   const shade=clamp((16-Math.abs(u))*.45)*clamp((5.2-.027*u*u-h)*.55)*clamp((h+7.6-.009*u*u)*.56)
   points.push(2*k+5,4.3*key+1.2*rim-.25*ring-.15*Math.exp(-r*r/3),shade)
  }
  groups.push([o.vertices,new Float32Array(points)])
 }
 return ({blink})=>{
  const shadow=.72*blink**4
  for(const [v,points] of groups)for(let i=0;i<points.length;i+=3)
   v[points[i]]=1+(1-blink)*points[i+1]-shadow*points[i+2]
 }
}
