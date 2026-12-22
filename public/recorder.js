// MediaRecorder WebM files often have no duration. Decode once and keep a
// mono PCM take with an exact length for both the player and offline mixer.
async function take(chunks,type,number){
 const buffer=await new OfflineAudioContext(1,1,24000).decodeAudioData(await new Blob(chunks,{type}).arrayBuffer())
 const samples=buffer.getChannelData(0)
 if(buffer.duration<.12)throw Error('Recording too short')
 const bytes=new ArrayBuffer(44+2*samples.length),view=new DataView(bytes)
 const write=(i,text)=>[...text].forEach((c,n)=>view.setUint8(i+n,c.charCodeAt(0)))
 write(0,'RIFF');write(8,'WAVEfmt ');write(36,'data')
 for(const [i,n] of [[4,bytes.byteLength-8],[16,16],[24,buffer.sampleRate],[28,buffer.sampleRate*2],[40,bytes.byteLength-44]])view.setUint32(i,n,true)
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,n,true)
 const peaks=Array(Math.min(2400,Math.ceil(buffer.duration*50))).fill(0)
 for(let i=0;i<samples.length;i++){
  const sample=Math.min(1,Math.max(-1,samples[i]))
  view.setInt16(44+2*i,Math.round(sample*32767),true)
  const index=Math.floor(i*peaks.length/samples.length)
  peaks[index]=Math.max(peaks[index],Math.round(Math.abs(sample)*255))
 }
 const file=new File([bytes],'Voice '+number+'.wav',{type:'audio/wav'})
 return {file,peaks}
}

export function recorder(stage,audio,layers,p,toast){
 const bar=document.createElement('div')
 bar.className='voiceBar';bar.hidden=true
 bar.innerHTML='<output role=status></output><audio controls hidden></audio><button id=voicePause>Pause</button><button id=voiceStop>Stop</button><button id=voiceAdd>Add voice</button><button id=voiceCancel>Cancel</button>'
 stage.append(bar)
 const [pause,stop,add,cancel]=bar.querySelectorAll('button')
 const status=bar.querySelector('output'),player=bar.querySelector('audio')
 let rec,stream,start,preview,recording,version=0
 const release=()=>{
  stream?.getTracks().forEach(t=>t.stop())
  stream=null
 }
 function close(){
  version++
  if(rec&&rec.state!=='inactive')rec.stop()
  rec=null;release()
  audio.pause();player.pause()
  player.removeAttribute('src')
  if(preview)URL.revokeObjectURL(preview)
  preview=recording=null
  bar.hidden=true
 }
 function fail(message){
  close()
  toast(message)
 }
 const abort=new AbortController()
 const watch=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal})
 watch(window,'pagehide',()=>{if(!bar.hidden)close()})
 watch(document,'visibilitychange',()=>{if(document.hidden&&!bar.hidden&&stream)close()})
 const observer=new MutationObserver(()=>{
  if(!bar.isConnected){observer.disconnect();abort.abort();close()}
 })
 observer.observe(document.querySelector('main'),{childList:true})
 const finish=()=>{
  if(!rec||rec.state==='inactive')return
  rec.stop();release();audio.pause()
  pause.hidden=stop.hidden=true
  status.textContent='Preparing voice…'
 }
 watch(audio,'pause',()=>{if(rec?.state==='recording'&&audio.paused)finish()})
 watch(audio,'seeking',()=>{if(rec&&rec.state!=='inactive')finish()})
 watch(audio,'timeupdate',()=>{
  if(rec?.state!=='recording')return
  status.textContent='● REC  '+Math.max(0,audio.currentTime-p.start-start).toFixed(1)+'s'
  if(audio.currentTime>=p.start+p.length)finish()
 })
 pause.onclick=async()=>{
  try{
   if(rec.state==='recording'){
    rec.pause();audio.pause();pause.textContent='Resume';status.textContent='Paused'
   }else if(rec.state==='paused'){
    rec.resume();pause.textContent='Pause';await audio.play()
   }
  }catch{fail('Could not resume. Please record again.')}
 }
 stop.onclick=finish
 cancel.onclick=close
 add.onclick=async()=>{
  player.pause()
  add.disabled=true
  try{
   if(await layers.importLayer('audio',recording.file,start,{role:'voice',peaks:recording.peaks,volume:100}))close()
  }finally{add.disabled=false}
 }
 return async()=>{
  if(!bar.hidden)return toast('Finish or cancel the current recording first.')
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast('Recording needs HTTPS and a browser with microphone support. You can upload audio instead.')
  if(p.layers.length>=12)return toast('Remove a layer before recording. The limit is 12.')
  audio.pause()
  start=Math.max(0,audio.currentTime-p.start)
  if(start>p.length-.2)return toast('Move the playhead earlier to record.')
  const id=++version
  const current=()=>id===version&&bar.isConnected
  bar.hidden=false
  status.textContent='Waiting for microphone…'
  player.hidden=pause.hidden=stop.hidden=add.hidden=true
  try{
   const input=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!current()){input.getTracks().forEach(t=>t.stop());return}
   stream=input
   const capture=rec=new MediaRecorder(input),chunks=[]
   input.getAudioTracks()[0].onended=()=>{if(current())finish()}
   capture.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   capture.onerror=()=>{if(current())fail('Recording stopped. Check your microphone and try again.')}
   capture.onstop=async()=>{
    if(!current())return
    try{
     const result=await take(chunks,capture.mimeType,p.layers.filter(l=>l.role==='voice').length+1)
     if(!current())return
     recording=result
     player.src=preview=URL.createObjectURL(result.file)
     add.hidden=player.hidden=false
     status.textContent='Voice at '+start.toFixed(1)+'s'
    }catch{if(current())fail('Could not read the take. Record for at least a second and retry.')}
   }
   pause.hidden=stop.hidden=false;pause.textContent='Pause'
   status.textContent='● REC'
   start=Math.max(0,audio.currentTime-p.start)
   capture.start()
   await audio.play()
  }catch(e){
   if(current())fail(e.name==='NotAllowedError'?'Microphone blocked. Allow mic access in site settings or upload audio.':'Microphone unavailable. Check your input device or upload audio.')
  }
 }
}
