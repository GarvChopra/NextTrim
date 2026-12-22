// Timeline values are absolute song seconds. Only layer times are clip-relative.
export function snapTime(p,time,width,edges=[],bypass=false){
 if(bypass||!width)return time
 let nearest=time,distance=Math.min(.055,8*p.length/width)
 const consider=t=>{
  const gap=Math.abs(t-time)
  if(gap<distance&&t>=p.start&&t<=p.start+p.length){nearest=t;distance=gap}
 }
 for(const t of p.markers||[])consider(t)
 for(const t of edges)consider(t)
 const offset=(p.beatOffset||0)/1000
 for(const t of p.analysis.beats||[])consider(t+offset)
 return nearest
}

export function timeGrid({p,a,scroll,lanes,shots,change}){
 const ruler=document.createElement('div')
 ruler.className='timeRuler'
 ruler.title='Drag to seek · Double-click to mark · Shift skips snapping'
 ruler.setAttribute('aria-label','Timeline ruler')
 ruler.setAttribute('role','group')
 const head=document.createElement('div')
 head.className='timeNeedle'
 lanes.prepend(ruler)
 lanes.append(head)
 const mark=document.createElement('button')
 mark.id='markTime'
 mark.title='Add or remove marker (M)'
 mark.setAttribute('aria-label',mark.title)
 mark.textContent='◇ Mark'
 const clamp=t=>Math.max(p.start,Math.min(p.start+p.length-.001,t))
 const seek=t=>{a.pause();a.currentTime=clamp(t)}
 const pos=t=>100*(t-p.start)/p.length+'%'
 const stamp=t=>{
  const frame=Math.max(0,Math.round((t-p.start)*30))
  const seconds=Math.floor(frame/30)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+(frame%30?'·'+String(frame%30).padStart(2,'0'):'')
 }
 function toggle(t){
  const marks=[...(p.markers||[])]
  const i=marks.findIndex(m=>Math.abs(m-t)<1/60)
  if(i>=0)marks.splice(i,1)
  else marks.push(t)
  change(p.timeline,undefined,marks.sort((a,b)=>a-b))
 }
 mark.onclick=()=>toggle(clamp(a.currentTime))
 const at=e=>{
  const r=ruler.getBoundingClientRect()
  const exact=p.start+(e.clientX-r.left)*p.length/r.width
  return clamp(snapTime(p,exact,r.width,edges,e.shiftKey))
 }
 let edges=[],lastKey='',lastMarks
 function refresh(list=shots()){
  edges=list.map(s=>s.at)
  lastKey=''
  update(a.currentTime)
 }
 function update(t){
  const w=lanes.offsetWidth,view=scroll.clientWidth
  if(!view||!w)return
  const page=Math.floor(scroll.scrollLeft/view)
  head.style.left=pos(clamp(t))
  const key=[w,view,page,p.start,p.length].join('/')
  if(lastKey===key&&lastMarks===p.markers)return
  lastKey=key;lastMarks=p.markers
  // Bound the tick count to the viewport, including at single-frame zoom.
  const from=Math.max(0,(page-1)*view/w)*p.length
  const to=Math.min(1,(page+3)*view/w)*p.length
  const step=[1,2,5,10,15,30,60,150,300,450,900,1800,3600,9000,18000].find(n=>n*w/(30*p.length)>=79)||18000
  const fragment=document.createDocumentFragment()
  for(let f=Math.ceil(from*30/step)*step;f<to*30;f+=step){
   const tick=document.createElement('span')
   tick.style.left=pos(p.start+f/30)
   tick.textContent=stamp(p.start+f/30)
   fragment.append(tick)
  }
  for(const time of p.markers||[]){
   if(time-p.start<from||time-p.start>=to)continue
   const pin=document.createElement('button')
   pin.style.left=pos(time)
   pin.title='Jump to '+stamp(time)+' · Press M to remove'
   pin.ariaLabel='Marker '+stamp(time)
   pin.textContent='◆'
   pin.onclick=()=>seek(time)
   fragment.append(pin)
  }
  ruler.replaceChildren(fragment)
 }
 ruler.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||e.target.closest('button'))return
  ruler.setPointerCapture(e.pointerId)
  seek(at(e))
 }
 ruler.onpointermove=e=>{if(ruler.hasPointerCapture(e.pointerId))seek(at(e))}
 ruler.ondblclick=e=>{if(!e.target.closest('button'))toggle(at(e))}
 scroll.addEventListener('scroll',()=>update(a.currentTime),{passive:true})
 return {update,refresh,mark,seek}
}
