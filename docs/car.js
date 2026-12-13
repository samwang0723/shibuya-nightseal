import {group,PI,art,tex,xy,box,rod,light,train} from './engine.js?v=4'
import {gate,span,boarding} from './path.js'
const S=PI/2,brass=0xc89f6c,chrome=0x94918a
const u=(a,b,x,y)=>[a/768,b/512,x/768,y/512]
export function lastTrain(station,surfaces){
 const p=group(station,0,0,-gate-span),cab=tex(art.car),doors=[]
 // Split the centre bay at the jambs. Leaves slide in pockets behind
 // the opaque outside wall, exposing a continuous walkable threshold.
 xy(p,0,3.117,0,5.94,1.524,train,0xffffff,0,u(0,0,768,198))
 for(const d of [-1,1]){
  xy(p,d*1.824,1.127,0,2.305,2.46,train,0xffffff,0,d===1?u(471,197,768,512):u(0,197,297,512))
  const leaf=group(p,d*.336,0,-.047)
  doors.push([leaf,d])
  xy(leaf,0,1.22,0,.676,2.293,train,0xffffff,0,d===1?u(384,199,470,482):u(298,199,384,482))
  box(leaf,-d*.329,1.218,0,.019,2.23,.061,0x262525)
  rod(p,[.682*d,.043,.023],[.682*d,2.362,.023],.016,brass,8)
  light(p,d*.75,2.234,.026,.34,.34,0xff6c1a,.39)
  xy(p,d*3.591,1.276,-.104,5.778,2.39,cab,0xf2ccaa,0,u(1,2,767,255))
 }
 box(p,0,.052,-.048,1.41,.091,.344,chrome)
 for(let z of [.092,.033,-.032,-.1])box(p,0,.101,z,1.37,.008,.024,0x453f38)
 const floor=xy(p,0,.093,-1.563,13,3.029,surfaces,0xab9077,0,[.508,.514,.713,.997])
 floor.rotation.x=-S
 const roof=xy(p,0,2.463,-1.55,13,3.03,surfaces,0xffcc90,0,[.504,.004,.998,.496])
 roof.rotation.x=-S
 // Seating and the far set of doors. The bench bases and cushions extend
 // into the carriage. Separate grab rails and straps give moving parallax.
 xy(p,0,1.274,-3.03,4.27,2.376,cab,0xffeedb,0,u(0,257,768,511))
 for(const d of [-1,1]){
  xy(p,d*6.36,1.273,-1.548,3.11,2.39,cab,0xc0aa8f,-d*S,u(126,257,644,511))
  for(let k of [0,1]){
   const seat=group(p,d*(k?4.25:3.55),0,k?-3.014:-.116)
   seat.rotation.y=k?0:PI
   const width=k?4.25:5.68
   xy(seat,0,1.277,0,width,2.4,cab,0xffeadd,0,u(1,2,766,255))
   box(seat,0,.303,.248,width,.42,.51,0x433826)
   const cushion=xy(seat,0,.522,.304,width,.56,cab,0xd9ddc4,0,u(29,205,740,226))
   cushion.rotation.x=-S
   xy(seat,0,.458,.587,width,.138,cab,0xffffff,0,u(33,211,736,229))
   for(let j of [-1,0,1]){
    const x=j*(width*.5-.09)
    rod(seat,[x,.46,.65],[x,1.98,.65],.021,chrome,10)
    rod(seat,[x,.66,.125],[x,.8,.648],.022,chrome,10)
   }
  }
  const z=d===1?-2.21:-.84
  rod(p,[-6.36,2.162,z],[6.36,2.162,z],.021,chrome,8)
  for(let i=-9;i<=9;i++){
   const x=i*.668
   if(i===0)continue
   box(p,x,2.052,z,.036,.226,.019,0xbd9c78)
   const a=[x,1.952,z],b=[x-.076,1.811,z],c=[x+.076,1.811,z]
   for(const [h,l] of [[a,b],[a,c],[c,b]])rod(p,h,l,.012,0xf4d7a4,7)
   if(i%3===0)light(p,x,2.383,z,2.42,1.08,0xff9b4f,.21)
  }
 }
 return t=>{
  const {open}=boarding(t)
  for(const [leaf,d] of doors)leaf.position.x=d*(.336+.712*open)
 }
}
