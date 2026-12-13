// The visible canvas never changes size as the 3D quality adapts.
// Only complete frames, including particles and rain, are presented.
export function makeSurface(front,back){
 const screen=front.getContext('2d',{alpha:false})
 const ctx=back.getContext('2d',{alpha:false})
 let width=0,height=0
 function resize(viewWidth,viewHeight,dpr,scale,compact){
  const a=viewWidth/viewHeight
  const h=Math.min(1192,2016/a,viewHeight*Math.min(dpr,2),Math.sqrt((compact?820000:1470000)/a))
  // Round down to stay within the static cache. Bloom works on 8px tiles.
  const align=n=>Math.max(8,Math.floor(n/8)*8)
  width=align(h*a);height=align(h)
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
