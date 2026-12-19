import {seek} from './footage.js'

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

export function paintLayers(c,project,elapsed,media,pulse=0){
 const {width,height}=c.canvas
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
  if(layer.kind==='audio'||elapsed<layer.start||elapsed>=layer.end||layer.hidden)continue
  const progress=(elapsed-layer.start)/(layer.end-layer.start)
  const q=layer.ease==='Smooth'?progress*progress*(3-2*progress):layer.ease==='Ease out'?1-(1-progress)**3:progress
  const x=layer.x+(layer.endX-layer.x)*q
  const y=layer.y+(layer.endY-layer.y)*q
  const scale=layer.size/100*(1+((layer.finishScale??100)/100-1)*q)
  const asset=media[layer.id]
  c.save()
  c.translate(x*width/100,y*height/100)
  c.rotate((layer.turn||0)*q*Math.PI/180)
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
   c.fillText(layer.text,0,0,width*.98)
  }else if(asset&&(!asset.videoWidth||elapsed-layer.start<asset.duration)){
   const w=width*scale
   const h=w*(asset.videoHeight||asset.height)/(asset.videoWidth||asset.width)
   c.drawImage(asset,-w/2,-h/2,w,h)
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
 c.font='500 '+size+'px Arial, sans-serif'
 c.textAlign='right'
 c.textBaseline='alphabetic'
 c.fillStyle='rgba(255,255,255,.82)'
 c.shadowColor='rgba(0,0,0,.95)'
 c.shadowBlur=size*.24
 c.shadowOffsetY=size*.08
 c.fillText('Made with NextTrim',width-size*1.25,height-size*(project.credit ? .63 : 1.1))
 c.restore()
}

export async function syncLayers(project,media,elapsed,playing,rendering=false){
 const seeks=[]
 for(const layer of project.layers||[]){
  if(!['audio','video'].includes(layer.kind))continue
  const element=media[layer.id]
  if(!element)continue
  const t=elapsed-layer.start
  if(layer.hidden||t<0||elapsed>=layer.end||t>=element.duration){
   element.pause()
   continue
  }
  if(rendering){
   element.pause()
   if(layer.kind==='video')seeks.push(seek(element,t))
  }else{
   element.volume=layer.volume/100
   if(!element.seeking&&Math.abs(element.currentTime-t)>(playing ? .13 : .025))element.currentTime=t
   if(playing&&element.paused)element.play().catch(()=>{})
   if(!playing&&!element.paused)element.pause()
  }
 }
 if(seeks.length)await Promise.all(seeks)
}

