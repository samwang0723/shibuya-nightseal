// Decode on one worker, never sharing the renderer's WASM heap. Only a
// packed level is transferred back, with no RGBA copy on the main thread.
export function packPixels(src,out,start,mask){
 for(let i=0;i<src.length;i+=4){
  const r=src[i],b=src[i+2]
  let g=src[i+1]
  if(mask===2){
   if(src[i+3]<126){out[start++]=0;continue}
  }else if(mask){
   const m=Math.max(r,b)
   if(g>m+46){out[start++]=0;continue}
   g=Math.min(g,m+1)
  }
  out[start++]=((r&248)<<8)|((g&248)<<3)|((b&248)>>2)|1
 }
}
// Transparent pixels must replace the contents of the reusable decode canvas.
export function readStrip(ctx,bitmap,y,w,rows,mask){
 if(mask===2)ctx.clearRect(0,0,w,rows)
 ctx.drawImage(bitmap,0,y,w,rows,0,0,w,rows)
 return ctx.getImageData(0,0,w,rows).data
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=async({data:{blob,mask,maxHeight,width}})=>{
  let bitmap
  try{
   bitmap=await createImageBitmap(blob)
   const {width:w,height:h}=bitmap
   if(w!==width||h>maxHeight)throw Error('Unexpected atlas size')
   const ctx=new OffscreenCanvas(w,128).getContext('2d',{willReadFrequently:true})
   const pixels=new Uint16Array(w*h)
   for(let y=0;y<h;y+=128){
    const rows=Math.min(128,h-y)
    packPixels(readStrip(ctx,bitmap,y,w,rows,mask),pixels,w*y,mask)
   }
   self.postMessage({w,h,pixels},[pixels.buffer])
  }catch(e){self.postMessage({error:e.message})}
  finally{bitmap?.close()}
 }
}
