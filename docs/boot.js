import {localize,language} from './locale.js?v=32'
const chapter=new URLSearchParams(location.search).get('chapter')
if(['2','3','4','5','6'].includes(chapter)){
 const intro=document.getElementById('loading')
 intro.querySelector('div').dataset.msg=chapter==='5'?'fifth':chapter==='4'?'fourth':chapter==='3'?'third':'blackout'
 if(chapter==='6'){
  const font=new FontFace('Hospital','url(./fonts/Iansui-hospital.woff2?v=33)')
  document.fonts.add(font)
  intro.style.fontFamily='Hospital, Iansui, serif'
  font.load().catch(()=>{})
  const title=intro.querySelector('div')
  delete title.dataset.msg
  title.textContent=['第六章・東京綜合病院','第六章・东京综合医院','第六章・東京総合病院','Chapter 6 · Tokyo General Hospital'][['zh-Hant','zh-Hans','ja','en'].indexOf(language)]||'第六章・東京綜合病院'
 }
 intro.querySelector('p').hidden=true
 intro.querySelector('span').dataset.msg='prepare'
 intro.querySelector('progress').dataset.label='prepare'
}
localize()
// Load both subsets before the first scene's signs and spell textures are rasterized.
await Promise.allSettled(['Iansui','"WenKai Extra"'].map(f=>document.fonts.load('16px '+f)))
document.documentElement.removeAttribute("data-fonts-pending")
try{
 if(chapter==='6')await import('./hospital/app.js?v=50')
 else if(chapter==='5')await import('./ueno/app.js?v=50')
 else await import('./game.js?v=50')
}
catch(error){
 console.error(error)
 const retry=document.getElementById('retry')
 retry.hidden=false;retry.onclick=()=>location.reload()
}
