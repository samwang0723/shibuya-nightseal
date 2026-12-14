// Oda. Head coordinates in metres, +Z toward the face. The cap and
// shoulder radio are separate from the head and chest respectively.
import {group,flat,glow,mesh,tex,art,box,rod,xy,light,PI,lerp,smooth} from './engine.js?v=12'
import {garment} from './garment.js?v=12'
import {makeClutch,readMesh,handData} from './grasp.js?v=12'
const originalHand=handData(await readMesh('oda-hand'))
import {partnerFrame,gait,bendLeg,ground} from './avenue-path.js?v=12'
const {sin,cos,abs,max,exp}=Math
export const atlas=tex(art.oda)
import {grid,SKIN,CLOTH,METAL,polish} from './finish.js?v=12'
// Sample cross-sections smoothly and angle the compression folds across the
// sleeve, trouser knee and waist. Keep the attachment rings exactly in place.
function form(parent,uv,rows,crease=.035,n=32,start=-PI,end=PI){
 const cloth=uv===shell&&crease>.01
 const a=[],r=rows.map(([y,x,z,c=0,d=0])=>[y,x,z,c,d])
 for(let i=0;i<r.length-1;i++){
  const [p,q,b,e]=[r[i-1]||r[i],r[i],r[i+1],r[i+2]||r[i+1]]
  const count=cloth?Math.min(6,Math.ceil(abs(q[0]-b[0])/.012)+1):2
  for(let j=0;j<count;j++){
   const t=j/count
   a.push(q.map((v,k)=>lerp(v,b[k],t)+t*(1-t)*((1-t)*(2*v-p[k]-b[k])+t*(2*b[k]-v-e[k]))*.41))
  }
 }
 a.push(r.at(-1))
 const o=garment(atlas,parent,uv,a,crease*.42,n,start,end)
 if(cloth){
  const v=o.vertices
  for(let i=0;i<v.length;i+=6){
   const u=(i/6%(n+1))/n*2*PI,y=v[i+1],r=a[Math.floor(i/6/(n+1))][1]
   const fold=y+.045*sin(u+y*9)+.018*sin(3*u-5*y)+.008*sin(5*u+12*y)
   const pressure=(.23+.77*sin(u*.5+1.7+y*7)**2)*Math.min(1,r/.08)
   const w=pressure*(.004*sin(106*fold)+.0024*sin(174*fold+1.8)+.001*sin(247*fold))*(r>.12?.58:r>.08?.33:.63)
   v[i]*=1+w/r;v[i+2]*=1+w/r;v[i+5]*=1+w*22
  }
 }
 return polish(o,uv===skin?SKIN:CLOTH)
}
const shell=[.506,.006,.754,.586],shirt=[.56,.004,.719,.585],leather=[.704,.004,.75,.581],skin=[.415,.352,.455,.547]
const bytes=await readMesh('oda')
const [n,f]=new Uint32Array(bytes,0,2)
const rest=new Float32Array(bytes,8,n*8),index=new Uint16Array(bytes,8+32*n,f*3)
function wire(parent,a,b,r,c,r2=r){
 const o=rod(parent,a,b,r,c,10,r2);o.flags=128;return o
}
// Skin, eye and mouth controls share millimetre-space anatomical landmarks
// with the Blender sculpt. The lips open around a separate inset mouth.
function ribbon(parent,n,m,material){
 const v=new Float32Array((n+1)*(m+1)*6),ix=[]
 for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
  const k=(n+1)*i+j
  ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
 }
 const o=mesh(parent,v,ix,material,0xffffff,128)
 return o.vertices
}
function fill(v,k,x,y,z,u,w,l){
 v[k]=x*.001;v[k+1]=y*.001;v[k+2]=z*.001;v[k+3]=u/4096;v[k+4]=w/2732;v[k+5]=l
}
function eyeRig(p,s){
 const iris=ribbon(p,36,10,atlas)
 const lids=[ribbon(p,36,7,atlas),ribbon(p,36,7,atlas)]
 return (blinking,gaze,concern)=>{
  const blink=smooth(blinking)
  for(let i=0;i<=36;i++){
   const a=i/18-1,x=s*(31.2+a*15.3),h=1-a*a,m=1.06*a+.41*s
   const upper=(3.71-.36*concern)*h*(1-.136*a)
   const lower=-2.99*h
   const lo=lerp(lower,-1.6*h,blink),hi=lerp(upper,-1.6*h+.025,blink)
   const base=92.08-3.37*a+2.67*h
   for(let j=0;j<=10;j++){
    const t=j/10,y=lerp(lo,hi,t)
    fill(iris,6*(37*j+i),x,m+y,base-.042*y*y,
      3500+(s*a*15.3-1.94*gaze+.64*s)/.061,2686-(y-.47)/.157,
      (.78+.38*h-.58*t**6)*(1-.72*blink))
   }
   for(let d=0;d<2;d++)for(let j=0;j<=7;j++){
    const sign=d?1:-1,t=j/7,l=d?hi:lo,y=lerp(l,sign*(5+7*h),t)
    const yy=lerp(d?upper:lower,sign*(5+7*h),t)
    const z=base-.04*l*l+.24+sin(PI*t)*(d?2.32:1.67)-t*t*6.7-.45*exp(-(((t-.49)/.118)**2))-1.42*a**6*t
    const edge=j===0?(d?.36:.71):j===1?(d?.47:1.17):j===2?(d?.84:1.02):1
    fill(lids[d],6*(37*j+i),x,m+y,z,1024+x*10,1170-(m+yy)*10,edge*(.89+.06*s))
   }
  }
 }
}
function mouthRig(p){
 const seam=ribbon(p,46,5,0)
 return a=>{
  for(let i=0;i<=46;i++){
   const x=i-23,h=1-(x/23)**2,y=-65-.74*(x/22)**2+.79*exp(-(((abs(x)-5)/4)**2))-.64*Math.tanh(.36*x)
   for(let j=0;j<=5;j++){
    const t=j/5,z=108.9-.019*x*x-.9*t*a
    const bright=j===1&&a>.36?.24*a:.038+.042*t*t
    fill(seam,6*(j*47+i),x,y-h*(.96+8.73*a)*t+.26*h,z,0,0,bright)
   }
  }
 }
}
function headRig(parent){
 const face=mesh(parent,new Float32Array(n*6),index,atlas,0xffffff,128)
 const skinV=face.vertices
 for(let i=0;i<n;i++)skinV.set(rest.subarray(8*i,8*i+6),6*i)
 polish(face,SKIN)
 const eyes=[eyeRig(parent,-1),eyeRig(parent,1)],speak=mouthRig(parent)
 // The hairline recedes above the ear. Narrow, layered locks taper to the nape.
 const hair=form(parent,leather,[[.103,.064,.078],[.051,.086,.111],[.025,.086,.113],[.001,.085,.111],[-.023,.081,.105],[-.041,.076,.097],[-.056,.07,.085],[-.067,.063,.075],[-.073,.055,.065],[-.082,.044,.05]],.011,66,1.36,PI*2-1.36)
 hair.color=0x685863
 const ha=hair.vertices
 for(let i=0;i<ha.length;i+=6){
  const u=((i/6)%67)/66,t=smooth((-ha[i+1]+.004)/.084)
  ha[i+1]+=t*(.047*(2*u-1)**4+.002*sin(227*u))
  ha[i]+=Math.sign(ha[i])*.001*t*sin(124*u)
 }
 polish(hair,CLOTH)
 for(let k=-38;k<=38;k++){
  const a=k*.042,y=-.081+.0027*sin(32.7*k)+.035*(a/1.6)**4
  wire(parent,[.074*sin(a),-.032,-.101*cos(a)],[.056*sin(a+.035),y,-.059*cos(a)],.0033,0x141824,.00027)
 }
 for(const side of [-1,1]){
  const root=group(parent)
  root.scale.x=side
  for(let i=0;i<36;i++){
   const t=i/35,x=.068+.01*sin(t*2.78),z=.061-.061*t
   const y=.011-.021*abs(cos(t*2.26))+.003*sin(i*42)
   wire(root,[x-.003,.058,z-.005],[x-.002,y,z-.003],.0028,i%3?0x181923:0x282733,.00055)
  }
  for(let i=0;i<6;i++){
   wire(root,[.069-.001*i,.048,.06+i*.004],[.066-i*.002,.017+.006*sin(i*3),.07+i*.004],.0019,0x181921,.00035)
  }
  // Ear helix against the dark sideburns.
  for(let i=0;i<16;i++){
   const edge=q=>[.081+.006*cos(q*.26-1.4),-.012+.026*cos(q*.24),.009-.014*sin(q*.24)]
   wire(root,edge(i),edge(i+1),.0031,0x986650,.0029)
  }
 }
 const cap=group(parent,0,.044,-.009)
 cap.name='Service cap'
 cap.rotation.x=-.073
 form(cap,shell,[[.103,.004,.011,0,.012],[.099,.061,.08,0,.018],[.089,.104,.123,0,.013],[.077,.113,.138,0,.009],[.07,.112,.137,0,.008],[.046,.094,.117],[.039,.093,.119],[.008,.092,.119],[.001,.09,.118]],.009,64)
 form(cap,leather,[[.038,.095,.12],[.034,.096,.12],[.008,.094,.12],[.003,.092,.119]],0,64)
 // The peak is a closed, bevelled shell. Its root penetrates the band
 // along the full arc and the narrow side returns end inside the band.
 const v=[],ix=[],segments=76
 const rim=[[0,.0001],[.15,.0015],[.37,.0023],[.63,.0024],[.86,.0018],[.976,.0008],[.999,-.00015],[1,-.0022],[.989,-.0036],[.96,-.0041],[.81,-.0044],[.55,-.0045],[.24,-.0046],[0,-.0049]]
 const rings=rim.length
 for(let i=0;i<=segments;i++){
  const u=i/segments*2-1,edge=1-u*u,x=.0875*u
  const origin=.110*Math.sqrt(1-(x/.095)**2)
  for(let j=0;j<rings;j++){
   const [r,h]=rim[j],z=origin+r*(.005+.073*edge**.69)
   const y=.014-.008*u*u-r*(.009+.009*edge)+h
   const id=i*rings+j,next=i*rings+(j+1)%rings
   v.push(x,y,z,.922+.032*(1+u),.01+r*.55,(j<7?1.2:.51)+.17*edge)
   if(i)ix.push(id-rings,id,next,next,next-rings,id-rings)
  }
 }
 for(const k of [0,segments*rings])for(let j=1;j<rings-1;j++)ix.push(k,k+j,k+j+1)
 const visor=polish(mesh(cap,v,ix,atlas,0x939bae,128),CLOTH)
 visor.name='Brim'
 const crest=group(cap,0,.054,.131)
 // Curved mounting plate follows the slope of the hat from band to crown.
 grid(crest,38,6,(u,v)=>{
  const a=2*PI*u,r=.0255*v
  return [r*sin(a),r*cos(a),.004+r*cos(a)*.53-.24*r*v,.84+.16*v]
 },0x242536,METAL)
 crest.rotation.x=.455
 for(const d of [-1,1]){
  const p=group(crest);p.scale.x=d
  const stalk=t=>[.039*Math.sin(t*1.59),-.029+.047*t**1.7,-.007*t*t-.002*(1-t)]
  for(let j=0;j<12;j++){
   wire(p,stalk(j/12),stalk((j+1)/12),.0011,0xb08a4d)
   const t=.04+j/13,[x,y,z]=stalk(t)
   for(const h of [-1,1]){
    const angle=1.38*t+h*.68
    grid(p,4,5,(u,v)=>{
     const w=(u-.5)*.006*sin(PI*v)**.69
     return [x+.014*v*cos(angle)-w*sin(angle),y+.014*v*sin(angle)+w*cos(angle),z+.0018*sin(PI*v)-.43*abs(w),.7+.4*u]
    },h>0?0xf1c377:0xae833f,METAL)
   }
  }
  wire(cap,[d*.089,.017,.034],[d*.096,.017,.035],.0065,0xc89b55)
 }
 for(const y of [.005,.034,.074])grid(cap,80,3,(u,v)=>{
  const a=u*2*PI,w=y>.06?.113:.095,h=y>.06?.138:.12
  return [w*sin(a),y+.002*v,h*cos(a)+(y>.06?.009:0),.78+.25*v]
 },0x243047,CLOTH)
 wire(crest,[0,0,-.01],[0,0,.003],.018,0x61472e)
 for(let k=0;k<18;k++){
  const a=PI*k/9,x=sin(a),y=cos(a)
  wire(crest,[x*.006,y*.006,.004],[x*.017,y*.017,.003],.0027,k%2?0xb28847:0xffda86,.0014)
 }
 grid(crest,32,5,(u,v)=>{
  const r=.0077*v
  return [r*cos(2*PI*u),r*sin(2*PI*u),.008+.003*(1-v*v),.64+.37*v+.14*sin(u*2*PI)]
 },0xebbc71,METAL)
 for(let i=0;i<8;i++){
  const a=PI*i/4
  wire(crest,[.004*cos(a),.004*sin(a),.0104],[.006*cos(a),.006*sin(a),.0094],.001,0x8a6437,.0006)
 }
 for(let i=-18;i<18;i++){
  const pt=q=>[.095*sin(q*.071),.019-.004*cos(q*.071),.121*cos(q*.071)]
  wire(cap,pt(i),pt(i+1),.0022,0xc89952)
 }
 return (speech,concern,blink,shift)=>{
  face.gain=1.048
  for(let i=0,j=0;i<rest.length;i+=8,j+=6){
   skinV[j+1]=rest[i+1]-.010*rest[i+6]*speech+.0033*rest[i+7]*concern
   skinV[j+2]=rest[i+2]-.004*rest[i+6]*speech
  }
  for(const eye of eyes)eye(blink,shift,concern)
  speak(speech)
 }
}
// Margaret Toigo's CC0 jacket and trousers, fitted to Oda's MPFB body.
// The bind stream stores two joint-local positions per vertex. All parts
// share the same shoulder, hip and knee transforms as the animation.
const tailored=await readMesh('oda-suit')
function fitSuit(hip,chest,limbs){
 const [num,tris]=new Uint32Array(tailored,0,2)
 const bind=new Float32Array(tailored,8,12*num)
 const o=mesh(hip,new Float32Array(num*6),new Uint16Array(tailored,8+48*num,3*tris),atlas,0xffffff,128)
 o.name='MPFB Suit'
 const bones=[chest,...limbs.flatMap(l=>[l.arm,l.elbow,l.thigh,l.shin])]
 const matrices=bones.map(b=>b.matrix.clone())
 const vert=o.vertices
 for(let j=0,k=0;j<num;j++,k+=6){
  const b=12*j
  vert[k+3]=bind[b+9];vert[k+4]=bind[b+10];vert[k+5]=bind[b+11]
 }
 return ()=>{
  for(let i=0;i<bones.length;i++){
   const part=bones[i],up=[-1,0,1,-1,3,0,5,-1,7][i]
   part.updateMatrix()
   if(up<0)matrices[i].copy(part.matrix)
   else matrices[i].multiplyMatrices(matrices[up],part.matrix)
  }
  for(let b=0,k=0;b<bind.length;b+=12,k+=6){
   const A=matrices[bind[b]].elements,B=matrices[bind[b+1]].elements,t=bind[b+2]
   for(let d=0;d<3;d++){
    const x=A[d]*bind[b+3]+A[d+4]*bind[b+4]+A[d+8]*bind[b+5]+A[d+12]
    const y=B[d]*bind[b+6]+B[d+4]*bind[b+7]+B[d+8]*bind[b+8]+B[d+12]
    vert[k+d]=x+(y-x)*t
   }
  }
  polish(o,CLOTH)
 }
}
function jacket(chest){
 form(chest,skin,[[.711,.046,.048],[.648,.053,.054],[.606,.061,.057],[.568,.067,.066],[.501,.067,.063]],0)
 grid(chest,24,5,(u,t)=>{
  const a=(u-.5)*1.25
  return [-.216*sin(a),.46-.047*t,-.14*cos(a),1.12,(2150+340*u)/4096,(2643+84*t)/2732]
 },0xffffeb,0,atlas)
 const radio=group(chest,.145,.48,.095)
 radio.name="Radio";radio.rotation.set(.25,.6,-.17)
 box(radio,0,0,0,.056,.088,.04,0x111921)
 box(radio,0,0,.021,.05,.079,.006,0x1b2330)
 for(let k=-3;k<4;k++)box(radio,0,k*.007,.025,.039,.003,.002,0x050709)
 box(radio,-.014,.031,.026,.008,.003,.003,0x7bf4ab)

}
export function officer(parent,handAtlas){
 const body=group(parent),hip=group(body),chest=group(hip),head=group(chest,0,.659,.011)
 head.name='Face';chest.name='Jacket';head.scale.setScalar(1.091)
 const perform=headRig(group(head,0,.072,0)),limbs=[]
 const contact=flat(body,0,.055,0,1.49,1.59,glow,0x020609,8)
 contact.noReflect=true
 jacket(chest)
 for(const side of [-1,1]){
  const thigh=group(hip,.102*side),shin=group(thigh,0,-.436),foot=group(shin,0,-.399)
  form(foot,leather,[[.16,.048,.064],[.043,.065,.072],[0,.063,.091,0,.021],[-.026,.065,.141,0,.068],[-.066,.065,.14,0,.065],[-.074,.008,.008,0,.061]],.013)
  form(foot,leather,[[-.046,.067,.145,0,.067],[-.049,.069,.146,0,.067],[-.065,.069,.144,0,.066],[-.073,.065,.14,0,.065],[-.074,.001,.001,0,.065]],.003,44).gain=.58
  // A leather tongue follows the instep. Laces arch across its surface.
  const lace=(u,t)=>[.035*u,-.012+t*.092,.149-.08*(1-(1-t)**3)-u*u*(.016-.008*t)]
  grid(foot,12,15,(u,t)=>lace((u-.5)*2.3,t),0x191e29,CLOTH)
  for(let i=0;i<5;i++)for(const d of [-1,1]){
   const at=k=>{
    const [x,y,z]=lace(d*(1-k/3),.024+.182*i+.123*k/6)
    return [x,y,z+.002]
   }
   for(let j=0;j<6;j++)wire(foot,at(j),at(j+1),.00245,0x343439)
  }
  const arm=group(chest,.203*side,.46),elbow=group(arm,0,-.29,0),hand=group(elbow,0,-.277,0)
  arm.name='Sleeve '+side;thigh.name='Trouser '+side;hand.name='Hand '+side;foot.name='Shoe '+side
  form(elbow,leather,[[-.222,.038,.045],[-.263,.043,.044],[-.272,.039,.041],[-.274,.031,.033]],.003)
  const fingers=makeClutch(hand,side,handAtlas,false,originalHand)
  hand.scale.setScalar(1.02)
  hand.children[0].color=0xd7b698;hand.children[0].flags=128
  const shade=flat(body,.102*side,.055,0,.646,1.003,glow,0x000205,8)
  shade.noReflect=true
  limbs.push({shade,thigh,shin,foot,arm,elbow,hand,fingers,side})
 }
 // Non-interactive screen prop. Flash, light spill and performance share a beat.
 const suit=fitSuit(hip,chest,limbs)
 const prop=group(limbs[0].hand,0,-.067,.035)
 box(prop,0,-.073,0,.04,.205,.056,0x21252c)
 box(prop,0,-.128,.029,.037,.085,.014,0x464a54)
 const flare=light(prop,0,-.218,.01,1.46,1.46,0xff9b58)
 const spark=light(prop,0,-.2,0,.44,.42,0xffffc7)
 function placeFoot(leg,stride,side,height,ahead,sole,toe,mix,spread){
  const target=stride.feet[side>0?1:0]
  const z=lerp(target.ahead,ahead,mix),ankle=lerp(target.ankle,sole,mix)
  const [a,b,c]=bendLeg(z,height-ankle,lerp(target.toe,toe,mix))
  const h=contact.visible?contact.position.y:ground(body.position.x+z)-body.position.y+.01
  leg.shade.position.set(.102*side+hip.position.x+z*sin(side*spread),h,z*cos(spread)+hip.position.z+.049)
  leg.shade.scale.z=contact.visible?1:.41
  leg.shade.opacity=.98*(1-smooth((ankle-h-.079)/.185))
  leg.thigh.rotation.set(a,side*spread,0,'YXZ')
  leg.shin.rotation.x=b
  leg.foot.rotation.x=c
 }
 function follow(path,time){
  const {t,raise,fall,slump,kick,tired,turn,run,breath,lean,along,lane,y,incline,angle,flash}=partnerFrame(path,time)
  const stride=gait(along,run)
  const {beat,sway}=stride,brace=smooth((fall-.37)/.59),sink=sin(PI*fall)
  const height=lerp(stride.height,.178,fall)
  body.position.set(along,y,lane);body.rotation.y=angle
  contact.visible=incline<.001
  contact.position.y=ground(along)-y+.011
  contact.opacity=.71+.27*fall
  contact.position.z=.12*fall
  hip.position.set(.028*sway-.039*brace,height,-.147*sink)
  hip.rotation.set(0,-.065*beat,.029*sway-.043*slump)
  chest.scale.set(1+.007*breath,1+.012*breath,1+.023*breath)
  chest.rotation.set(lean-.084*kick,.198*beat+.18*turn-.09*raise,-.058*sway+.134*fall)
  head.rotation.set(-lean*.82+.024*breath+.34*slump+.13*tired-.27*smooth((t-8)/2)*fall,
   -.117*beat+.185*raise+.17*turn+.39*sin(time*1.7)*(1-run)*(1-tired),-.095*slump-.024*breath,'YXZ')
  prop.visible=raise>.31
  flare.opacity=1.13*flash;spark.opacity=2.89*flash
  for(const leg of limbs){
   const {arm,elbow,hand,fingers,side}=leg
   const l=side<0,drive=side*(beat-.148*sway)
   // Oda takes short corrective steps while pivoting, before he sits
   // and again as he turns back to the street.
   const pivot=smooth((t-3.63)/1.46)+smooth((t-12.05)/1.35)+smooth(t/.8)
   const shift=sin(2*PI*pivot)
   const lift=max(0,side*shift)**2
   const target=stride.feet[l?0:1]
   target.ankle+=.107*lift
   target.ahead+=.115*side*shift
   target.toe+=.25*lift
   // Heels slide forward during collapse. One knee stays bent, then
   // the feet draw under the pelvis before the extension back to stance.
   placeFoot(leg,stride,side,height,l?.795:.394,l?.14:.116,l?-1.04:-.08,fall,.057+.211*fall)
   const reach=l?.61:-.77
   const swing=-.118-lean+.596*drive+.39*run-raise*1.06-.15*kick
   arm.rotation.set(lerp(swing,reach,brace)-.35*sink,side*(.08-.52*raise-.12*brace),side*(.134+.089*run+.27*brace+.315*sink))
   elbow.rotation.set(lerp(-.273-.91*run-.24*raise-.15*tired-.19*drive,l?-.13:-1.14,brace),-side*(.21+.12*raise),0)
   hand.rotation.set(-.083+.034*breath+.16*kick+(l?.66:1.75)*brace,side*.23,side*.1)
   fingers(.41+.08*breath+.26*run+.52*raise-.17*brace)
  }
  const talking=t>=.12&&t<2.34||t>6.71&&t<9.86||t>10.7&&t<12.8||t<0&&path.age<3.73
  perform((talking?.43+.25*sin(time*19)+.18*sin(time*34):.07)+tired*.16,.44+.51*tired+.27*raise,
    max(0,1-abs((time%3.73)-1.24)*12),.35*sin(2*time)-.36*raise)
 }
 return (t,time,resting,path=null)=>{
  if(path){follow(path,time);suit();return body.position}
  prop.visible=false
  chest.scale.set(1+.007*sin(time*2.57),1+.009*sin(time*2.57),1+.019*sin(time*2.57))
  const walk=smooth((t-21.84)/2.36),pulse=sin(time*2.57)
  const moving=resting?0:smooth(walk*6)*smooth((1-walk)*6)
  const stride=gait(2.973*walk,moving,true),step=stride.beat
  const lower=smooth((t-25.96)/1.98)*(1-smooth((t-30.86)/1.61))
  const turn=smooth((t-30.13)/2.21),reach=resting?smooth((t-25.99)/1.37)*(1-turn):0
  const lean=.057+.119*moving+.22*reach+.29*sin(PI*lower)+.016*pulse
  const nod=sin(smooth((t-27.13)/1.52)*PI)
  body.position.set(resting?1.03+.13*turn:.86-.81*walk,0,resting?3.31-.25*turn:3.15-2.86*walk)
  body.rotation.y=resting?lerp(-1.6,-2.75,turn):PI+.276*(1-smooth((walk-.71)/.29))
  const height=lerp(stride.height,.505,lower)
  contact.visible=true
  contact.position.set(0,.015,0)
  contact.opacity=.52+lower*.41
  hip.position.set(.022*stride.sway+.044*lower,height,-.038*lower)
  hip.rotation.set(0,-.056*step,.023*stride.sway)
  chest.rotation.set(lean,.164*step,.058*reach+.01*pulse)
  head.rotation.set(-lean+.176*reach+.102*nod+.065*turn+.011*pulse,.207*reach+.123*sin(PI*turn),-.083*reach+.018*pulse-.057*turn,'YXZ')
  for(const leg of limbs){
   const {arm,elbow,hand,fingers,side}=leg
   const forward=side===1
   placeFoot(leg,stride,side,height,forward?.411:-.389,forward?.074:.196,forward?0:1.19,lower,.061+.218*lower)
   const check=forward?reach:reach*(.73+.27*nod)
   arm.rotation.set(-.067-lean+side*.461*step-check*(forward?.24:.81)+moving*.13,side*.07,side*(.114+.139*reach))
   elbow.rotation.set(-.238-check*(forward?.84:.39)-moving*.41,-side*.17,0)
   hand.rotation.set(-.117+.16*reach,.35*side,side*.082)
   fingers(.342+.091*pulse-.152*reach)
  }
  const talk=[[21.36,25.47],[27,30.26],[32.65,35.14]].reduce((v,[a,b])=>v+smooth((t-a)/.2)*smooth((b-t)/.19),0)
  const blink=max(...[22.6,27.5,30.52,32.2,34.2].map(x=>exp(-(((t-x)/.064)**2))))
  perform(talk*(.38+.241*sin(time*18)+.163*sin(time*32)),.5+.36*turn+.12*pulse,blink,.71*reach+.18*sin(time*1.86))
  suit()
  return body.position
 }
}
