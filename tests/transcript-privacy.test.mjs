import {test} from 'node:test'
import assert from 'node:assert/strict'

test('private captions never use the shared lyric cache or cross file sessions',async t=>{
 const shared=new Map([['nexttrim.lyric.voice4.test','invalid'],['nexttrim.lyric.browser3.test','old']])
 const preserved=['nexttrim.lyric.search.song','nexttrim.lyric.studio3.artist','nexttrim.lyric.voice40.test','unrelated']
 for(const key of preserved)shared.set(key,'keep')
 const prior='nexttrim.lyric.groq1.en.same-id.false.0.1'
 shared.set(prior,JSON.stringify({until:Date.now()+60000,value:{text:'previous session'}}))
 let reads=0,calls=0
 const globals={
  localStorage:{
   ...Object.fromEntries(shared),
   removeItem(k){shared.delete(k);delete this[k]},
   getItem(k){reads++;return shared.get(k)??null},
   setItem(k,v){shared.set(k,v)}
  },
  OfflineAudioContext:class{
   async decodeAudioData(){return {length:16000,numberOfChannels:1,getChannelData:()=>new Float32Array(16000).fill(.1)}}
  },
  fetch:async url=>{
   assert.ok(url.startsWith('/fast-transcript?'))
   calls++
   return Response.json({language:'en',chunks:[{timestamp:[0,.8],text:'private sample '+calls}]})
  }
 }
 for(const [key,value] of Object.entries(globals)){
  const prev=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>{if(prev)Object.defineProperty(globalThis,key,prev);else delete globalThis[key]})
 }
 const {transcribe}=await import('../public/lyrics.js')
 assert.deepEqual([...shared.keys()],preserved)
 const captions=song=>transcribe({song,audioId:'same-id',analysis:{duration:1}},
  new AbortController().signal,'en',()=>{},false,false,true)
 const first=new Blob(['fixture'])
 assert.match((await captions(first)).text,/private sample 1/)
 assert.match((await captions(first)).text,/private sample 1/)
 assert.match((await captions(new Blob(['fixture']))).text,/private sample 2/)
 assert.equal(reads,0)
 assert.deepEqual([...shared.keys()],preserved)
 assert.equal(calls,2)
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Storage blocked')}})
 await import('../public/lyrics.js?blocked')
})
