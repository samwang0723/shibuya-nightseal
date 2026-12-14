import {spells} from './combat.js?v=22'
export function challenge(){
 return {hp:100,streak:0,next:'illusion',counter:false,automatic:false,attack:null,impact:false,time:0}
}
export function hitMaster(boss,spell){
 boss.hp=Math.max(0,boss.hp-spells[spell].damage)
}
export function hitHero(boss,run){
 const before=run.hp
 run.hp=Math.max(0,before-10)
 if(!boss.counter&&before>30&&run.hp===30){
  boss.counter=true
  return true
 }
 return false
}
export function startAttack(boss){
 boss.streak=0
 boss.attack=boss.next
 boss.next=boss.next==='illusion'?'burning':'illusion'
 boss.impact=false
}
