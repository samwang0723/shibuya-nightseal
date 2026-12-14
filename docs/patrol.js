// Patrol saloon, dimensions in metres. Front is -X. Surfaces on the far
// side share the same cross sections, including the actual wheel openings.
import {group,box,xy,flat,rod,light,glow,PI,lerp,smooth} from './engine.js?v=12'
import {grid,PAINT,GLASS,METAL} from './finish.js?v=12'
import {atlas} from './oda.js?v=12'
const {sin,cos,max,abs,sqrt}=Math
const enamel=0xadb7c4,ink=0x101821,seal=0x070c14,steel=0x8998a7,glass=0x081827
const turn=2*PI
const width=x=>.927-.045*(x/2.4)**2-.193*(max(0,abs(x)-1.99)/.41)**2
const shoulder=x=>.979-.119*smooth((-x-1.3)/1.1)+.043*smooth((x-.85)/1.1)-.057*smooth((x-2)/.4)
const flank=(x,y)=>width(x)+.023*sin((y-.22)*4.85)-.026*smooth((y-.81)/.15)
const rim=(cx,a,r)=>[cx+r*cos(a),.35+r*sin(a)]
function pipe(p,a,b,r,c=steel){return rod(p,a,b,r,c,8)}
function trim(p,n,point,r,color=steel){
 let a=point(0)
 for(let i=1;i<=n;i++){const b=point(i/n);pipe(p,a,b,r,color);a=b}
}
function ellipsoid(p,x,y,z,a,b,c,color,finish=PAINT){
 return grid(p,18,9,(u,v)=>{
  const phi=(v-.5)*PI,d=cos(phi)
  return [x+a*d*cos(u*turn),y+b*sin(phi),z+c*d*sin(u*turn),.89+.16*v]
 },color,finish)
}
function wheel(p,cx,detail){
 const revolve=(profile,c,finish=0)=>grid(p,detail?44:24,profile.length-1,(u,v)=>{
  const [r,z,l=1]=profile[Math.round(v*(profile.length-1))]
  return [...rim(cx,turn*u,r),z,l]
 },c,finish)
 // Tread shoulders, hub recess, brake disc and concentric turned lip.
 revolve([[.001,.621],[.3,.625],[.344,.65],[.35,.675],[.35,.821],[.345,.846],[.328,.866],[.289,.883],[.268,.88],[.257,.865],[.256,.835],[.001,.832]],0x11141b,0)
 revolve([[.001,.84],[.197,.84],[.223,.844],[.24,.869],[.249,.88],[.258,.877],[.262,.866]],0x3f4955,METAL)
 revolve([[.001,.847],[.214,.847],[.223,.856]],0x10151a)
 revolve([[.224,.852],[.23,.876],[.244,.887],[.249,.883]],0xabb1b9,METAL)
 revolve([[0,.896],[.048,.896],[.066,.89],[.087,.869],[.09,.843]],steel,METAL)
 if(detail){
  revolve([[.299,.88],[.302,.885],[.305,.88]],0x2b3036)
  revolve([[.269,.88],[.272,.884],[.276,.881]],0x25272e)
  revolve([[.075,.85],[.155,.85],[.181,.846]],0x545964,METAL)
  for(let i=0;i<5;i++){
   const [x,y]=rim(cx,turn*i/5,.059)
   ellipsoid(p,x,y,.895,.011,.011,.009,seal,0)
  }
 }
 for(let i=0;i<10;i++){
  grid(p,4,3,(u,v)=>{
   const a=(i+v*.184)*turn/10+(u-.5)*(.416-.294*v)
   return [...rim(cx,a,.065+v*.171),.887-.013*cos(v*PI)+.008*sin(u*PI),.49+.6*sin(u*PI)]
  },0x9aa2aa,METAL)
 }
 // Painted return lip and matte inner wheel well.
 grid(p,36,3,(u,v)=>{
  const [x,y]=rim(cx,PI*u,.375+.022*v)
  return [x,y,flank(x,y)+.009*sin(v*PI),.75+.21*sin(v*PI)]
 },ink)
 grid(p,36,1,(u,v)=>{
  const [x,y]=rim(cx,PI*u,.378)
  return [x,y,lerp(.59,flank(x,y),v)]
 },seal,0)
}
function body(p,detail,paint){
 // Wrap the panels up to the belt line and across the bonnet and boot.
 for(const d of [-1,1]){
  const side=group(p);side.scale.z=d
  for(const [a,b,arch] of [[-2.4,-1.86],[-1.86,-1.1,true],[-1.1,1.1],[1.1,1.86,true],[1.86,2.4]]){
   grid(side,arch?36:18,6,(u,v)=>{
    const x=arch?a+.38*(1-cos(u*PI)):lerp(a,b,u)
    const y=lerp(arch?.35+.38*sin(PI*u):.186,.767,v)
    return [x,y,flank(x,y),.76+.32*v+.12*max(0,1-abs(v-.34)*7),
      (3072+d*424*x)/4096,(3618-405*v)/4096]
   },0xdde4ec,PAINT,paint)
  }
  grid(side,78,6,(u,v)=>{
   const x=u*4.8-2.4,y=lerp(.767,shoulder(x),v)
   return [x,y,flank(x,y),.91+.13*v,(3072+d*424*x)/4096,(3200-181*v)/4096]
  },0xe0e6eb,PAINT,paint)
  for(const cx of [-1.48,1.48])wheel(side,cx,detail)
  trim(side,22,t=>{const x=4.8*t-2.4;return [x,.766,flank(x,.766)+.003]},.008,0x86909c)
  pipe(side,[-1.097,.211,.929],[1.097,.211,.929],.018,ink)
  for(const x of [-.988,.221,1.297]){
   trim(side,9,u=>{
    const X=x+(x>1?-.49:x<0?.025:.04)*u**2,y=lerp(shoulder(x),.208,u)
    return [X,y,flank(X,y)+.002]
   },.0048,seal)
  }
  for(const x of [.013,1.067]){
   ellipsoid(side,x,.867,flank(x,.867),.107,.026,.01,0x535b67)
   ellipsoid(side,x,.873,flank(x,.867)+.008,.093,.014,.026,enamel,METAL)
  }
  pipe(side,[-.92,1.009,.832],[-.872,1.075,1.009],.035,seal)
  ellipsoid(side,-.889,1.084,1.014,.084,.059,.134,enamel)
  ellipsoid(side,-.839,1.08,1.014,.042,.049,.121,glass,GLASS)
  for(const edge of [-1,1]){
   const lamp=(u,v)=>{
    const x=edge*(2.401-u*(edge<0?.431:.327))
    const y=(edge<0?.648:.691)+u*.054+v*.128
    return [x,y,flank(x,y)+.003]
   }
   grid(side,14,4,lamp,edge<0?0x42596c:0x990e14,GLASS)
   for(const k of [0,1])trim(side,11,u=>lamp(u,k),.009,seal)
   trim(side,11,u=>lamp(u,.68),.008,edge<0?0xf2ffff:0xff3021)
  }
 }
 grid(p,72,22,(u,v)=>{
  const x=4.8*u-2.4,z=v*2-1,a=shoulder(x)
  return [x,a+.069*(1-z**6),flank(x,a)*z,1-.12*z*z]
 },enamel)
 for(const d of [-1,1]){
  trim(p,14,u=>[-2.37+1.2*u,shoulder(-2.37+1.2*u)+.062,d*(.433+.22*u)],.006,steel)
 }
 box(p,0,.222,0,4.65,.081,1.23,seal)
}
// Each piece of glass has a slightly bowed surface and its own beading.
// A shallow roof crown joins the windscreen and the curved rear pillars.
function cabin(p){
 const shell=(u,v)=>{
  const x=lerp(-1.32+.916*v,1.855-.942*v,u)
  const y=lerp(.97+.039*u,1.48,v)
  const z=lerp(.864,.682,v)+.029*sin(v*PI)-.047*(u*2-1)**4
  return [x,y,z]
 }
 for(const d of [-1,1]){
  const side=group(p);side.scale.z=d
  grid(side,24,12,shell,enamel)
  for(const j of [0,1]){
   const pane=(u,v)=>{
    const [x,y,z]=shell(lerp(j?.509:.049,j?.485:.89,u),.078+.843*v)
    return [x,y,z+.013,.69+.34*v,u,v]
   }
   grid(side,16,9,pane,glass,GLASS)
   for(const k of [0,1]){
    trim(side,8,u=>pane(u,k),k?.016:.012,k?seal:steel)
    trim(side,6,v=>pane(k,v),.019,seal)
   }
   if(j)trim(side,6,v=>pane(.81,v),.013,seal)
  }
  const pillar=(u,v)=>{
   const [x,y,z]=shell(.482+.029*u,.078+.84*v)
   return [x,y,z+.018]
  }
  grid(side,3,6,pillar,seal)
  const screen=(u,v)=>{
   const [x,y,z]=shell(d>0?1:0,v),a=2*u-1
   return [x+d*.101*(1-a*a)*(1-v),y+.04*(1-a*a),a*z,.59+.37*v,u,v]
  }
  grid(p,24,10,screen,glass,GLASS)
  for(const j of [0,1]){
   trim(p,12,u=>screen(u,j),.021,seal)
   trim(p,7,v=>screen(j,v),.041,enamel)
  }
 }
 for(const i of [0,1]){
  pipe(p,[-1.276,1.086,-.34+.67*i],[-1.301,1.079,-.702+.67*i],.011,seal)
  pipe(p,[-1.307,1.058,-.24+.66*i],[-1.3,1.082,-.55+.67*i],.009,seal)
 }
 grid(p,16,22,(u,v)=>{
  const a=2*v-1
  return [lerp(-.425,.932,u),1.482+.046*(1-a*a)+.043*sin(PI*u),a*(.678-.047*(u*2-1)**4)]
 },enamel)
 pipe(p,[.831,1.55,0],[1.023,1.969,0],.006,seal)
}
function ends(p,paint){
 for(const d of [-1,1]){
  const point=(u,y)=>[d*(2.399+.064*(1-u*u)),y,flank(2.4,y)*u]
  for(const [a,b,c] of [[.185,.768,ink],[.767,shoulder(d*2.4),enamel]]){
   grid(p,24,6,(u,v)=>{
    const z=2*u-1
    const y=lerp(a,b+.069*(1-z**6)*(c===ink?0:1),v)
    return [...point(z,y),1,(3072+512*d+z*502)/4096,(c===ink?4087-310*v:3775-132*v)/4096]
   },0xeaeef3,PAINT,paint)
  }
  for(const y of [.217,.514,.755])trim(p,20,t=>point(t*2-1,y),.021,y===.217?ink:steel)
  if(d<0){
   // A recessed grille with horizontal brightwork.
   const grille=(u,v)=>{
    const y=.262+.564*v,z=(2*u-1)*(.438-.139*sin(v*PI))
    return [d*(2.479-.084*z*z),y,z]
   }
   grid(p,14,9,grille,0x06090f)
   for(const s of [0,1])trim(p,10,t=>grille(s,t),.016,steel)
   for(let i=0;i<11;i++){
    const t=i*.087+.062
    trim(p,6,u=>grille(u,t),.008,i<5?0x4e5762:steel)
   }
   ellipsoid(p,d*2.498,.715,0,.023,.073,.073,seal)
   for(let i=0;i<16;i++){
    const a=turn*i/16,y=cos(a),z=sin(a)
    rod(p,[d*2.524,.715+.016*y,.016*z],[d*2.523,.715+.065*y,.065*z],.0081,i%2?0xd0933e:0xfdd885,6,.005)
   }
   ellipsoid(p,d*2.529,.715,0,.013,.025,.025,0xe3bc6a,METAL)
  }else{
   trim(p,19,t=>point(2*t-1,.811),.016,steel)
   box(p,2.468,.675,0,.029,.042,.368,0x232b36)
   ellipsoid(p,2.49,.809,0,.019,.033,.06,steel,METAL)
   box(p,2.479,.741,0,.025,.017,.306,0xff342b)
  }
  trim(p,16,t=>[d*(2.493-.089*(2*t-1)**2),.211+.023*abs(2*t-1),.728*(2*t-1)],.011,0x939fa8)
  box(p,d*2.496,.452,0,.036,.186,.371,seal)
  box(p,d*2.517,.452,0,.018,.163,.344,0xe3e9dc)
  xy(p,d*2.528,.452,0,.346,.165,atlas,0xffffff,d*PI/2,[3701/4096,1646/2732,4070/4096,1834/2732])
  for(const s of [-1,1]){
   const lamp=(u,v)=>{
    const z=s*(.354+.366*u)
    return [d*(2.487-.083*u),.635+.147*v+.048*u+(d>0?.04:0),z]
   }
   grid(p,14,4,(u,v)=>[...lamp(u,v),.87,
      (3072+512*d+s*(201+u*297))/4096,(3810-89*v)/4096],0xeffaff,GLASS,paint)
   for(const j of [0,1])trim(p,6,t=>lamp(t,j),.013,steel)
   for(const u of [.249,.568,.844]){
    const [x,y,z]=lamp(u,.51)
    ellipsoid(p,x,y,z,.024,.053,.054,d<0?0xe1f4ff:0xff2d16,0).gain=1.48
   }
   const c=d<0?0xa2d8ff:0xff281a
   trim(p,6,u=>lamp(u,.217),.012,c)
   box(p,2.421*d,.369,.548*s,.031,.101,.192,seal)
   box(p,2.441*d,.368,.548*s,.024,.027,.151,c).gain=1.28
   light(p,d*2.53,.721,.581*s,1.46,.699,c,d<0?.7:.47)
   light(p,d*2.524,.737,.581*s,.482,.246,c,d<0?1.55:.41)
   flat(p,d*3.79,.026,s*.662,4.7,.967,glow,c,4).opacity=d<0?.326:.205
  }
 }
}
function beacon(p,s){
 const bar=group(p,.104,1.658,s*.317)
 bar.rotation.y=s*.219
 box(bar,0,-.079,0,.159,.094,.096,seal)
 box(bar,0,0,0,.236,.047,.681,0x281822)
 box(bar,0,.028,0,.229,.015,.677,0xc7cace)
 const lens=grid(bar,32,7,(u,v)=>{
  const t=u*turn,b=.83+.17*sin(PI*v)
  const curve=x=>Math.sign(x)*abs(x)**.47
  return [.124*curve(sin(t))*b,.031+.123*v,.347*curve(cos(t))*b,.46+.41*sin(v*PI)+.31*abs(cos(22*t))]
 },0xe21919,PAINT)
 box(bar,0,.156,0,.2,.012,.596,0x9d1719)
 const lights=[]
 for(const d of [-1,1])for(let i=-3;i<=3;i++){
  lights.push(box(bar,d*.125,.088,.077*i,.006,.05,.051,0xff8969))
 }
 const aura=light(bar,0,.154,.207*s,3.74,2.19,0xff1d0a)
 const core=light(bar,0,.091,.314*s,.876,.546,0xff5e49)
 const streak=light(bar,0,.112,.312*s,4.25,.098,0xff5138)
 const pool=flat(p,0,.027,s*1.62,3.63,3.283,glow,0xff291b,4)
 return t=>{
  const a=max(0,cos(t+s*PI*.5))**5+.81*max(0,cos(t+s*PI*.5-1.05))**12
  lens.gain=.57+a*1.84
  for(const bulb of lights)bulb.gain=.194+2.36*a
  pool.opacity=.076+.486*a
  core.opacity=.11+2.45*a
  aura.opacity=.031+1.37*a
  streak.opacity=.024+.53*a
 }
}
// All four parked cars reference the same geometry and static normals.
// Transforms are separate, as are the animated lamps on each roof.
let model
function instance(parent,source){
 const obj=group(parent).copy(source,false)
 for(const key of ['v','i','n','count','tex','flags','vertices','indices','normals','color','gain','opacity','billboard']){
  if(key in source)obj[key]=source[key]
 }
 for(const child of source.children)instance(obj,child)
}
export function patrol(parent,x,z,yaw,paint){
 const car=group(parent,x,0,z)
 car.rotation.y=yaw
 if(model)instance(car,model)
 else{
  model=group(car)
  body(model,true,paint);cabin(model);ends(model,paint)
 }
 flat(car,0,.02,0,7.5,3.79,glow,0x010408,8).opacity=.95
 const flashes=[beacon(car,-1),beacon(car,1)]
 return (s,t)=>{
  car.visible=abs(s-x)<36
  if(car.visible)for(const flash of flashes)flash(t*8.36+x*1.47)
 }
}
