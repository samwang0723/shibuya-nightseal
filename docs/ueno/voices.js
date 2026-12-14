// Audition another dub without changing the player's saved language.
import {language,languages,strings,voiceFile} from '../locale.js?v=32'
import {lines} from './lines.js?v=31'
import {summons,flight} from '../sequence.js?v=31'
const menu=document.getElementById('voiceLanguage')
menu.value=language
const sections=[
 ['train',[
  ['protect','sisterWarn','紗月'],['reply','sonReply','優太'],['sister','bigSis','優太'],
  ['brother','saveHim','紗月'],['me','myFault','紗月'],['departed','threeYears','紗月'],['knuckles','tapTwice','男主']
 ]],
 ['street',[['breather','breather','小田'],['surrounded','surrounded','小田'],['overrun','overrun','小田'],['keepup','carryOn','小田']]],
 ['tower',summons.map(([,id])=>[id])],
 ['cabin',flight.slice(1).map(([,id])=>[id])],
 ['gate',[['uPilot',null,'小田'],['uKnock',null,'住持'],['uWhich',null,'男主'],['uMine',null,'男主'],['uPalm',null,'住持'],['uReply',null,'男主']]]
]
let playing
function populate(){
 playing?.pause()
 const lang=menu.value,i=languages.indexOf(lang)
 for(const [section,rows] of sections){
  document.getElementById(section).replaceChildren(...rows.map(([id,key,speaker])=>{
   const text=(lines[id]?.text??strings[key??id])[i]
   const row=document.createElement('div')
   const label=document.createElement('span')
   label.lang=lang
   label.textContent=text
   const player=document.createElement('audio')
   player.src=voiceFile(id,lang)
   player.preload='none'
   player.controls=true
   player.setAttribute('aria-label',(speaker||'')+' '+text)
   player.onplay=()=>{if(playing!==player)playing?.pause();playing=player}
   row.append(speaker?speaker+'　':'',label,player)
   return row
  }))
 }
}
menu.onchange=populate
populate()
