export function mobileDevice({userAgent='',platform='',maxTouchPoints=0}){
 return /iPhone|iPad|iPod|Android/i.test(userAgent)||(platform==='MacIntel'&&maxTouchPoints>1)
}

export const profiles=['auto','1080p','1440p','4k']
export function dimensions(width,height,dpr,profile='auto',gpu=false){
 const a=width/height
 const side={ '1080p':1920, '1440p':2560, '4k':3840 }[profile]
 // Preserve the viewport aspect and the same field of view on ultrawide phones.
 // The rasterizer and bloom downsample use 8px tiles.
 const limit=side?side*side*9/16:gpu?3800000:2100000
 const bound=side|| (gpu?2880:2304)
 const h=Math.min(bound,bound/a,Math.sqrt(limit/a),side?Infinity:height*Math.min(3,dpr))
 const align=value=>Math.max(8,Math.floor((value+.00001)/8)*8)
 const w=align(h*a),r=align(h)
 // At the long-edge cap, round the other axis to its closest tile if
 // enough pixels remain. Avoid distorting the FOV on 19.5:9 phones.
 if(w===bound&&w*(r+8)<=limit)return {width:w,height:align(h+4)}
 if(r===bound&&r*(w+8)<=limit)return {width:align(h*a+4),height:r}
 return {width:w,height:r}
}

// Adaptive updates only resize the staging canvas. A completed frame is
// copied to the visible surface in the same task as any display-mode change.
export function makeSurface(front,back){
 const screen=front.getContext('2d',{alpha:false})
 const ctx=back.getContext('2d',{alpha:false})
 let width=0,height=0
 function resize(viewWidth,viewHeight,dpr,scale,gpu=false,profile='auto'){
  const a=viewWidth/viewHeight
  ;({width,height}=dimensions(viewWidth,viewHeight,dpr,profile,gpu))
  if(profile!=='auto')scale=1
  const align=n=>Math.max(8,Math.floor(n/8)*8)
  const w=align(width*scale),r=align(height*scale)
  if(back.width!==w)back.width=w
  if(back.height!==r)back.height=r
  return {w,h:r,f:r*Math.min(.98,.58+a*.27),aspect:w/r,scale}
 }
 function present(){
  if(front.width!==width)front.width=width
  if(front.height!==height)front.height=height
  screen.drawImage(back,0,0,width,height)
 }
 return {ctx,resize,present}
}
