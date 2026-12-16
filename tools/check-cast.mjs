// Exercise actual animation matrices and skinning without a WebGL context.
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const tmp=mkdtempSync(join(tmpdir(),'nightseal-rig-'))
const src=f=>readFileSync('docs/'+f,'utf8')
const put=(f,s)=>writeFileSync(tmp+'/'+f,s.replaceAll(/\?v=\d+/g,''))
const engine=src('engine.js')
const slice=(a,b)=>engine.slice(engine.indexOf(a),engine.indexOf(b,engine.indexOf(a)+1))
const oldFetch=globalThis.fetch
try{
 mkdirSync(tmp+'/lib')
 copyFileSync('docs/lib/three.core.min.js',tmp+'/lib/three.core.min.js')
 put('package.json','{"type":"module"}')
 put('engine.js',slice('import {Matrix4','import {makeSurface')+
 'export const quality="auto",art={},tex=()=>1,portrait=2,glow=0,satsuki=3;\n'+slice('export function group','// Immutable')+
 'export function mesh(root,va,ia,tex=0,color=0xffffff,flags=0){return Object.assign(group(root),{vertices:new Float32Array(va),indices:ia,tex,color,flags,tex})}\n'+
 'const elements=ia=>new Uint32Array(ia);\n'+slice('export function indexedVariant','const mat=new Matrix4'))
 for(const f of ['sequence','score','locale','hero-mouth','infected','infected-motion','officer-fit','oda-stride','oda-ascent','oda','oda-portrait','oda-motion','oda-hands','oda-pose','grasp','cast-rig','patrol','witness','pendulum','encounter','path','crossing','yuta','garment','finish','surface-mesh','avenue-path'])put(f+'.js',src(f+'.js'))
 put('sound.js',src('sound.js')+`
 export function setCue(key,t=0){
  const pcm=Float32Array.from({length:48000},(_,i)=>i<12000?.23*Math.cos(i*.05):0)
  ac={state:'running',currentTime:t}
  line=key?{key,source:{},buffer:{duration:1,sampleRate:48000,getChannelData:()=>pcm},at:0,offset:0}:null
 }`)
 globalThis.fetch=async path=>new Response(readFileSync('docs/'+path.split('?')[0]))
 const load=name=>import(pathToFileURL(tmp+'/'+name+'.js'))
 put('arrival.js',"import {group} from './engine.js';export const seats=group()")
 const {group,main,Vector3}=await load('engine')
 const {officer}=await load('oda'),{patrol}=await load('patrol')
 const mount=group(),pose=officer(mount)
 const hip=mount.children[0].children[0]
 const meshes=hip.children.filter(o=>o.vertices&&o.visible)
 // The flat portrait batch is gone. Include the fitted Rainbound skull
 // when measuring crown height and check it swaps with the full bust.
 const headGroup=hip.getObjectByName('RainboundHead')
 assert.equal(meshes.length,3)
 assert(meshes.every(m=>m.tex!==2))
 const fittedHead=headGroup.children.filter(o=>o.vertices)
 assert(fittedHead.length>0&&fittedHead.every(m=>m.tex!==2))
 const fullBody=[...meshes,...fittedHead]
 function checkSkin(surfaces,minY=-Infinity){
  let longest=0
  for(const o of surfaces){
   assert(o.vertices.every(Number.isFinite)&&o.normals.every(Number.isFinite))
   const p=o.vertices,q=o.indices
   for(let j=0;j<q.length;j++){
    const a=q[j]*6,b=q[j%3===2?j-2:j+1]*6
    if(Math.max(p[a+1],p[b+1])<minY)continue
    const d=(p[a]-p[b])**2+(p[a+1]-p[b+1])**2+(p[a+2]-p[b+2])**2
    if(d>longest)longest=d
   }
  }
  return longest
 }
 // Sample the actual deformed hand vertices in body coordinates. The raised
 // paving runs at 42 mm. Check the bracing palm through several breaths.
 const officerBody=mount.children[0]
 const hands=[],handFloats=readFileSync('docs/oda-hand.bin').readUInt32LE()*6
 officerBody.traverse(node=>{if(node.vertices?.length===handFloats)hands.push(node)})
 assert.equal(hands.length,2)
 const pairFloats=readFileSync('docs/oda-pair.bin').readUInt32LE()*6
 function visibleHands(paired){
  const list=[],attached=[]
  officerBody.traverseVisible(o=>{
   if(o.indices?.length===12000*3)attached.push(o)
   if(o.vertices?.length===handFloats||o.vertices?.length===pairFloats)list.push(o)
  })
  assert.equal(attached.length,+paired,'one replacement accessory only during paired poses')
  assert.deepEqual(list.map(o=>o.vertices.length),paired?[pairFloats]:[handFloats,handFloats])
  return list
 }
 let closest=Infinity,highest=0
 for(const t of [1.26,5.8,6.04,6.3,7.2,8.4,9.75,11.23,12.17,13.9,15,16.45,17.24,18.57,19.15,19.34,19.55,19.72]){
  pose(t,t,false,{s:32.75,guide:35.83,guideTime:9,age:10,pace:0,safe:false,fight:t})
  officerBody.updateMatrixWorld(true)
  const inverse=officerBody.matrixWorld.clone().invert(),point=new Vector3()
  // The close shot masks the out-of-frame hands. Keep checking their
  // underlying support pose so the return cut remains on the pavement.
  const close=t>=9.86&&t<18.97
  if(close)checkPortrait(true)
  const lows=(close?hands:visibleHands(t<2)).map(o=>{
   const m=inverse.clone().multiply(o.matrixWorld)
   let y=Infinity
   for(let i=0;i<o.vertices.length;i+=6)y=Math.min(y,point.fromArray(o.vertices,i).applyMatrix4(m).y)
   return y
  }).sort((a,b)=>a-b)
  if(t<2){assert(lows[0]>1.43,'street hand height '+lows);continue}
  assert(lows[0]>=.042,'floor penetration at '+t+' s, '+lows)
  if(t>=6.3&&t<=19.15){
   closest=Math.min(closest,lows[0]);highest=Math.max(highest,lows[0])
   assert(lows[0]<.068&&lows[1]>.43&&lows[1]<.55,'seated hands at '+t+' s, '+lows)
  }
 }
 console.log('Seated hand contact range in metres',closest,highest)
 // Sample the actual wrist bones against the two anchors, including
 // recoil, stair motion and returning to the original animation.
 function joined(){
  officerBody.updateMatrixWorld(true)
  const [skin]=visibleHands(true)
  assert(skin.vertices.every(Number.isFinite)&&skin.normals.every(Number.isFinite))
  const inverse=skin.matrixWorld.clone().invert()
  for(const [i,hand] of hands.entries()){
   const wrist=hand.parent.parent.getWorldPosition(new Vector3()).applyMatrix4(inverse)
   const goal=new Vector3(i?.034:-.034,i?-.040:0,.006)
   assert(wrist.distanceTo(goal)<.0001,'cuff drift '+wrist.toArray())
  }
 }
 for(const t of [.53,.7,1,1.17,2.4,3.8,4]){
  pose(0,t,false,{fight:t});joined()
 }
 for(const t of [.33,.6,1.22]){
  pose(0,t,false,{fight:-1,wave:{time:t,since:t-.33},fourth:true});joined()
 }
 for(let i=0;i<12;i++){
  pose(0,i*.27,false,{blocking:true,x:0,z:0,guard:true,phase:i*.17,slope:.405,stride:i%3?.99:0,assist:i===4?1:0})
  joined()
 }
 for(const path of [{blocking:true,x:0,z:0,push:1},{fight:-1,local:true,escape:12,lift:0,call:1},null]){
  pose(0,13,false,path);visibleHands(false)
 }
 // Exercise the actual camera cuts, the two batches of the supplied
 // portrait and the animated portion of the sleeve that carries the phone.
 function checkPortrait(near,call=false){
  const panels=[]
  officerBody.traverseVisible(o=>{if(o.indices?.length===30250*3)panels.push(o)})
  assert.equal(panels.length,near?2:0)
  assert(meshes.every(m=>m.visible!==near))
  assert.equal(headGroup.visible,!near)
  const sleeve=hip.children.find(m=>m.vertices===meshes[0].vertices&&m!==meshes[0])
  assert(sleeve.indices.length>1000&&sleeve.normals===meshes[0].normals)
  assert.equal(sleeve.visible,call)
  if(near){
   const visible=[]
   officerBody.traverseVisible(o=>{if(hands.includes(o))visible.push(o)})
   assert.equal(visible.length,call?1:0,'no unconnected hands in dialogue')
   if(call)assert.equal(visible[0],hands[1])
   assert(panels.every(o=>o.vertices.length/6<65536))
   // The scan has a flat underside with a 206 mm diagonal across the
   // belt. Check the jacket, face and cap above that closed base.
   const longest=Math.sqrt(checkSkin(panels,.22))
   assert(longest<.13,'Visible uniform edge '+longest)
  }
 }
 for(const t of [24.23,24.24,25.4,26.35]){
  pose(t,t,t>=26.35)
  checkPortrait(t>=24.24&&t<26.35)
 }
 for(const fight of [9.85,9.86,13,18.96,18.97]){
  pose(0,20+fight,false,{s:32.75,guide:35.83,fight,guideTime:9,pace:0})
  checkPortrait(fight>=9.86&&fight<18.97)
 }
 for(const call of [0,.05,.3,.66,.9,1,.6,0]){
  pose(0,13,false,{fight:-1,local:true,escape:12,lift:0,portrait:true,call})
  checkPortrait(true,call>0)
 }
 pose(0,14,false,{blocking:true,x:0,z:0,guard:true})
 checkPortrait(false);joined()
 let maxEdge=0
 for(const [t,inside,s=0] of [[22.74,true],[25,true],[28.23,true],[33.5,true],[34.2,true],[-1,false,6],[-1,false,21],[-1,false,30],[1.41,false],[5.35,false],[7.88,false],[11.8,false]]){
  pose(t,Math.abs(t),t>26,inside?null:{s:s||32.75,guide:s+3.08,guideTime:s/3.6,age:10,pace:t<0?1:0,safe:false,fight:t})
  if(!meshes[0].visible){checkPortrait(true);continue}
  const longest=checkSkin(fullBody)
  console.log('Pose',t,s,Math.sqrt(longest).toFixed(3),'m')
  maxEdge=Math.max(maxEdge,Math.sqrt(longest))
 }
 // Evaluate both sets of skin weights, including the switch from locomotion
 // to planted feet, the threshold and pivot, and the reverse dialogue shot.
 put('prologue.js',src('prologue.js')+'\nexport {root as heroRoot,actor as heroActor,vertices as bodyVertices,feet as boots,bones as heroBones,joints as heroBind,draws as heroDraws,rest as heroRest,bust}')
 const {boardHero,heroRoot,heroActor,bodyVertices,boots,heroBones,heroBind,opening,visitShrine,heroDraws,heroRest,bust}=await load('prologue')
 const heroMeshes=heroRoot.children[0].children.filter(o=>o.vertices)
 assert(heroMeshes.length>=2)
 let boardEdge=0
 for(const escape of [3.8,4.33,4.71,5.18,5.32,5.94,6.19,6.73,6.88,7.17,7.88,8.51,9.42,12,15.6]){
  pose(0,escape,false,{escape,guideTime:escape,age:10,lift:0,fight:-1,fourth:true})
  boardHero(escape,0,0)
  if(!meshes[0].visible)checkPortrait(true)
  const longest=Math.sqrt(Math.max(meshes[0].visible?checkSkin(meshes):0,checkSkin(heroMeshes)))
  boardEdge=Math.max(boardEdge,longest)
  assert(Number.isFinite(hip.position.y+heroRoot.position.y))
 }
 console.log('Boarding',boardEdge.toFixed(3),'m')
 assert(boardEdge<.14)
 // Check actual skinned boots against both treads and the cabin floor,
 // in each passenger's coordinate frame. Include a frame after each landing.
 const seatedTops=[]
 const {boardingPose,boardingBeats,steps,treadDepth,deck,leave,heroMetres}=await load('sequence')
 const point=new Vector3()
 for(const hero of [false,true]){
  const root=hero?heroRoot:hip.parent
  for(const s of [.28,.30,.66,.68,1.17,1.19,1.62,1.64,3.36,4.03,6.48,9.09]){
   const t=boardingBeats[+hero]+s
   if(hero)boardHero(t,0,0)
   else pose(0,t,false,{escape:t,guideTime:t,age:10,lift:0,fight:-1,fourth:true})
   if(!hero&&!meshes[0].visible){checkPortrait(true);continue}
   root.updateMatrixWorld(true)
   let high=0
   const inverse=root.matrixWorld.clone().invert(),low=[Infinity,Infinity]
   for(const o of hero?heroMeshes:fullBody){
    const local=inverse.clone().multiply(o.matrixWorld)
    for(let k=0;k<o.vertices.length;k+=6){
     point.fromArray(o.vertices,k).applyMatrix4(local)
     const side=+(point.x>0)
     high=Math.max(high,point.y*root.scale.y)
     low[side]=Math.min(low[side],point.y*root.scale.y)
    }
   }
   if(s===3.36)seatedTops.push(high)
   const {feet}=boardingPose(t,hero)
   for(let j=0;j<2;j++)assert(Math.abs(low[j]-feet[j].up)<.009,
    'Boot contact drift at '+t+' on foot '+j)
  }
 }
 console.log('Seated crown heights including cap, metres',seatedTops)
 assert(Math.abs(seatedTops[0]-seatedTops[1])<.08)
 // Test the deformed shoe vertices against real tread footprints. Include
 // frames between planted poses and the entire handoff to the walking rig.
 // Include the stair nosings, anti-slip ribs and the outer lip of the sill.
 const platforms=steps.map(([x,y])=>[x-treadDepth/2-.01,x+treadDepth/2,y+.003])
 platforms.push([-1.24,1.21,deck+.001])
 const world=heroRoot.matrix.clone()
 const joint=i=>heroBind[i].clone().applyMatrix4(heroBones[i].deform).multiplyScalar(.01)
 const angleAt=(a,b,c)=>a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI
 for(const scene of ['board','exit','shrine']){
  const board=scene==='board',fps=60
  for(let frame=board?-27:0;frame<=(board?213:186);frame++){
   const t=frame/fps,exit=board?null:leave(t,true,scene==='shrine')
   boardHero(board?boardingBeats[1]+t:t,-8.4,.2,exit)
   heroRoot.updateMatrix();heroActor.updateMatrix()
   world.multiplyMatrices(heroRoot.matrix,heroActor.matrix)
   // A shoe can clear every obstacle and still be visibly floating.
   // Check both transitions on the deforming mesh, not just pose keys.
   let support=Infinity
   for(const id of boots){
    point.fromArray(bodyVertices,id*6).applyMatrix4(world)
    support=Math.min(support,point.y)
    if(Math.abs(point.z)>1)continue
    for(const [x0,x1,height] of platforms){
     if(point.x<x0||point.x>x1)continue
     support=Math.min(support,point.y-height)
     if(point.y<height-.0001)
      assert.fail(scene+' shoe clips at '+t+'s on level '+height)
    }
   }
   assert(support>=-.0001&&support<.01,scene+' missing foot support at '+t+'s: '+support)
   const pose=exit||boardingPose(boardingBeats[1]+t,true)
   if(!pose.blend)continue
   for(const i of [16,20]){
    const [hip,knee,ankle,toe]=[i,i+1,i+2,i+3].map(joint)
    // The exported toe joint sits below the ankle, even in a flat boot.
    // The former rigid, horizontal foot closed this angle to 30 degrees.
    assert(angleAt(knee,ankle,toe)>85,scene+' folded ankle at '+t+'s')
    const bend=angleAt(hip,knee,ankle)
    assert(bend>25&&bend<177,scene+' knee lock at '+t+'s: '+bend)
    const span=heroBind[i+1].distanceTo(heroBind[i+2])
    assert(Math.abs(knee.distanceTo(ankle)-span)<.002,scene+' stretched shin at '+t+'s')
   }
  }
 }
 console.log('Hero boot support, leg lengths, ankle and knee travel passed on all three routes')
 // Measure actual fingertip displacement from the open pose in each wrist's
 // frame. A rigid hand swinging with its arm must not pass this test.
 const tips=[[],[]]
 for(let i=0;i<heroRest.length;i+=4){
  const bind=new Vector3().fromArray(heroRest,i).divideScalar(16000),side=+(bind.x>0)
  const bone=side?11:15
  if(Math.abs(bind.x)-Math.abs(heroBind[bone].x)>.125)tips[side].push({bind,bone,k:i/4*6})
 }
 assert(tips.every(list=>list.length>100))
 const openTip=new Vector3()
 function handMotion(t,walk=false,push=0){
  visitShrine(0,0,Math.PI,t,walk,.03,1,push)
  // Include the clothing batch and all duplicate positions at UV seams.
  assert.deepEqual(heroDraws.map(d=>d.type).sort(),[0,1])
  for(const {o,map} of heroDraws){
   assert(o.visible&&o.vertices.length/6<=65535)
   for(let j=0;j<map.length;j+=3){
    const a=j*2,b=map[j]*6
    for(let k=0;k<3;k++)assert.equal(o.vertices[a+k],bodyVertices[b+k])
   }
  }
  assert(checkSkin(heroMeshes)<.14**2,'stretched sleeve, skin or boot')
  const low=[Infinity,Infinity]
  for(const id of boots){
   const side=+(heroRest[4*id]>0)
   low[side]=Math.min(low[side],bodyVertices[6*id+1]+heroActor.position.y)
  }
  assert(Math.min(...low)>=0&&(walk?Math.min(...low):Math.max(...low))<.011,'boot support '+low)
  return tips.map(list=>{
   let sum=0
   for(const {bind,bone,k} of list){
    openTip.copy(bind).applyMatrix4(heroBones[bone].deform).multiplyScalar(.01)
    sum+=point.fromArray(bodyVertices,k).distanceTo(openTip)
   }
   return sum/list.length
  })
 }
 const idle=handMotion(0),breath=handMotion(1)
 const stride=handMotion(0,{distance:0}),nextStep=handMotion(0,{distance:.8})
 const run=handMotion(0,{distance:0,running:true}),runStep=handMotion(0,{distance:.8,running:true})
 const reach=handMotion(0,false,.5),palm=handMotion(0,false,1)
 for(const i of [0,1]){
  assert(idle[i]>.015&&idle[i]<.05&&Math.abs(idle[i]-breath[i])>.003,'relaxed idle fingers')
  assert(Math.abs(stride[i]-nextStep[i])>.01,'grip follows the stride')
  assert(run[i]>stride[i]+.005&&runStep[i]>nextStep[i]+.005,'running tightens both hands')
  assert(Math.abs(run[i]-runStep[i])>.005,'running fingers keep moving')
 }
 assert(palm[1]<.003&&palm[1]<reach[1]&&reach[1]<idle[1]&&palm[0]>idle[0],'only the bracing palm opens')
 assert.deepEqual(handMotion(0),idle,'finger deformations must not accumulate')
 console.log('Hero idle, stride, run and door gestures passed')
 // Transform the entire hand into the moving door's local space.
 // In sets.js the left leaf hinges at (-1.47, 10.3) and the bar protrudes 87 mm.
 const {doorway}=await import('../docs/hospital/path.js')
 const palmIds=[]
 for(let i=0;i<heroRest.length;i+=4)if(heroRest[i]/16000>.68)palmIds.push(i/4*6)
 for(let frame=-32;frame<=96;frame++){
  const t=frame/30
  const {heroX,heroZ,palm,move}=doorway(t<0?'hPush':'breach',t<0?t+3.35:t)
  visitShrine(heroX,heroZ,Math.PI,t,{doorTravel:11.21-heroZ},.03,heroMetres,palm)
  heroActor.updateWorldMatrix(true,false)
  const c=Math.cos(1.49*move),s=Math.sin(1.49*move)
  let gap=Infinity
  for(const k of palmIds){
   const p=point.fromArray(bodyVertices,k).applyMatrix4(heroActor.matrixWorld)
   const panel=Math.abs(p.y-1.288)<.04?.087:.002
   gap=Math.min(gap,s*(p.x+1.47)+c*(p.z-10.3)-panel)
  }
  assert(gap>=0,'hand crossed door at '+t)
  if(t>=.6&&t<=1)assert(gap<.01,'hand missed door at '+t)
  if(frame%3===0)assert(checkSkin(heroMeshes)<.14**2,'stretched mesh while pushing at '+t)
 }
 console.log('Hospital door, handle and palm contact passed')
 function verifyCut(detail){
  const shown=[]
  // Only count the two base scans here. The moving lip lining is a
  // separate draw beneath each scan, visible only when the lips part.
  heroRoot.traverseVisible(o=>{
   if(heroMeshes.includes(o)||bust.draws.some(d=>d.o===o))shown.push(o)
  })
  assert(shown.length>=2)
  assert(shown.every(o=>heroMeshes.includes(o)!==detail))
  if(detail){
   assert.equal(shown.reduce((n,m)=>n+m.indices.length,0),115078*3)
   assert(shown.every(o=>o.vertices.length/6<=65535))
   assert(Number.isFinite(checkSkin(shown)))
  }
 }
 for(const t of [3.38,3.39,4.1,5.9]){opening(true,t,new Vector3());verifyCut(t>=3.39)}
 visitShrine(0,4.59,Math.PI,2,false,.32,1,0,true);verifyCut(true)
 visitShrine(0,4.59,Math.PI,2,true);verifyCut(false)
 boardHero(12,0,0,null,16.3);verifyCut(true)
 boardHero(8.4,0,0);verifyCut(false)
 const {setCue}=await load('sound')
 for(const detail of [true,false]){
  const points=detail?bust.vertices:bodyVertices
  const show=(key,t)=>{
   setCue(key,t)
   visitShrine(0,4.59,Math.PI,2,false,.32,1,0,detail)
   verifyCut(detail)
   return points
  }
  const rest=show(null).slice()
  for(const [other,t] of [['hShow',.60],['hTruth',0],['radioEcho',0],[null,0]]){
   show('hShow',.11)
   let delta=0
   for(let i=0;i<points.length;i+=6)delta=Math.max(delta,Math.abs(points[i+1]-rest[i+1]))
   assert(delta>.003&&delta<.016,'jaw travel '+delta)
   assert(show(other,t).every((v,i)=>v===rest[i]),'neutral mouth after '+other)
  }
 }
 console.log('Hero speech, silence, speaker changes and skips passed on both scans')
 boardHero(null)
 assert.equal(heroRoot.visible,false)
 // Sample both sides of the swipe and the transition to the bite.
 const {zombie}=await load('infected')
 for(const type of [0,1,2]){
  const {p,pose,mouth}=zombie(type)
  const draws=p.children[0].children.filter(o=>o.vertices)
  assert.equal(draws.length,2)
  const sizes=[[16162,8750],[29026,8726],[17368,6148]]
  assert.deepEqual(draws.map(o=>o.indices.length/3),sizes[type])
  for(let i=0;i<=30;i++){
   const age=i/30
   pose(2.69+age,.92,(1-Math.cos(age*Math.PI*2))/2,0,age,0,i%2)
   const longest=checkSkin(draws)
   maxEdge=Math.max(maxEdge,Math.sqrt(longest))
   pose(3.2+age,.094,1,0,0,age)
   const anchor=mouth()
   assert(Number.isFinite(anchor.x)&&anchor.y>1.17&&anchor.y<2.11&&anchor.z<2)
   maxEdge=Math.max(maxEdge,Math.sqrt(checkSkin(draws)))
  }
  console.log('Infected',type,maxEdge.toFixed(3),'m')
 }
 const {prepareActions,mixer}=await load('infected-motion')
 await prepareActions()
 for(const type of [0,1,2]){
  const sample=mixer(type,type?52:60)
  assert(sample({pace:3,cycle:.52,clock:2,hit:-1},0).used>0)
  const pair=[zombie(type),zombie(type,true)]
  for(const [pace,clock,hit,fall] of [[3,0,-1,0],[1.3,1,-1,0],[0,1.3,-1,0],[0,2,.39,0],[0,3,-1,.55],[0,3,-1,.84]]){
   const jaws=pair.map(m=>{
    m.pose(3,pace>.5?1:.08,hit>0?1:0,fall,Math.max(0,hit),0,0,{pace,cycle:.51,clock,hit})
    const body=m.p.children[0],draws=body.children.filter(o=>o.vertices)
    const edge=Math.sqrt(checkSkin(draws))
    assert(edge<.43,'bad motion skin '+type+' '+edge)
    let low=Infinity
    for(const o of draws)for(let k=1;k<o.vertices.length;k+=6)
     low=Math.min(low,o.vertices[k]*body.scale.y+body.position.y)
    assert(low>=.005&&low<.14,'bad ground contact '+low)
    return m.mouth().clone()
   })
   assert(jaws[0].distanceTo(jaws[1])<.06,'head jump at LOD change')
   if(fall>.8)assert(jaws[0].y<.72,'collapse did not complete')
  }
  console.log('Blender tracks and LOD contact',type)
 }
 const {makeYuta}=await load('yuta')
 const aisle=group(),bench=group(),yuta=makeYuta(aisle,()=>{})
 const body=aisle.children[0],parts=body.children.filter(o=>o.vertices)
 assert.equal(parts.length,4)
 yuta(16,16.4,null)
 const before=parts[1].vertices.slice()
 yuta(16,16.138,null)
 let changed=0
 for(let i=0;i<before.length;i+=6)if(Math.abs(before[i+2]-parts[1].vertices[i+2])>.001)changed++
 assert(changed>5&&changed<before.length/60,'Only the index finger responds')
 // The vinyl is 4 mm below the witness origin. Include the seams,
 // both breathing extrema and the two independently timed taps.
 let lowest=Infinity
 for(let i=0;i<=48;i++){
  const sec=15.73+i/75
  yuta(i*Math.PI/24/2.23,sec,null)
  const reach=[Infinity,Infinity]
  for(const part of parts){
   const v=part.vertices
   for(let k=0;k<v.length;k+=6){
    if(Math.abs(v[k])<.267||v[k+1]>.13)continue
    const j=+(v[k]>0)
    reach[j]=Math.min(reach[j],body.position.y+v[k+2]+.004)
   }
  }
  lowest=Math.min(lowest,...reach)
  assert(reach.every(h=>h>=.002&&h<.026),'Fingers clear the floor without floating '+reach)
 }
 console.log('Yuta minimum hand clearance',lowest.toFixed(4),'m')
 for(const second of [0,13.45,15.88,16.14,28,0]){
  yuta(second,second,second>26?bench:null)
  assert.equal(body.parent,second>26?bench:aisle)
  maxEdge=Math.max(maxEdge,Math.sqrt(checkSkin(parts)))
 }
 console.log('Yuta',changed,'finger vertices')
 const {witness}=await load('witness')
 const {encounter}=await load('encounter')
 let sat
 main.traverse(o=>{if(o.tex===3)sat=o.parent})
 const origin={x:0,s:25.56}
 const ride={aisle:{opened:2}}
 const samples=[0,.72,1.2,1.55,1.73,2.13,2.71,3.93,4.26,5.51]
 assert(sat)
 const surfaces=sat.children.filter(g=>g.vertices)
 assert.equal(surfaces.length,4)
 for(const [state,t] of [...samples.map(t=>['ambush',t]),...([.12,1,5.5,13.4,28.2].map(t=>['relief',t]))]){
  const pose=encounter(state,t,t,0,state==='relief'?10:0,origin)
  witness({...ride,seated:pose.seated},pose,pose.actorTime)
  const longest=checkSkin(surfaces)
  console.log('Satsuki',state,t,Math.sqrt(longest).toFixed(3),'m')
  maxEdge=Math.max(maxEdge,Math.sqrt(longest))
 }
 const lot=group()
 for(let i=0;i<4;i++)patrol(lot,i*6,0,.3)(10,0)
 const car=lot.children[0]
 const parking=group(),changeDistance=patrol(parking,0,0,0)
 const sedan=parking.children[0],near=sedan.children[0],far=near.reflectionMesh
 for(const s of [3,21,4]){
  changeDistance(s,1)
  assert.equal(near.visible,s<16)
  assert.equal(far.visible,!near.visible)
  assert(far.indices.length<near.indices.length/4)
  assert.equal(far.tex,near.tex)
 }
 for(const copy of lot.children){
  assert.equal(copy.children[0].vertices,car.children[0].vertices)
  assert.equal(copy.children[0].indices,car.children[0].indices)
 }
 assert.notEqual(lot.children[1].children[1].gain,car.children[1].gain)
 assert(maxEdge<.14,'stretched skin bridge')
}finally{
 globalThis.fetch=oldFetch
 rmSync(tmp,{force:true,recursive:true})
}
