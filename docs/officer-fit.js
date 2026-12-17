// Both source meshes use metres relative to the hip. Keep the original
// moving uniform, folding its collar under the new neck on both rigs.
const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
export function fitCollar(rest,stride,scale,origin={x:0,y:0,z:0}){
 for(let i=0;i<rest.length;i+=stride){
  const y=rest[i+1]/scale-origin.y
  if(y<=.593||y>.646)continue
  const x=rest[i]/scale-origin.x,z=rest[i+2]/scale-origin.z
  const tuck=.82*ease((y-.593)/.034)*ease((.15-Math.abs(x))/.037)
  rest[i]=Math.round(scale*(origin.x+x*(1-tuck)))
  rest[i+2]=Math.round(scale*(origin.z+z-(z+.012)*tuck))
 }
}
export function uniformBody(data){
 // Remove the portrait UV island and the entire old cranium, including its cap.
 const parts=data.parts.filter(p=>p.type!==1).map(part=>{
  if(part.type!==2)return part
  const {faces,map}=part,keep=[]
  const y=i=>data.rest[map[3*faces[i]]*7+1]/30000
  for(let i=0;i<faces.length;i+=3){
   if(Math.max(y(i),y(i+1),y(i+2))<=.631)keep.push(faces[i],faces[i+1],faces[i+2])
  }
  return {...part,faces:new Uint16Array(keep)}
 })
 fitCollar(data.rest,7,30000)
 return {...data,parts}
}

// Reuse Rainbound's welded points across UV islands. Cut below the jaw,
// inside the shirt, without transferring shoulder equipment or the torso.
export function officerHead(scan){
 const vertices=[],source=[],ids=new Map(),parts=[]
 for(const {faces,map} of scan.parts){
  const uv=[],indices=[],seams=new Map()
  const keep=i=>{
   const j=map[3*i]*3,y=scan.rest[j+1]
   return y>=.556&&(y>=.611||Math.abs(scan.rest[j])<.112)
  }
  for(let i=0;i<faces.length;i+=3){
   if(!keep(faces[i])||!keep(faces[i+1])||!keep(faces[i+2]))continue
   for(let k=i;k<i+3;k++){
    const u=faces[k],m=3*u,id=map[m]
    if(!ids.has(id)){
     const x=scan.rest[3*id],y=scan.rest[3*id+1],z=scan.rest[3*id+2]
     const taper=.48+.52*ease((y-.555)/.052)
     ids.set(id,source.length)
     source.push(id)
     vertices.push(x*taper,y,(z+.012)*taper-.012)
    }
    if(!seams.has(u)){
     seams.set(u,uv.length/3)
     uv.push(ids.get(id),map[m+1],map[m+2])
    }
    indices.push(seams.get(u))
   }
  }
  if(indices.length)parts.push({type:0,n:uv.length/3,map:new Uint16Array(uv),faces:new Uint16Array(indices)})
 }
 return {count:source.length,source:new Uint16Array(source),rest:new Float32Array(vertices),parts}
}

// Blend the two sleeve regions along the welded jacket surface. A spatial
// blur alone would couple the inside of a sleeve to the adjacent vest.
function shoulderWeights({count,rest,parts,skin}){
 const w=new Float32Array(count),linked=new Uint8Array(count)
 for(let i=0;i<count;i++){
  const k=7*i,x=Math.abs(rest[k])/30000,y=rest[k+1]/30000,z=rest[k+2]/30000
  if(y<-.36||y>.59)continue
  let sleeve=0
  for(let j=i*8;j<i*8+4;j++){
   const joint=skin[j]
   if(joint>=3&&joint<=5||joint>=9&&joint<=11)sleeve+=skin[j+4]/255
  }
  linked[i]=+(sleeve>0)
  if(y<-.02)continue
  const split=ease((.338-y)/.154)
  const side=ease((x-.163-.025*ease((z-.018)/.072))/.119)
  w[i]=(side+(ease((sleeve-.441)/.29)-side)*split)*ease((.577-y)/.161)
 }
 const {map,faces}=parts.find(p=>p.type===0)
 // Each interior triangle edge also occurs in the opposite direction.
 // The 4 mm floor keeps short UV seams from dominating the average.
 const edges=[],total=new Float32Array(count),acc=new Float32Array(count)
 for(let j=0;j<faces.length;j++){
  const a=map[faces[j]*3],b=map[faces[j%3===2?j-2:j+1]*3]
  const k=7*a,l=7*b
  const y=rest[k+1]/30000
  if(y<.126||y>.558||Math.abs(rest[k])<.117*30000)continue
  const r=1/(120**2+(rest[k]-rest[l])**2+(rest[k+1]-rest[l+1])**2+(rest[k+2]-rest[l+2])**2)
  edges.push(a,b,r)
  total[a]+=r
 }
 const pairs=new Float32Array(edges)
 for(let pass=0;pass<48;pass++){
  acc.fill(0)
  for(let j=0;j<pairs.length;j+=3)acc[pairs[j]]+=w[pairs[j+1]]*pairs[j+2]
  for(let i=0;i<count;i++)if(total[i])w[i]+=.68*(acc[i]/total[i]-w[i])
 }
 return {w,linked}
}

// Only the raised pose needs a second set of coat weights. In the scan
// the waist pouches, jacket and even the trouser pockets follow the cuffs.
export function fitJacket(data){
 const {count,rest}=data
 const {w:sleeves,linked}=shoulderWeights(data)
 const list=[]
 for(let i=0;i<count;i++){
  const k=7*i,x=rest[k]/30000,y=rest[k+1]/30000,z=rest[k+2]/30000
  const side=x<0?3:9
  const w=sleeves[i]*ease((Math.abs(x)-.135)/.055)
  if(!linked[i]&&!w)continue
  const blend=ease((.584-y)/.049)*ease((y+.357)/.052)*(1-ease((.119-y)/.093)*w)
  if(blend<=0)continue
  const lower=y<0
  const torso=lower?ease(-y/.16):ease((y-.032)/.184)
  const limb=lower?(x<0?6:12):1
  const forearm=ease((.311-y)/.146)
  list.push(6*i,x,y,z,blend,limb,(1-w)*torso,side,w*(1-forearm),w*forearm)
 }
 const points=new Float32Array(list)
 return (v,transforms,amount)=>{
  for(let i=0;i<points.length;i+=10){
   const k=points[i],x=points[i+1],y=points[i+2],z=points[i+3]
   const weight=points[i+4]*amount
   const torso=transforms[points[i+5]].pose.elements,u=points[i+6]
   const joint=points[i+7],a=transforms[joint].pose.elements,b=transforms[joint+1].pose.elements
   const s=points[i+8],t=points[i+9]
   for(let d=0;d<3;d++){
    const p=points[i+1+d]
    const pose=p+u*(torso[d]*x+torso[d+4]*y+torso[d+8]*z+torso[d+12]-p)
      +s*(a[d]*x+a[d+4]*y+a[d+8]*z+a[d+12]-p)
      +t*(b[d]*x+b[d+4]*y+b[d+8]*z+b[d+12]-p)
    v[k+d]+=weight*(pose-v[k+d])
   }
  }
 }
}
