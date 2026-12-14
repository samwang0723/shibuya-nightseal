// Hand-traced native 4096 × 2732 faces. Source drawings in production/concepts/oda-v12.
// Run from repo root with inkscape, Noto Sans CJK JP and Liberation Sans installed.
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
const frames={},white='#f4faff',ink='#091019',violet='#a07add',yellow='#ffcf38'
const q=[],put=x=>q.push(x)
put('<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="2732">')
for(const [name,start,middle,end] of [['black','#101922','#0a1016','#060e14'],['green','#01362e','#006044','#00322c'],['steel','#4c6166','#1a2f35','#34474c'],['red','#510b15','#a40e19','#620e17']])
 put('<linearGradient id="'+name+'" x2="0%" y2="100%"><stop stop-color="'+start+'"/><stop offset=".49" stop-color="'+middle+'"/><stop offset="1" stop-color="'+end+'"/></linearGradient>')
function rect(x,y,w,h,c,r=0){put('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>')}
function dot(x,y,r,c){put('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>')}
function path(d,c=white,w=0){put('<path d="'+d+'" '+(w?'fill="none" stroke-linejoin="round" stroke-width="'+w+'" stroke="'+c+'"':'fill="'+c+'"')+'/>')}
function text(x,y,size,msg,c=white,weight=700,space=0){
 const font=/[^\x00-\x7F]/.test(msg)?'Noto Sans CJK '+(/[难铁锁]/.test(msg)?'SC':/鐵/.test(msg)?'TC':'JP'):'Liberation Sans'
 put('<text x="'+x+'" y="'+y+'" style="font-family:'+font+';font-weight:'+weight+';font-size:'+size+'px;letter-spacing:'+space+'px" fill="'+c+'" text-anchor="middle">'+msg.replaceAll('&','&amp;')+'</text>')
}
function sign(key,x,y,w,h,paint='url(#black)'){
 if(x+w>4096||y+h>2732||frames[key])throw Error(key)
 frames[key]=[x+5,y+5,x+w-5,y+h-5]
 put('<g transform="translate('+x+' '+y+')">')
 rect(0,0,w,h,'url(#steel)');rect(9,9,w-18,h-18,paint)
 for(const x of [14,w-14])for(const y of [14,h-14]){dot(x,y,5,'#607074');rect(x-3,y-1,6,2,ink)}
}
const end=()=>put('</g>')
function number(x,y,r,s='Z',c=violet,code='01'){
 dot(x,y,r,c);dot(x,y,r*.826,white)
 if(!code)text(x,y+r*.41,r*1.2,s,ink)
 else{text(x,y-r*.04,r*.69,s,ink);text(x,y+.56*r,r*.69,code,ink)}
}
function stair(x,y,s){
 put('<g transform="translate('+x+' '+y+') scale('+s+')">')
 rect(-80,-64,160,128,white,16);rect(-73,-57,146,114,ink,10)
 path('M-64 -17h29v19h26v19h26v19h36 M12 -40l36 37 M48 -31v28H20',white,10);end()
}
sign('みどり商店',0,0,2540,480,'url(#green)')
for(const y of [42,430])rect(66,y,2408,6,'#eaffed',3)
path('M352 364 Q360 284 379 264 Q220 281 182 141 Q348 117 365 251 Q383 110 562 111 Q544 296 397 275 Q381 306 376 364Z')
path('M367 287 Q320 205 233 171 Q302 213 352 291Z M373 292 Q409 196 510 149 Q420 210 393 292Z','#00553d')
rect(636,102,5,274,white)
text(1560,350,314,'みどり商店',white,700,14)
let seed=17
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
for(let i=0;i<760;i++){
 const x=28+rnd()*2480,y=18+rnd()*432,r=.6+rnd()*2.5
 put('<g opacity=".32">');dot(x,y,r,'#073936');dot(x+r*.24,y+r*.27,.56*r,'#b8ffff')
 if(i%14===0)rect(x,y-13,1,12,'#9be9cb')
 end()
}
end()
sign('地下鉄  渋谷駅',2540,0,1556,204)
stair(181,102,1.02);number(1370,102,81)
for(const x of [337,1204])rect(x,30,4,144,white)
text(771,103,92,'地下鉄 渋谷駅',white,700,8);text(771,173,62,'Shibuya Station');end()
sign('渋谷駅    B1',2540,204,1556,276)
path('M115 208V65M55 129L115 65L175 129',white,23);number(301,138,91,'Z',violet,'')
text(585,135,82,'半蔵門線');text(585,207,49,'Hanzomon Line')
rect(804,48,4,177,white)
text(1160,135,73,'表参道・押上方面');text(1160,207,42,'for Omote-sando & Oshiage');end()
for(const [i,t] of ['避難所','避难所','Shelter'].entries()){
 sign(t+'  B1  ↓',0,480+i*350,2048,350)
 rect(35,28,1978,294,'#d6e7ed',5);rect(42,35,1964,280,ink)
 text(628,251,i===2?208:216,t);text(1319,250,221,'B1')
 path('M1745 71V266 M1650 177L1745 269L1840 177',yellow,34);end()
}
for(const [i,t] of ['地下鐵避難所','地铁避难所','地下鉄避難所','Subway Shelter'].entries()){
 sign(t,2048,480+i*350,2048,350)
 rect(28,28,294,294,'#138252',6);path('M175 65V267 M88 176L175 265L262 176',white,36)
 text(1172,240,i===3?189:191,t);end()
}
sign('渋谷    SHIBUYA',0,1530,2048,350)
number(408,162,110);number(1640,162,110,'DT','#15975e')
text(1024,65,56,'しぶや',white,700,9);text(1024,214,151,'渋谷',white,700,21);text(1024,291,73,'Shibuya')
rect(46,308,978,14,violet);rect(1024,308,978,14,'#14bb86');end()
sign('立喰そば',0,1880,1740,319,'#f0ce8b');text(865,236,224,'立喰そば','#321a12',700,46);end()
sign('さくら花店',1740,1880,2356,319,'url(#green)');text(1178,236,214,'さくら花店','#fff4df',700,39);end()
for(const [i,k] of ['封 鎖 中','已 封 锁','SEALED'].entries()){
 sign(k,i*1000,2199,1000,346,'url(#red)');text(500,240,i===2?190:213,k,'#fff0c4');end()
}
for(const [i,k] of ['きっぷ','定期券','チャージ'].entries()){
 sign(k,i*1000,2545,1000,187,['#164880','#0f553d','#863963'][i]);text(500,140,126,k);end()
}
for(const [i,k] of ['飲み物','お弁当'].entries()){
 sign(k,3000,i?2466:2199,1096,i?266:267,'url(#green)')
 if(!i)path('M163 48h54v34l20 23v113h-94V105l20-23Z M143 128h94M143 182h94',white,10)
 else{rect(93,68,175,129,white,19);rect(104,79,153,107,'#004939',12);path('M187 78v110 M190 130h72',white,10);dot(145,130,21,white)}
 text(656,193,170,k,white,700,10);end()
}
endSvg()
function endSvg(){
 put('</svg>')
 const tmp=mkdtempSync(tmpdir()+'/midori-')
 try{
  writeFileSync(tmp+'/plate.svg',q.join('\n'))
  execFileSync('inkscape',[tmp+'/plate.svg','--export-filename='+tmp+'/plate.png'])
  execFileSync('magick',[tmp+'/plate.png','-define','webp:lossless=true','docs/art/chapter01/wayfinding.webp'])
  execFileSync('magick',['docs/art/chapter01/wayfinding.webp','-resize','1536x1024!','-quality','96','docs/art/wayfinding.webp'])
  writeFileSync('docs/lettering.js','// Generated by tools/wayfinding.mjs. Insets prevent bleed between signs.\nexport const frames='+JSON.stringify(frames,null,1)+'\n')
 }finally{rmSync(tmp,{recursive:true})}
}
