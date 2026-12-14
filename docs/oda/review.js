// Small read-only inspector for our baked, non-interleaved, untextured GLB.
const el=id=>document.getElementById(id)
const canvas=el('stage'),gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
let photos=location.hash==='#photos',fallback=false
function showStill(){
 const shot=el('edge').getAttribute('aria-pressed')==='true'?'Edges':['Full','Uniform','Portrait','Hand'][+document.querySelector('[data-mode][aria-pressed=true]').dataset.mode]
 el('still').hidden=!photos
 canvas.hidden=photos
 el('photo').setAttribute('aria-pressed',String(photos))
 el('photo').textContent=photos&&!fallback?'立體':'實拍'
 if(photos)el('still').src='./stills/'+shot+'.jpg?v=13'
 el('status').hidden=photos||fallback||el('count').textContent.includes('三角面')
}
el('photo').onclick=()=>{photos=!photos;showStill()}
for(const btn of document.querySelectorAll('nav button:not(#photo)')){
 btn.addEventListener('click',()=>{
  if(fallback){
   if(btn===el('edge'))btn.setAttribute('aria-pressed',String(btn.getAttribute('aria-pressed')!=='true'))
   else for(const x of document.querySelectorAll('[data-mode]'))x.setAttribute('aria-pressed',String(x===btn))
  }
  queueMicrotask(()=>requestAnimationFrame(showStill))
 })
}
showStill()
async function boot(){
 if(!gl)throw Error('WebGL 2')
 const response=await fetch('./oda-clay.glb?v=13')
 if(!response.ok)throw Error('GLB')
 const data=await response.arrayBuffer(),view=new DataView(data)
 if(view.getUint32(0,true)!==0x46546c67)throw Error('bad magic')
 const size=view.getUint32(12,true),base=28+size
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)))
 const program=gl.createProgram()
 function source(type,code){
  const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\n'+code);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 source(gl.VERTEX_SHADER,`
 layout(location=0)in vec3 pos; layout(location=1)in vec3 normal;
 uniform vec4 scene; uniform vec2 orbit,pivot;
 out vec3 n;
 vec3 rot(vec3 v){
  vec2 a=vec2(cos(orbit.x),sin(orbit.x)), b=vec2(cos(orbit.y),sin(orbit.y));
  v.xz=mat2(a.x,-a.y,a.y,a.x)*v.xz;
  v.yz=mat2(b.x,b.y,-b.y,b.x)*v.yz;
  return v;
 }
 void main(){
  vec3 p=rot(pos-vec3(pivot.x,scene.z,pivot.y));
  gl_Position=vec4(p.xy*scene.xy+vec2(0.,scene.w),-p.z*.56,1.);
  n=rot(normal);
 }`)
 source(gl.FRAGMENT_SHADER,`
 precision highp float;
 in vec3 n;out vec4 rgba;uniform float wire;
 void main(){
  vec3 N=normalize(n);if(N.z<0.)N=-N;
  vec3 L=normalize(vec3(-.59,.79,.56));
  float d=max(0.,dot(N,L));
  vec3 c=vec3(.18,.211,.257)+d*vec3(.73,.702,.66);
  c+=.13*max(0.,N.x)+.15*pow(max(.0,dot(N,normalize(L+vec3(0.,0.,1.)))),24.);
  c+=vec3(.43,.56,.69)*pow(1.-clamp(N.z,0.,1.),3.);
  rgba=vec4(mix(c,vec3(.034,.091,.12),wire),1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 const loc=name=>gl.getUniformLocation(program,name)
 const scene=loc('scene'),wire=loc('wire'),orbit=loc('orbit'),pivot=loc('pivot')
 function attrib(id){
  const a=doc.accessors[id],b=doc.bufferViews[a.bufferView]
  const T=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
  return new T(data,base+(b.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
 }
 function buffer(values,type=gl.ELEMENT_ARRAY_BUFFER){
  const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,values,gl.STATIC_DRAW);return b
 }
 const parts=[]
 for(const mesh of doc.meshes)for(const part of mesh.primitives){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  for(const [i,name] of ['POSITION','NORMAL'].entries()){
   buffer(attrib(part.attributes[name]),gl.ARRAY_BUFFER)
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0)
  }
  const ix=attrib(part.indices),lines=new ix.constructor(ix.length*2)
  for(let i=0;i<ix.length;i+=3){
   const a=ix[i],b=ix[i+1],c=ix[i+2]
   lines.set([a,b,b,c,c,a],i*2)
  }
  parts.push({name:mesh.name,vao,tri:buffer(ix),lines:buffer(lines),count:ix.length,type:doc.accessors[part.indices].componentType})
 }
 let angle=-.23,pitch=.012,mode=0,scale=1,edges=false
 const count=parts.reduce((n,a)=>n+a.count/3,0)
 el('count').textContent=count.toLocaleString('en-US')+' 個三角面 · 無貼圖'
 el('status').textContent=''
 function draw(){
  const ratio=Math.min(devicePixelRatio,2.5)
  const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
  if(!h||!w)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  const [height,minWidth,at]=[[2.08,.93,.906],[1.02,.821,1.402],[.436,.368,1.614],[.302,.193,.717]][mode]
  const a=2*scale/Math.max(height,minWidth*h/w)
  gl.uniform4f(scene,a*h/w,a,at,w/h>1.6?0:.087)
  gl.uniform2f(orbit,angle,pitch)
  gl.uniform2f(pivot,mode===3?.278:0,mode===3?.142:0)
  if(edges){gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1)}
  for(let k=0;k<=(edges?1:0);k++){
   gl.uniform1f(wire,k)
   for(const p of parts){
    if(mode===3&&p.name!=='Hand 1'&&p.name!=='Sleeve 1')continue
    gl.bindVertexArray(p.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,k?p.lines:p.tri)
    gl.drawElements(k?gl.LINES:gl.TRIANGLES,p.count*(k+1),p.type,0)
   }
  }
  gl.disable(gl.POLYGON_OFFSET_FILL)
 }
 const points=new Map(),clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
 const dist=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>points.delete(e.pointerId)
 canvas.onpointermove=e=>{
  const last=points.get(e.pointerId);if(!last)return
  const len=points.size===2?dist():0;points.set(e.pointerId,e)
  if(len)scale=clamp(scale*dist()/len,.66,3.1)
  else{angle+=(e.x-last.x)*.012;pitch=clamp(pitch-(e.y-last.y)*.006,-.8,.8)}
  draw()
 }
 canvas.onwheel=e=>{e.preventDefault();scale=clamp(scale*Math.exp(-e.deltaY*.001),.66,3.1);draw()}
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
  for(const x of document.querySelectorAll('[data-mode]'))x.setAttribute('aria-pressed',x===b)
  mode=+b.dataset.mode;angle=0;pitch=0;scale=1;draw()
 }
 el('edge').onclick=()=>{edges=!edges;el('edge').setAttribute('aria-pressed',String(edges));draw()}
 new ResizeObserver(draw).observe(canvas);draw()
}
boot().catch(()=>{
 fallback=photos=true
 el('photo').hidden=true
 el('count').textContent='4K 實拍'
 showStill()
})
