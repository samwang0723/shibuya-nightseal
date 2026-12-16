// Audition another dub without changing the player's saved language.
import {language,languages,strings,voiceFile} from '../locale.js?v=48'
import {lines} from './lines.js?v=31'
import {lines as ward} from '../hospital/lines.js?v=33'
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
 ['gate',[['uPilot',null,'小田'],['uKnock',null,'住持'],['uWhich',null,'男主'],['uMine',null,'男主'],['uPalm',null,'住持'],['uReply',null,'男主']]],
 ['hospital',[['hAsk',null,'男主'],['hHide',null,'小田'],['hPush',null,'小田'],['hShow',null,'男主'],['hTruth',null,'小田'],['hFirst',null,'男主'],['hSaved',null,'市民']]]
]
let playing
const samples=[]
for(const [section,rows] of sections){
 const parent=document.getElementById(section)
 for(const [id,key,speaker] of rows){
  const row=document.createElement('div')
  const label=document.createElement('span')
  const player=document.createElement('audio')
  player.preload='none'
  player.controls=true
  player.onplay=()=>{if(playing!==player)playing?.pause();playing=player}
  row.append(speaker?speaker+'　':'',label,player)
  parent.append(row)
  samples.push({id,speaker,label,player,captions:lines[id]?.text??ward[id]?.text??strings[key??id]})
 }
}
function populate(){
 const lang=menu.value,i=languages.indexOf(lang)
 for(const {id,speaker,label,player,captions} of samples){
  label.lang=lang
  label.textContent=captions[i]
  player.setAttribute('aria-label',(speaker||'')+' '+captions[i])
  const src=voiceFile(id,lang)
  if(player.src!==src){
   if(player===playing)player.pause()
   player.src=src
  }
 }
}
menu.onchange=populate
populate()
