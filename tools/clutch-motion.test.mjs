import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {digitWeights,fingerFlex,tips} from '../docs/clutch-motion.js'

function hand(name){
 const b=readFileSync(new URL('../docs/'+name+'-hand.bin',import.meta.url))
 const [nv,nt]=new Uint32Array(b.buffer,b.byteOffset,2)
 return {nv,palette:new Float32Array(b.buffer,b.byteOffset+8,nv*14),
  topology:new Uint16Array(b.buffer,b.byteOffset+8+nv*56,nt*3)}
}

test('Oda and Satsuki have separate fingertip masks with a smooth falloff before the wrist',()=>{
 const satsuki=hand('satsuki'),oda=hand('oda')
 assert.equal(satsuki.nv,oda.nv)
 assert.deepEqual(satsuki.topology,oda.topology)
 const {digit,weight}=digitWeights(satsuki),{topology}=satsuki
 for(const [d,i] of tips.entries()){
  assert.equal(digit[i],d)
  assert.equal(weight[i],1)
 }
 for(const {nv,palette} of [satsuki,oda]){
  for(let i=0;i<nv;i++)if(palette[i*14+3]>-.021)assert.equal(weight[i],0)
 }
 for(let i=0;i<topology.length;i++){
  const a=topology[i],b=topology[i%3===2?i-2:i+1]
  if(weight[a]&&weight[b])assert.equal(digit[a],digit[b])
  assert(Math.abs(weight[a]-weight[b])<.4)
 }
})

test('relaxed palms turn over independently and return to their authored grip on contact',()=>{
 for(const officer of [false,true]){
  const left=new Float32Array(5),right=new Float32Array(5)
  const low=left.slice().fill(1),high=left.slice().fill(-1)
  let difference=0
  for(let i=0;i<180;i++){
   const time=i/30
   fingerFlex(left,time,-1,officer,1)
   fingerFlex(right,time,1,officer,1)
   for(let j=0;j<5;j++){
    assert(Math.abs(left[j])<.18)
    low[j]=Math.min(low[j],left[j]);high[j]=Math.max(high[j],left[j])
    difference+=Math.abs(left[j]-right[j])
   }
   assert(left[4]>left[1])
  }
  assert(difference>10)
  for(let j=0;j<5;j++)assert(high[j]-low[j]>.055)
  fingerFlex(left,1.3,-1,officer,0)
  assert(left.every(x=>x===0))
 }
})
