// Rainbound's reduced rig has one bone per hand. Restore the three flexion
// pivots of each digit in wrist space. Coordinates are in millimetres from
// the scan, with depth measured from the bracelet towards the fingertips.
const joints=[
 [15,90,15,126,16,146],
 [14,96,8,137,1,161],
 [7,100,1,141,-10,169],
 [-4,98,-13,136,-28,160],
 [-30,63,-46,96,-54,120]
]
const spread=[5,2,0,.5,0],flex=[.44,.92,1.18]
// Separating planes fitted between each pair of neighbouring digits.
const webs=[[-.201,.111,-34.82],[-.359,.183,-11.43],[-.273,-.065,13.35],[-.35,.12,45]]
const rest=[.885,.54,.37,.254,0],lap=[1.10,.79,.64,.51,-.018]
function ease(x){
 x=Math.max(0,Math.min(1,x))
 return x*x*(3-2*x)
}
// Match the two transients of the train knock (game.js and sound.js).
// The index lands on the cue, with a brief rest before the second lift.
export const lastKnock=16.254
export function indexTap(sec){
 const until=(sec<=15.99?15.99:lastKnock)-sec
 return until>0&&until<.231?Math.sin(Math.PI*ease(1-until/.231)):0
}
function prepare({rest,skin,bind,count},id,side){
 const points=joints.map(()=>[])
 const m=id*16
 for(let i=0;i<count;i++){
  if(skin[i*8]!==id)continue
  const k=i*7
  const axis=row=>(rest[k]*bind[m+row]+rest[k+1]*bind[m+4+row]+rest[k+2]*bind[m+8+row])/30+1000*bind[m+12+row]
  const x=side*axis(0),depth=-axis(1),z=axis(2)
  if(depth<52)continue
  // Separate the digits along the knuckle line. Blend across webbing,
  // tapering that blend to zero before the separate phalanges.
  const width=.8+12*(1-ease((depth-96)/30))
  let remaining=1
  for(let f=0;f<5&&remaining;f++){
   const plane=webs[f]
   const u=plane?z+plane[0]*x+plane[1]*(depth-130)-plane[2]:-width
   const beyond=Math.min(remaining,ease((u+width)/(2*width)))
   const weight=(remaining-beyond)/1000
   remaining=beyond
   if(!weight)continue
   const row=points[f],hinge=joints[f]
   row.push(i*6,spread[f]*ease((depth-108)/83)*weight)
   for(let j=0;j<6;j+=2){
    const t=weight*ease((depth-hinge[j+1]+11)/22)
    row.push((x-hinge[j])*t,(depth-hinge[j+1])*t)
   }
  }
 }
 return {id,side,fingers:points.map(p=>new Float32Array(p))}
}

export function passengerHands(data){
 const hands=[prepare(data,5,-1),prepare(data,11,1)]
 const turns=new Float64Array(6)
 return {
  bench:false,time:0,tap:0,awake:0,
  apply(vertices,transforms){
   for(const {id,side,fingers} of hands){
    const m=transforms[id].world.elements
    for(let f=0;f<5;f++){
     // The two knocks come from the index knuckle alone. The other
     // fingers ease open only after the passenger starts to wake up.
     const pulse=Math.sin(this.time*2.23+.58*f+side)
     const release=.5+.5*Math.sin(this.time*1.48-.57*f+side)
     const knock=side>0&&f===3?this.tap:0
     const amount=this.bench
      ?lap[f]-(f===3?.26:f===4?.105:.12)*release
      :rest[f]-.533*knock-this.awake*(.09+.055*pulse)
     // Differences of successive joint rotations keep each segment rigid
     // outside the soft hinge. No trigonometry in the vertex loop.
     let c=1,s=0,j=0
     for(const part of flex){
      const theta=part*amount
      turns[j++]=Math.cos(theta)-c;turns[j++]=Math.sin(theta)-s
      c+=turns[j-2];s+=turns[j-1]
     }
     const p=fingers[f]
     for(let i=0;i<p.length;i+=8){
      let x=0,y=0
      for(let h=0;h<6;h+=2){
       x+=turns[h]*p[i+2+h]-turns[h+1]*p[i+3+h]
       y-=turns[h]*p[i+3+h]+turns[h+1]*p[i+2+h]
      }
      x*=side
      const k=p[i],z=p[i+1]
      vertices[k]+=m[0]*x+m[4]*y+m[8]*z
      vertices[k+1]+=m[1]*x+m[5]*y+m[9]*z
      vertices[k+2]+=m[2]*x+m[6]*y+m[10]*z
     }
    }
   }
  }
 }
}
