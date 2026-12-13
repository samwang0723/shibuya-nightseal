import {localize} from './locale.js?v=7'
localize()
// Load both subsets before the first scene's signs and spell textures are rasterized.
await Promise.allSettled(['Iansui','"WenKai Extra"'].map(f=>document.fonts.load('16px '+f)))
try{await import('./game.js?v=7')}
catch(error){
 console.error(error)
 const retry=document.getElementById('retry')
 retry.hidden=false;retry.onclick=()=>location.reload()
}
