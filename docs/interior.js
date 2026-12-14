import {lastTrain} from './car.js?v=18'
import {reletter,art,tex,xy,group,light,box,rod,PI,train,glow,store} from './engine.js?v=18'
import {strings} from './locale.js?v=18'
import {doorX,doorZ,landing,steps,tread,rise,bottom,drop,gate,span} from './path.js?v=18'

const S=PI/2,steel=0x435057,ink=0x19272c
export const aisle=tex(art.aisle),arcade=tex(art.arcade),depot=tex(art.depot),surfaces=tex(art.surfaces)
const uv=(x,y,w,h)=>[x/1536,y/1024,(x+w)/1536,(y+h)/1024]
const wet=uv(2,2,763,505),roof=uv(771,3,762,505),wall=uv(3,516,761,506),strip=uv(773,516,758,505)
const lockers=uv(771,1,762,505),fuji=uv(772,516,761,506)
const flyer=(n)=>[(87+n*176)/2172,.551,(241+n*176)/2172,.944]
const alarm=[.905,.562,.977,.997]
function shade(o,tl,tr,br,bl){
 const v=o.vertices
 v[5]=tl;v[11]=tr;v[17]=br;v[23]=bl
 return o
}
function panel(p,x,y,z,w,h,map,uv,tint=0xffffff,ry=0,rx=0){
 const o=xy(p,x,y,z,w,h,map,tint,ry,uv)
 o.rotation.x=rx
 return o
}
function horizontal(p,x,y,z,w,h,uv,tint,angle=-S){
 return panel(p,x,y,z,w,h,surfaces,uv,tint,0,angle)
}
function shadow(p,x,y,z,w,d,strength){
 const s=xy(p,x,y,z,w,d,glow,0x020608,0,undefined,8)
 s.rotation.x=-S;s.opacity=strength
}
function litSign(p,y,z,w,h,texture,top){
 box(p,0,y,z,w+.08,h+.08,.17,ink)
 const sign=xy(p,0,y,z+.092,w,h,texture)
 sign.gain=1.04
 for(const d of [-1,1])rod(p,[w*.41*d,y+h*.5,z],[w*.41*d,top,z],.016,steel)
 light(p,0,y,z+.025,w*1.68,h*2,0x47ffd0,.16)
 return sign
}
function jointWall(p,d,x,z,y,w,h,uv=wall,col=0xa5c1c6){
 return shade(panel(p,d*x,y,z,w,h,surfaces,uv,col,-d*S),.69,.69,1,1)
}
function passage(p,width,start,end,ceil,count,isShop){
 const length=(end-start)/count
 for(let n=0;n<count;n++){
  const z=-start-length*(n+.5)
  const ground=horizontal(p,0,isShop?.025:.002,z,width,length+.001,isShop?wet:strip,isShop?0xb2c4ce:0xc8c6bf)
  const top=horizontal(p,0,ceil,z,width,length+.001,roof,0x93c5d0)
  // Reuse the light pools at the seams between ceiling panels.
  if(n%2)for(const m of [ground,top]){
   const v=m.vertices
   ;[v[4],v[10],v[16],v[22]]=[v[16],v[22],v[4],v[10]]
  }
  const power=n%2?.14:.21
  for(const d of [-1,1]){
   const x=width*.302*d
   light(p,x,ceil-.05,z,1.6,1.08,0x98edff,power)
   light(p,x,ceil-.11,z,3,.095,0xcdffff,.24)
   shadow(p,d*(width/2-.53),isShop?.032:.01,z,2.15,5.5,.8)
  }
 }
}

