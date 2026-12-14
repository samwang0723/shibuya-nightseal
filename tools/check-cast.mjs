// Exercise actual animation matrices and skinning without a WebGL context.
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const tmp=mkdtempSync(join(tmpdir(),'nightseal-rig-'))
const src=f=>readFileSync('docs/'+f,'utf8')
const put=(f,s)=>writeFileSync(tmp+'/'+f,s.replaceAll(/\?v=\d+/g,''))
const engine=src('engine.js')
const slice=(a,b)=>engine.slice(engine.indexOf(a),engine.indexOf(b,engine.indexOf(a)+1))
const oldFetch=globalThis.fetch
try{
 mkdirSync(tmp+'/lib')
 copyFileSync('docs/lib/three.core.min.js',tmp+'/lib/three.core.min.js')
 put('package.json','{"type":"module"}')
 put('engine.js',slice('import {Matrix4','import {makeSurface')+
 'export const art={},tex=()=>1,glow=0;\n'+slice('export function group','// Immutable')+
 'export function mesh(root,va,ia,tex=0,color=0xffffff,flags=0){return Object.assign(group(root),{vertices:new Float32Array(va),indices:ia,color,flags,tex})}\n'+
 slice('export function xy','const mat=new Matrix4'))
 for(const f of ['oda','patrol','finish','surface-mesh','avenue-path'])put(f+'.js',src(f+'.js'))
 globalThis.fetch=async path=>new Response(readFileSync('docs/'+path))
 const load=name=>import(pathToFileURL(tmp+'/'+name+'.js'))
 const {group}=await load('engine')
 const {officer}=await load('oda'),{patrol}=await load('patrol')
 const mount=group(),pose=officer(mount)
 const hip=mount.children[0].children[0]
 const meshes=hip.children.filter(o=>o.vertices)
 assert.equal(meshes.length,4)
 let maxEdge=0
 for(const [t,inside,s=0] of [[22.74,true],[25,true],[28.23,true],[33.5,true],[34.2,true],[-1,false,6],[-1,false,21],[-1,false,30],[1.41,false],[5.35,false],[7.88,false],[11.8,false]]){
  pose(t,Math.abs(t),t>26,inside?null:{s:s||32.75,age:10,pace:t<0?1:0,safe:false,fight:t})
  let longest=0
  for(const o of meshes){
   assert(o.vertices.every(Number.isFinite)&&o.normals.every(Number.isFinite))
   const p=o.vertices,q=o.indices
   for(let j=0;j<q.length;j++){
    const a=q[j]*6,b=q[j%3===2?j-2:j+1]*6
    const d=(p[a]-p[b])**2+(p[a+1]-p[b+1])**2+(p[a+2]-p[b+2])**2
    if(d>longest)longest=d
   }
  }
  console.log('Pose',t,s,Math.sqrt(longest).toFixed(3),'m')
  maxEdge=Math.max(maxEdge,Math.sqrt(longest))
 }
 const lot=group()
 for(let i=0;i<4;i++)patrol(lot,i*6,0,.3)(10,0)
 const car=lot.children[0]
 for(const copy of lot.children){
  assert.equal(copy.children[0].vertices,car.children[0].vertices)
  assert.equal(copy.children[0].indices,car.children[0].indices)
 }
 assert.notEqual(lot.children[1].children[1].gain,car.children[1].gain)
 assert(maxEdge<.14,'stretched skin bridge')
}finally{
 globalThis.fetch=oldFetch
 rmSync(tmp,{force:true,recursive:true})
}
