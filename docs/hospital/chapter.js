import {flightSeconds,leadTime} from './path.js?v=36'
import {groupSize,arrivalSeconds} from './ward.js?v=36'
import {deck} from '../rules.js?v=27'
import {lessons} from '../ueno/lesson.js?v=27'
import {lines} from './lines.js?v=33'
export const spells=['seal','thunder','fire','word','diamond']
export const isBattle=key=>['stairs','lab','king'].includes(key)
export const interventions=[1,3,5]
export const kingHP=6
export const targetCount={stairs:7,lab:2*groupSize,king:kingHP}
export function wave(key){
 return {key,done:0,life:4,math:deck(24),lessons:lessons(),assists:0}
}
export function needs(w){
 if(w.key!=='king')return -1
 return w.done%2?4:3
}
export function valid(w,spell){
 return Number.isInteger(spell)&&spell>=0&&spell<5&&(w.key!=='king'||spell===needs(w))
}
export function puzzle(w,spell){
 const q=w.math[w.done]
 if(spell<3)return {line:q.a+' × '+q.b+' = ?',choices:q.choices,answer:q.product}
 return w.lessons[3*(spell-3)+(w.key==='king'?Math.floor(w.done/2):w.done%3)]
}
export function confirm(w,spell,answer,assist=false){
 if(w.life===0||w.done>=targetCount[w.key])return 'stop'
 if(w.key==='stairs'&&interventions.includes(w.done)){
  if(!assist)return 'partner'
  w.assists++
 }else{
  if(assist||!valid(w,spell))return 'resist'
  if(puzzle(w,spell).answer!==answer)return --w.life?'hurt':'lost'
 }
 w.done++
 if(w.key!=='king'&&w.done%3===0)w.lessons=lessons()
 return w.done===targetCount[w.key]?'win':'next'
}
// Flight, four switchbacks, ordinary ward, the three seals, and a return to street level.
export const route=[
 ['title',Infinity],['ring',1.47],['hPick'],['hCall'],['hRoute'],['mark',4.07],['hAsk'],['hHide'],
 ['approach',4.98],['landing',5.75],['exit',4.95],['sprint',4.58],
 ['hDown'],['torch',2.43],['lead',leadTime],
 ...Array.from({length:8},(_,i)=>[
  ...(i<7?[[interventions.includes(i)?'cover':'stairs',interventions.includes(i)?2.09:Infinity,i]]:[]),
  ['descend',flightSeconds(i),i]
 ]).flat(),
 ['hKnock'],['hPush'],['breach',3.57],['hSee'],['hLock'],['lab',Infinity],['rush',arrivalSeconds],['lab',Infinity,1],['rise',3.85],['hKing'],['king',Infinity],['fall',3.38],['collect',5.74],['hGrab'],
 ['return',4.6],['board',8.33],['hShow'],['hTruth'],['hFirst'],['cure',5.74],['hClear'],['hRain'],['lift',4.75],['mist',8.47],['heal',6.2],['hHome'],['hSaved'],['hTogether'],['end',Infinity]
].map(([key,seconds,i=0])=>({key,seconds:seconds??lines[key].duration,i}))
export function zone(key){
 if(['title','approach','landing','exit','sprint','return','board','lift'].includes(key))return 'roof'
 if(['hDown','torch','lead','stairs','descend','cover'].includes(key))return 'stair'
 if(['hKnock','hPush','breach','hSee','hLock','lab','rush','rise','hKing','king','fall','collect','hGrab'].includes(key))return 'lab'
 if(['heal','hHome','hSaved','hTogether','end'].includes(key))return 'dawn'
 return 'air'
}

// The strike lands exactly once, even if a slow frame crosses contact.
// The third swing is the timeout itself, never a second penalty.
export const swings=[7,14,20]
export function attackPose(t,done){
 const n=swings.findIndex(at=>t>=at-1.8&&t<at+.71)
 if(n<0)return {raise:0,dt:0,weight:0,frame:0,side:0,warning:false}
 const dt=t-swings[n]
 const ease=v=>Math.max(0,Math.min(1,v))**2*(3-2*Math.max(0,Math.min(1,v)))
 // Native 30 fps clips. Frame 32 is maximal reach, frame 55 is ground contact.
 const side=(n+done)%2,impact=side?55:32,end=side?90:84
 const frame=dt<=0?impact*(1+dt/1.8):impact+(end-impact)*dt/.71
 const weight=ease((dt+1.8)/.27)*ease((.71-dt)/.33)
 return {raise:ease((dt+1.8)/1.12)*(1-ease((dt-.14)/.57)),
  dt,frame,weight,side,warning:dt<0}
}
export function strike(w,previous,now){
 if(w.key!=='king'||w.done>=kingHP||!w.life||!swings.some(t=>previous<t&&now>=t))return
 return --w.life?'hurt':'lost'
}
