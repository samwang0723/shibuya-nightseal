import {localize} from './locale.js?v=17'
const chapter=new URLSearchParams(location.search).get('chapter')
if(chapter==='2'||chapter==='3'){
 const intro=document.getElementById('loading')
 intro.querySelector('div').dataset.msg=chapter==='3'?'third':'blackout'
 intro.querySelector('p').hidden=true
 intro.querySelector('span').dataset.msg='prepare'
 intro.querySelector('progress').dataset.label='prepare'
}
localize()
// Load both subsets before the first scene's signs and spell textures are rasterized.
await Promise.allSettled(['Iansui','"WenKai Extra"'].map(f=>document.fonts.load('16px '+f)))
try{await import('./game.js?v=17')}
catch(error){
 console.error(error)
 const retry=document.getElementById('retry')
 retry.hidden=false;retry.onclick=()=>location.reload()
}
