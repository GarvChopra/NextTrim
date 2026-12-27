import {encode} from './studio-encode.js'
import {seek} from './footage.js'

function cues(at,hz,seconds=12){
 const rate=48000,bytes=seconds*rate*2
 const data=new ArrayBuffer(bytes+44),view=new DataView(data)
 const tag=(i,s)=>[...s].forEach((c,j)=>view.setUint8(i+j,c.charCodeAt(0)))
 tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data')
 for(const [i,n] of [[4,bytes+36],[16,16],[24,rate],[28,rate*2],[40,bytes]])view.setUint32(i,n,true)
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,n,true)
 for(const t of at)for(let j=0;j<7200;j++){
  const gain=Math.min(1,j/120,(7200-j)/600)
  view.setInt16(44+2*(t*rate+j),16000*gain*Math.sin(2*Math.PI*hz*j/rate),true)
 }
 return new File([data],hz+'.wav',{type:'audio/wav'})
}
async function fixture(reverse){
 const title=reverse?'Night shift':'Last light'
 const media={}
 await Promise.all([0,1].map(async i=>{
  const name='pilot-'+i+'.mp4'
  const res=await fetch('/'+name)
  if(!res.ok)throw Error('Missing test clip')
  media['clip:'+i]=new File([await res.blob()],name,{type:'video/mp4'})
 }))
 const lines=(reverse?['After dark','First light','Back to blue']:['Over the ridge','Into the city','Home again']).map((text,i)=>({start:4*i,end:4*i+4,text}))
 return {title,artist:'Studio test',format:'Lyric',length:12,song:cues([1,11],440),volume:80,fadeIn:.2,fadeOut:.2,
  lines,lyrics:lines.map(l=>l.text).join('\n'),lyricPermission:true,media,transitionMs:600,
  timeline:['cut','wipe',reverse?'dissolve':'flash'].map((transition,i)=>({main:true,visual:String((i+Number(reverse))%2),image:i,source:i,weight:1/3,offset:0,zoomFrom:100,zoomTo:reverse?123:112,transition})),
  layers:[{id:'tone',kind:'audio',name:'Cut cues',file:cues([4,8],880),start:0,end:12,volume:65,offset:0},
   {id:'titleCard',kind:'text',name:title,text:title.toUpperCase(),x:44,y:18,endX:56,endY:18,size:46,opacity:100,start:0,end:12,color:'#ffffff',font:'Arial',effect:'contrast(1.5)',animation:reverse?'Pulse':'Rise'}]}
}
export async function editable(seconds){
 const project=await fixture(false)
 const cutCount=seconds/4
 const start=2
 project.start=start
 project.length=seconds
 project.title='City lights · '+seconds+'s'
 project.song=cues([start+1,start+seconds-1],440,seconds+start)
 project.layers[0].file=cues([4,seconds/2],880,seconds)
 for(const layer of project.layers)layer.end=seconds
 project.lines=Array.from({length:cutCount},(_,i)=>({start:start+i*4,end:start+i*4+4,text:i%2?'Into the city':'Over the ridge'}))
 project.lyrics=project.lines.map(l=>l.text).join('\n')
 project.timeline=Array.from({length:cutCount},(_,i)=>({...project.timeline[i%3],visual:String(i%2),source:i,image:i,weight:1/cutCount,transition:i===0?'cut':['dissolve','wipe','flash'][i%3]}))
 return project
}
async function verify(blob,url,width,reverse){
 const video=Object.assign(document.createElement('video'),{muted:true,playsInline:true})
 let timer
 try{
  await Promise.race([new Promise((resolve,reject)=>{
   video.onloadeddata=resolve
   video.onerror=()=>reject(Error('MP4 decode failed'))
   video.src=url
  }),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Video load timed out')),15000)})])
  if(video.videoWidth!==width||video.videoHeight!==width*16/9||Math.abs(video.duration-12)>.1)throw Error('Unexpected MP4 dimensions or duration')
  const ctx=Object.assign(document.createElement('canvas'),{width:16,height:16}).getContext('2d',{willReadFrequently:true})
  const samples=[],colors=[]
  // Prime the decoder before sampling the first scene.
  await seek(video,.5)
  for(const t of [3.8,4.03,4.8,8.03,8.8]){
   await seek(video,t)
   // Paused decoders may still expose the preceding frame on seeked.
   await new Promise(resolve=>setTimeout(resolve,150))
   for(let attempt=0;attempt<10;attempt++){
    ctx.clearRect(0,0,16,16)
    ctx.drawImage(video,0,0,16,16)
    if(ctx.getImageData(0,0,1,1).data[3])break
    await new Promise(resolve=>setTimeout(resolve,30))
   }
   const d=ctx.getImageData(0,0,16,16).data
   // The mountain sky is redder than green. The city has a cyan sky.
   let redMinusGreen=0
   for(let i=0;i<d.length;i+=4)redMinusGreen+=d[i]-d[i+1]
   colors.push(Math.round(redMinusGreen/256))
   samples.push(Math.round(d.reduce((s,x,i)=>s+(i%4===3?0:x),0)/768))
  }
  if(samples[1]>30||Math.min(samples[0],samples[2],samples[4])<35)throw Error('Wipe or footage missing '+samples)
  if(reverse?samples[3]>35:samples[3]<100)throw Error('Second transition missing '+samples)
  const order=[colors[0],-colors[2],colors[4]]
  if(order.some(x=>(reverse?-x:x)<10))throw Error('Scene order failed '+colors)
  const pcm=await new OfflineAudioContext(2,1,48000).decodeAudioData(await blob.arrayBuffer())
  const data=pcm.getChannelData(0),markers=[]
  for(let i=0;i<data.length;i++)if(Math.abs(data[i])>.05){markers.push(Math.round(i/48));i+=24000}
  if(markers.length!==4||markers.some((m,i)=>Math.abs(m-[1000,4000,8000,11000][i])>80))throw Error('Audio cue timing failed')
  return {markers,samples,colors}
 }finally{clearTimeout(timer);video.removeAttribute('src');video.load()}
}
export async function launch(open,finish){
 const box=document.createElement('div')
 box.style.cssText='position:fixed;inset:8px 8px auto;margin:auto;max-width:510px;background:#18191f;color:white;padding:16px;border-radius:16px;z-index:99999;box-shadow:0 5px 24px #0008'
 box.innerHTML='<a href="/" style="float:right;color:white">Exit</a><b>Studio · WebCodecs pilot</b><p>Two 12s edits at 720p and 1080p. No credits or saves. Keep this tab open.</p><button class="primary">Start Studio tests</button> <output></output><div></div>'
 document.body.append(box)
 const button=box.querySelector('button'),status=box.querySelector('output'),links=box.querySelector('div')
 const report=detail=>window.dispatchEvent(new CustomEvent('studio-metric',{detail}))
 report({state:0})
 let controller
 button.onclick=async()=>{
  if(controller){controller.abort();return}
  controller=new AbortController()
  const {signal}=controller
  button.textContent='Cancel'
  let lock,index=0
  report({state:1})
  try{
   lock=await navigator.wakeLock?.request('screen').catch(()=>null)
   for(const reverse of [false,true]){
    status.textContent='Opening Studio…'
    const session=await open(await fixture(reverse))
    for(const width of [720,1080]){
     index++
     signal.throwIfAborted()
     const label=session.project.title+' '+width+'p'
     const show=f=>{
      const percent=Math.round(100*f)
      status.textContent=index+'/4 · '+label+' · '+percent+'%'
      report({state:2,index,percent})
     }
     show(0)
     const {blob,frames,ms}=await encode(session,width,signal,show)
     const url=URL.createObjectURL(blob)
     const link=Object.assign(document.createElement('a'),{href:url,download:'studio-'+index+'.mp4',textContent:label+' · '+(ms/1000).toFixed(1)+'s ↓'})
     link.style.cssText='display:block;color:#b2ffdc'
     status.textContent='Checking audio and video…'
     const checks=await verify(blob,url,width,reverse)
     links.append(link)
     signal.throwIfAborted()
     report({state:3,index,width,frames,ms,bytes:blob.size,...checks})
    }
   }
   status.textContent='4/4 passed · MP4s ready'
   report({state:4})
  }catch(e){
   status.textContent=signal.aborted?'Cancelled':e.message
   report({state:signal.aborted?5:6,index})
   console.error(e)
  }finally{
   lock?.release().catch(()=>{})
   finish()
   controller=null
   button.textContent='Reload to retry'
   button.onclick=()=>location.reload()
  }
 }
}
