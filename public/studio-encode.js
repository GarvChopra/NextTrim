// Staging pilot only. Vendored mp4-muxer 5.2.2 (MIT, see studio-mux.LICENSE).
import {Muxer,ArrayBufferTarget} from './studio-mux.js'
import {soundtrack} from './layers.js'

const rate=48000
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function encode({project,frame},width,signal,progress){
 const height=width*16/9,total=project.length*30
 const video={codec:width===720?'avc1.42001f':'avc1.420028',width,height,framerate:30,bitrate:width===720?4000000:8000000,latencyMode:'realtime',avc:{format:'avc'}}
 const audio={codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:2,bitrate:128000}
 for(const [type,config] of [[window.VideoEncoder,video],[window.AudioEncoder,audio]]){
  if(!type||!(await type.isConfigSupported(config)).supported)throw Error(config.codec+' unavailable')
 }
 const started=performance.now()
 const mix=await soundtrack(project)
 const pcm=await new OfflineAudioContext(2,1,rate).decodeAudioData(await mix.song.arrayBuffer())
 const left=pcm.getChannelData(0),right=pcm.getChannelData(pcm.numberOfChannels-1)
 const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width,height,frameRate:30},audio:{codec:'aac',sampleRate:rate,numberOfChannels:2},fastStart:false})
 const canvas=Object.assign(document.createElement('canvas'),{width,height})
 const ctx=canvas.getContext('2d')
 let failure,frames=0,a,v
 const error=e=>{failure=e}
 const output=fn=>(chunk,meta)=>{try{fn(chunk,meta)}catch(e){error(e)}}
 function check(){
  signal.throwIfAborted()
  if(failure)throw failure
  if(performance.now()-started>300000)throw Error('Encoding timed out')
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
    const n=Math.min(1024,project.length*rate-sample)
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
  const blob=new Blob([mux.target.buffer],{type:'video/mp4'})
  return {blob,frames,ms:Math.round(performance.now()-started)}
 }finally{
  for(const encoder of [a,v])if(encoder&&encoder.state!=='closed')encoder.close()
 }
}
