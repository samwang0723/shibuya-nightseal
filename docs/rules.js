export function clampTotal(v){return Math.min(81,Math.max(1,Math.round(Number(v)||1)))}
function shuffle(a){
 for(let i=a.length-1;i>0;i--){let k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}
 return a
}
export function deck(n,typed=false){
 const table=Array.from({length:81},(_,i)=>[2+Math.floor(i/9),2+i%9])
 const pool=[...new Set(table.map(([a,b])=>a*b))]
 return shuffle(table).slice(0,clampTotal(n)).map(([a,b])=>{
   const product=a*b
   if(typed)return {a,b,product}
   let choices=[product]
   for(let v of [...shuffle([product+a,product-b,product+b,product-a,product+1,product-1]),...shuffle([...pool])]){
    if(pool.includes(v)&&!choices.includes(v))choices.push(v)
    if(choices.length===4)break
   }
   return {a,b,product,choices:shuffle(choices),wrong:new Set()}
 })
}
export class Run{
 constructor(n,typed=false){this.typed=typed;this.problems=deck(n,typed);this.hp=100;this.done=0;this.errors=0;this.timeouts=0}
 get active(){return this.problems[this.done]}
 get unlocked(){return this.hp>0&&this.done===this.problems.length}
 timeout(){
  if(!this.hp||!this.active)return
  this.timeouts++;this.hp-=25
  return false
 }
 submit(v){
  const q=this.active
  if(!this.hp||!q)return
  if(this.typed){
    if(!Number.isInteger(v)||v<0||v>999)return
  }else if(q.wrong.has(v)||!q.choices.includes(v))return
  if(v===q.product){this.done++;return true}
  this.errors++;this.hp-=25;q.wrong?.add(v);return false
 }
}

export const secondsPerTry=10
export class QuestionTimer{
 constructor(seconds=secondsPerTry){this.duration=this.remaining=seconds}
 advance(dt){
  if(this.remaining<=0)return false
  this.remaining=Math.max(0,this.remaining-Math.max(0,dt))
  return this.remaining===0
 }
}

export const sealCount=10,sealSeconds=20
export const redTrial=()=>new Run(sealCount,true)
export function editAnswer(digits,key){
 if(key==='backspace')return digits.slice(0,-1)
 if(key==='delete')return ''
 if(!/^[0-9]$/.test(key)||digits.length>=3)return digits
 return digits==='0'?key:digits+key
}
