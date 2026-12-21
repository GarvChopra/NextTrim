// Cue positions are absolute song seconds. Only the visible rectangle is clipped.
export function lyricLane(lane,heading,p,a,scenes,save,toast){
 const bar=document.createElement('div')
 bar.className='cueEdit'
 bar.hidden=true
 bar.innerHTML=`<input aria-label="Edit lyric line" maxlength="500"><output></output>
 <button data-action="start">Start here</button><button data-action="end">End here</button>
 <button data-action="undo">Undo</button><button data-action="delete">Delete</button>
 <button data-action="done">Done</button>`
 heading.after(bar)
 const field=bar.querySelector('input'),readout=bar.querySelector('output')
 const undo=bar.querySelector('[data-action=undo]')
 let selected=-1,previous,drag
 const visible=l=>l&&l.end>p.start&&l.start<p.start+p.length
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
 function place(el,line){
  const start=Math.max(line.start,p.start)
  el.style.left=100*(start-p.start)/p.length+'%'
  el.style.width=100*Math.max(0,Math.min(p.start+p.length,line.end)-start)/p.length+'%'
 }
 function select(index){
  selected=index
  const line=p.lines[index]
  const deleted=!!previous?.deleted&&!line
  heading.hidden=!!line||deleted
  bar.hidden=!line&&!deleted
  field.disabled=!line
  if(deleted){field.value='Line deleted';readout.textContent=''}
  for(const el of bar.querySelectorAll('[data-action=start],[data-action=end],[data-action=delete]'))el.disabled=!line
  undo.disabled=!previous
  if(line){
   field.value=line.text
   readout.textContent=(line.start-p.start).toFixed(2)+' – '+(line.end-p.start).toFixed(2)+'s'
  }
  for(const el of lane.children)el.setAttribute('aria-pressed',Number(el.dataset.line)===index)
 }
 function commit(lines,index,remember=true){
  if(remember)previous={lines:p.lines,index:selected,deleted:index<0}
  p.lines=lines
  const stamp=t=>{
   const ms=Math.round(t*1000)
   return '['+Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3)+']'
  }
  p.original=p.lyrics=lines.map(l=>stamp(l.start)+l.text+'\n'+stamp(l.end)).join('\n')
  p.lyricPermission=false;p.transcriptReviewed=false;p.pack=null;p.copyDraft=null
  if(previous)previous.after=lines
  selected=index
  scenes()
  save(p).catch(()=>toast('Could not save lyrics. Check device storage.'))
 }
 function changeText(){
  const line=p.lines[selected],text=field.value.trim()
  if(!line)return
  if(!text){field.value=line.text;return}
  if(text===line.text)return
  const lines=p.lines.slice()
  lines[selected]={...line,text,wordTimes:undefined,accents:undefined}
  commit(lines,selected)
 }
 field.onchange=e=>{e.stopPropagation();changeText()}
 field.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){field.value=p.lines[selected].text;previous=null;select(-1)}
  if(e.key==='Enter'&&!e.isComposing){changeText();field.blur()}
 }
 function adjust(index,mode,delta){
  const lines=p.lines.slice(),r=lines[index],prev=lines[index-1],next=lines[index+1]
  const min=Math.min(.1,r.end-r.start)
  // Share a touching boundary with the adjacent cue instead of overlapping it.
  const before=prev&&visible(prev)&&Math.abs(prev.end-r.start)<.001
  const after=next&&visible(next)&&Math.abs(next.start-r.end)<.001
  const lo=Math.min(r.start,Math.max(p.start,before?prev.start+.1:prev?.end??0))
  const hi=Math.max(r.end,Math.min(p.start+p.length,after?next.end-.1:next?.start??p.analysis.duration))
  const d=clamp(delta,mode==='end'?r.start+min-r.end:lo-r.start,mode==='start'?r.end-min-r.start:hi-r.end)
  const start=r.start+(mode==='end'?0:d),end=r.end+(mode==='start'?0:d)
  if(start===r.start&&end===r.end)return
  function retime(i,start,end){
   const old=lines[i]
   const wordTimes=old.wordTimes?.map(t=>start+(t-old.start)*(end-start)/(old.end-old.start))
   lines[i]={...old,start,end,wordTimes}
  }
  retime(index,start,end)
  if(before&&start<prev.end)retime(index-1,prev.start,start)
  if(after&&end>next.start)retime(index+1,end,next.end)
  return lines
 }
 bar.onclick=e=>{
  const action=e.target.dataset.action,line=p.lines[selected]
  if(!action)return
  if(action==='done'){previous=null;return select(-1)}
  if(action==='undo'&&previous){
   const {lines,index}=previous
   previous=null
   return commit(lines,index,false)
  }
  if(!line)return
  if(action==='delete'){
   const lines=p.lines.slice();lines.splice(selected,1)
   return commit(lines,-1)
  }
  const lines=adjust(selected,action,a.currentTime-line[action])
  if(lines)commit(lines,selected)
  else toast('Trim the adjacent line first to make room.')
 }
 lane.render=()=>{
  drag=null
  if(previous&&previous.after!==p.lines)previous=null
  lane.replaceChildren()
  for(const [index,line] of p.lines.entries()){
   if(!visible(line))continue
   const cue=document.createElement('button')
   cue.dataset.line=index
   cue.title='Tap to edit · Drag to move · Drag ends to trim'
   cue.innerHTML='<i data-edge="start"></i><span></span><i data-edge="end"></i>'
   cue.querySelector('span').textContent=line.text
   place(cue,line)
   function activate(){
    a.pause()
    if(a.currentTime<line.start||a.currentTime>=line.end)a.currentTime=Math.max(p.start,line.start)
    select(index)
   }
   cue.onclick=e=>{if(!e.detail){activate();field.focus()}}
   cue.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    if(document.activeElement===field)field.blur()
    if(!cue.isConnected)return
    const mode=e.target.dataset.edge||'move'
    cue.setPointerCapture(e.pointerId)
    activate()
    drag={x:e.clientX,mode,width:lane.getBoundingClientRect().width}
   }
   cue.onpointermove=e=>{
    if(!drag||!cue.hasPointerCapture(e.pointerId))return
    const dx=e.clientX-drag.x
    if(!drag.moved&&Math.abs(dx)<3)return
    drag.moved=true
    let delta=dx*p.length/drag.width
    // Keep vocals tied to absolute song time. Shift bypasses the small snap window.
    if(!e.shiftKey&&drag.mode!=='move'){
     const edge=line[drag.mode]
     const target=edge+delta,offset=(p.beatOffset||0)/1000
     let distance=Math.min(.055,4*p.length/drag.width)
     for(const beat of p.analysis.beats||[]){
      const d=Math.abs(beat+offset-target)
      if(d<distance){distance=d;delta=beat+offset-edge}
     }
    }
    drag.lines=adjust(index,drag.mode,delta)
    const next=drag.lines?.[index]||line
    for(const el of lane.children){
     const i=Number(el.dataset.line)
     if(Math.abs(i-index)<=1)place(el,drag.lines?.[i]||p.lines[i])
    }
    readout.textContent=(next.start-p.start).toFixed(2)+' – '+(next.end-p.start).toFixed(2)+'s'
    a.currentTime=clamp(drag.mode==='end'?next.end-.01:next.start,p.start,p.start+p.length-.001)
   }
   cue.onpointerup=e=>{
    if(!drag)return
    const {lines,moved}=drag
    drag=null
    if(lines)commit(lines,index)
    else if(moved)toast('Trim a line first to make space for moving it.')
    else if(e.pointerType==='mouse')field.focus({preventScroll:true})
   }
   cue.onlostpointercapture=()=>{if(drag){drag=null;lane.render()}}
   lane.append(cue)
  }
  select(visible(p.lines[selected])?selected:-1)
  const label=p.lines.length?'Sync lyrics ('+p.lines.length+')':'+ Lyrics'
  document.querySelector('#timing').textContent=label
  const quick=document.querySelector('#studioLyrics')
  if(quick)quick.textContent=p.lines.length?'Edit lyrics':'+ Lyrics'
 }
}