export function fadeLevel(p,elapsed){
 const up=Math.min(p.length/2,p.fadeIn||0),down=Math.min(p.length/2,p.fadeOut||.35)
 return Math.max(0,Math.min(1,up?elapsed/up:1,(p.length-elapsed)/down))
}
export async function soundtrack(p){
 const extras=(p.layers||[]).filter(l=>l.kind==='audio'&&!l.hidden&&l.start<p.length)
 if(!p.fadeIn&&!p.fadeOut&&!extras.length&&(p.volume??100)===100)return {song:p.song,start:p.start}
 const rate=44100
 const ctx=new OfflineAudioContext(2,Math.ceil(rate*p.length),rate)
 async function add(blob,volume,start,offset,duration,main=false){
  const source=ctx.createBufferSource()
  source.buffer=await ctx.decodeAudioData(await blob.arrayBuffer())
  const gain=ctx.createGain()
  gain.gain.value=volume/100
  if(main&&p.fadeIn){
   gain.gain.setValueAtTime(0,0)
   gain.gain.linearRampToValueAtTime(volume/100,Math.min(duration/2,p.fadeIn))
  }
  if(main&&p.fadeOut){
   gain.gain.setValueAtTime(volume/100,duration-Math.min(duration/2,p.fadeOut))
   gain.gain.linearRampToValueAtTime(0,duration)
  }
  source.connect(gain).connect(ctx.destination)
  source.start(start,offset,duration)
 }
 await add(p.song,p.volume??100,0,p.start,p.length,true)
 for(const l of extras)await add(l.file,l.volume,l.start,0,l.end-l.start)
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
 host.importLayer=(kind,file)=>add(kind,file)
 host.removeLayer=id=>{
  const n=p.layers.findIndex(l=>l.id===id)
  if(n<0)return
  remember()
  media[id]?.pause?.()
  p.layers.splice(n,1)
  index=p.layers.length-1
  render();persist()
 }
 const snapshot=()=>p.layers.map(layer=>({...layer}))
 function remember(){
  history.push(snapshot())
  if(history.length>20)history.shift()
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
   if(obj===p)el.ariaLabel=title
   el.value=obj[key]
   el.onfocus=()=>{if(obj!==p)remember()}
   el.oninput=()=>{
    const value=el.type==='range'?+el.value:el.value
    if(key==='start'&&value>=obj.end||key==='end'&&value<=obj.start){el.value=obj[key];return}
    obj[key]=value
    if(key==='start'||key==='end')label.firstChild.textContent=title+' '+value+'s'
    if(obj===p){audio.volume=value/100;const level=document.querySelector('#mix-volume');if(level)level.value=value}
   }
   el.onchange=()=>{persist();if(['start','end','text'].includes(key))render()}
   label.append(el)
   host.append(label)
  }
  control(p,'volume','Song volume',[0,100,1])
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
  const batch=document.createElement('input')
  batch.id='batch';batch.type='file';batch.accept='audio/*,video/*,image/*';batch.multiple=true
  const drop=document.createElement('label')
  drop.textContent='Drop or choose multiple layers'
  drop.className='batchDrop'
  drop.append(batch);host.append(drop)
  async function importFiles(files){
   for(const file of Array.from(files)){
    const kind=file.type.split('/')[0]
    if(!['audio','image','video'].includes(kind)||file.type.includes('svg')){toast('Select audio, video or raster images');continue}
    await add(kind,file)
   }
  }
  batch.onchange=()=>importFiles(batch.files)
  drop.ondragover=e=>e.preventDefault()
  drop.ondrop=e=>{e.preventDefault();importFiles(e.dataTransfer.files)}
  const lanes=document.querySelector('#lanes')
  lanes.replaceChildren()
  const list=document.createElement('div')
  list.className='layerRows'
  host.append(list)
  p.layers.forEach((layer,i)=>{
   const button=document.createElement('button')
   button.textContent=(i+1)+' · '+(layer.file?.name||layer.text||layer.kind)
   button.setAttribute('aria-pressed',i===index)
   button.onclick=()=>{index=i;audio.currentTime=p.start+Math.min(layer.start,p.length);render()}
   list.append(button)
   const lane=document.createElement('button')
   lane.textContent=layer.kind+' · '+(layer.file?.name||layer.text)
   lane.style.setProperty('--in',100*layer.start/p.length+'%')
   lane.style.setProperty('--out',100*layer.end/p.length+'%')
   lane.dataset.kind=layer.kind
   lane.title='Drag the colored region to move it. Drag either edge to trim.'
   lane.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    const {left,width}=lane.getBoundingClientRect()
    const {start,end}=layer
    const x=e.clientX-left,a=start/p.length*width,b=end/p.length*width
    const edge=Math.min(14,(b-a)/3)
    if(x<a-4||x>b+4)return
    const trimStart=x<=a+edge,trimEnd=x>=b-edge
    let moved=false
    lane.setPointerCapture(e.pointerId)
    lane.onpointermove=ev=>{
     if(!moved){
      if(Math.abs(ev.clientX-e.clientX)<3)return
      remember()
      moved=true
     }
     const delta=Math.round((ev.clientX-e.clientX)/width*p.length*20)/20
     const clamp=(n,min,max)=>+Math.min(max,Math.max(min,n)).toFixed(3)
     if(trimStart)layer.start=clamp(start+delta,0,end-.05)
     else if(trimEnd)layer.end=clamp(end+delta,start+.05,p.length)
     else{
      layer.start=clamp(start+delta,0,p.length-(end-start))
      layer.end=+(layer.start+end-start).toFixed(3)
     }
     lane.style.setProperty('--in',100*layer.start/p.length+'%')
     lane.style.setProperty('--out',100*layer.end/p.length+'%')
     lane.textContent=layer.start.toFixed(2)+'s – '+layer.end.toFixed(2)+'s'
    }
    lane.onlostpointercapture=()=>{
     lane.onpointermove=null
     if(moved){index=i;render();persist()}
    }
   }
   lane.onclick=()=>{
    host.parentElement.open=true
    button.click()
    host.scrollIntoView({block:'nearest'})
   }
   lanes.append(lane)
  })
  action('Undo layer',()=>restore(history,future)).disabled=!history.length
  action('Redo layer',()=>restore(future,history)).disabled=!future.length
  const l=p.layers[index]
  if(!l)return
  action('Move up',()=>{
   remember()
   p.layers.splice(index-1,0,p.layers.splice(index,1)[0])
   index--;render();persist()
  }).disabled=index===0
  action('Remove',()=>host.removeLayer(l.id))
  control(l,'start','In',[0,p.length,.05])
  control(l,'end','Out',[0,p.length,.05])
  if(l.kind==='audio')control(l,'volume','Track volume',[0,100,1])
  else{
   if(l.kind==='text'){
    control(l,'text','Text','text')
    control(l,'font','Font',['Georgia','Arial','Impact','monospace'])
    control(l,'color','Color','color')
   }
   control(l,'size','Size',[5,180,1])
   control(l,'opacity','Opacity',[0,100,1])
   control(l,'animation','Animation',['Still','Fade','Rise','Pulse'])
   control(l,'blend','Blend',['source-over','screen','multiply','overlay','lighten'])
   control(l,'effect','Effect',['none','grayscale(1)','sepia(1)','blur(4px)','contrast(1.5)'])
   control(l,'endX','End X',[0,100,1])
   control(l,'endY','End Y',[0,100,1])
   const detail=document.createElement('details')
   detail.innerHTML='<summary>Advanced · mask & keyframes</summary>'
   l.mask??='None';l.ease??='Linear';l.turn??=0;l.finishScale??=100
   for(const args of [['mask','Mask',['None','Circle','Window','Reveal']],['ease','Easing',['Linear','Smooth','Ease out']],['turn','End rotation °',[-360,360,1]],['finishScale','End scale %',[10,250,1]]]){
    control(l,...args)
    detail.append(host.lastElementChild)
   }
   host.append(detail)
  }
 }
 async function add(kind,file){
  if(p.layers.length>=12)return toast('Up to 12 additional layers')
  const id=crypto.randomUUID()
  if(kind!=='text'){
   if(!file||file.size>32*1024**2||!file.type.startsWith(kind+'/'))return toast('Choose a matching file under 32 MB')
   try{media[id]=await load(kind,file)}catch{return toast('Cannot decode this file')}
   if(!host.isConnected)return
  }
  remember()
  p.layers.push({id,file,kind,text:'Your text',color:'#ffffff',font:'Georgia',size:kind==='video'?100:52,x:50,y:50,endX:50,endY:50,blend:kind==='video'?'screen':'source-over',opacity:100,volume:50,animation:'Still',effect:'none',start:0,end:p.length})
  index=p.layers.length-1
  render();persist()
 }
 canvas.onpointerdown=e=>{
  const l=p.layers[index]
  if(!l||l.kind==='audio'||!host.parentElement.open)return
  remember()
  canvas.setPointerCapture(e.pointerId)
  const dx=l.endX-l.x,dy=l.endY-l.y
  const move=event=>{
   const rect=canvas.getBoundingClientRect()
   l.x=Math.max(0,Math.min(100,(event.clientX-rect.left)/rect.width*100))
   l.y=Math.max(0,Math.min(100,(event.clientY-rect.top)/rect.height*100))
   l.endX=Math.max(0,Math.min(100,l.x+dx))
   l.endY=Math.max(0,Math.min(100,l.y+dy))
  }
  move(e)
  canvas.onpointermove=move
  canvas.onlostpointercapture=()=>{canvas.onpointermove=null;render();persist()}
 }
 host.onchange=()=>{host.querySelectorAll('button').forEach(b=>{if(b.textContent==='Undo layer')b.disabled=!history.length})}
 audio.volume=p.volume/100
 render()
}
