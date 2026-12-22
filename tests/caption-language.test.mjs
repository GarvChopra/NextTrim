import test from 'node:test'
import assert from 'node:assert/strict'
import {captionMode,captionText,speechCode} from '../public/caption-language.js'
import {narration} from '../public/voice-cut.js'
import {transcribe,parse} from '../public/lyrics.js'

test('choose speech and script separately',()=>{
 assert.equal(speechCode('auto'),'auto')
 assert.equal(speechCode('hinglish'),'hi')
 assert.equal(captionMode('auto','hi',''),'hinglish')
 assert.equal(captionMode('auto','en','Hello'),'en')
 assert.equal(captionMode('hi','hi','नमस्ते'),'hi')
 assert.equal(captionText('क्या हाल है?', 'hi'),'क्या हाल है?')
 assert.equal(captionText('Today we edit.','en'),'Today we edit.')
 assert.equal(captionText('[0:2.000]नमस्ते दोस्तों, आज हम Reel edit करेंगे। १२','hinglish'),
  '[0:2.000]namaste doston, aaj hum Reel edit karenge. 12')
})

test('voiceover scripts preserve timing and manual Hindi',async()=>{
 const project={start:4,length:8}
 const script='आज हम video edit करेंगे'
 const result=await narration(project,script,'auto')
 assert.equal(result.language,'Hinglish')
 assert.equal(result.lines[0].text,'aaj hum video edit')
 assert.equal(result.lines.at(-1).end,12)
 assert.equal((await narration(project,script,'hi')).lyrics.replaceAll('\n',' '),script)
})

test('browser word and segment captions and local fallback keep the chosen script and timestamps',async t=>{
 const p={song:new Blob(),analysis:{duration:12},start:4,length:5}
 const signal=new AbortController().signal
 const notice=()=>{}
 const globals=['location','fetch','Worker','OfflineAudioContext']
 const before=globals.map(k=>Object.getOwnPropertyDescriptor(globalThis,k))
 t.after(()=>globals.forEach((k,i)=>before[i]?Object.defineProperty(globalThis,k,before[i]):delete globalThis[k]))
 globalThis.location={hostname:'test.invalid'}
 globalThis.OfflineAudioContext=class{
  async decodeAudioData(){return {numberOfChannels:1,length:12*16000,getChannelData:()=>new Float32Array(12*16000).fill(.3)}}
 }
 const modes=[]
 globalThis.Worker=class{
  terminate(){}
  postMessage({language,wordTiming}){
   modes.push(language)
   const chunks=[{timestamp:[0,.8],text:' आज'},{timestamp:[.8,1.5],text:' हम'},{timestamp:[1.5,2],text:' record'}]
   this.onmessage({data:{language:'hi',chunks,wordTiming}})
  }
 }
 const words=await narration(p,'','auto',signal,notice)
 assert.deepEqual(words.lines,[{start:4,end:6,text:'aaj hum record',wordTimes:[4,4.8,5.5]}])
 assert.deepEqual((await narration(p,'','auto',signal,notice)).lines,words.lines)
 assert.deepEqual(modes,['auto'],'same file and excerpt reuse the completed word timings')
 const segment=async mode=>(await transcribe(p,signal,mode,notice,true)).text
 assert.equal(parse(await segment('hinglish'),12)[0].text,'aaj')
 assert.equal(parse(await segment('hi'),12)[0].text,'आज')
 assert.deepEqual(modes,['auto','hi','hi'])
 globalThis.location.hostname='localhost'
 globalThis.fetch=async(url,{method})=>{
  if(!method)return Response.json({ready:true})
  assert.equal(url,'/local-transcript?language=hi')
  return Response.json({language:'hi',text:'[0:1.000]मैं ready हूँ।\n[0:3.000]'})
 }
 assert.deepEqual(parse(await segment('hinglish'),12),[{text:'main ready hoon.',start:5,end:7}])
})
