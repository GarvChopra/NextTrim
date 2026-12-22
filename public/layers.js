import {seek} from './footage.js'
import {snapTime} from './time-grid.js'

export function atmosphere(ctx,type,time,w,h){
 if(!type||type==='Off')return
 ctx.save()
 ctx.globalCompositeOperation='screen'
 const center=w*.5
 const middle=h*.5
 if(type==='Aurora'||type==='Leaks'){
  for(let i=0;i<5;i++){
   const x=w*(.5+.55*Math.sin(i*3+time*.42))
   const y=h*(type==='Aurora' ? .25+.18*Math.sin(i+time*.5):.9)
   const glow=ctx.createRadialGradient(x,y,0,x,y,w*.65)
   glow.addColorStop(0,type==='Aurora'?(i%2?'#315bff60':'#24f8c958'):'#ff552965')
   glow.addColorStop(1,'#0000')
   ctx.fillStyle=glow
   ctx.fillRect(0,0,w,h)
  }
 }else if(type==='Tunnel'||type==='Radar'){
  ctx.translate(center,middle)
  ctx.rotate(time*.25)
  for(let i=0;i<23;i++){
   const r=((i+time*3)%23/23)**2*w
   ctx.strokeStyle=i%2?'#ffb78a70':'#8abaff60'
   ctx.lineWidth=1+i%3
   ctx.beginPath()
   if(type==='Tunnel')ctx.rect(-r,-r,r*2,r*2)
   else ctx.arc(0,0,r,0,Math.PI*1.65)
   ctx.stroke()
  }
 }else{
  const rain=type==='Rain'
  for(let i=0;i<115;i++){
   const x=w*((i*.618+.035*time)%1)
   const y=h*((i*.379+time*(rain ? .71:.07))%1)
   ctx.fillStyle=rain?'#b5e6ff70':type==='Snow'?'#fff9':'#ffad5895'
   ctx.beginPath()
   ctx.ellipse(x,y,w*.0017,rain?h*.021:w*(.001+i%5*.001),.2,0,Math.PI*2)
   ctx.fill()
  }
 }
 ctx.restore()
}

// A trim advances the source in-point. Moving a block preserves it.
const layerTime=(layer,elapsed)=>(layer.offset||0)+Math.max(0,elapsed-layer.start)*(layer.speed||1)
// Media seeks are rounded to microseconds, so decimal in-points can land just before the first frame.
const visibleAt=(layer,t)=>!layer.hidden&&t+.000002>=layer.start&&t<layer.end
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const precise=n=>Math.round(n*1000)/1000

