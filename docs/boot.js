import {localize} from './locale.js?v=3'
localize()
// Load both subsets before the first scene's signs and spell textures are rasterized.
await Promise.allSettled(['Iansui','"WenKai Extra"'].map(f=>document.fonts.load('16px '+f)))
await import('./game.js?v=3')
