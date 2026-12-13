import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Run,clampTotal} from './docs/rules.js'
test('the configured length is an integer in 1..81',()=>{
 assert.deepEqual([0,-1,1,8,24.6,81,99,NaN].map(clampTotal),[1,1,1,8,25,81,81,1])
})
test('all round lengths have unique multiplication facts and four unique choices',()=>{
 for(let n=1;n<=81;n++){
  const game=new Run(n)
  const facts=new Set()
  for(let i=0;i<n;i++){
   const {a,b,product,choices}=game.active
   assert(a>=1&&a<=9&&b>=1&&b<=9)
   assert.equal(product,a*b)
   assert(!facts.has(a+','+b));facts.add(a+','+b)
   assert.equal(choices.length,4)
   assert.equal(new Set(choices).size,4)
   assert(choices.includes(product))
   assert.equal(game.unlocked,false)
   assert(game.submit(product))
   assert.equal(game.done,i+1)
  }
  assert(game.unlocked)
  assert.equal(game.submit(1),undefined)
 }
})
test('a miss costs 25, preserves the question and cannot be counted twice',()=>{
 const g=new Run(1),q=g.active,bad=q.choices.find(v=>v!==q.product)
 assert.equal(g.submit(bad),false)
 assert.equal(g.submit(bad),undefined)
 assert.equal(g.hp,75)
 assert.equal(g.active,q)
 assert(!g.unlocked)
 g.submit(q.product)
 assert(g.unlocked)
})
test('an exhausted player cannot open the shelter',()=>{
 const g=new Run(4)
 for(let i=0;i<4;i++){
   const q=g.active
   g.submit(q.choices.find(v=>v!==q.product))
   g.submit(q.product)
 }
 assert.equal(g.errors,4)
 assert.equal(g.hp,0)
 assert.equal(g.done,3)
 assert(!g.unlocked)
})
test('the WebAssembly rasterizer exposes both scene passes and the static depth cache',async()=>{
 const {instance}=await WebAssembly.instantiate(readFileSync('docs/city.wasm'))
 const r=instance.exports
 for(const method of ['begin','cache','texture','draw','finish','matrix','heap','frame'])assert.equal(typeof r[method],'function')
 assert(r.heap()+45000000<r.memory.buffer.byteLength)
 r.begin(800,400,380,0,1,.00063,0)
 r.cache(1)
 r.begin(800,400,380,0,1,.00063,1)
 r.finish(0,0,0,0,0)
 assert(new Uint32Array(r.memory.buffer,r.frame(),1)[0]>0)
})