export function paintLayers(c,project,elapsed,media,pulse=0){
 const {width,height}=c.canvas
 const hits=c.canvas.id==='preview'?(c.canvas.layerHits=[]):null
 const fxTime=elapsed*(.4+(project.intensity??65)/100)
 atmosphere(c,project.atmosphere,fxTime,width,height)
 if(project.particles&&project.particles!=='Auto'&&project.particles!==project.atmosphere)
  atmosphere(c,project.particles,fxTime,width,height)
 if(project.texture==='Film grain'){
  c.save();c.fillStyle='#fff2'
  const t=Math.floor(elapsed*24)
  for(let k=0;k<1100;k++){
   const x=(k*.75487766+t*.5698403)%1,y=(k*.41421356+t*.2199)%1
   c.fillRect(x*width,y*height,width*.0018,width*.0018)
  }
  c.restore()
 }else if(project.texture==='Letterbox'){
  c.save();c.fillStyle='#050506';c.fillRect(0,0,width,height*.065);c.fillRect(0,height*.935,width,height*.065);c.restore()
 }else if(project.texture==='Beat glow'){
  c.save();c.globalAlpha=Math.min(.27,pulse*.23);c.fillStyle=project.color||'#fff';c.fillRect(0,0,width,height);c.restore()
 }
 for(const layer of project.layers||[]){
  if(layer.kind==='audio'||!visibleAt(layer,elapsed))continue
  // A split keeps each half on the same motion curve, including non-linear easing.
  const fraction=Math.max(0,elapsed-layer.start)/(layer.end-layer.start)
  const progress=(layer.motionIn??0)+fraction*((layer.motionOut??1)-(layer.motionIn??0))
  const q=layer.ease==='Smooth'?progress*progress*(3-2*progress):layer.ease==='Ease out'?1-(1-progress)**3:progress
  const x=layer.x+(layer.endX-layer.x)*q
  const y=layer.y+(layer.endY-layer.y)*q
  const scale=layer.size/100*(1+((layer.finishScale??100)/100-1)*q)
  const asset=media[layer.id]
  c.save()
  c.translate(x*width/100,y*height/100)
  c.rotate(((layer.rotation||0)+(layer.turn||0)*q)*Math.PI/180)
  if(layer.mask&&layer.mask!=='None'){
   const w=width*scale
   c.beginPath()
   if(layer.mask==='Circle')c.arc(0,0,w*.5,0,Math.PI*2)
   else if(layer.mask==='Window')c.rect(-w*.45,-w*.25,w*.9,w*.5)
   else c.rect(-w*.5,-height,w*q,height*2)
   c.clip()
  }
  c.globalAlpha=layer.opacity/100
  if(layer.animation==='Fade')c.globalAlpha*=Math.min(1,progress*6,(1-progress)*6)
  if(layer.animation==='Rise')c.translate(0,height*.1*Math.pow(1-progress,6))
  if(layer.animation==='Pulse'){const k=project.arrangement&&project.arrangement!=='Sleeve'?pulse:Math.sin(progress*25);c.scale(1+.06*k,1+.06*k)}
  c.filter=layer.effect
  c.globalCompositeOperation=layer.blend||'source-over'
  if(layer.kind==='text'){
   c.fillStyle=layer.color
   c.textAlign='center'
   c.textBaseline='middle'
   c.font='bold '+width*scale*.14+'px '+layer.font
   c.shadowBlur=width*.012
   c.shadowColor='#0009'
   if(hits&&c.globalAlpha>0)hits.push({layer,inverse:c.getTransform().inverse(),w:Math.min(width*.98,c.measureText(layer.text).width),h:width*scale*.17})
   c.fillText(layer.text,0,0,width*.98)
  }else if(asset&&(!asset.videoWidth||layerTime(layer,elapsed)<asset.duration)){
   const w=width*scale
   const h=w*(asset.videoHeight||asset.height)/(asset.videoWidth||asset.width)
   if(hits&&c.globalAlpha>0)hits.push({layer,inverse:c.getTransform().inverse(),w,h})
   const crop=100/(layer.crop||100),aw=asset.videoWidth||asset.width,ah=asset.videoHeight||asset.height
   c.drawImage(asset,aw*(1-crop)/2,ah*(1-crop)/2,aw*crop,ah*crop,-w/2,-h/2,w,h)
  }
  c.restore()
 }
 const size=Math.min(width,height)*.021
 c.save()
 if(project.credit){
  c.fillStyle='#08080bd9'
  c.fillRect(0,height-size*5,width,size*5)
  c.font=size+'px Arial'
  c.textAlign='center'
  c.fillStyle='white'
  c.fillText(project.credit,width/2,height-3.58*size,width*.96)
  c.fillText('Excerpt adapted · CC BY 3.0 · creativecommons.org/licenses/by/3.0/',width/2,height-2.2*size,width*.96)
 }
 c.restore()
}

export async function syncLayers(project,media,elapsed,playing,rendering=false){
 const seeks=[]
 for(const layer of project.layers||[]){
  if(!['audio','video'].includes(layer.kind))continue
  const element=media[layer.id]
  if(!element)continue
  const t=layerTime(layer,elapsed)
  if(!visibleAt(layer,elapsed)||t>=element.duration){
   element.pause()
   continue
  }
  if(rendering){
   element.pause()
   if(layer.kind==='video')seeks.push(seek(element,t))
  }else{
   const speed=layer.speed||1
   if(element.playbackRate!==speed)element.playbackRate=speed
   element.volume=layer.volume/100*fadeLevel({length:layer.end-layer.start,fadeIn:layer.fadeIn,fadeOut:layer.fadeOut??0},elapsed-layer.start)
   if(!element.seeking&&Math.abs(element.currentTime-t)>(playing ? .13 : .025))element.currentTime=t
   if(playing&&element.paused)element.play().catch(()=>{})
   if(!playing&&!element.paused)element.pause()
  }
 }
 if(seeks.length)await Promise.all(seeks)
}

