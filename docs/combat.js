// IDs belong to gameplay. The gesture, effect and audio slots refer to
// independent art banks and need not match the position on the toolbar.
const standard={speed:.85,release:.91,impact:1.31,end:2.36}
export const spells=[
 {id:'seal',label:'spell0',bossLabel:'sealMaster',damage:10,gesture:0,effect:0,audio:0,icon:'0%'},
 {id:'lightning',label:'spell1',damage:30,gesture:1,effect:1,audio:1,icon:'50%'},
 {id:'fire',label:'spell2',damage:20,gesture:2,effect:2,audio:2,icon:'100%'}
].map(s=>Object.freeze({...standard,...s}))
const ids=new Map(spells.map((s,i)=>[s.id,i]))
export const lightning=ids.get('lightning')
const base=['seal','lightning','fire']
const loadouts={1:base,2:base,3:base,4:base}
export function loadoutFor(chapter,typed=false,names=loadouts[chapter]??base){
 const keys=typed?'qwertyuiop':'1234567890'
 if(!names.length||names.length>keys.length||new Set(names).size!==names.length)throw Error('Invalid spell slots')
 return names.map((id,i)=>{
  const index=ids.get(id)
  if(index===undefined)throw Error('Unknown spell '+id)
  return {index,key:keys[i]}
 })
}
export function spellName(index,boss=false,automatic=false){
 const s=spells[index]
 return automatic?'counter':boss&&s.bossLabel||s.label
}
// Time is measured from entry into the cast state. A long frame may cross
// multiple markers. Emit each exactly once, in order, before recovery.
export class Attack{
 constructor(cue,hit){
  this.cue=cue
  this.hit=hit
  this.clock=0
 }
 start(index){
  this.index=index
  this.clock=.001
  this.cue('seal',spells[index].audio)
 }
 advance(age){
  if(!this.clock)return false
  const {audio,speed,release,impact,end}=spells[this.index]
  const previous=this.clock
  this.clock=Math.max(previous,age*speed)
  if(previous<release&&this.clock>=release)this.cue('launch',audio)
  if(previous<impact&&this.clock>=impact){
   this.hit(this.index)
   this.cue('hit',audio)
  }
  if(this.clock<end)return false
  this.clock=0
  return true
 }
}
export function recoil(clock,index){
 const since=clock-spells[index].impact
 return since>0?.013*Math.max(0,1-since*2.83):0
}
