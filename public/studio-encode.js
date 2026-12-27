// Staging pilot only. Vendored mp4-muxer 5.2.2 (MIT, see studio-mux.LICENSE).
import {Muxer,ArrayBufferTarget,StreamTarget} from './studio-mux.js'
import {soundtrack} from './layers.js'

const rate=48000
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
// Each OPFS scratch file has an exclusive lifetime lock. Never sweep another tab's export.
const scratch=async()=> (await navigator.storage.getDirectory()).getDirectoryHandle('nexttrim-export-temp',{create:true})
export async function sweep(){
 if(!navigator.locks||!navigator.storage?.getDirectory)return
 const dir=await scratch()
 for await(const name of dir.keys()){
  if(!/^studio-[a-f0-9-]{36}\.mp4$/.test(name))continue
  await navigator.locks.request(name,{ifAvailable:true},async lock=>{
   if(lock)await dir.removeEntry(name).catch(()=>{})
  })
 }
}
function acquire(name){
 return new Promise((resolve,reject)=>{
  navigator.locks.request(name,()=>new Promise(release=>resolve(release))).catch(reject)
 })
}
export async function capability(project,width,height){
 if(![360,720,1080].includes(Math.min(width,height))||![width,height].every(x=>Number.isInteger(x)&&x%2===0))throw Error('Unsupported frame size')
 if(!(project.length>0&&project.length<=180))throw Error('Local pilot supports up to 3 minutes')
 if(!window.VideoFrame||!window.AudioData||!window.OfflineAudioContext)throw Error('Browser media tools unavailable')
 const video={codec:Math.min(width,height)<=720?'avc1.42001f':'avc1.420028',width,height,framerate:30,bitrate:Math.min(width,height)<=720?4000000:8000000,latencyMode:'realtime',avc:{format:'avc'}}
 const audio={codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:2,bitrate:128000}
 for(const [type,config] of [[window.VideoEncoder,video],[window.AudioEncoder,audio]]){
  if(!type||!(await type.isConfigSupported(config)).supported)throw Error(config.codec+' unavailable')
 }
 const disk=project.length>30
 const bytes=Math.ceil((video.bitrate+audio.bitrate)*project.length/8)
 if(disk){
  if(!navigator.locks||!navigator.storage?.getDirectory||!navigator.storage.estimate)throw Error('Temporary storage unavailable')
  const {quota,usage}=await navigator.storage.estimate()
  if(!(quota-usage>bytes*1.4+32*1024*1024))throw Error('Insufficient temporary storage')
 }
 return {video,audio,disk,bytes}
}
export async function encode({project,frame},width,signal,progress,height=width*16/9){
 const {video,audio,disk}=await capability(project,width,height)
 const total=Math.round(project.length*30),samples=total*rate/30
 const started=performance.now()
 const mix=await soundtrack(project)
 const pcm=await new OfflineAudioContext(2,1,rate).decodeAudioData(await mix.song.arrayBuffer())
 const left=pcm.getChannelData(0),right=pcm.getChannelData(pcm.numberOfChannels-1)
 signal.throwIfAborted()
 let root,stream,handle,release,failedWrite,writes=Promise.resolve()
 const name='studio-'+crypto.randomUUID()+'.mp4'
 const cleanup=async()=>{
  window.removeEventListener('pagehide',cleanup)
  if(handle)await root.removeEntry(name).catch(()=>{})
  release?.()
 }
 try{
 let target=new ArrayBufferTarget()
 if(disk){
  root=await scratch()
  release=await acquire(name)
  window.addEventListener('pagehide',cleanup,{once:true})
  handle=await root.getFileHandle(name,{create:true})
  stream=await handle.createWritable()
  target=new StreamTarget({chunked:true,chunkSize:1024*1024,onData(data,position){
   const part=data.slice()
   writes=writes.then(()=>stream.write({type:'write',position,data:part})).catch(e=>{failedWrite=e})
  }})
 }
 const mux=new Muxer({target,video:{codec:'avc',width,height,frameRate:30},audio:{codec:'aac',sampleRate:rate,numberOfChannels:2},fastStart:false})
 const canvas=Object.assign(document.createElement('canvas'),{width,height})
 const ctx=canvas.getContext('2d')
 let failure,frames=0,a,v
 const error=e=>{failure=e}
 const output=fn=>(chunk,meta)=>{try{fn(chunk,meta)}catch(e){error(e)}}
 function check(){
  signal.throwIfAborted()
  if(failure||failedWrite)throw failure||failedWrite
  if(performance.now()-started>Math.max(300000,project.length*6000))throw Error('Encoding timed out')
 }
 async function drain(encoder){
  while(encoder.encodeQueueSize>=5){check();await delay(5)}
  check()
 }
 try{
  v=new VideoEncoder({error,output:output((c,m)=>{mux.addVideoChunk(c,m);frames++})})
  a=new AudioEncoder({error,output:output((c,m)=>mux.addAudioChunk(c,m))})
  v.configure(video)
  a.configure(audio)
  let sample=0
  for(let i=0;i<total;i++){
   await writes
   await drain(v)
   await frame(canvas,project.start+i/30)
   ctx.save()
   ctx.fillStyle='#fff'
   ctx.font='bold '+width*.027+'px Arial'
   ctx.fillText('NEXTTRIM  /  STUDIO TEST',width*.05,height*.95)
   ctx.restore()
   const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/30),duration:33333})
   try{v.encode(f,{keyFrame:i%60===0})}finally{f.close()}
   while(sample<(i+1)*rate/30){
    await drain(a)
    const n=Math.min(1024,samples-sample)
    const data=new Float32Array(n*2)
    for(let j=0;j<n;j++){
     const pos=sample+j+Math.round(mix.start*rate)
     data[j*2]=left[pos]||0
     data[j*2+1]=right[pos]||0
    }
    const block=new AudioData({format:'f32',numberOfChannels:2,numberOfFrames:n,sampleRate:rate,timestamp:Math.round(sample*1e6/rate),data})
    try{a.encode(block)}finally{block.close()}
    sample+=n
   }
   if(i%15===0)progress(i/total)
  }
  let timer
  try{
   await Promise.race([Promise.all([v.flush(),a.flush()]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Flush timed out')),15000)})])
  }finally{clearTimeout(timer)}
  check()
  if(frames!==total)throw Error('Missing video frames')
  mux.finalize()
  await writes
  check()
  if(stream)await stream.close()
  check()
  const blob=handle?await handle.getFile():new Blob([target.buffer],{type:'video/mp4'})
  if(!blob.size)throw Error('Empty output')
  return {blob,frames,cleanup,ms:Math.round(performance.now()-started)}
 }finally{
  for(const encoder of [a,v])if(encoder&&encoder.state!=='closed')encoder.close()
 }
 }catch(e){
  await stream?.abort().catch(()=>{})
  await cleanup()
  throw e
 }
}
