import {snapTime} from './time-grid.js'
// Cue positions are absolute song seconds. Only the visible rectangle is clipped.
export function lyricLane(lane,heading,p,a,scenes,save,toast){
 const bar=document.createElement('div')
 bar.className='cueEdit'
 bar.hidden=true
 bar.innerHTML=`<input aria-label="Edit lyric line" maxlength="500"><output></output>
 <button data-action="start">Set start</button><button data-action="end">Set end</button>
 <button data-action="words" aria-pressed="false">Words</button>
 <button data-action="undo">Undo</button><button data-action="redo">Redo</button><button data-action="delete">Delete</button>
 <button data-action="done">Done</button>`
 heading.after(bar)
 const field=bar.querySelector('input'),readout=bar.querySelector('output')
 const undo=bar.querySelector('[data-action=undo]')
 const redo=bar.querySelector('[data-action=redo]'),words=bar.querySelector('[data-action=words]')
 const strip=document.createElement('div')
 strip.className='wordStrip'
 strip.hidden=true
 strip.setAttribute('aria-label','Word timing for selected line')
 strip.setAttribute('role','group')
 bar.after(strip)
 const back=[],forward=[]
 let selected=-1,latest=p.lines,drag,wordMode=false,activeWord=-1
 const visible=l=>l&&l.end>p.start&&l.start<p.start+p.length
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
 function place(el,line){
  const start=Math.max(line.start,p.start)
  el.style.left=100*(start-p.start)/p.length+'%'
  el.style.width=100*Math.max(0,Math.min(p.start+p.length,line.end)-start)/p.length+'%'
 }
 function renderWords(line){
  const scroll=strip.scrollLeft
  strip.replaceChildren()
  activeWord=-1
  words.setAttribute('aria-pressed',wordMode)
  strip.hidden=!wordMode||!line
  if(strip.hidden)return
  const tokens=[...line.text.matchAll(/\S+/gu)]
  const span=line.end-line.start
  const times=tokens.map((_,i)=>line.wordTimes?.[i]??line.start+span*i/tokens.length)
  const group=document.createElement('div')
  group.style.minWidth=tokens.length*68+'px'
  strip.append(group)
  const note=document.createElement('small')
  note.textContent='Drag a word to time it. Double-click to edit.'
  strip.prepend(note)
  function paint(){
   for(const [i,item] of [...group.children].entries()){
    item.style.flexGrow=Math.max(.001,((times[i+1]??line.end)-times[i])/span)
    item.dataset.start=times[i]
    item.title=tokens[i][0]+' · '+(times[i]-p.start).toFixed(2)+'s'
   }
  }
  function set(i,t){
   const gap=Math.min(.02,span/(tokens.length*2))
   const min=Math.max(p.start,i?times[i-1]+gap:line.start)
   const max=Math.min(p.start+p.length-.001,(times[i+1]??line.end)-gap)
   if(max<min)return
   times[i]=clamp(t,min,max)
   a.currentTime=times[i]
   note.textContent=tokens[i][0]+' · '+(times[i]-p.start).toFixed(2)+'s'
   paint()
  }
  function apply(){
   if(line!==p.lines[selected])return
   const lines=p.lines.slice()
   lines[selected]={...line,wordTimes:times.slice()}
   commit(lines,selected)
  }
  for(const [i,token] of tokens.entries()){
   const button=document.createElement('button')
   button.textContent=token[0]
   button.disabled=times[i]>=p.start+p.length||(times[i+1]??line.end)<=p.start
   button.onclick=()=>{
    a.pause()
    a.currentTime=clamp(times[i],p.start,p.start+p.length-.001)
   }
   button.ondblclick=()=>{
    field.focus({preventScroll:true})
    field.setSelectionRange(token.index,token.index+token[0].length)
   }
   button.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();button.ondblclick();return}
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    a.pause()
    set(i,times[i]+(e.key==='ArrowRight'?1:-1)/30)
    apply()
    strip.querySelectorAll('button')[i]?.focus({preventScroll:true})
   }
   button.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    a.pause()
    const start=times[i],width=group.offsetWidth
    button.setPointerCapture(e.pointerId)
    button.onpointermove=ev=>{
     const dx=ev.clientX-e.clientX
     if(Math.abs(dx)<3&&start===times[i])return
     set(i,snapTime(p,start+dx/width*span,width*p.length/span,[],ev.shiftKey))
    }
    button.onpointercancel=()=>{times[i]=start;paint()}
    button.onlostpointercapture=()=>{
     button.onpointermove=button.onlostpointercapture=button.onpointercancel=null
     if(start!==times[i])apply()
    }
   }
   group.append(button)
  }
  paint()
  strip.scrollLeft=scroll
 }
 lane.follow=time=>{
  if(strip.hidden)return
  const buttons=strip.lastElementChild.children
  const line=p.lines[selected]
  if(!line)return
  let i=time>=line.end?-1:buttons.length-1
  while(i>=0&&Number(buttons[i].dataset.start)>time)i--
  if(activeWord===i)return
  buttons[activeWord]?.removeAttribute('aria-current')
  buttons[i]?.setAttribute('aria-current','true')
  activeWord=i
 }
 function select(index){
  if(index<0)wordMode=false
  selected=index
  const line=p.lines[index]
  const deleted=!line&&!!back.at(-1)?.deleted
  heading.hidden=!!line||deleted
  bar.hidden=!line&&!deleted
  field.disabled=!line
  if(deleted){field.value='Line deleted';readout.textContent=''}
  for(const el of bar.querySelectorAll('[data-action=start],[data-action=end],[data-action=delete]'))el.disabled=!line
  words.disabled=!line
  undo.disabled=!back.length
  redo.disabled=!forward.length
  renderWords(line)
  if(line){
   field.value=line.text
   readout.textContent=(line.start-p.start).toFixed(2)+' – '+(line.end-p.start).toFixed(2)+'s'
  }
  for(const el of lane.children)el.setAttribute('aria-pressed',Number(el.dataset.line)===index)
 }
 function commit(lines,index,remember=true){
  if(remember){
   back.push({lines:p.lines,index:selected,deleted:index<0})
   if(back.length>200)back.shift()
   forward.length=0
  }
  p.lines=lines
  const stamp=t=>{
   const ms=Math.round(t*1000)
   return '['+Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3)+']'
  }
  p.original=p.lyrics=lines.map(l=>stamp(l.start)+l.text+'\n'+stamp(l.end)).join('\n')
  p.lyricPermission=false;p.transcriptReviewed=false;p.pack=null;p.copyDraft=null
  latest=lines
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
  const same=text.split(/\s+/u).length===line.text.trim().split(/\s+/u).length
  lines[selected]=same?{...line,text}:{...line,text,wordTimes:undefined,accents:undefined}
  commit(lines,selected)
 }
 field.onchange=e=>{e.stopPropagation();changeText()}
 field.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){field.value=p.lines[selected].text;field.blur();bar.querySelector('[data-action=done]').click()}
  if(e.key==='Enter'&&!e.isComposing){changeText();field.blur()}
 }
 function adjust(index,mode,delta){
  const lines=p.lines.slice(),r=lines[index],prev=lines[index-1],next=lines[index+1]
  const min=Math.min(.1,r.end-r.start)
  // Use the gap first, then shorten only the neighbour touched by the drag.
  const before=prev&&visible(prev)&&prev.end<=r.start+.001
  const after=next&&visible(next)&&next.start>=r.end-.001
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
  if(action==='done'){back.length=forward.length=0;return select(-1)}
  if(action==='words'&&line){wordMode=!wordMode;return renderWords(line)}
  if(action==='undo'||action==='redo'){
   const [from,to]=action==='undo'?[back,forward]:[forward,back]
   if(!from.length)return
   const {lines,index}=from.pop()
   to.push({lines:p.lines,index:selected,deleted:index<0})
   return commit(lines,index,false)
  }
  if(!line)return
  if(action==='delete'){
   const lines=p.lines.slice();lines.splice(selected,1)
   return commit(lines,-1)
  }
  const lines=adjust(selected,action,a.currentTime-line[action])
  if(lines)commit(lines,selected)

 }
 lane.render=()=>{
  drag=null
  if(latest!==p.lines){latest=p.lines;back.length=forward.length=0;wordMode=false}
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
    const edge=drag.mode==='end'?line.end:line.start
    delta=snapTime(p,edge+delta,drag.width,[],e.shiftKey)-edge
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
    else if(!moved&&e.pointerType==='mouse')field.focus({preventScroll:true})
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
