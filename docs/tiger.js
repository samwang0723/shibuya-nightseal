// Fire seal. The inside of each palm faces us. Horizontal sections trace
// the approved silhouette. All radii, depths and hinges are in plate units.
// Bent outer digit, upright inner digit and thumb share the original continuous UV chart.
import {view,group,mesh,portrait,hand,PI,smooth,dims} from './engine.js?v=23'
import {sealPhase} from './poses.js?v=23'
const {sin,cos,abs}=Math
const sections=[
 // y, outside edge, inside edge, depth, thickness, optional cuff slant
 [[354,419,460,-25,13],[369,391,608,-28,22],[379,385,627,-21,39],[423,393,626,-19,54],[488,377,628,-16,57],[559,384,628,-11,65],[620,386,628,-6,68],[679,385,627,-6,73],[731,377,624,-11,74],[781,365,613,-14,83],[835,354,596,-17,78],[874,359,570,-19,74]],
 [[68,531,532,38,1],[73,515,544,39,11],[87,492,553,39,22],[111,472,549,41,30],[151,430,525,43,37],[183,414,492,41,38],[208,401,481,36,41],[260,361,459,30,47],[278,360,457,30,49],[340,374,481,21,48],[384,385,503,2,44],[439,406,509,-41,39],[470,428,497,-52,12]],
 [[24,601,606,10,1],[26,596,615,12,10],[33,587,623,13,16],[54,579,626,11,22],[98,569,626,7,30],[145,554,626,5,36],[173,552,626,3,38],[230,539,625,2,41],[258,528,624,4,44],[301,514,626,6,49],[343,500,627,2,51],[382,465,625,-2,45],[423,478,584,-34,32],[455,498,547,-56,18]],
 [[373,584,595,96,2],[378,570,610,100,20],[393,556,624,103,33],[425,544,627,105,42],[455,535,627,104,46],[491,522,627,102,49],[515,519,626,96,50],[547,519,612,91,50],[584,506,605,82,49],[638,461,619,61,55],[663,452,620,41,54],[700,467,622,11,42],[742,486,603,-25,22],[759,518,567,-56,6]]
]
const hinges=[[],[[406,365,.08],[411,273,.31],[476,155,.41]],[[548,366,.018],[574,250,.17],[588,146,.16]],[[541,637,-.18],[570,503,-.15]]]
const steps=32,segments=30
function strip(parent,parts,texture){
 const v=[],ii=[]
 for(let j=0;j<parts;j++){
  for(let y=0;y<=steps;y++)for(let x=0;x<=segments;x++){
   let n=v.length/6;v.push(0,0,0,0,0,1)
   if(x&&y)ii.push(n-segments-2,n-segments-1,n,n,n-1,n-segments-2)
  }
 }
 const model=mesh(parent,v,ii,texture,0xffffff,texture===hand?1:0)
 model.radius=1.1
 return model.vertices
}
function at(curve,t){
 const f=t*(curve.length-1),i=Math.min(curve.length-2,Math.floor(f)),a=curve[Math.max(0,i-1)],b=curve[i],c=curve[i+1],d=curve[Math.min(i+2,curve.length-1)],u=f-i
 return b.map((x,k)=>x+.5*u*(c[k]-a[k]+u*(2*a[k]-5*x+4*c[k]-d[k]+u*(3*(x-c[k])+d[k]-a[k]))))
}
function create(side,fabric){
 const parent=group(view),flesh=strip(parent,4,portrait),cuff=strip(parent,1,hand)
 const curves=sections.map(nodes=>Array.from({length:steps+1},(_,i)=>at(nodes,i/steps)))
 const jacket=Array.from({length:steps+1},(_,i)=>at(fabric,i/steps))
 return (spell,t,tip)=>{
  const {palm,dip}=sealPhase(t,side===1?1:0)
  parent.visible=spell===2&&palm
  if(!parent.visible)return
  // Keep the two contact points together while the fire leaves the hands.
  // Unfold only as the wrists lower, never widen the seam on release.
  const split=smooth((t-1.155)/.28)
  const gap=1-smooth((t-(side===1?.374:.264))/(side===1?.299:.391))+.34*split
  const push=smooth((t-.881)/.118)*(1-smooth((t-.998)/.192))
  const mag=.000508,z=-1.01-.135*push-.07*split
  const cx=side*(133.35*mag+.235*gap+.109*dip),cy=-.19-.753*dip+.063*push-.16*split
  parent.position.set(cx,cy,z)
  parent.rotation.set(-.054*split,side*(.09*gap+.08*dip),side*(-.17*gap+.04*split),'ZXY')
  parent.matrixAutoUpdate=false;parent.updateMatrix()
  const m=parent.matrix.elements
  for(let k=0;k<12;k+=4){m[k]+=m[k+2]*cx/z;m[k+1]+=m[k+2]*cy/z}
  // Keep the measured contour independent of the individual knuckle depths.
  function vertex(out,k,x,y,h,u,v,l){
   const scale=mag*(1+h*mag/z)
   out[k]=side*(493-x)*scale;out[k+1]=(789-y)*scale;out[k+2]=h*mag
   out[k+3]=u/4096;out[k+4]=v/2732;out[k+5]=l
  }
  let offset=0
  for(let digit=0;digit<4;digit++){
   const flex=.23*(1-smooth((t-.321-.02*digit)/.264))+.13*split
   const rots=hinges[digit].map(([x,y,a])=>[x,y,cos(a*flex),sin(a*flex)])
   for(const [y0,left,right,z0,thick] of curves[digit]){
    for(let i=0;i<=segments;i++){
     const a=2*PI*i/segments,s=sin(a),c=cos(a)
     const x0=(left+right+s*(right-left))*.5
     let x=x0,y=y0,h=z0+thick*c
     for(let j=rots.length-1;j>=0;j--){
      const [px,py,cs,sn]=rots[j]
      if(y0>py)continue
      const dy=y-py,dz=h-z0
      y=py+cs*dy-dz*sn
      h=z0+sn*dy+cs*dz
      x+=(py-y0)*sn*(digit===2?-.62:digit===3?.68:-.28)
     }
     // Both halves retain their own cord, palm lines and nails. The
     // original has baked occlusion. Do not darken the overlapping bases.
     // The photographed right hand is slightly narrower. Bring only
     // its outside UVs in from the black edge, keeping the thumb fixed.
     const outside=Math.max(0,-s)
     const inset=side<0?4:digit===0?9+16*smooth((y0-453)/249):15
     const sourceX=x0+outside*inset-(digit===1?Math.max(0,s)*6:0)
     const u=426+side*(627-sourceX)
     vertex(flesh,offset,x,y,h,u,y0,1.025+.088*push+.035*c)
     offset+=6
    }
   }
  }
  offset=2*(steps+1)*(segments+1)*6
  const x=flesh[offset],y=flesh[offset+1],h=flesh[offset+2]
  const depth=-(x*m[2]+y*m[6]+h*m[10]+m[14])
  tip.x=dims.w*.5+dims.h*(x*m[0]+y*m[4]+h*m[8]+m[12])/depth
  tip.y=dims.h*(.5-(x*m[1]+y*m[5]+h*m[9]+m[13])/depth)
  offset=0
  for(const [x,y,w,u,r,v] of jacket){
   for(let i=0;i<=segments;i++){
    const a=2*PI*i/segments,s=sin(a),c=cos(a)
    vertex(cuff,offset,469+x+w*s,795+y+w*s*.335,16+.79*w*c,960+u+s*r,12+v,.66+.312*c-.08*s)
    offset+=6
   }
  }
 }
}
export function tigerPair(fabric){return [create(-1,fabric),create(1,fabric)]}