export function fadeLevel(p,elapsed){
 const up=Math.min(p.length/2,p.fadeIn||0),down=Math.min(p.length/2,p.fadeOut??.35)
 return Math.max(0,Math.min(1,up?elapsed/up:1,down?(p.length-elapsed)/down:1))
}
export async function soundtrack(p){
 const extras=(p.layers||[]).filter(l=>l.kind==='audio'&&!l.hidden&&l.start<p.length)
 if(!p.fadeIn&&!p.fadeOut&&!extras.length&&(p.volume??100)===100)return {song:p.song,start:p.start}
 const rate=44100
 const ctx=new OfflineAudioContext(2,Math.ceil(rate*p.length),rate)
 async function add(blob,volume,start,offset,duration,track){
  const source=ctx.createBufferSource()
  source.buffer=await ctx.decodeAudioData(await blob.arrayBuffer())
  const gain=ctx.createGain()
  gain.gain.value=volume/100
  if(track.fadeIn){
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(volume/100,start+Math.min(duration/2,track.fadeIn))
  }
  if(track.fadeOut){
   gain.gain.setValueAtTime(volume/100,start+duration-Math.min(duration/2,track.fadeOut))
   gain.gain.linearRampToValueAtTime(0,start+duration)
  }
  source.connect(gain).connect(ctx.destination)
  source.start(start,offset,duration)
 }
 await add(p.song,p.volume??100,0,p.start,p.length,p)
 for(const l of extras)await add(l.file,l.volume,l.start,l.offset||0,l.end-l.start,l)
 const mix=await ctx.startRendering()
 const bytes=new ArrayBuffer(44+mix.length*4)
 const view=new DataView(bytes)
 const label=(offset,text)=>[...text].forEach((ch,i)=>view.setUint8(offset+i,ch.charCodeAt(0)))
 label(0,'RIFF')
 label(8,'WAVEfmt ')
 label(36,'data')
 for(const [pos,value] of [[4,bytes.byteLength-8],[16,16],[24,rate],[28,rate*4],[40,mix.length*4]])view.setUint32(pos,value,true)
 for(const [pos,value] of [[20,1],[22,2],[32,4],[34,16]])view.setUint16(pos,value,true)
 for(let channel=0;channel<2;channel++){
  const data=mix.getChannelData(channel)
  for(let i=0;i<data.length;i++)view.setInt16(44+i*4+channel*2,Math.max(-1,Math.min(1,data[i]))*32767,true)
 }
 return {song:new Blob([bytes],{type:'audio/wav'}),start:0}
}

