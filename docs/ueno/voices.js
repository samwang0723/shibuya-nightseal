// Audition another dub without changing the player's saved language.
import {language,languages,strings,voiceFile} from '../locale.js?v=51'
import {lines} from './lines.js?v=31'
import {lines as ward} from '../hospital/lines.js?v=33'
import {summons,flight} from '../sequence.js?v=31'
const menu=document.getElementById('voiceLanguage')
const requested=new URLSearchParams(location.search).get('lang')
menu.value=languages.includes(requested)?requested:language
const scene=document.getElementById('voiceScene')
scene.onchange=()=>{
 if(!scene.value)return
 const title=document.getElementById(scene.value).previousElementSibling
 title.tabIndex=-1
 title.focus({preventScroll:true})
 title.scrollIntoView()
 scene.value=''
}
const speakers={oda:'小田',hero:'男主',abbot:'住持覺光'}
const sections=[
 ['shibuya',[
  ['bell','story-1'],['run','story0','市民'],['shop','story1','避難所廣播'],['master','story2'],
  ['close','breath','男主'],['last','departed','廣播'],['strange',null,'男主'],['ghost','seven','童聲']
 ]],
 ['train',[
  ['stop','stopping','廣播'],['light','ahead','男主'],['son','motherCall','母親的聲音'],
  ['protect','sisterWarn','紗月'],['reply','sonReply','優太'],['sister','bigSis','優太'],
  ['brother','saveHim','紗月'],['me','myFault','紗月'],['departed','threeYears','紗月'],['knuckles','tapTwice','男主'],
  ['arrive','nextStation','廣播'],['rescue','saveBoth','小田'],['rest','sitHere','小田'],['check','yourTurn','小田']
 ]],
 ['street',[
  ['follow','entrust','小田'],['hide','standBack','小田'],
  ['breather','breather','小田'],['surrounded','surrounded','小田'],['overrun','overrun','小田'],['keepup','carryOn','小田']
 ]],
 ['tower',summons.map(([,id])=>[id])],
 ['cabin',flight.map(([,id])=>[id])],
 ['gate',Object.entries(lines).map(([id,line])=>[id,null,speakers[line.actor]])],
 ['hospital',Object.entries(ward).map(([id,line])=>[id,null,speakers[line.actor]??(['hCall','hRoute'].includes(id)?'院方':'市民')])]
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
  // The four prologue cards also contain unspoken narration.
  const caption=captions[i]
  label.textContent=['bell','run','shop','master'].includes(id)
   ?caption.match(/[「“][^」”]+[」”]/u)?.[0]??caption
   :caption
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
