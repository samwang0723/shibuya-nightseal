// The two subdivided hands share indices. Follow each fingertip along
// connected faces up to the web, never across the gap to its neighbour.
export const tips=[862,29,221,416,605]
export function digitWeights({nv,palette,topology}){
 const next=Array.from({length:nv},()=>[])
 for(let k=0;k<topology.length;k++){
  const i=topology[k],j=topology[k%3===2?k-2:k+1]
  next[i].push(j);next[j].push(i)
 }
 const digit=new Uint8Array(nv),weight=new Float32Array(nv)
 const start=[.042,.107,.107,.106,.096],ramp=[.017,.032,.034,.033,.021]
 for(const [d,tip] of tips.entries()){
  const stack=[tip]
  while(stack.length){
   const i=stack.pop()
   if(weight[i])continue
   const distance=-palette[i*14+(d===0?2:3)]
   if(distance<=start[d])continue
   const u=Math.min(1,(distance-start[d])/ramp[d])
   digit[i]=d
   weight[i]=u*u*(3-2*u)
   for(const j of next[i])if(!weight[j])stack.push(j)
  }
 }
 return {digit,weight}
}

// At rest the little and ring fingers close more than the index. The
// thumb settles across the palm on a slower beat. Contacts pass zero.
export function fingerFlex(out,time,side,officer,freedom){
 const t=time*(officer?2.46:2.62)+side*.88
 const pulse=Math.sin(.63*t+.52*side)
 out[0]=freedom*(.107+.046*pulse)
 for(let d=1;d<=4;d++){
  const curl=Math.sin(t-.38*d)+.52*Math.sin(t*.71-.82*d)
  out[d]=freedom*(-.137+.059*d+curl*(officer?.035:.046))
 }
}