export function layerPanel(p,media,canvas,audio,load,save,toast){
 const host=document.querySelector('#layers')
 p.layers??=[]
 for(const layer of p.layers){
  layer.end=Math.min(layer.end,p.length)
  layer.start=Math.min(layer.start,Math.max(0,layer.end-.05))
 }
 p.volume??=100
 let index=p.layers.length-1
 const history=[],future=[]
 const playhead=()=>precise(clamp(audio.currentTime-p.start,0,p.length-.05))
 const duration=l=>media[l.id]?.duration||Infinity
 const endLimit=l=>Math.min(p.length,l.start+(duration(l)-(l.offset||0))/(l.speed||1))
 const startLimit=l=>Number.isFinite(duration(l))?Math.max(0,l.start-(l.offset||0)/(l.speed||1)):0
 const select=()=>host.dispatchEvent(new Event('selectlayer'))
 const frozen=l=>l.locked||l.hidden
 host.importLayer=(kind,file,at=playhead(),options)=>add(kind,file,at,options)
 host.shiftLayer=(id,at)=>{
  const layer=p.layers.find(l=>l.id===id)
  if(!layer||frozen(layer))return
  const length=layer.end-layer.start
  remember()
  audio.pause()
  layer.start=precise(clamp(at,0,p.length-.05))
  layer.end=Math.min(p.length,precise(layer.start+length))
  index=p.layers.indexOf(layer)
  audio.currentTime=p.start+layer.start
  render();select();persist()
 }
 host.removeLayer=id=>{
  const n=p.layers.findIndex(l=>l.id===id)
  if(n<0||frozen(p.layers[n]))return
  remember()
  media[id]?.pause?.()
  p.layers.splice(n,1)
  index=p.layers.length-1
  render();persist()
 }
 const snapshot=()=>p.layers.map(layer=>({...layer}))
 function remember(){
  history.push(snapshot())
  if(history.length>200)history.shift()
  future.length=0
 }
 function persist(){
  if(host.isConnected)save().catch(()=>toast('Could not save. Check browser storage.'))
 }
 function restore(from,to){
  if(!from.length)return
  to.push(snapshot())
  for(const l of p.layers)media[l.id]?.pause?.()
  p.layers=from.pop()
  index=p.layers.length-1
  render()
  persist()
 }
 function render(){
  host.replaceChildren()
  const current=p.layers[index]
  canvas.classList.toggle('hasOverlays',p.layers.some(l=>l.kind!=='audio'))
  host.dataset.layer=current?.id||''
  host.dataset.kind=current?.kind||''
  host.dispatchEvent(new Event('layerchange'))
  const action=(title,fn)=>{
   const button=document.createElement('button')
   button.textContent=title
   button.onclick=fn
   host.append(button)
   return button
  }
  function control(obj,key,title,options){
   const label=document.createElement('label')
   label.textContent=['start','end'].includes(key)?title+' · '+obj[key]+'s':title
   const choices=Array.isArray(options)&&typeof options[0]==='string'
   const el=document.createElement(choices?'select':'input')
   if(choices)for(const name of options)el.add(new Option(name,name))
   else if(Array.isArray(options)){
    el.type='range'
    ;[el.min,el.max,el.step]=options
   }else el.type=options
   el.ariaLabel=title
   el.dataset.layerKey=key
   el.value=obj[key]
   let recording=false
   el.oninput=()=>{
    const value=el.type==='range'?+el.value:el.value
    if(key==='start'&&value>=obj.end||key==='end'&&value<=obj.start){el.value=obj[key];return}
    if(obj!==p&&!recording){remember();recording=true}
    if(key==='start'&&Number.isFinite(duration(obj)))obj.offset=Math.max(0,precise((obj.offset||0)+(value-obj.start)*(obj.speed||1)))
    obj[key]=value
    if(key==='speed'||key==='end')obj.end=Math.min(obj.end,endLimit(obj))
    if(key==='start'||key==='end'||key==='speed'){
     audio.pause()
     audio.currentTime=p.start+(key==='end'?obj.end-.016:obj.start)
    }
    if(key==='start'||key==='end')label.firstChild.textContent=title+' '+value+'s'
    if(obj===p){audio.volume=value/100;const level=document.querySelector('#mix-volume');if(level)level.value=value}
   }
   el.onchange=()=>{
    recording=false
    persist()
    if(['start','end','speed'].includes(key))render()
    if(key==='text'){
     const title=obj.text||'Text'
     host.querySelector('.layerName').textContent=title
     host.querySelector('.layerRows').children[index].textContent=(index+1)+' · '+title
     document.querySelector('#lanes').children[index].querySelector('span').textContent='text · '+title
     host.dispatchEvent(new Event('layerchange'))
    }
   }
   label.append(el)
   host.append(label)
  }
  const addBar=document.createElement('div')
  addBar.className='layerAdd'
  action('+ Text',()=>add('text'))
  for(const kind of ['image','video','audio']){
   action('+ '+kind,()=>{
    const file=document.createElement('input')
    file.type='file'
    file.accept=kind+'/*'
    file.onchange=()=>add(kind,file.files[0])
    file.click()
   })
  }
  addBar.append(...host.children)
  host.append(addBar)
  const batch=document.createElement('input')
  batch.id='batch';batch.type='file';batch.accept='audio/*,video/*,image/*';batch.multiple=true
  const drop=document.createElement('label')
  drop.textContent='Drop or choose multiple layers'
  drop.className='batchDrop'
  drop.append(batch);host.append(drop)
  host.importFiles=async(files,at=playhead())=>{
   // Snapshot FileLists before the drop event ends. Decode in order to preserve stacking.
   audio.pause()
   for(const file of Array.from(files)){
    if(!host.isConnected)break
    const kind=file.type.split('/')[0]
    if(!['audio','image','video'].includes(kind)||file.type.includes('svg')){toast('Select audio, video or raster images');continue}
    await add(kind,file,at)
   }
  }
  batch.onchange=()=>host.importFiles(batch.files)
  drop.ondragover=e=>e.preventDefault()
  drop.ondrop=e=>{e.preventDefault();host.importFiles(e.dataTransfer.files)}
  const lanes=document.querySelector('#lanes')
  lanes.replaceChildren()
  const list=document.createElement('div')
  list.className='layerRows'
  host.append(list)
  p.layers.forEach((layer,i)=>{
   const button=document.createElement('button')
   button.textContent=(i+1)+' · '+(layer.file?.name||layer.text||layer.kind)
   button.setAttribute('aria-pressed',i===index)
   button.draggable=!frozen(layer)
   button.dataset.state=layer.hidden?(layer.kind==='audio'?'Muted':'Hidden'):layer.locked?'Locked':''
   button.ondragover=e=>{
    if(e.dataTransfer.types.includes('application/x-nexttrim-layer')&&!frozen(layer))e.preventDefault()
   }
   button.ondrop=e=>{
    const from=p.layers.findIndex(item=>item.id===e.dataTransfer.getData('application/x-nexttrim-layer'))
    if(from<0||from===i||frozen(layer)||frozen(p.layers[from]))return
    e.preventDefault()
    remember()
    p.layers.splice(i,0,p.layers.splice(from,1)[0])
    index=i;render();persist()
   }
   button.ondragstart=e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-nexttrim-layer',layer.id)}
   button.onclick=()=>{index=i;audio.pause();audio.currentTime=p.start+layer.start;render();select()}
   list.append(button)
   const lane=document.createElement('button')
   const name=document.createElement('span')
   name.textContent=layer.kind+' · '+(layer.file?.name||layer.text)
   lane.append(name)
   lane.setAttribute('aria-pressed',i===index)
   lane.dataset.layer=layer.id
   lane.style.setProperty('--in',100*layer.start/p.length+'%')
   lane.style.setProperty('--out',100*layer.end/p.length+'%')
   lane.dataset.kind=layer.kind
   lane.dataset.role=layer.role||layer.kind
   if(layer.kind==='audio'){
    name.textContent=(layer.role==='voice'?'Voice':layer.role==='sfx'?'SFX':'Music')+' · '+layer.file.name
    if(layer.peaks?.length){
     const wave=document.createElement('canvas')
     const peaks=layer.peaks
     wave.width=peaks.length;wave.height=30
     const ctx=wave.getContext('2d')
     ctx.fillStyle='#a6efef'
     const scale=14/Math.max(1,...peaks)
     peaks.forEach((n,x)=>ctx.fillRect(x,15-n*scale,1,Math.max(1,n*2*scale)))
     const span=layer.end-layer.start
     wave.style.width=100*duration(layer)/span+'%'
     wave.style.left=-100*(layer.offset||0)/span+'%'
     name.prepend(wave)
    }
   }
   name.dataset.state=lane.dataset.state=button.dataset.state
   lane.title=button.dataset.state||'Drag the colored region to move it. Drag either edge to trim.'
   lane.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||frozen(layer))return
    const {left,width}=lane.getBoundingClientRect()
    const {start,end,offset=0,speed=1}=layer
    const earliest=startLimit(layer),latest=endLimit(layer)
    const x=e.clientX-left,a=start/p.length*width,b=end/p.length*width
    const edge=Math.min(14,(b-a)/3)
    if(x<a-4||x>b+4)return
    const trimStart=x<=a+edge,trimEnd=x>=b-edge
    audio.pause()
    let moved=false
    lane.setPointerCapture(e.pointerId)
    lane.onpointermove=ev=>{
     if(!moved){
      if(Math.abs(ev.clientX-e.clientX)<3)return
      remember()
      moved=true
     }
     const edgeTime=p.start+(trimEnd?end:start)
     const delta=snapTime(p,edgeTime+(ev.clientX-e.clientX)/width*p.length,width,[],ev.shiftKey)-edgeTime
     if(trimStart){
      layer.start=precise(clamp(start+delta,earliest,end-.05))
      if(Number.isFinite(duration(layer)))layer.offset=Math.max(0,precise(offset+(layer.start-start)*speed))
     }else if(trimEnd)layer.end=precise(clamp(end+delta,start+.05,latest))
     else{
      layer.start=precise(clamp(start+delta,0,p.length-(end-start)))
      layer.end=precise(layer.start+end-start)
     }
     audio.currentTime=p.start+(trimEnd?layer.end-.016:layer.start)
     lane.style.setProperty('--in',100*layer.start/p.length+'%')
     lane.style.setProperty('--out',100*layer.end/p.length+'%')
     name.textContent=layer.start.toFixed(2)+'s – '+layer.end.toFixed(2)+'s'
    }
    lane.onlostpointercapture=()=>{
     lane.onpointermove=null
     if(moved){index=i;render();select();persist()}
    }
   }
   lane.onclick=()=>{
    button.click()
   }
   lanes.append(lane)
  })
  const layerActions=document.createElement('div')
  layerActions.className='layerActions'
  action('Undo layer',()=>restore(history,future)).disabled=!history.length
  action('Redo layer',()=>restore(future,history)).disabled=!future.length
  layerActions.append(...host.querySelectorAll(':scope > button'));host.append(layerActions)
  const l=p.layers[index]
  if(!l)return
  const name=document.createElement('strong')
  name.className='layerName'
  name.textContent=l.file?.name||l.text||l.kind
  host.append(name)
  const status=document.createElement('div')
  status.className='layerStatus'
  host.append(status)
  const toggle=(key,on,off)=>{
   const b=action(l[key]?off:on,()=>{
    remember()
    l[key]=!l[key]
    if(l.hidden)media[l.id]?.pause?.()
    render();persist()
   })
   b.setAttribute('aria-pressed',!!l[key])
   status.append(b)
  }
  toggle('locked','Lock','Unlock')
  toggle('hidden',l.kind==='audio'?'Mute':'Hide',l.kind==='audio'?'Unmute':'Show')
  if(frozen(l))return
  for(const [by,title] of [[-1,'Move up'],[1,'Move down']])action(title,()=>{
   remember()
   p.layers.splice(index+by,0,p.layers.splice(index,1)[0])
   index+=by;render();persist()
  }).disabled=!p.layers[index+by]||!!frozen(p.layers[index+by])
  async function copyLayer(split){
   if(p.layers.length>=12)return toast('Up to 12 additional layers')
   const at=playhead()
   if(split&&(at<l.start+.05||at>l.end-.05))return toast('Move the playhead inside this layer to split it.')
   audio.pause()
   const {start,end,file}=l
   let asset
   if(file){
    try{asset=await load(l.kind,file)}catch{return toast('Could not open this layer')}
   }
   if(!host.isConnected||p.layers.length>=12||l!==p.layers[index]||frozen(l)||document.querySelector('progress')||
      start!==l.start||end!==l.end||file!==l.file)return
   remember()
   const id=crypto.randomUUID()
   if(asset)media[id]=asset
   const next={...l,id}
   if(split){
    const fraction=(at-start)/(end-start)
    if(l.kind==='video'||l.kind==='audio')next.offset=(l.offset||0)+(at-start)*(l.speed||1)
    if(l.kind==='audio'){
     l.fadeOut=0
     next.fadeIn=0
    }else{
     l.motionOut=next.motionIn=(l.motionIn??0)+fraction*((l.motionOut??1)-(l.motionIn??0))
    }
    l.end=next.start=at
    audio.currentTime=p.start+at
   }
   p.layers.splice(++index,0,next)
   render();select();persist()
  }
  const duplicate=action('Duplicate',()=>copyLayer(false))
  duplicate.disabled=p.layers.length>=12
  duplicate.dataset.layerAction='duplicate'
  const split=action('Split layer',()=>copyLayer(true))
  split.disabled=p.layers.length>=12
  split.dataset.layerAction='split'
  action('Remove',()=>host.removeLayer(l.id)).dataset.layerAction='remove'
  layerActions.append(...host.querySelectorAll(':scope > button'))
  if(l.kind==='text'){
   control(l,'text','Text','text')
   control(l,'font','Font',['Georgia','Arial','Impact','monospace'])
   control(l,'color','Color','color')
  }else{
   action('Replace media',()=>{
    const input=document.createElement('input')
    input.type='file';input.accept=l.kind+'/*'
    input.onchange=async()=>{
     const file=input.files[0]
     if(!file||file.size>32*1024**2||!file.type.startsWith(l.kind+'/')||file.type.includes('svg'))return toast('Choose a matching file under 32 MB')
     let asset
     try{asset=await load(l.kind,file)}catch{return toast('Cannot decode this file')}
     if(!host.isConnected||!p.layers.includes(l)||frozen(l))return
     if(l.kind!=='image'&&!(asset.duration>=.05))return toast('Choose a longer clip')
     remember()
     media[l.id]?.pause?.()
     l.id=crypto.randomUUID();media[l.id]=asset;l.file=file;l.offset=0
     l.end=Math.min(l.end,endLimit(l))
     audio.pause();audio.currentTime=p.start+l.start
     render();persist()
    }
    input.click()
   })
  }
  if(l.kind==='audio'){
   if(l.role!=='voice'){
    const role=document.createElement('select')
    role.ariaLabel='Audio track type'
    role.add(new Option('Music','music'));role.add(new Option('Sound effect','sfx'))
    role.value=l.role||'music'
    role.onchange=()=>{remember();l.role=role.value;render();persist()}
    host.append(role)
   }
   control(l,'volume','Track volume',[0,100,1])
   for(const [key,label] of [['fadeIn','Fade in'],['fadeOut','Fade out']]){
    l[key]??=0
    control(l,key,label,[0,Math.min(5,(l.end-l.start)/2),.05])
    const field=host.lastElementChild
    const input=field.querySelector('input')
    const update=()=>field.firstChild.textContent=label+' · '+Number(input.value)+' s'
    input.addEventListener('input',update);update()
   }
  }
  if(l.kind==='video'){
   l.speed??=1
   control(l,'speed','Playback speed',[.25,3,.25])
   const label=host.lastElementChild
   const value=document.createElement('output')
   label.append(value)
   const rate=label.querySelector('input')
   const update=()=>value.textContent=rate.value+'×'
   rate.addEventListener('input',update);update()
  }
  if(l.kind!=='audio'){
   if(l.kind!=='text'){
    l.crop??=100
    control(l,'crop','Crop zoom',[100,300,1])
   }
   control(l,'size','Size',[5,180,1])
   control(l,'rotation','Rotation °',[-180,180,1])
   control(l,'opacity','Opacity',[0,100,1])
   control(l,'animation','Animation',['Still','Fade','Rise','Pulse'])
   control(l,'blend','Blend',['source-over','screen','multiply','overlay','lighten'])
   control(l,'effect','Effect',['none','grayscale(1)','sepia(1)','blur(4px)','contrast(1.5)'])
  }
  control(l,'start','In',[startLimit(l),l.end-.05,.01])
  control(l,'end','Out',[l.start+.05,endLimit(l),.01])
  if(l.kind!=='audio'){
   const detail=document.createElement('details')
   detail.innerHTML='<summary>Advanced · mask & keyframes</summary>'
   l.mask??='None';l.ease??='Linear';l.turn??=0;l.finishScale??=100
   for(const args of [['endX','End X',[0,100,1]],['endY','End Y',[0,100,1]],['mask','Mask',['None','Circle','Window','Reveal']],['ease','Easing',['Linear','Smooth','Ease out']],['turn','End rotation °',[-360,360,1]],['finishScale','End scale %',[10,250,1]]]){
    control(l,...args)
    detail.append(host.lastElementChild)
   }
   host.append(detail)
  }
 }
 async function add(kind,file,at=playhead(),options={}){
  audio.pause()
  if(p.layers.length>=12)return toast('Up to 12 additional layers')
  const id=crypto.randomUUID()
  if(kind!=='text'){
   if(!file||file.size>32*1024**2||!file.type.startsWith(kind+'/'))return toast('Choose a matching file under 32 MB')
   let asset
   try{asset=await load(kind,file)}catch{return toast('Cannot decode this file')}
   if(!host.isConnected||p.layers.length>=12||document.querySelector('progress'))return
   if(kind!=='image'&&!(asset.duration>=.05))return toast('Choose a longer clip')
   media[id]=asset
  }
  remember()
  const start=precise(clamp(at,0,p.length-.05))
  const end=Math.min(p.length,start+(media[id]?.duration||p.length))
  p.layers.push({id,file,kind,text:'Your text',color:'#ffffff',font:'Georgia',size:kind==='video'?100:52,x:50,y:50,endX:50,endY:50,blend:kind==='video'?'screen':'source-over',opacity:100,volume:50,animation:'Still',effect:'none',start,end})
  index=p.layers.length-1
  Object.assign(p.layers[index],options)
  audio.currentTime=p.start+start
  render();select();persist()
  if(kind==='text')host.querySelector('[data-layer-key="text"]').select()
  return true
 }
 function geometry(){
  const r=canvas.getBoundingClientRect()
  const scale=Math.min(r.width/canvas.width,r.height/canvas.height)
  const width=scale*canvas.width,height=scale*canvas.height
  return {width,height,left:r.left+(r.width-width)/2,top:r.top+(r.height-height)/2}
 }
 // Draw editing handles only over the paused Studio preview.
 canvas.decorateSelection=()=>{
  canvas.grips=[]
  if(!audio.paused||!host.closest('details')?.open)return
  const layer=p.layers[index]
  if(!layer||frozen(layer))return
  const hit=canvas.layerHits?.find(item=>item.layer===layer)
  if(!hit)return
  const ctx=canvas.getContext('2d')
  const scale=canvas.width/geometry().width
  if(!Number.isFinite(scale))return
  const transform=hit.inverse.inverse()
  const center=new DOMPoint(0,0).matrixTransform(transform)
  ctx.save()
  ctx.setTransform(transform)
  ctx.lineWidth=scale*1.4
  ctx.strokeStyle='#fff4e9'
  ctx.strokeRect(-hit.w/2,-hit.h/2,hit.w,hit.h)
  for(const [mode,x,y] of [['resize',hit.w/2,hit.h/2],['rotate',0,-hit.h/2-23*scale]]){
   const point=new DOMPoint(x,y).matrixTransform(transform)
   canvas.grips.push({mode,layer,point,center})
   ctx.fillStyle='#17171a'
   ctx.beginPath()
   ctx.arc(x,y,10*scale,0,2*Math.PI)
   ctx.fill();ctx.stroke()
   ctx.fillStyle='white'
   ctx.font='bold '+14*scale+'px Arial'
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillText(mode==='resize'?'↘':'↻',x,y)
  }
  ctx.restore()
 }
 function gripAt(e){
  const r=geometry()
  const unit=r.width/canvas.width
  return canvas.grips?.find(g=>g.layer===p.layers[index]&&!frozen(g.layer)&&Math.hypot(e.clientX-r.left-g.point.x*unit,e.clientY-r.top-g.point.y*unit)<16)
 }
 let lastTap
 canvas.pickLayer=(e,cycle=false)=>{
  const grip=gripAt(e)
  if(grip)return grip.layer
  const r=geometry()
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  if(x<0||y<0||x>1||y>1)return
  const pt=new DOMPoint(x*canvas.width,y*canvas.height)
  const hits=(canvas.layerHits||[]).filter(hit=>{
   const {x,y}=pt.matrixTransform(hit.inverse)
   return Math.abs(x)<=hit.w/2&&Math.abs(y)<=hit.h/2&&p.layers.includes(hit.layer)&&!frozen(hit.layer)
  }).reverse()
  if(!hits.length)return
  if(cycle&&hits.length>1&&(e.altKey||(lastTap&&e.timeStamp-lastTap.time<700&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<8))){
   const i=hits.findIndex(h=>h.layer===p.layers[index])
   return hits[(i+1)%hits.length].layer
  }
  return hits[0].layer
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  const l=canvas.pickLayer(e,true)
  if(!l)return
  audio.pause()
  const r=geometry(),x=l.x,y=l.y
  const grip=gripAt(e)
  const size=l.size,angle=l.rotation||0
  const centerX=grip?r.left+grip.center.x*r.width/canvas.width:0
  const centerY=grip?r.top+grip.center.y*r.height/canvas.height:0
  const dx=l.endX-x,dy=l.endY-y
  index=p.layers.indexOf(l)
  canvas.setPointerCapture(e.pointerId)
  let moved=false
  canvas.onpointermove=event=>{
   const mx=event.clientX-e.clientX,my=event.clientY-e.clientY
   if(!moved&&Math.hypot(mx,my)<3)return
   if(!moved)remember()
   moved=true
   if(grip){
    const vx=event.clientX-centerX,vy=event.clientY-centerY
    const fromX=e.clientX-centerX,fromY=e.clientY-centerY
    if(grip.mode==='resize'){
     l.size=clamp(Math.round(size*Math.hypot(vx,vy)/Math.max(1,Math.hypot(fromX,fromY))),5,180)
    }else{
     const degrees=(Math.atan2(vy,vx)-Math.atan2(fromY,fromX))*180/Math.PI
     l.rotation=Math.round((angle+degrees+540)%360-180)
    }
    return
   }
   l.x=Math.max(0,Math.min(100,x+mx/r.width*100))
   l.y=Math.max(0,Math.min(100,y+my/r.height*100))
   l.endX=Math.max(0,Math.min(100,l.x+dx))
   l.endY=Math.max(0,Math.min(100,l.y+dy))
  }
  canvas.onlostpointercapture=()=>{
   lastTap=moved||grip?null:{x:e.clientX,y:e.clientY,time:e.timeStamp}
   canvas.onpointermove=null
   canvas.onlostpointercapture=null
   render();select()
   if(moved)persist()
  }
 }
 host.onchange=()=>{host.querySelectorAll('button').forEach(b=>{if(b.textContent==='Undo layer')b.disabled=!history.length})}
 audio.volume=p.volume/100
 render()
}
