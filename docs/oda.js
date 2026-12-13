// Oda. Head coordinates in metres, +Z toward the face. The cap and
// shoulder radio are separate from the head and chest respectively.
import {group,flat,glow,mesh,tex,art,box,rod,xy,light,PI,lerp,smooth} from './engine.js?v=11'
import {garment} from './garment.js?v=11'
import {makeClutch,readMesh} from './grasp.js?v=11'
import {partnerFrame,gait,bendLeg,ground} from './avenue-path.js?v=11'
const {sin,cos,abs,max,exp}=Math
export const atlas=tex(art.oda)
import {grid,SKIN,CLOTH,METAL,polish} from './finish.js?v=11'
const form=(parent,uv,...args)=>polish(garment(atlas,parent,uv,...args),uv===skin?SKIN:CLOTH)
const shell=[.506,.006,.754,.586],shirt=[.766,.004,.901,.585],leather=[.916,.004,.993,.581],skin=[.415,.352,.455,.547]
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
   const upper=(2.77+.55*concern)*h*(1-.136*a)
   const lower=-2.67*h
   const lo=lerp(lower,-1.6*h,blink),hi=lerp(upper,-1.6*h+.025,blink)
   const base=91.9-3.37*a+2.22*h
   for(let j=0;j<=10;j++){
    const t=j/10,y=lerp(lo,hi,t)
    fill(iris,6*(37*j+i),x,m+y,base-.042*y*y,
      3500+(s*a*15.3-1.94*gaze+.64*s)/.061,2686-(y-.47)/.157,
      (.78+.38*h-.58*t**6)*(1-.72*blink))
   }
   for(let d=0;d<2;d++)for(let j=0;j<=7;j++){
    const sign=d?1:-1,t=j/7,l=d?hi:lo,y=lerp(l,sign*(5+7*h),t)
    const yy=lerp(d?upper:lower,sign*(5+7*h),t)
    const z=base-.04*l*l+.24+sin(PI*t)*(d?2.03:1.32)-t*t*6.7-1.42*a**6*t
    const edge=j===0?(d?.235:.67):j===1?(d?.47:1.17):j===2?(d?.84:1.02):1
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
 form(parent,leather,[[.103,.064,.078],[.051,.087,.11],[.025,.084,.111],[.001,.082,.108],[-.023,.079,.103],[-.041,.077,.096],[-.056,.072,.084],[-.068,.066,.072]],.011,66,1.42,PI*2-1.42)
 for(let k=-22;k<=22;k++){
  const a=k*.061,y=-.069+.005*sin(32.7*k)+.009*abs(a)
  wire(parent,[.077*sin(a),-.036,-.098*cos(a)],[.066*sin(a+.024),y,-.074*cos(a)],.0038,0x141824,.0004)
 }
 for(const side of [-1,1]){
  const root=group(parent)
  root.scale.x=side
  for(let i=0;i<36;i++){
   const t=i/35,x=.068+.009*sin(t*2.78),z=.061-.061*t
   const y=.008-.026*abs(cos(t*2.26))+.004*sin(i*42)
   wire(root,[x-.003,.058,z-.005],[x+.002,y,z],.0028,i%3?0x181923:0x282733,.00055)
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
 cap.rotation.x=-.036
 form(cap,shell,[[.103,.004,.011,0,.012],[.099,.061,.08,0,.018],[.089,.104,.123,0,.013],[.077,.113,.138,0,.009],[.07,.112,.137,0,.008],[.046,.094,.117],[.039,.093,.119],[.008,.092,.119],[.001,.09,.118]],.009,64)
 form(cap,leather,[[.038,.095,.12],[.034,.096,.12],[.008,.094,.12],[.003,.092,.119]],0,64)
 const v=[],ix=[]
 for(let j=0;j<=9;j++)for(let i=0;i<=60;i++){
  const u=i/30-1,r=j/9,k=v.length/6,x=.087*u
  const y=.01-.014*r-.012*u*u,z=.059+(.061+.068*r)*Math.sqrt(1-u*u)
  v.push(x,y,z,.92+.032*(1+u),r*.55,1.27+.67*r+.53*sin(u*PI))
  if(i&&j)ix.push(k-62,k-61,k,k-62,k,k-1)
 }
 polish(mesh(cap,v,ix,atlas,0x9baabd,128),METAL)
 const crest=group(cap,0,.057,.142)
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
const reflective=0xd0d2c5
function jacket(chest){
 // A short storm jacket with a fitted waist. The storm flap, front and
 // cord details sit just above the same surface instead of floating plates.
 form(chest,shell,[[.579,.085,.089],[.552,.158,.106],[.525,.208,.119],[.498,.223,.137],[.45,.215,.144],[.388,.201,.149],[.325,.192,.147],[.274,.188,.138],[.235,.181,.135],[.21,.186,.14],[.195,.185,.14],[.178,.174,.13],[.158,.19,.142],[.131,.191,.139],[.11,.165,.124],[.03,.17,.13],[-.055,.179,.121]],.012,56)
 form(chest,skin,[[.709,.046,.047],[.633,.053,.054],[.588,.062,.059],[.542,.067,.066],[.489,.07,.07]],0)
 // Sew the collar along the neckline, then drape each panel over the jacket.
 form(chest,shirt,[[.598,.067,.066],[.591,.068,.071],[.578,.084,.087],[.558,.107,.106],[.523,.123,.127],[.481,.11,.146],[.443,.04,.151]],.004,54)
 form(chest,shell,[[.614,.075,.068],[.608,.093,.088],[.572,.127,.104],[.529,.161,.118]],.007,52,.73,PI*2-.73)
 form(chest,leather,[[.586,.001,.001,0,.106],[.578,.019,.012,0,.114],[.568,.023,.015,0,.121],[.54,.012,.011,0,.131],[.534,.011,.008,0,.135],[.47,.024,.009,0,.154],[.437,.011,.005,0,.154]],.014,24)
 for(const d of [-1,1]){
  const p=group(chest);p.scale.x=d
  const panel=(rows,c)=>{
   grid(p,14,rows.length-1,(u,v)=>{
    const [x,y,z,X,Y,Z]=rows[Math.round(v*(rows.length-1))]
    return [lerp(x,X,u),lerp(y,Y,u),lerp(z,Z,u)+.009*sin(PI*u),.84+.19*sin(2.34*u)]
   },c,CLOTH)
   for(let i=1;i<rows.length;i++)wire(p,rows[i-1].slice(0,3),rows[i].slice(0,3),.0012,0x566072)
  }
  panel([[.013,.583,.105,.064,.604,.063],[.024,.567,.132,.091,.575,.099],[.037,.551,.144,.088,.552,.124],[.048,.533,.151,.074,.535,.144],[.061,.511,.149,.063,.512,.149]],0x435365)
  panel([[.069,.598,.067,.101,.602,.044],[.092,.562,.106,.139,.565,.081],[.068,.514,.142,.151,.539,.107],[.037,.469,.157,.105,.485,.136],[.009,.43,.161,.063,.448,.15],[.003,.416,.16,.006,.415,.157]],0x1b2a3c)
  wire(p,[.006,.138,.145],[.006,.428,.154],.0026,0x101722)
  wire(p,[.053,.258,.139],[.14,.26,.096],.0021,0x263545)
  wire(p,[.035,.255,.138],[.03,.15,.143],.0022,0x111922)
  const buckle=group(p,.152,.546,.008);buckle.rotation.z=-.27
  box(buckle,0,0,0,.108,.013,.068,0x131b25)
  wire(buckle,[-.036,0,0],[-.036,.011,0],.008,0xba9a5e)
  for(let i=0;i<3;i++)box(buckle,.008+i*.012,.008,.001,.004,.003,.051,0x989576)
  const pocket=group(p,.097,.338,.134);pocket.rotation.y=.407
  box(pocket,0,0,0,.124,.113,.014,0x172435)
  box(pocket,0,.035,.012,.13,.042,.014,0x29394a)
  wire(pocket,[-.062,.017,.02],[.062,.017,.02],.0013,0x485560)
  for(const s of [-1,1])wire(pocket,[.059*s,-.051,.008],[.059*s,.015,.008],.001,0x445063)
  wire(pocket,[0,.031,.019],[0,.031,.024],.0055,0x737b83)
  const a=d===1?3000:2060,b=d===1?3510:2680
  const label=xy(pocket,0,.083,.012,.117,.034,atlas,0xfff9ee,0,[(d===1?a:b)/4096,1634/2732,(d===1?b:a)/4096,1847/2732])
  label.gain=1.04
  box(pocket,0,.112,.01,.125,.015,.007,reflective)
  const bag=group(p,.151,.082,.102);bag.rotation.y=.8
  box(bag,0,0,0,.071,.096,.05,0x111a27)
  box(bag,0,.023,.03,.072,.041,.013,0x283342)
  wire(bag,[0,.014,.039],[0,.014,.044],.0058,0x838384)
 }
 form(chest,leather,[[.134,.177,.14],[.131,.186,.147],[.075,.188,.145],[.071,.181,.141]],0,40)
 box(chest,0,.105,.149,.079,.048,.012,0x858477)
 box(chest,0,.105,.157,.061,.036,.006,0x171c23)
 wire(chest,[0,.142,.148],[0,.435,.154],.0022,0x7a8088)
 box(chest,0,.427,.156,.009,.023,.007,0x8a8c90)
 // Curved rain yoke with stitched seams, reflector bands, shoulder radio.
 form(chest,shell,[[.552,.16,.112],[.512,.217,.143],[.46,.219,.153],[.374,.201,.16],[.332,.2,.154],[.324,.196,.148]],.008,48,1.65,4.633)
 grid(chest,32,5,(u,t)=>{
  const a=(u-.5)*1.42
  return [-.217*sin(a),.462-.061*t,-.164*cos(a),1.12,(2150+340*u)/4096,(2643+84*t)/2732]
 },0xffffeb,0,atlas)
 for(const s of [-1,1]){
  wire(chest,[.152*s,.499,-.103],[.109*s,.224,-.119],.0021,0x414959)
  const pocket=group(chest,.123*s,.11,-.13)
  pocket.rotation.y=-s*.54
  box(pocket,0,0,0,.075,.106,.052,0x121a26)
  box(pocket,0,.026,-.032,.078,.036,.012,0x263242)
  wire(pocket,[0,.021,-.041],[0,.021,-.044],.0051,0x878982)
 }
 for(const y of [.474,.353,.332]){
  const height=y===.353?.019:.004
  grid(chest,36,2,(u,t)=>{
   const a=(u-.5)*2.36
   return [.215*sin(a),y-height*t,-.163*cos(a),.86+.15*cos(a)]
  },y===.353?0xb6c4c4:0x788596,0)
 }
 const radio=group(chest,.16,.481,.121)
 radio.rotation.set(.25,.6,-.17)
 box(radio,0,0,0,.056,.088,.04,0x111921)
 box(radio,0,0,.021,.05,.079,.006,0x1b2330)
 for(let k=-3;k<4;k++)box(radio,0,k*.007,.025,.039,.003,.002,0x050709)
 box(radio,-.014,.031,.026,.008,.003,.003,0x7bf4ab)
 for(let i=0;i<37;i++){
  const pt=k=>[.18+.007*sin(k*2.23)+.024*sin(k*.081),.453-.009*k,.104+.006*cos(k*2.23)]
  wire(chest,pt(i),pt(i+1),.0036,0x141921)
 }
}
export function officer(parent,handAtlas){
 const body=group(parent),hip=group(body),chest=group(hip),head=group(chest,0,.659,.011)
 head.scale.setScalar(1.056)
 const perform=headRig(group(head,0,.072,0)),limbs=[]
 const contact=flat(body,0,.055,0,1.49,1.59,glow,0x020609,8)
 contact.noReflect=true
 jacket(chest)
 for(const side of [-1,1]){
  const thigh=group(hip,.102*side),shin=group(thigh,0,-.436),foot=group(shin,0,-.399)
  form(thigh,shell,[[.052,.073,.081],[.013,.106,.113],[-.098,.106,.115],[-.141,.103,.111],[-.174,.099,.103],[-.269,.087,.092],[-.313,.085,.09],[-.328,.08,.084],[-.353,.086,.091],[-.384,.078,.087],[-.417,.079,.086],[-.489,.048,.055]],.042)
  form(shin,shell,[[.05,.055,.067],[.018,.076,.085],[-.08,.073,.079],[-.129,.077,.085],[-.229,.063,.07],[-.266,.064,.069],[-.29,.061,.065],[-.307,.066,.069],[-.315,.06,.068],[-.33,.068,.067],[-.368,.061,.06]],.047)
  form(foot,leather,[[.16,.048,.064],[.043,.065,.072],[0,.063,.091,0,.021],[-.026,.065,.141,0,.068],[-.066,.065,.14,0,.065],[-.074,.008,.008,0,.061]],.013)
  form(foot,leather,[[-.046,.067,.145,0,.067],[-.049,.069,.146,0,.067],[-.065,.069,.144,0,.066],[-.073,.065,.14,0,.065],[-.074,.001,.001,0,.065]],.003,44).gain=.58
  for(let i=0;i<5;i++){
   const y=.021*i-.009,z=.141-.014*i
   for(const d of [-1,1])wire(foot,[d*.032,y,z],[-d*.032,y+.018,z-.01],.0028,0x343439)
  }
  for(const s of [-1,1])wire(thigh,[s*.103,-.089,0],[s*.084,-.305,-.004],.0024,0x384150)
  const arm=group(chest,.211*side,.467),elbow=group(arm,0,-.29,0),hand=group(elbow,0,-.277,0)
  form(arm,shell,[[.079,.025,.028],[.05,.069,.076],[-.006,.083,.092],[-.091,.077,.081],[-.133,.074,.076],[-.147,.079,.079],[-.167,.073,.074],[-.191,.071,.073],[-.206,.076,.076],[-.217,.072,.071],[-.233,.075,.073],[-.25,.071,.072],[-.272,.071,.074],[-.309,.064,.068],[-.332,.042,.047]],.034)
  form(arm,leather,[[-.054,.083,.089],[-.135,.078,.081]],.002)
  form(arm,shirt,[[-.068,.084,.091],[-.115,.082,.085]],0)
  form(elbow,shell,[[.039,.05,.052],[.005,.072,.074],[-.047,.074,.073],[-.064,.071,.071],[-.08,.077,.077],[-.099,.071,.074],[-.123,.073,.071],[-.152,.064,.068],[-.192,.06,.07],[-.226,.053,.063],[-.239,.059,.061],[-.261,.046,.05]],.048)
  form(elbow,leather,[[-.232,.054,.058],[-.279,.045,.049]],.003)
  // Curved sleeve insignia and cuff closure follow the upper and lower arm.
  const badge=group(arm,side*.079,-.098,0)
  badge.rotation.y=side*PI/2
  grid(badge,16,7,(u,v)=>{
   const a=(u-.5)*2,r=v<.73?1:1-3*(v-.73)
   return [.039*a*r,.039-.086*v,-.009*a*a*r*r+.008]
  },0x182033,CLOTH)
  for(let i=0;i<10;i++){
   const a=PI*i/5
   wire(badge,[.007*sin(a),.003+.007*cos(a),.01],[.018*sin(a),.003+.018*cos(a),.01],.003,0xe3ab61,.0014)
  }
  wire(badge,[-.018,-.022,.009],[.018,-.022,.009],.0029,0xc69e63)
  wire(elbow,[side*.047,-.251,.011],[side*.057,-.251,.011],.0072,0x655d4e)
  const fingers=makeClutch(hand,side,handAtlas)
  hand.scale.setScalar(1.065)
  hand.children[0].color=0xb48269;hand.children[0].flags=128
  const shade=flat(body,.102*side,.055,0,.646,1.003,glow,0x000205,8)
  shade.noReflect=true
  limbs.push({shade,thigh,shin,foot,arm,elbow,hand,fingers,side})
 }
 // Non-interactive screen prop. Flash, light spill and performance share a beat.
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
  if(path){follow(path,time);return body.position}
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
  body.rotation.y=resting?lerp(-1.6,-2.82,turn):PI+.276*(1-smooth((walk-.71)/.29))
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
  return body.position
 }
}
