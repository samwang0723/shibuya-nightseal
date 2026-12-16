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
