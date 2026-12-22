const posters=new WeakMap()
// Snapshot once while decoded, never seek the playing element to make tiles.
export function poster(asset){
 if(posters.has(asset))return posters.get(asset)
 if(!asset||asset.readyState<2)return
 const canvas=document.createElement('canvas')
 const ratio=(asset.videoWidth||asset.naturalWidth)/(asset.videoHeight||asset.naturalHeight)
 canvas.width=Math.max(1,Math.round(180*Math.min(1,ratio)))
 canvas.height=Math.max(1,Math.round(180/Math.max(1,ratio)))
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(asset,0,0,canvas.width,canvas.height)
 if(!ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data[3])return
 posters.set(asset,canvas)
 return canvas
}
export function thumbnail(canvas,asset){
 const frame=poster(asset)
 if(!frame)return
 const scale=Math.max(canvas.width/frame.width,canvas.height/frame.height)
 const w=frame.width*scale,h=frame.height*scale
 canvas.getContext('2d').drawImage(frame,(canvas.width-w)/2,(canvas.height-h)/2,w,h)
}

// Clip weights are fractions of the soundtrack. Leave existing in/out points
// alone on append. Fitting to a full soundtrack is an explicit editing action.
export function appendMedia(p,items,durations,fit=false){
 const remaining=items.reduce((time,c)=>time-c.weight*p.length,p.length)
 const capacity=fit?Math.max(1,p.length/Math.max(1,items.length+durations.length)):remaining/durations.length
 const added=durations.map((d,i)=>({
  main:true,source:(items.length+i)%4,image:crypto.randomUUID(),
  weight:Math.min(d,5,capacity)/p.length,zoomTo:100,transition:'cut'
 }))
 const result=[...items,...added]
 return fit?fitMedia(result):result
}
export function fitMedia(items){
 const total=items.reduce((sum,c)=>sum+c.weight,0)
 return items.map(c=>{
  const weight=c.weight/total
  // Stretch the selected source interval to the new edit, preserving its
  // in point. Avoid looping the opening frames on a modest slowdown.
  const speed=(c.speed||1)*total
  return c.main&&speed>=.25&&speed<=3?{...c,weight,speed}:{...c,weight}
 })
}
export function mediaPlan(p){
 let at=p.start
 return p.timeline.map((clip,i)=>{
  const next=at+clip.weight*p.length
  const scene={at,next,clip,visual:clip.visual,variation:0,role:'Clip '+(i+1),source:clip.source,world:0}
  at=next
  return scene
 })
}
export function footage(c,p,time,asset,scene,voice=false){
 const {width:w,height:h}=c.canvas
 const {clip,at,next}=scene
 const sw=asset?.videoWidth||asset?.naturalWidth,sh=asset?.videoHeight||asset?.naturalHeight
 if(!sw||!sh||asset.readyState<2)return false
 const u=Math.max(0,Math.min(1,(time-at)/(next-at)))
 const f=clip.curve==='Linear'?u:clip.curve==='Ease out'?1-(1-u)**3:u*u*(3-2*u)
 const from=clip.zoomFrom??100,to=clip.zoomTo??(voice?107:100)
 const zoom=1+((from+(to-from)*f)/100-1)*(voice?(p.intensity??65)/65:1)
 const scale=Math.max(w/sw,h/sh)*zoom
 const width=sw*scale,height=sh*scale
 c.fillStyle='#100f13'
 c.fillRect(0,0,w,h)
 c.drawImage(asset,(w-width)*(clip.focus??50)/100,(h-height)/2,width,height)
 const span=Math.min((next-at)/2,(p.transitionMs??350)/1000)
 const progress=(time-at)/span
 if(progress>=0&&progress<1&&at>p.start){
  c.save()
  c.fillStyle=clip.transition==='flash'?'#ffe0c7':'#080810'
  if(clip.transition==='wipe')c.fillRect(w*progress,0,w,h)
  if(['flash','dissolve'].includes(clip.transition)){
   c.globalAlpha=clip.transition==='flash'?.55*(1-progress)**4:1-progress
   c.fillRect(0,0,w,h)
  }
  c.restore()
 }
 return true
}
export function drawMedia(c,p,time,images){
 const scene=mediaPlan(p).findLast(s=>s.at<=time)||mediaPlan(p)[0]
 if(!footage(c,p,time,images['clip:'+scene.visual],scene))return
 const line=p.format==='Lyric'&&p.lines.find(l=>time>=l.start&&time<l.end)
 if(!line)return
 const {width:w,height:h}=c.canvas
 const size=Math.min(w,h)*.068*(p.textScale??100)/100
 c.save()
 c.font='800 '+size+'px '+(p.font&&p.font!=='Auto'?p.font:'Arial')+', sans-serif'
 c.textBaseline='middle';c.textAlign='center'
 c.shadowColor='#000';c.shadowBlur=size*.17;c.shadowOffsetY=size*.04
 c.fillStyle='#fff'
 const words=line.text.trim().split(/\s+/)
 const rows=['']
 for(const word of words){
  const next=(rows.at(-1)+' '+word).trim()
  if(rows.at(-1)&&c.measureText(next).width>w*.88)rows.push(word)
  else rows[rows.length-1]=next
 }
 rows.forEach((row,i)=>c.fillText(row,w/2,h*(p.textY??70)/100+(i-(rows.length-1)/2)*size*1.1,w*.9))
 c.restore()
}