export function interiors(city,shop,label){
 const room=group(shop),stairs=group(shop),station=group(city,doorX,-drop,doorZ)
 station.rotation.y=-S
 const downLabels=strings.stairs.map(v=>label(v,'#05413a','#effff7'))
 const platformLabels=strings.shelter.map(v=>label(v,'#103c38','#ffefcb'))
 passage(room,4.52,0,landing,3.04,3,true)
 for(let d of [-1,1]){
  // The metal fins and front lips stand proud of the printed merchandise.
  const side=group(room,d*1.62,0,-3.94);side.rotation.y=-d*S
  for(let k=0;k<2;k++)jointWall(room,d,2.24,-2.025-k*4.05,1.52,4.06,3.05)
  const drinks=d===1,w=5.75,h=drinks?2.12:1.85
  box(side,0,h*.5+.1,-.306,w+.05,h+.19,.59,0x384649)
  shade(panel(side,0,h*.5+.14,.002,w,h,aisle,drinks?uv(2,513,1532,509):uv(2,2,1532,496),drinks?0xb5dbef:0xe0efee),.86,1,.76,.56)
  if(drinks){
   for(let i=0;i<=6;i++){
    const x=(i/6-.5)*w
    box(side,x,h*.5+.14,.023,.04,h+.01,.048,0x27333a)
    if(i>0){
     const handX=x-.088
     rod(side,[handX,.94,.07],[handX,1.38,.07],.015,0x889294)
     for(let y of [.943,1.37])rod(side,[handX,y,0],[handX,y,.071],.013,steel)
     light(side,x-.45,2.13,.06,1.6,.95,0x19e6ff,.24)
    }
   }
  }else{
   for(const r of [.22,.44,.652,.82,.978]){
    const y=.14+h*(1-r)
    box(side,0,y,.033,w,.036,.092,0x718989)
    panel(side,0,y,.087,w,.055,aisle,uv(2,Math.round(r*496)-4,1530,12),0xbcc9bf)
   }
   for(let i=0;i<5;i++)box(side,w*(i/4-.5),h/2+.14,.01,.033,h+.09,.06,0x566468)
  }
  const top=h+.18
  box(side,0,top,.012,w+.09,.09,.19,ink)
  box(side,0,top-.043,.11,w,.012,.01,0x9de4ec)
  panel(side,0,top+.215,-.09,w,.4,surfaces,uv(0,698,754,80),0x9cced6)
  const products=label(drinks?'飲み物':'お弁当')
  for(const x of [-1.62,1.62]){
   box(side,x,top+.212,-.048,1.53,.355,.082,ink)
   xy(side,x,top+.212,-.004,1.47,.323,products)
  }
  const poster=d<0?1:2
  panel(room,d*1.935,1.1,-1.028,.56,1.13,arcade,flyer(poster))
  panel(room,d*1.88,1.23,-.14,.64,2.38,store,uv(825,679,77,333),0x7fafc4,PI)
  {
   box(room,d*1.745,1.51,-7.99,.986,3.04,.165,steel)
   panel(room,d*1.743,1.52,-7.896,.99,3.035,surfaces,uv(225,517,208,505),0xa5c5cf)
  }
  const post=group(room,d*1.802,0,-7.64)
  post.rotation.y=-d*.125
  if(d<0){
   box(post,0,1,-.005,.86,2,.5,ink)
   panel(post,0,1,.257,.86,2,depot,uv(9,6,379,496))
   light(post,-.04,1.64,.33,1.67,1.37,0xff6633,.26)
  }else{
   panel(post,0,1.54,.04,.772,1.37,arcade,flyer(0))
   light(post,0,1.47,.07,1.3,2,0xffaf60,.12)
   for(let i=0;i<2;i++){
    box(post,.02,i*.292+.154,.08,.64,.29,.48,0x886847)
    panel(post,.02,i*.292+.16,.33,.64,.28,depot,uv(i?22:388,888,163,121))
   }
  }
 }
 // Inner face of the entrance lintel and stairwell.
 panel(room,0,2.77,-.155,4.48,.61,surfaces,uv(1,623,764,128),0x96aeb1,PI)
 panel(room,0,2.765,-7.986,2.59,.62,surfaces,uv(8,630,752,105),0x849a9e)
 const down=litSign(room,2.346,-7.38,2.57,.45,downLabels[0],3.05)
 light(room,0,1,-7.12,3.1,3.1,0x31c5b0,.125)

 // The stair walls follow the incline. Step tops, trims and handrails are
 // independent geometry so they stay aligned looking both up and down.
 const run=bottom-landing
 const ramp=group(stairs,0,0,-landing)
 const slope=-Math.atan2(drop,run)
 for(let i=0;i<steps;i++){
  const y=.023-i*rise,z=-(i+.5)*tread
  horizontal(ramp,0,y,z,2.62,tread+.001,uv(775,560+i*18,260,23),0x98a8b0)
  box(ramp,0,y-.007,z-tread*.5+.03,2.62,.023,.045,i%4===0?0xe9b641:0x99a792)
  panel(ramp,0,y-rise/2,z-tread*.5,2.62,rise+.008,surfaces,uv(771,855,243,19),0x616b71)
 }
 for(let d of [-1,1]){
  for(let i=0;i<2;i++){
   const z=-run*(i+.5)/2,y=1.5-drop*(i+.5)/2
   const side=group(ramp,d*1.28,y,z);side.rotation.y=-d*S
   const o=panel(side,0,0,0,run/2+.002,3.5,surfaces,wall,0x93b7c1)
   for(let j=0;j<4;j++)o.vertices[j*6+1]+=d*o.vertices[j*6]*rise/tread
   const frame=group(side,0,.31,.044)
   box(frame,0,0,0,.72,1.26,.06,ink)
   panel(frame,0,0,.036,.686,1.226,arcade,flyer((i+(d>0?1:0))%3),0xefffff)
   light(frame,0,.16,.068,1.58,1.74,i?0xff6c28:0x60bcff,.16)
  }
  const railX=1.135*d
  rod(ramp,[railX,1,0],[railX,1-drop,-run],.045,0xb49e75,12)
  rod(ramp,[railX,1.028,-.012],[railX,1.028-drop,-run-.012],.012,0xffe4ab,6)
  for(let i=0;i<=4;i++){
   let z=-i*run/4,y=.96-i*drop/4
   rod(ramp,[railX,y,z],[d*1.294,y-.06,z],.027,steel)
  }
 }
 const len=Math.hypot(run,drop)
 horizontal(ramp,0,3.04-drop/2,-run/2,2.66,len+.03,roof,0x88a7b0,-S+slope)
 light(ramp,0,1.37,-2.64,3.8,2.1,0x36b3ff,.14)

 // Underground shopping street and ticket hall.
 const width=5.6,mid=(bottom+gate)/2
 passage(station,width,bottom,gate,3.1,4,false)
 for(let d of [-1,1]){
  const wallPanel=group(station,2.775*d,0,-mid);wallPanel.rotation.y=-d*S
  const market=d===-1
  const view=panel(wallPanel,0,1.374,-.01,12.81,2.751,arcade,market?[.001,.002,.999,.498]:[.001,.502,.999,.998])
  shade(view,.94,.99,.74,.79)
  panel(wallPanel,0,2.94,-.007,12.83,.4,surfaces,uv(3,517,751,69),0x566b72)
  for(let s of [-1,1]){
   box(wallPanel,6.18*s,1.53,.085,.43,3.14,.22,steel)
   panel(wallPanel,6.18*s,1.54,.207,.43,3.09,surfaces,uv(310,516,101,503),0x8b9996)
  }
  if(market){
   box(wallPanel,-2.66,1.931,.041,7.04,.046,.109,0x4a2818)
   box(wallPanel,3.61,2.092,.04,4.87,.038,.11,0x183e3d)
   light(wallPanel,3.7,2.02,.32,4.51,2,0xffdc99,.16)
   for(let x of [-5.47,-2.72,.59]){
    light(wallPanel,x,2.12,.23,2.24,2.74,0xff6915,.38)
    light(wallPanel,x,2.4,.25,2.7,.096,0xff9958,.37)
   }
   // Cover the whole lettering area, leaving the original wood and fabric surround.
   xy(wallPanel,-2.656,2.387,.049,3.34,.627,label('立喰そば'))
   xy(wallPanel,3.629,2.393,.039,3.31,.566,label('さくら花店'))
   const menu=group(wallPanel,-.81,0,.69);menu.rotation.y=.38
   box(menu,0,.58,0,.63,1.16,.135,0x55321f)
   panel(menu,0,.6,.074,.603,1.07,arcade,[.4,.17,.463,.457])
   shadow(station,-2.16,.04,-mid-.81,1.23,1.38,.94)
  }else{
   box(wallPanel,.72,.763,.134,5.24,1.51,.297,ink)
   panel(wallPanel,.72,.763,.29,5.24,1.51,arcade,[.351,.711,.761,.997])
   panel(wallPanel,.72,2.131,.087,5.27,1.176,arcade,[.351,.505,.761,.712])
   for(let i=0;i<6;i++){
    const key=i===2?'定期券':i===3?'チャージ':'きっぷ'
    xy(wallPanel,-1.24+i*.859,1.31,.296,.608,.196,label(key))
   }
   for(let i=-1;i<=1;i++)light(wallPanel,.74+i*1.67,2.31,.14,2.9,2.4,0x6ebdfc,.18)
   light(wallPanel,5.65,2.23,.12,1.57,1.68,0xff1709,.53)
  }
  const w=1.53
  panel(station,d*2.04,1.56,-bottom,w,3.12,surfaces,uv(121,520,337,493),0x91a8ac)
  panel(station,d*2.044,1.56,-bottom-.016,w,3.12,surfaces,uv(121,520,337,493),0x91a8ac,PI)
  if(d>0)panel(station,2.1,1.192,-bottom-.08,.98,1.8,arcade,alarm,0xcfcac4,PI)
 }
 const shelter=litSign(station,2.498,-bottom-3.05,3.16,.514,platformLabels[0],3.1)
 const name=label('渋谷    SHIBUYA','#09262f','#fff2b8')
 litSign(station,2.51,-gate+.09,3.26,.493,name,3.1)
 xy(station,0,2.51,-gate-.008,3.26,.493,name,0xffffff,PI)
 // Walk through an open ticket gate to the shelter.
 for(let d of [-1,1]){
   const post=group(station,d*2.45,0,-gate)
   box(post,0,1.55,0,.77,3.1,.74,steel)
   panel(post,0,1.55,.382,.77,3.1,surfaces,uv(273,520,154,501))
   panel(post,0,1.45,.394,.62,1.94,arcade,flyer(d>0?1:0))
   panel(post,-d*.391,1.55,0,.74,3.1,surfaces,uv(273,520,154,501),0xa2c4cb,-d*S)
   panel(post,0,1.55,-.382,.77,3.1,surfaces,uv(273,520,154,501),0xb3c7ca,PI)
   panel(post,0,1.45,-.394,.62,1.94,arcade,flyer(d>0?2:1),0xffffff,PI)
   for(let i of [0,1]){
    const turnstile=group(station,d*(1.05+i*.85),0,-gate)
    box(turnstile,0,.477,0,.387,.954,1.265,0x566064)
    box(turnstile,0,.96,0,.41,.078,1.286,0x263139)
    panel(turnstile,0,.508,.646,.39,.869,depot,uv(800,3,193,369),0x637d88)
    panel(turnstile,0,.508,-.646,.39,.869,depot,uv(800,3,193,369),0x728896,PI)
    box(turnstile,0,.843,-.665,.405,.055,.055,0x983021)
    box(turnstile,0,.843,.665,.405,.055,.055,0x49ffb2)
    light(turnstile,0,.85,.693,.893,.85,0x22ff86,.57)
    horizontal(turnstile,0,1.006,.376,.295,.367,uv(769,522,255,201),0x63dbee)
   }
 }
 const platform=group(station)
 const trainMount=group(station)
 const animateTrain=lastTrain(trainMount,surfaces,arcade,name)
 for(let i=-3;i<=3;i++){
  const x=i*5.93
  if(Math.abs(i)>1)panel(platform,x,1.899,-gate-span,5.935,3.94,train,[.001,.002,.999,.998])
  horizontal(platform,x,0,-gate-span/2,5.937,span+.02,wet,0xc79a70)
  horizontal(platform,x,3.1,-gate-span/2,5.937,span+.02,roof,0xc89a74)
  const edge=horizontal(platform,x,.016,-gate-span+.83,1.02,5.936,strip,0xffebbf)
  edge.rotation.z=S
  box(platform,x,.033,-gate-span+.32,5.94,.027,.085,0xe8ba64)
  light(platform,x,2.74,-gate-span+.7,6.9,3.52,0xff882c,.35)
  if(i){
   const d=Math.sign(i)
   panel(platform,x-d*.17,1.55,-gate,6.3,3.1,surfaces,wall,0x969d9c,PI)
   const p=group(platform,x-d*.94,0,-gate-2.09);p.rotation.y=PI
   box(p,0,1.55,0,.86,3.12,.74,ink)
   panel(p,0,1.55,.385,.86,3.1,surfaces,uv(272,520,313,503))
   panel(p,0,2.18,.421,.75,.66,depot,fuji)
   panel(p,0,1.55,-.385,.86,3.1,surfaces,uv(272,520,313,503),0xb3c2c6,PI)
   xy(p,0,1.55,.403,.82,.27,name)
   for(let dir of [-1,1])panel(p,dir*.437,1.55,0,.74,3.1,surfaces,uv(272,520,313,503),0x98b4b8,dir*S)
  }
 }
 // Flush wall fixtures leave the platform edge, the gate axis and
 // the space between the train doors and the columns entirely clear.
 for(const d of [-1,1]){
  const machine=d>0,w=machine?1.08:2.65
  const bank=group(platform,d*6.46,0,-gate-.354)
  bank.rotation.y=PI
  box(bank,0,.996,0,w+.06,1.992,.673,ink)
  panel(bank,0,.986,.343,w,1.934,depot,machine?uv(9,6,367,496):lockers)
  if(machine)light(bank,0,1.55,.374,1.56,1.72,0xffaf76,.25)
  shadow(platform,d*6.46,.024,-gate-.67,w+.75,1.78,.87)
  xy(platform,d*3.81,1.6,-gate-.045,1.61,.415,name,0xffffff,PI)
 }
 litSign(platform,2.598,-gate-4.9,2.86,.495,label('渋谷駅    B1','#0a4238','#ffefcf'),3.12)
 xy(platform,0,2.598,-gate-4.995,2.86,.46,name,0xffffff,PI)
 return function update(x,locale,boardingTime,ride){
  station.position.z=doorZ+animateTrain(boardingTime,ride)
  reletter(down,downLabels[locale]);reletter(shelter,platformLabels[locale])
  station.visible=x>doorX-4
  trainMount.visible=x>doorX+.4
  platform.visible=!ride&&trainMount.visible
  room.visible=x<doorX+gate
  stairs.visible=x>doorX-4&&x<doorX+gate+3.2
 }
}
