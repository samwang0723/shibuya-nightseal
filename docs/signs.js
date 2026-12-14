import {view,mesh,tex,art,dims,Vector3} from './engine.js?v=25'
import {readThunder,thunderPose} from './thunder.js?v=25'
import {tigerPair} from './tiger.js?v=25'

// The fire seal keeps its original cuffs and first-chapter atlas.
// The last three values are uv centre, radius and row in the right cuff.
const fabric=[
 [0,0,112,480,130,1018],[-15,73,127,509,140,1085],
 [-32,117,129,528,143,1137],[-44,135,128,541,147,1154],
 [-51,153,128,547,145,1175],[-56,175,129,556,149,1202],
 [-69,227,133,562,145,1252],[-72,242,137,566,150,1274],
 [-79,266,136,580,153,1301],[-86,280,133,587,155,1316],
 [-95,311,192,595,179,1345],[-108,365,205,616,207,1399],
 [-120,415,202,612,214,1460],[-125,437,193,617,213,1481],
 [-128,470,182,612,208,1512],[-137,529,184,612,216,1575],
 [-158,618,175,610,222,1670],[-198,720,163,610,231,1755],
 [-235,820,161,612,209,1648],[-283,910,165,615,206,1562],
 [-370,1110,159,621,206,1757],[-462,1380,148,621,206,1543]
]

const response=await fetch('./thunder.bin?v=25')
if(!response.ok)throw Error('Missing thunder hands')
const texture=tex(art.thunder)
function makeHand({vertices,indices,tip},i){
 const hand=mesh(view,vertices,indices,texture)
 hand.resident=true
 const nail=new Vector3().fromArray(vertices,tip*6),point=new Vector3()
 return (spell,t,target)=>{
  const pose=spell===1&&thunderPose(t,i)
  hand.visible=!!pose
  if(!pose)return
  const {x,y,z,pitch,yaw,roll,size}=pose
  hand.position.set(x,y,z)
  hand.rotation.set(pitch,yaw,roll,'ZXY')
  hand.scale.setScalar(size)
  hand.updateMatrix()
  point.copy(nail).applyMatrix4(hand.matrix)
  target.x=dims.w*.5-dims.h*point.x/point.z
  target.y=dims.h*(.5+point.y/point.z)
 }
}
const pair=readThunder(await response.arrayBuffer()).map(makeHand)
const fire=tigerPair(fabric)
export function paired(spell,t,tips){
 pair[0](spell,t,tips[0]);pair[1](spell,t,tips[1])
 fire[0](spell,t,tips[0]);fire[1](spell,t,tips[1])
}
