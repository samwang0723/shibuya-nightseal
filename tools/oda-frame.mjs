// Headless capture of the very same group transforms and dynamic vertices used
// in-game. Skip the renderer and its texture downloads, without substituting
// any character or primitive. Store positions in metres, Y up and +Z forward.
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
const tmp=mkdtempSync(join(tmpdir(),'oda-capture-'))
const src=f=>readFileSync('docs/'+f,'utf8')
const put=(f,s)=>writeFileSync(tmp+'/'+f,s.replaceAll(/\?v=\d+/g,''))
const engine=src('engine.js')
const slice=(a,b)=>engine.slice(engine.indexOf(a),engine.indexOf(b,engine.indexOf(a)+1))
try{
 mkdirSync(tmp+'/lib')
 copyFileSync('docs/lib/three.core.min.js',tmp+'/lib/three.core.min.js')
 put('package.json','{"type":"module"}')
 put('engine.js',slice('import {Matrix4','import {makeSurface')+
 'export const art={},tex=()=>1,glow=0;\n'+slice('export function group','// Immutable')+
 'export function mesh(root,va,ia,tex=0,color=0xffffff,flags=0){return Object.assign(group(root),{vertices:new Float32Array(va),indices:ia,color,flags,tex})}\n'+
 slice('export function xy','const mat=new Matrix4'))
 put('oda.js',readFileSync('tools/oda-classic.js','utf8'))
 for(const f of ['garment','grasp','finish','avenue-path'])put(f+'.js',src(f+'.js'))
 globalThis.fetch=async path=>new Response(readFileSync('docs/'+path))
 const {group,Vector3}=await import(pathToFileURL(tmp+'/engine.js'))
 const {officer}=await import(pathToFileURL(tmp+'/oda.js'))
 const mount=group(),pose=officer(mount,2)
 pose(25.75,0,false)
 const body=mount.children[0]
 body.rotation.set(0,0,0);body.position.set(0,0,0)
 body.updateMatrixWorld(true)
 const batches={},v=new Vector3()
 function collect(o,name='Uniform'){
  if(!o.visible||o.flags&12)return
  if(o.name)name=o.name
  if(o.vertices&&o.indices&&o.indices.length>6){
   const {p,q,flat}=batches[name]??={p:[],q:[],flat:[]}
   const first=p.length/3,d=o.vertices
   for(let i=0;i<d.length;i+=6){
    v.set(d[i],d[i+1],d[i+2]).applyMatrix4(o.matrixWorld)
    p.push(v.x,v.y,v.z)
   }
   const reverse=o.matrixWorld.determinant()<0
   for(let i=0;i<o.indices.length;i+=3){
    const [a,b,c]=[o.indices[i],o.indices[i+1],o.indices[i+2]]
    q.push(first+a,first+(reverse?c:b),first+(reverse?b:c));flat.push(d.length===144&&o.indices.length===36)
   }
  }
  for(const child of o.children)collect(child,name)
 }
 collect(body)
 const totals=Object.values(batches).reduce(([nv,nt],{p,q})=>[nv+p.length/3,nt+q.length/3],[0,0])
 console.log(totals,'vertices, triangles')
 writeFileSync(process.argv[2],JSON.stringify(batches))
}finally{rmSync(tmp,{recursive:true,force:true})}
