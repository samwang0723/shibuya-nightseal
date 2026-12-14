import {album,loopSeconds,musicURL} from '../score.js?v=33'
import {waves} from './wave.js?v=33'
import {languages,language,t} from '../locale.js?v=31'
const $=id=>document.getElementById(id)
const lang=languages.indexOf(language)
const ids=Object.keys(album)
const copy=[
 ['遊戲原聲帶','澀谷','停電車廂','表參道','六本木','上野東照宮','播放','暫停','上一首','下一首','單曲循環','進入這一章','播放進度','無法載入這首曲子，請點播放重試。'],
 ['游戏原声带','涩谷','停电车厢','表参道','六本木','上野东照宫','播放','暂停','上一首','下一首','单曲循环','进入这一章','播放进度','无法载入这首曲子，请点播放重试。'],
 ['サウンドトラック','渋谷','停電車両','表参道','六本木','上野東照宮','再生','一時停止','前の曲','次の曲','一曲リピート','この章へ','再生位置','読み込めませんでした。もう一度再生してください。'],
 ['Soundtrack','Shibuya','Blackout','Omotesando','Roppongi','Ueno Tōshō-gū','Play','Pause','Previous','Next','Repeat one','Play chapter','Playback position','Tap play to retry.']
][lang]
const chapterName=n=>n===6?['東京綜合病院','东京综合医院','東京総合病院','Tokyo General Hospital'][lang]:copy[n]
const titles=[
 ids.map(id=>album[id][1]),
 '雨幕中的十字路口|符火|熄灯以后|红衣|听得到，就敲两下|地面出口|逆着人潮|塔下|十二年前的来电|七号机|唐门夜雨|掌中一字|红灯下的脉搏|黑印之王|黎明以前'.split('|'),
 '雨の交差点|符の炎|灯りが消えて|赤い服|聞こえたら二回叩いて|地上への出口|人波に逆らって|塔の下|十二年前の電話|七号機|唐門の夜雨|掌の一文字|赤い灯の下で|黒い痣の王|夜明け前'.split('|'),
 'Crossing in the Rain|Paper Flames|Lights Out|Crimson|Knock Twice|To the Surface|Against the Tide|Beneath the Tower|A Call from Twelve Years Ago|Flight Seven|Rain at the Golden Gate|A Word in the Palm|Pulse in the Dark|The Onyx King|Before Dawn'.split('|')
][lang]
const audio=$('music'),seek=$('seek')
const time=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
const pad=n=>String(n).padStart(2,'0')
const label=(id,index)=>{ $(id).title=copy[index];$(id).setAttribute('aria-label',copy[index]) }
document.documentElement.lang=language
document.title=t('brand')+' ｜ '+copy[0]
$('brand').textContent=t('brand')
$('album').textContent=copy[0]
$('error').textContent=copy[13]
$('tracks').setAttribute('aria-label',copy[0])
$('runtime').textContent=ids.length+' / '+time(Math.round(ids.reduce((sum,id)=>sum+loopSeconds(id),0)))
;['prev','next','repeat','game','seek'].forEach((id,i)=>label(id,i+8))
let index=-1,previous=0,dots=[]
const rows=ids.map((id,i)=>{
 const [chapter]=album[id]
 if(previous!==chapter){
  const h=document.createElement('h3')
  h.innerHTML='<span>'+pad(chapter)+'</span>'+chapterName(chapter)
  $('tracks').append(h)
  previous=chapter
 }
 const row=document.createElement('button')
 row.className='row'
 row.innerHTML='<span class="num" aria-hidden="true">'+pad(i+1)+'</span><span>'+titles[i]+'</span><time>'+time(Math.round(loopSeconds(id)))+'</time>'
 row.onclick=()=>index===i?toggle():choose(i,true)
 $('tracks').append(row)
 return row
})
function progress(){
 const length=loopSeconds(ids[index])
 const now=Math.max(0,Math.min(length,audio.currentTime-.2))
 seek.value=Math.round(1000*now/length)
 seek.setAttribute('aria-valuetext',time(now))
 $('elapsed').textContent=time(now)
 dots.forEach((dot,i)=>dot.classList.toggle('lit',i<dots.length*now/length))
}
function sync(){
 document.body.classList.toggle('playing',!audio.paused)
 label('toggle',audio.paused?6:7)
}
function play(){
 $('error').hidden=true
 if(audio.error)audio.load()
 audio.play().catch(e=>{if(e.name!=='AbortError')$('error').hidden=false})
}
function toggle(){audio.paused?play():audio.pause()}
function choose(i,start){
 index=(i+ids.length)%ids.length
 const id=ids[index],[chapter]=album[id]
 audio.pause()
 audio.src=musicURL(id)
 $('art').src=id+'.webp'
 $('chapter').textContent=pad(chapter)+'　／　'+chapterName(chapter)
 $('title').textContent=titles[index]
 $('duration').textContent=time(Math.round(loopSeconds(id)))
 $('game').href='../?chapter='+chapter+'&v=33'
 $('game').title=copy[11]+' · '+chapterName(chapter)
 rows.forEach((row,j)=>{
  row.setAttribute('aria-current',j===index?'true':'false')
  row.firstElementChild.innerHTML=j===index?'<i></i><i></i><i></i>':pad(j+1)
 })
 dots=waves[id].map(h=>{const el=document.createElement('i');el.style.height=h+'%';return el})
 $('wave').replaceChildren(...dots)
 history.replaceState(null,'','#'+id)
 progress();sync()
 if(start)play()
}
function initial(){
 const id=location.hash.slice(1)
 return Math.max(0,ids.indexOf(id))
}
$('prev').onclick=()=>choose(index-1,true)
$('next').onclick=()=>choose(index+1,true)
$('toggle').onclick=toggle
$('repeat').onclick=()=>{
 audio.loop=!audio.loop
 $('repeat').setAttribute('aria-pressed',String(audio.loop))
}
audio.onended=()=>{if(index<ids.length-1)choose(index+1,true);else sync()}
audio.onplay=audio.onpause=sync
audio.ontimeupdate=progress
audio.onerror=()=>{$('error').hidden=false;sync()}
seek.oninput=()=>{
 audio.currentTime=.2+loopSeconds(ids[index])*seek.value/1000
 progress()
}
window.onhashchange=()=>choose(initial(),false)
choose(initial(),false)
