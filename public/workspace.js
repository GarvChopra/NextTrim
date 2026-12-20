import {verseDemo} from './verse.js'
import {lyricLane} from './lyric-lane.js'
import {ask} from './decision.js'
import {studioLyrics} from './studio-lyrics.js'
import {warmShot} from './cinema.js'
import {creatorAsset,creatorSongs} from './creator-assets.js'
import {artControls} from './collection.js'
import {counters} from './account.js'
import {editions,editionOptions} from './editions.js'
import {templates,data,asset,authorize} from './library.js'
import {draw,plan} from './motion.js'
import {reels,modes,interpret} from './reels.js'

export function workspace({p,a,demo,media,images,save,toast,scenes,change,clips,generate,sync,editor,analyze,parse}){
 const root=document.querySelector('.edit'),$=s=>root.querySelector(s)
 const layout=$('.editor'),left=layout.firstElementChild,right=layout.lastElementChild
 const tools=$('#stack'),type=$('#typography'),stage=$('.stage')
 const bar=root.firstElementChild
 const undo=$('#undo'),redo=$('#redo')
 bar.querySelector('.row').prepend(undo,redo)
 undo.title=undo.ariaLabel='Undo timeline change'
 redo.title=redo.ariaLabel='Redo timeline change'
 bar.insertAdjacentHTML('afterbegin','<button id=collapse title="Toggle asset panel" aria-label="Toggle asset panel">☰</button>')
 $('#collapse').onclick=()=>layout.classList.toggle('compact')
 right.insertAdjacentHTML('afterbegin','<div id=context hidden></div>')
 left.insertAdjacentHTML('afterbegin','<div id=toolbox></div>')
 const dials=document.createElement('div');dials.innerHTML=artControls(p);dials.hidden=!p.design;right.prepend(dials)
 dials.oninput=e=>{p[e.target.dataset.key]=+e.target.value;if(e.target.dataset.key==='tempoScale'&&!p.timeline)scenes();save()}
 const context=$('#context')
 const open=panel=>{panel.open=true;panel.scrollIntoView({block:'nearest'})}
 function previewButtons(host,options,choose){
  host._observer?.disconnect()
  host.replaceChildren()
  const observer=host._observer=new IntersectionObserver(rows=>{for(const row of rows)if(row.isIntersecting){row.target.paintStill();observer.unobserve(row.target)}})
  for(const option of options){
   const btn=document.createElement('button'),cv=document.createElement('canvas')
   cv.width=216;cv.height=150
   btn.append(cv,option.title)
   btn.className='lookTile'
   btn.setAttribute('aria-pressed',!!option.active)
   host.append(btn)
   const chooseTemplate=async()=>{
    const pending=root.querySelector('.lookTile[aria-busy=true]')
    if(pending===btn)return
    pending?.removeAttribute('aria-busy')
    btn.setAttribute('aria-busy','true')
    try{await choose(option)}finally{btn.removeAttribute('aria-busy')}
   }
   const draft={...p,...option.patch,layers:[],overlay:'',lines:p.lines.length?p.lines:[{start:p.start,end:p.start+p.length,text:p.title}]}
   if(option.item?.genre==='Lyrics only'&&!p.lines.some(l=>l.end>p.start&&l.start<p.start+p.length)){
    draft.lines=verseDemo(p.length).map(l=>({...l,start:l.start+p.start,end:l.end+p.start}))
   }
   const paint=t=>draw(cv,draft,p.start+t%p.length,images)
   if(option.patch.design){
    const trailer=document.createElement('video')
    trailer.preload='none'
    btn.paintStill=()=>{trailer.poster='/prints/'+option.patch.design+'.webp'}
    observer.observe(btn)
    trailer.muted=true;trailer.loop=true;trailer.playsInline=true
    trailer.src='/trailers/'+option.patch.design+'.mp4'
    cv.replaceWith(trailer)
    btn.onclick=chooseTemplate
    btn.onpointerenter=()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)trailer.play().catch(()=>{})}
    btn.onpointerleave=()=>trailer.pause()
    continue
   }
   btn.paintStill=()=>paint(option.time??1);observer.observe(btn)
   let raf
   btn.onpointerenter=()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const origin=performance.now()
    let last=0
    function tick(now){
     if(!btn.isConnected||!btn.matches(':hover'))return
     if(now-last>64){paint(option.patch.transition&&option.time?Math.max(0,option.time-.35)+(now-origin)/1000%1.3:.4+(now-origin)/1000);last=now}
     raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
   }
   btn.onpointerleave=()=>{cancelAnimationFrame(raf);paint(option.time??1)}
   btn.onclick=()=>{
    if(btn.dataset.template)return chooseTemplate()
    choose(option)
    for(const child of host.children)child.setAttribute('aria-pressed',child===btn)
   }
  }
 }
 function refresh(){
  for(const tile of root.querySelectorAll('[data-template]'))tile.setAttribute('aria-pressed',tile.dataset.template===(p.design||p.marketTemplate))
  for(const el of root.querySelectorAll('[data-key]'))if(p[el.dataset.key]!=null)el.value=p[el.dataset.key]
  $('#worlds').hidden=p.style!=='Anime Cinematic'
  $('#worlds').dataset.scene=p.anime
  for(const el of root.querySelectorAll('[data-f]')){
   el.classList.toggle('active',el.dataset.f===p.format)
   draw(el.querySelector('canvas'),{...p,layers:[],format:el.dataset.f},p.start+.74,images)
  }
  for(const tile of root.querySelectorAll('[data-pick]'))tile.setAttribute('aria-pressed',tile.dataset.value===p[tile.dataset.pick])
  scenes();save()
 }
 function apply(patch){
  if(!patch.design&&patch.arrangement!=='Type'&&patch.format==='Lyric'&&!p.lines.length)return addWords(patch)
  Object.assign(p,patch)
  dials.hidden=!p.design;dials.innerHTML=artControls(p)
  if(patch.ratio)sync()
  refresh()
 }
 const formatTiles=left.querySelectorAll('[data-f]')
 for(const b of formatTiles){
  b.onclick=()=>{
   const format=b.dataset.f
   if(format==='Lyric'&&!p.lines.length)return addWords()
   if(format!==p.format)setMix({format})
  }
  const cv=document.createElement('canvas')
  cv.width=200;cv.height=100
  const project={...p,layers:[],format:b.dataset.f}
  draw(cv,project,p.start+.74,images)
  b.prepend(cv)
  b.onpointerenter=()=>{
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const start=performance.now()
   let last=0
   const play=now=>{
    if(!b.isConnected||!b.matches(':hover'))return
    if(now-last>75){draw(cv,{...p,layers:[],format:b.dataset.f},p.start+(.74+(now-start)/1000)%p.length,images);last=now}
    requestAnimationFrame(play)
   }
   requestAnimationFrame(play)
  }
 }
 const activeScene=()=>Math.max(0,plan(p).findLastIndex(s=>a.currentTime>=s.at))
 function chooseScene(index,passive=false){
  const s=plan(p)[index]
  if(!s)return
  if(!passive){layout.classList.remove('hideRight');a.pause()}
  const advancedOpen=context.querySelector('.sceneMotion')?.open
  context.hidden=false;context.dataset.index=index
  context.innerHTML='<div class=bar><small></small><button aria-label="Close scene panel">×</button></div><h3></h3><div class=row><button id=reroll>New take ↻</button><button id=replace>Replace image</button></div><details><summary>Scene backdrop</summary><div class=tiles></div></details><details class=sceneMotion><summary>Advanced motion</summary><div class=choices></div></details>'
  context.querySelector('.sceneMotion').open=!!advancedOpen
  context.querySelector('small').textContent='SCENE '+(index+1)+' / '+plan(p).length+' · '+(s.next-s.at).toFixed(1)+'s'
  context.querySelector('h3').textContent=s.role+' · '+s.visual
  context.querySelector('button').onclick=()=>context.hidden=true
  const update=patch=>{
   const next=clips()
   if(!next[index]){context.hidden=true;return}
   next[index]={...next[index],...patch}
   change(next);chooseScene(index)
  }
  $('#reroll').onclick=()=>update({variation:s.variation+1,visual:null,ignoreImage:true})
  $('#replace').onclick=()=>$('#scenes').children[index].querySelector('input').click()
  for(const [key,values] of [['camera',['push','pull','rise','left','right']],['transition',['wipe','flash','cut','dissolve']]]){
   const group=context.querySelector('.choices')
   group.insertAdjacentHTML('beforeend','<p>'+key+'</p>')
   for(const value of ['auto',...values]){
    const b=document.createElement('button');b.textContent=value
    b.setAttribute('aria-pressed',(s.clip[key]||'auto')===value)
    b.onclick=()=>update({[key]:value==='auto'?'':value});group.append(b)
   }
  }
  if(p.arrangement||p.design){
   const button=document.createElement('button')
   button.textContent='Replace clip'
   button.onclick=()=>{
    const picker=document.createElement('input')
    picker.type='file';picker.accept='video/*'
    picker.onchange=async()=>{
     const file=picker.files[0],timeline=p.timeline
     if(!file)return
     try{
      if(!file.type.startsWith('video/')||!file.size||file.size>150*1048576)throw Error()
      const video=await media('video',file)
      if(!Number.isFinite(video.duration)||video.duration<.1)throw Error()
      if(!button.isConnected||timeline!==p.timeline||document.querySelector('progress'))return
      const visual='Take '+crypto.randomUUID()
      p.media['clip:'+visual]=file
      images['clip:'+visual]=video
      update({visual,ignoreImage:true,offset:0})
     }catch{toast('Choose a playable video clip under 150 MB.')}
    }
    picker.click()
   }
   $('#replace').after(button)
   if(['Press','Type'].includes(p.arrangement)){
    const layout=document.createElement('select')
    layout.ariaLabel='Scene layout'
    layout.add(new Option('Automatic layout',''))
    const names=p.arrangement==='Press'?['Record sleeve','Triptych','Circular crop','Print spread','Closing sleeve','Aperture']:['Stack','Slice','Marquee','Elastic']
    names.forEach((v,n)=>layout.add(new Option(v,n)))
    const layoutKey=p.arrangement==='Press'?'printLayout':'typeLayout'
    layout.value=s.clip[layoutKey]??''
    layout.onchange=()=>update({[layoutKey]:layout.value===''?null:+layout.value})
    context.querySelector('h3').after(layout)
   }
   if(p.arrangement==='Type'||p.format==='Release'&&index>0&&index<plan(p).length-1){
    const phrase=document.createElement('input')
    phrase.placeholder='Scene headline';phrase.ariaLabel='Scene headline'
    phrase.maxLength=80;phrase.value=s.clip.phrase||''
    phrase.onchange=()=>update({phrase:phrase.value.trim()})
    context.querySelector('h3').after(phrase)
   }
   const video=images['clip:'+s.visual]
   if(video)context.querySelector('h3').textContent=s.role+' · Video clip'
   const controls=document.createElement('div')
   controls.className='songMix'
   const ranges=[['zoomFrom','Start zoom %',100,200,100],['zoomTo','End zoom %',100,200,115],['focus','Focus X %',0,100,50]]
   if(video)ranges.push(['offset','Clip start · s',0,Math.max(0,video.duration-.05),0])
   for(const [key,title,min,max,initial] of ranges){
    const label=document.createElement('label'),input=document.createElement('input')
    Object.assign(input,{type:'number',min,max,step:key==='offset'?.05:1,value:s.clip[key]??initial})
    label.append(title,input);controls.append(label)
    input.onchange=()=>update({[key]:Math.max(min,Math.min(max,+input.value))})
   }
   const curve=document.createElement('select')
   for(const effect of ['Smooth','Linear','Ease out'])curve.add(new Option(effect,effect))
   curve.value=s.clip.curve||'Smooth';curve.ariaLabel='Camera easing'
   curve.onchange=()=>update({curve:curve.value})
   controls.append(curve)
   context.querySelector('.sceneMotion').append(controls)
  }
  const details=context.querySelector('details')
  if(p.design)details.hidden=true
  details.ontoggle=()=>{
   if(!details.open||details.querySelector('canvas'))return
   const visuals=['rain','city','moon','neon','dawn','fire','ridge','mist','concert','eclipse',...reels.map(r=>r[0])]
   previewButtons(context.querySelector('.tiles'),visuals.map(visual=>({title:visual,time:(s.at+s.next)/2-p.start,patch:{timeline:clips().map((c,i)=>i===index?{...c,visual,ignoreImage:true}:c)}})),o=>update({visual:o.title,ignoreImage:true}))
  }
  if(passive)return
  right.scrollTop=0
  if(innerWidth<=950)context.scrollIntoView({block:'nearest'})
 }
 $('#track').addEventListener('click',e=>{
  const button=e.target.closest('.jump')
  if(button)chooseScene([...$('#track').children].indexOf(button.parentElement))
 })
 $('#scenes').addEventListener('click',e=>{
  if(e.target.closest('.shot'))chooseScene(activeScene())
 })
 for(const el of [$('#style'),$('#lyricStyle')]){
  const wrap=document.createElement('details')
  wrap.innerHTML='<summary>'+ (el.id==='style'?'Compare styles':'Compare lyric motion')+'</summary><div class=tiles></div>'
  el.parentElement.after(wrap)
  wrap.ontoggle=()=>{
   if(!wrap.open)return
   const opts=[...el.options].map(o=>({title:o.value,active:p[el.id]===o.value,patch:{[el.id]:o.value,...(el.id==='lyricStyle'?{format:'Lyric'}:{})}}))
   previewButtons(wrap.lastChild,opts,o=>apply(o.patch))
  }
 }
 stage.insertAdjacentHTML('afterbegin','<div class="bar viewerHead"><small>PREVIEW</small><button id=wide>Fullscreen ⛶</button></div>')
 $('#wide').onclick=async()=>{
  if(document.fullscreenElement)return document.exitFullscreen()
  try{await stage.requestFullscreen()}catch{toast('Fullscreen is unavailable in this browser.')}
 }
 const controls=document.createElement('details')
 controls.innerHTML='<summary>Sequence & pacing</summary>'
 for(const [title,key,list] of [['Direction','mode',modes],['Intro','intro',['Automatic','Title','Sleeve','Lyric']],['Pacing','pace',['Balanced','Fast','Slow']]]){
  controls.insertAdjacentHTML('beforeend','<p>'+title+'</p>')
  for(const value of list){
   const b=document.createElement('button')
   b.dataset.pick=key;b.dataset.value=value;b.textContent=value
   b.setAttribute('aria-pressed',(p[key]||list[0])===value)
   b.onclick=async()=>{
    if(key==='pace'&&p.timeline){
     if(!await ask('Rebuild timing?','Rebuild the scene timing and remove manual scene cuts? Your media and layers will stay in the project.','Rebuild'))return
     change(null)
    }
    const patch={[key]:value}
    if(key==='mode'){
     if(value==='Atmospheric anime')patch.style='Anime Cinematic'
     else if(p.style==='Anime Cinematic')patch.style='Cinematic'
     patch.format=value==='Lyric focus'?'Lyric':value==='Promo trailer'?'Cinematic':'Audio'
    }
    apply(patch)
   }
   controls.append(b)
  }
 }
 tools.after(controls)
 const assist=document.createElement('details')
 assist.id='assistant'
 assist.innerHTML='<summary>✦ NextTrim AI</summary><textarea rows=3 aria-label="Describe an edit" placeholder="Rainy anime streets, slower transitions…"></textarea><div class=row><button id=propose>Suggest edit</button><button id=localEdit>Local edit</button></div><p role=status></p><button hidden id=accept>Apply edit</button><button hidden id=revert>Undo edit</button>'
 right.prepend(assist)
 const output=assist.querySelector('p'),accept=$('#accept'),revert=$('#revert'),input=assist.querySelector('textarea')
 let previous=null
 input.oninput=()=>{accept.hidden=true}
 async function suggest(remote){
  if(remote&&!await (await import('./account.js')).allowAI())return
  const prompt=input.value.trim()
  if(!prompt)return input.focus()
  let patch=interpret(prompt,p)
  accept.hidden=true
  if(remote){
   if(p.lyricSource&&!p.lyricPermission){output.textContent='Confirm lyric rights in Edit song & lyrics or use Local edit.';return}
   if(!await ask('Share with NextTrim AI?','Send your edit, song details, lyrics and analysis to NextTrim AI? No audio or artwork is sent.','Send details'))return
   $('#propose').disabled=true;output.textContent='Directing your edit…'
   try{
    const draft={...p,instructions:prompt}
    await generate(draft)
    if(!root.isConnected||prompt!==input.value.trim())return
    patch={...Object.fromEntries(['style','atmosphere','setting','ink','textScale','grade','transitionMs','color','pack','overlay','entrance','textY'].filter(k=>draft[k]!=null&&draft[k]!==p[k]).map(k=>[k,draft[k]])),...patch}
   }catch{output.textContent='AI unavailable. Try a local edit with style and pacing keywords.';return}
   finally{assist.querySelector('#propose').disabled=false}
  }
  if(/this scene|selected scene/i.test(prompt)){
   const i=activeScene(),clipsNow=clips()
   clipsNow[i]={...clipsNow[i],visual:patch.setting||(/energetic/i.test(prompt)?'Velocity':undefined),camera:patch.pack?.scenes?.[clipsNow[i].source]?.camera||'push',variation:(clipsNow[i].variation||0)+1,ignoreImage:true}
   patch={timeline:clipsNow}
   output.textContent='Scene '+(i+1)+' · '+(clipsNow[i].visual||'New take')+' · '+clipsNow[i].camera
  }else{
   if(!Object.keys(patch).length){output.textContent='Try “rainy anime”, “warm”, “bold typography” or “slow transitions”.';return}
   output.textContent=Object.entries(patch).map(([key,v])=>key==='pack'?v.concept:key+' · '+v).join(' / ')
  }
  accept.hidden=false
  accept.onclick=()=>{
   previous=Object.fromEntries(Object.keys(patch).map(k=>[k,p[k]]))
   apply(patch);accept.hidden=true;revert.hidden=false;output.textContent='Applied. Describe another change to refine it.'
  }
 }
 $('#propose').onclick=()=>suggest(true)
 $('#localEdit').onclick=()=>suggest(false)
 revert.onclick=()=>{if(previous)apply(previous);revert.hidden=true;output.textContent='Edit undone.'}
 // The rail, mixer, monitor and timeline operate on the same live project.
 const shelf=document.createElement('div')
 shelf.id='shelf'
 const toolbar=$('#toolbox')
 layout.before(toolbar)
 toolbar.replaceChildren()
 layout.classList.add('cutDesk')
 left.prepend(shelf)
 const assetPlayer=document.createElement('audio')
 assetPlayer.controls=true;assetPlayer.hidden=true;assetPlayer.id='assetPlayer'
 left.prepend(assetPlayer)
 a.addEventListener('play',()=>assetPlayer.pause())
 const originalLeft=document.createElement('details')
 originalLeft.id='moreOptions'
 originalLeft.innerHTML='<summary>Style & song settings</summary>'
 for(const child of [...left.children])if(![shelf,assetPlayer,tools,controls].includes(child))originalLeft.append(child)
 left.append(originalLeft)
 left.insertBefore(tools,shelf)
 tools.addEventListener('toggle',()=>{
  shelf.hidden=tools.open
  if(tools.open){left.scrollTop=0;originalLeft.open=false}
 })
 const mixer=document.createElement('section')
 mixer.id='mixer'
 right.insertBefore(mixer,context.nextSibling)
 const label=document.createElement('div')
 label.className='mixHeading'
 label.innerHTML='<strong>Edit video</strong><button id=watchSample>▶ Watch demo</button>'
 mixer.append(label)
 function popup(markup){
  a.pause();assetPlayer.pause()
  const box=document.createElement('dialog')
  box.className='stylePopup'
  box.innerHTML='<form method=dialog><button>Close ×</button></form>'+markup
  document.body.append(box)
  box.onclose=()=>{box.querySelector('audio')?.pause();box.remove()}
  box.showModal()
  return box
 }
 $('#watchSample').onclick=async()=>{
  const box=popup('<h3>Afterglow · Lyric demo</h3><canvas width=360 height=640></canvas><audio controls src="/demo.wav"></audio>')
  const player=box.querySelector('audio'),canvas=box.querySelector('canvas')
  player.play().catch(()=>{})
  try{
   const track={...await demo(),format:'Lyric',lyricStyle:'Kinetic',length:15,start:0}
   let last=-1
   function frame(){
    if(!box.open)return
    if(player.currentTime>=15){player.pause();player.currentTime=0}
    if(last!==player.currentTime)draw(canvas,track,last=player.currentTime,imagesForDemo)
    requestAnimationFrame(frame)
   }
   const imagesForDemo={}
   frame()
  }catch{box.close();toast('Demo unavailable. Try again later.')}
 }
 function addWords(patch={}){
  studioLyrics(p,popup,()=>setMix({...patch,format:'Lyric'}))
 }
 const choices=[
  ['style','Style',['Cinematic','Anime Cinematic','Dreamy','Vintage film','Futuristic','Energetic','Minimal editorial']],
  ['font','Typography',['Auto','Georgia','Arial','Impact','Courier New']],
  ['lyricStyle','Lyric motion',['Editorial','Kinetic','Atmospheric']],
  ['camera','Camera',['','locked','push','pull','left','right','rise']],
  ['transition','Transitions',['','cut','wipe','dissolve','flash']],
  ['atmosphere','Atmosphere',['Off','Rain','Aurora','Leaks','Tunnel','Radar']],
  ['particles','Particles',['Auto','Off','Snow','Embers','Rain']],
  ['texture','Texture',['Off','Film grain','Beat glow','Letterbox']],
  ['spectrum','Visualizer',['Off','Ribbon','Halo','Edges']],
  ['grade','Lighting',['Original','Sunset','Midnight']],
  ['intro','Opening',['Automatic','Title','Sleeve','Lyric']]
 ]
 function mixGroup(key,title,values){
  const group=document.createElement('div')
  group.className='mixGroup'
  const heading=document.createElement('span')
  heading.textContent=title
  group.append(heading)
  for(const value of values){
   const b=document.createElement('button')
   b.dataset.mix=key;b.dataset.value=value
   b.textContent=value==='Anime Cinematic'?'Anime':value==='Minimal editorial'?'Minimal':value||'Auto'
   if(key==='font')b.style.fontFamily=value
   b.onclick=()=>setMix({[key]:value})
   group.append(b)
  }
  return group
 }
 const backgrounds=document.createElement('button')
 backgrounds.id='pickBackground'
 backgrounds.onclick=()=>library('Visuals')
 mixer.append(backgrounds)
 const level=$('#intensity').parentElement
 mixer.append(level)
 const formats=left.querySelector('.row:has([data-f])')
 formats.classList.add('formatStrip')
 mixer.append(formats)
 const advanced=document.createElement('details')
 advanced.id='advancedLook'
 advanced.innerHTML='<summary>Advanced · effects & motion</summary>'
 const words=$('#timing')
 words.addEventListener('addwords',()=>addWords())
 mixer.append(formats,mixGroup(...choices[0]),backgrounds,advanced)
 const quick=document.createElement('div')
 quick.className='quickTools'
 quick.innerHTML='<button id=addMedia>Add media</button><button id=editText>Edit text</button>'
 quick.append(words)
 mixer.insertBefore(quick,formats)
 $('#addMedia').onclick=()=>{library('Uploads');if(innerWidth<=950)left.scrollIntoView({block:'nearest'})}
 $('#editText').onclick=()=>{context.hidden=true;open(type);$(p.arrangement==='Tide'?'#color':'#overlay').focus()}
 for(const args of choices.slice(2))advanced.append(mixGroup(...args))
 advanced.prepend(level)
 right.append(assist)
 const lookBack=[],lookForward=[]
 function setMix(patch){
  if(patch.style&&p.mode==='Atmospheric anime'&&patch.style!=='Anime Cinematic')patch.mode='Hybrid montage'
  if(patch.lyricStyle&&!patch.format&&p.lines.length)patch.format='Lyric'
  if(patch.lyricStyle&&!patch.format&&!p.lines.length){return addWords(patch)}
  if(patch.atmosphere==='Rain'&&p.particles==='Rain')patch.particles='Off'
  if(patch.particles==='Rain'&&p.atmosphere==='Rain')patch.atmosphere='Off'
  if(!patch.design&&patch.arrangement!=='Type'&&patch.format==='Lyric'&&!p.lines.length){return addWords(patch)}
  const previous=Object.fromEntries(Object.keys(patch).map(k=>[k,p[k]]))
  lookBack.push({patch,previous});lookForward.length=0
  if(lookBack.length>30)lookBack.shift()
  apply(patch);updateMix()
 }
 function updateMix(){
  if(root.querySelector('#endCard'))showScore()
  if($('#studioLyrics'))$('#studioLyrics').textContent=p.lines.length?'Edit lyrics':'+ Lyrics'
  words.textContent=p.lines.length?'Lyrics ('+p.lines.length+')':'+ Lyrics'
  backgrounds.textContent='Backdrop   ·   '+(p.timeline?.some(c=>c.visual)?'Custom scenes':p.fixBackdrop?p.setting:'Auto sequence')+'   ↗'
  for(const b of root.querySelectorAll('[data-mix]')){
   const current=p[b.dataset.mix]??choices.find(c=>c[0]===b.dataset.mix)?.[2][0]
   b.setAttribute('aria-pressed',current===b.dataset.value)
  }
  $('#undoMix').disabled=!lookBack.length
  $('#redoMix').disabled=!lookForward.length
  $('#motionRead').textContent=p.intensity+'%'
 }
 advanced.insertAdjacentHTML('beforeend','<div class=mixHistory><button id=saveMix>Save look</button><button id=undoMix>↶ Undo mix</button><button id=redoMix>↷ Redo mix</button></div>')
 $('#saveMix').onclick=()=>$('#storeLook').click()
 $('#undoMix').onclick=()=>{const item=lookBack.pop();lookForward.push(item);apply(item.previous);updateMix()}
 $('#redoMix').onclick=()=>{const item=lookForward.pop();lookBack.push(item);apply(item.patch);updateMix()}
 level.insertAdjacentHTML('beforeend','<output id=motionRead></output>')
 $('#intensity').addEventListener('input',updateMix)
 root.addEventListener('change',updateMix)
 root.addEventListener('click',()=>{if(root.isConnected)updateMix()})
 updateMix()
 // The familiar inspector remains available below the mixer.
 const exportSettings=document.createElement('details')
 exportSettings.innerHTML='<summary>Advanced · export settings</summary>'
 exportSettings.id='exportSettings'
 right.append(exportSettings)
 for(const child of [...right.children])if(![assist,context,mixer,exportSettings,dials].includes(child))exportSettings.append(child)
 const extra=document.createElement('details')
 extra.innerHTML='<summary>Duration & environment</summary>'
 for(const id of ['camera','transition','atmosphere','grade']){
  const field=$('#'+id)
  field.parentElement.hidden=true
  extra.append(field.parentElement)
 }
 for(const id of ['transitionMs','setting','entrance'])extra.append($('#'+id).parentElement)
 advanced.append(extra,controls)
 right.insertBefore(type,advanced.parentElement.nextSibling)
 type.querySelector('summary').textContent='Text & typography'
 type.append($('#font').parentElement)
 type.append($('#color').parentElement)
 exportSettings.querySelector('small')?.remove()
 exportSettings.querySelector('h3')?.remove()
 const timingPanel=document.createElement('details')
 timingPanel.id='cutTiming'
 timingPanel.innerHTML='<summary>Audio, timing & size</summary>'
 const mix=document.createElement('div')
 mix.className='songMix'
 for(const [key,label,min,max,step,initial] of [
  ['volume','Volume %',0,100,1,100],['fadeIn','Fade in · s',0,5,.05,0],
  ['fadeOut','Fade out · s',.05,5,.05,.35],['beatOffset','Beat shift · ms',-1000,1000,5,0]]){
  const field=document.createElement('label'),control=document.createElement('input')
  field.append(label,control);mix.append(field)
  Object.assign(control,{type:'number',id:'mix-'+key,min,max,step,value:p[key]??initial})
  control.onchange=()=>{
   p[key]=Math.min(max,Math.max(min,Number(control.value)||0))
   control.value=p[key]
   if(key==='volume'){
    const other=root.querySelector('#layers input[aria-label="Song volume"]')
    if(other)other.value=p[key]
   }
   refresh()
  }
 }
 const align=document.createElement('button')
 align.textContent='Align cuts to beats'
 align.onclick=()=>{
  const beats=p.analysis.beats.map(b=>b+(p.beatOffset||0)/1000)
  if(!beats.length)return toast('No beats detected. Use the timeline handles instead.')
  const shots=plan(p),items=clips()
  let prev=p.start
  for(let i=0;i<items.length;i++){
   const target=shots[i].next
   const candidates=beats.filter(b=>Math.abs(b-target)<.4&&b>prev+.15&&b<(shots[i+1]?.next??target)-.15)
   const next=i===items.length-1?target:candidates.sort((x,y)=>Math.abs(x-target)-Math.abs(y-target))[0]??target
   items[i]={...items[i],weight:(next-prev)/p.length}
   prev=next
  }
  change(items)
  toast('Nearby cuts aligned. Undo restores your timing.')
 }
 timingPanel.append(mix,align)
 const editionBar=document.createElement('div')
 editionBar.className='editionBar'
 quick.after(editionBar)
 for(const item of editions){
  const button=document.createElement('button')
  button.textContent=item.title;button.dataset.styleId=item.id
  button.onclick=async()=>{
   const request=++templateRequest,current=()=>root.isConnected&&request===templateRequest
   if(!await authorize('t-art-'+item.id,{current})||!current())return
   context.hidden=true;setMix({design:null,marketTemplate:'t-art-'+item.id,...editionOptions(item)})}
  editionBar.append(button)
 }
 const artDetail=document.createElement('div')
 artDetail.className='songMix'
 advanced.prepend(artDetail)
 for(const [id,title,min,max,initial] of [['depth','Lens %',65,155,100],['warp','Liquid twist',0,150,65]]){
  const label=document.createElement('label'),input=document.createElement('input')
  label.append(title,input)
  Object.assign(input,{type:'range',min,max,value:p[id]??initial,id})
  input.oninput=()=>p[id]=+input.value
  artDetail.append(label)
 }
 const options=document.createElement('div')
 options.className='songMix'
 options.innerHTML='<label>Highlight<select id=highlight><option>Word</option><option>Line</option></select></label><label>End card<input id=endCard maxlength=70></label>'
 const wordMode=options.querySelector('select'),callout=options.querySelector('input')
 wordMode.value=p.highlight||'Word'
 callout.value=p.cta||''
 wordMode.oninput=()=>{p.highlight=wordMode.value}
 callout.oninput=()=>{p.cta=callout.value}
 quick.after(options)
 function showScore(){
  const art=editions.some(v=>v.id===p.arrangement)
  root.classList.toggle('artMode',art)
  editionBar.hidden=!art
  artDetail.hidden=p.arrangement!=='Tide'
  for(const el of artDetail.querySelectorAll('input'))el.value=p[el.id]??(el.id==='depth'?100:65)
  for(const el of editionBar.children)el.setAttribute('aria-pressed',el.dataset.styleId===p.arrangement)
  $('#all').hidden=art||!!p.design
  $('#editText').textContent=art?'Type & color':'Edit text'
  for(const id of ['align','textY'])$('#'+id).parentElement.hidden=art
  $('#overlay').parentElement.hidden=p.arrangement==='Tide'
  options.hidden=!p.arrangement||art&&p.arrangement!=='Press'
  wordMode.parentElement.hidden=p.format!=='Lyric'||art
  for(const key of ['spectrum','grade','intro','lyricStyle'])root.querySelector('[data-mix="'+key+'"]')?.parentElement.toggleAttribute('hidden',art)
  root.classList.toggle('scored',!!p.arrangement)
  {
   const labels=p.arrangement?{Audio:'Music Visualizer',Lyric:'Lyric Video',Release:'Release Promo',Cinematic:'Cinematic teaser'}:{Audio:'Audio Teaser',Lyric:'Lyric Teaser',Release:'Release Announcement',Cinematic:'Cinematic Teaser'}
   for(const button of formatTiles){
    const node=button.lastChild
    if(node?.nodeType===3)node.data=labels[button.dataset.f]
   }
  }
 }
 showScore()
 root.addEventListener('click',showScore)
 root.addEventListener('change',showScore)
 timingPanel.append($('#length').parentElement,$('#ratio').parentElement)
 right.insertBefore(timingPanel,type)
 const top=bar.querySelector('.row')
 const smallScreen=matchMedia('(max-width:620px)')
 function compactBar(){
  for(const [id,short,full] of [['save','Save','Save project'],['results','Results','Results'],['export','Export ↗','Export MP4 ↗'],['undo','↶','Undo'],['redo','↷','Redo']]){
   $('#'+id).textContent=smallScreen.matches?short:full
  }
 }
 compactBar()
 const resizeBar=()=>{if(root.isConnected)compactBar();else smallScreen.removeEventListener('change',resizeBar)}
 smallScreen.addEventListener('change',resizeBar)
 top.insertAdjacentHTML('beforeend','<button id=inspectToggle aria-label="Toggle inspector" title="Toggle inspector">◧</button>')
 $('#inspectToggle').onclick=()=>layout.classList.toggle('hideRight')
 $('#export').insertAdjacentHTML('beforebegin','<button id=exportSettingsLink>Output</button>')
 $('#exportSettingsLink').onclick=()=>{layout.classList.remove('hideRight');exportSettings.open=true;exportSettings.scrollIntoView({block:'nearest'})}

 const sections=[
  ['Music','M9 17V5l11-2v12M9 17a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3'],
  ['Visuals','M3 4h18v16H3zM3 17l6-7 5 5 3-3 4 5M16 8h1'],
  ['Templates','M3 3h8v8H3zM15 3h6v8h-6zM3 15h8v6H3zM15 15h6v6h-6z'],
  ['Text','M4 7V4h16v3M12 4v16M8 20h8'],
  ['Effects','M11 3l2.5 6.5L20 12l-6.5 2.5L11 21l-2.5-6.5L2 12l6.5-2.5zM19 2v5m-2.5-2.5h5'],
  ['Transitions','M2 5l9 7-9 7zM22 5l-9 7 9 7z'],
  ['Uploads','M12 16V3m-5 5 5-5 5 5M3 14v6h18v-6'],
  ['Layers','M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5']
 ]
 for(const [name,path] of sections){
  const b=document.createElement('button')
  b.title=({Music:'Replace the soundtrack',Visuals:'Change the scene background',Templates:'Choose a starting style',Text:'Edit title, lyrics or text layers',Effects:'Add visual effects',Transitions:'Choose how scenes change',Uploads:'Add your files',Layers:'Edit overlay tracks and audio mix'})[name]
  b.dataset.tool=name==='Templates'?'styles':name.toLowerCase()
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>'+name
  b.onclick=()=>library(name);toolbar.append(b)
 }
 const theme=[p.genre,p.mood,p.instructions,p.anime,p.style,p.analysis.bpm>126?'energetic bold electronic':'dreamy soft romantic'].join(' ').toLowerCase()
 const score=item=>[item.genre,item.title,item.mood,item.tags,item.options?.style].filter(Boolean).join(' ').toLowerCase().split(/\W+/).reduce((n,k)=>n+(k.length>3&&theme.includes(k)?1:0),0)
 const libraryItems={
  Music:data.music.map(t=>({...t,facet:t.kind})),
  Visuals:data.visuals.filter(v=>!v.fx).map(v=>({...v,facet:v.loop?'Motion':v.video?'Footage':'Images'})),
  Templates:templates.map(t=>({...t,facet:t.genre==='Lyrics only'?t.genre:t.options.format})),
  Text:['Editorial','Kinetic','Atmospheric'].map(lyricStyle=>({title:lyricStyle,options:{lyricStyle,format:'Lyric'}})),
  Effects:choices.filter(c=>['particles','texture','spectrum','atmosphere','grade'].includes(c[0])).flatMap(([key,facet,values])=>values.filter(v=>!['Auto','Off','Original'].includes(v)).map(value=>({title:value,facet,options:{[key]:value}}))),
  Transitions:['cut','wipe','flash','dissolve'].map(transition=>({title:transition,options:{transition}}))
 }
 let dragging,visualRequest=0,templateRequest=0
 async function use(item,index){
  const template=!!item.options&&(item.options.design||item.id?.startsWith('t-')||item.id?.startsWith('route-'))
  const request=template?++templateRequest:null
  const current=()=>root.isConnected&&(!template||request===templateRequest)
  const warm=score=>{
   if(current()&&!images.footage)warmShot({...p,...item.options},a.currentTime,score)
  }
  try{
   if(item.id&&!await authorize(item.id,{film:!!item.options?.design,current,warm}))return
   if(!current()||document.querySelector('progress'))return
   if(item.artist){
    if(!await ask('Replace song?','Switch to “'+item.title+'”? Your visual edit stays. This clears the current lyrics and exports.','Replace song'))return
    const song=await asset(item.src),analysis=await analyze(song)
    if(!root.isConnected||document.querySelector('progress'))return
    assetPlayer.pause()
    const length=Math.min(p.length,analysis.duration),start=Math.min(analysis.start,analysis.duration-length)
    Object.assign(p,{marketSong:item.id,beatOffset:0,song,analysis,start,length,title:item.title,artist:item.artist,genre:item.genre,mood:item.mood,lyrics:item.lyrics||'',original:item.lyrics||'',lines:item.lyrics?parse(item.lyrics,analysis.duration):[],pack:null,copyDraft:null,audioId:null,lyricSource:null,lyricPermission:false,transcriptReviewed:false,album:null,credit:item.credit,exports:{},demo:false})
    if(!p.design&&p.arrangement!=='Type'&&p.format==='Lyric'&&!p.lines.length)p.format='Audio'
    await editor()
   }else if(item.options){
    if(template){
     setMix({design:null,marketTemplate:item.id,arrangement:null,selectedTemplate:true,setting:'automatic',fixBackdrop:false,mode:'Hybrid montage',intro:'Automatic',pace:'Balanced',...item.options})
     return
    }
    if(index!=null&&item.options.transition)change(clips().map((c,i)=>i===index?{...c,transition:item.options.transition}:c))
    else setMix(item.options)
   }else{
    const target=index??activeScene()
    const all=index==null&&$('#allVisuals')?.checked
    const request=++visualRequest
    const visual=item.video?item.title:item.loop||item.art
    const key='clip:'+visual
    const timeline=p.timeline
    if(item.video&&!images[key]){
     const file=await asset(item.src)
     const video=await media('video',file)
     if(!root.isConnected||request!==visualRequest||p.timeline!==timeline||document.querySelector('progress'))return
     p.media[key]=file;images[key]=video
    }
    const items=clips()
    if(!items[target])return
    change(items.map((c,i)=>all||i===target?{...c,visual,ignoreImage:true}:c))
    const scene=plan(p)[target]
    if(a.paused||index!=null)a.currentTime=(scene.at+scene.next)/2
    chooseScene(target);updateMix()
   }
  }catch{if(current())toast('Could not import this item. Try another asset.')}
 }
 function library(name){
  if(name==='Templates'||name==='Text'||name==='Music')context.hidden=true
  if(left.classList.contains('showBoard'))modesBar.lastElementChild.click()
  layout.classList.remove('compact')
  for(const b of toolbar.children)b.setAttribute('aria-pressed',b.textContent===name)
  layout.classList.remove('mixFirst')
  left.scrollTop=0
  tools.open=name==='Layers';shelf.hidden=tools.open
  if(tools.open)return
  originalLeft.open=false
  shelf.innerHTML='<h3>'+name+'</h3><div class=shelfActions></div><input aria-label="Search '+name+'" type=search placeholder="Search '+name.toLowerCase()+'"><div class=facets></div><div class=shelfHint></div><div class=tiles></div>'
  shelf.id='browserTools'
  if(name==='Templates')shelf.querySelector('h3').textContent='Choose a template'
  const search=shelf.querySelector('input'),gallery=shelf.querySelector('.tiles'),actions=shelf.querySelector('.shelfActions')
  const action=(title,fn)=>{const b=document.createElement('button');b.textContent=title;b.onclick=fn;actions.append(b)}
  if(name==='Templates'||name==='Visuals'){
   for(const layer of p.layers||[]){
    if(layer.kind!=='video'||layer.start!==0||layer.end!==p.length||layer.blend!=='source-over'||!data.visuals.some(v=>v.video&&v.src===layer.file?.name))continue
    action('Remove full-length '+layer.file.name,()=>{
     $('#layers').removeLayer(layer.id)
     scenes();library(name)
     toast('Overlay removed. Use Layers → Undo layer to restore it.')
    })
   }
  }
  if(name==='Uploads'){
   search.remove()
   action('Cover artwork',()=>$('#cover').click())
   action('Scene image',()=>$('#scenes').children[activeScene()].querySelector('input').click())
   action('Background image',()=>$('#background').click())
   action('Video footage',()=>$('#footage').click())
   const showLayers=()=>library('Layers')
   const choose=()=>{const picker=$('#batch');picker.value='';picker.addEventListener('change',showLayers,{once:true});picker.click()}
   const drop=document.createElement('button')
   drop.type='button';drop.onclick=choose
   drop.className='importZone';drop.innerHTML='<strong>+ Choose files</strong>Drop images, audio or clips here'
   drop.ondragover=e=>e.preventDefault()
   drop.ondrop=e=>{e.preventDefault();$('#batch').dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:e.dataTransfer}));library('Layers')}
   actions.append(drop)
   for(const layer of p.layers||[])action(layer.file?.name||layer.text,()=>{library('Layers');$('.layerRows').children[p.layers.indexOf(layer)].click()})
   return
  }
  if(name==='Visuals'){
   search.insertAdjacentHTML('afterend','<label class=visualScope><input type=checkbox id=allVisuals> Apply to all scenes</label>')
   action('Restore auto sequence',()=>{
    visualRequest++
    setMix({setting:'automatic',fixBackdrop:false,timeline:p.timeline?.map(({visual,ignoreImage,...clip})=>clip)??null})
    context.hidden=true
   })
  }
  if(name==='Music'||name==='Uploads')action('Replace song',()=>left.querySelector('[data-go=edit]').click())
  if(name==='Text'){
   action('Write or find lyrics',()=>addWords())
   action('Edit song & lyrics',()=>left.querySelector('[data-go=edit]').click())
   action('Edit title',()=>editTitle())
   action('+ Text layer',()=>{library('Layers');$('#layers button').click()})
   action('Lyrics & timing',()=>$('#timing').click())
   action('Headline',()=>{layout.classList.remove('hideRight');open(type);$('#overlay').focus()})
  }
  let filter=''
  const tier=document.createElement('select')
  if(name==='Templates'){
   tier.ariaLabel='Template access'
   for(const label of ['All plans','Free','Creator'])tier.add(new Option(label))
   tier.onchange=()=>paint()
   search.after(tier)
  }
  const items=libraryItems[name].slice().sort((a,b)=>Number(!!b.options?.arrangement&&b.options.arrangement!=='Sleeve')-Number(!!a.options?.arrangement&&a.options.arrangement!=='Sleeve')||score(b)-score(a))
  const filters=shelf.querySelector('.facets')
  for(const facet of ['',...new Set([...(name==='Templates'?['Lyrics only']:[]),...items.map(i=>i.facet).filter(Boolean)])]){
   const b=document.createElement('button');b.textContent=facet||'All';b.dataset.facet=facet
   b.onclick=()=>{filter=facet;paint()};filters.append(b)
  }
  function paint(){
   for(const b of filters.children)b.setAttribute('aria-pressed',b.dataset.facet===filter)
   const list=items.filter(item=>(tier.selectedIndex<=0||creatorAsset(item.id)===(tier.value==='Creator'))&&(!filter||item.facet===filter)&&[item.title,item.artist,item.mood,item.genre,item.tags,item.options?.style].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
   shelf.querySelector('.shelfHint').textContent=list.length?name==='Visuals'?'Click to change the current scene or drag onto the timeline.':list.length+' picks · '+Math.round(p.analysis.bpm)+' BPM · '+(p.mood||'Your track'):'No matching assets'
   gallery.replaceChildren()
   gallery.classList.toggle('songs',name==='Music')
   if(name==='Music'){
    for(const track of list){
     const row=document.createElement('div')
     row.className='songRow';row.draggable=true
     row.innerHTML='<button><img alt="" src="/'+track.art+'.jpg"><span></span></button><button aria-label="Use track">+</button>'
     const src=creatorSongs.includes(track.id)?'track-previews/'+track.id+'.mp3':track.src
     row.querySelector('span').textContent=(creatorAsset(track.id)?'Creator · ':'')+track.title+' · '+track.artist
     row.title=track.kind+' · '+track.duration+'s · '+(track.license||'Evaluation only')
     row.firstChild.onclick=()=>{
      if(assetPlayer.getAttribute('src')==='/'+src&&!assetPlayer.paused)return assetPlayer.pause()
      a.pause();assetPlayer.hidden=false;assetPlayer.src='/'+src;assetPlayer.play().catch(()=>{})
     }
     row.lastChild.onclick=()=>use(track)
     row.ondragstart=e=>{dragging=track;e.dataTransfer.setData('text/plain',track.title)}
     gallery.append(row)
    }
   }else{
    const options=list.map(item=>({
     title:(creatorAsset(item.id)?'Creator · ':'')+item.title.replace(/ · Creator$/, ''),item,
     patch:name==='Templates'?{marketTemplate:item.id,design:null,arrangement:null,timeline:null,setting:'automatic',fixBackdrop:false,...item.options}:item.options||{fixBackdrop:true,setting:item.loop||item.art,timeline:null},
     time:name==='Transitions'?(plan(p)[1]?.at??p.start)-p.start+.1:1
    }))
    previewButtons(gallery,options,o=>use(o.item))
    for(const [i,b] of [...gallery.children].entries()){
     const item=list[i]
     if(name==='Templates'){
      b.dataset.template=item.id
      b.setAttribute('aria-pressed',item.id===(p.design||p.marketTemplate))
     }
     if(item.video){
      const v=document.createElement('video')
      v.src='/'+item.src+'#t=0.1';v.muted=true;v.loop=true;v.playsInline=true;v.preload='metadata'
      b.firstChild.replaceWith(v);b.onpointerenter=()=>v.play().catch(()=>{});b.onpointerleave=()=>v.pause()
     }
     b.draggable=true;b.ondragstart=e=>{dragging=item;e.dataTransfer.setData('text/plain',item.title)}
    }
   }
  }
  search.oninput=paint;paint()
 }

 root.addEventListener('dragend',()=>dragging=null)
 for(const target of [$('#track'),$('#preview')]){
  target.ondragover=e=>{if(dragging)e.preventDefault()}
  target.ondrop=e=>{
   if(!dragging)return
   e.preventDefault()
   const i=[...$('#track').children].findIndex(el=>el.contains(e.target))
   use(dragging,i===-1?undefined:i);dragging=null
  }
 }
 library('Templates')
 const timeline=document.createElement('section')
 timeline.id='timeline'
 const track=$('#track'),heading=track.previousElementSibling
 track.before(timeline)
 timeline.append(heading,track,$('#lanes'))
 const cues=document.createElement('div')
 cues.id='lyricLane';timeline.append(cues)
 const sound=document.createElement('div')
 sound.className='audioLane'
 timeline.append(sound)
 const wave=$('#wave')
 sound.append(wave)
 wave.onclick=e=>a.currentTime=p.start+p.length*e.offsetX/wave.clientWidth
 const readout=$('#clock')
 heading.prepend(readout)
 heading.querySelector('h3').after(Object.assign(document.createElement('button'),{id:'credits'}))
 heading.querySelector('#credits').dataset.account='home';counters()

 const scroll=document.createElement('div')
 scroll.className='laneScroll'
 const lanes=document.createElement('div')
 lanes.className='laneStack'
 scroll.append(lanes)
 timeline.append(scroll)
 lanes.append(track,$('#lanes'),cues,sound)
 lyricLane(cues,heading,p,a,scenes,save,toast)
 const cards=$('#scenes')
 cards.previousElementSibling.remove()
 left.prepend(cards)
 cards.setAttribute('aria-label','Storyboard')
 const switches=document.createElement('div')
 switches.className='panelSwitch'
 for(const [text,el] of [['Assets',left],['Edit',right],['Timeline',timeline]]){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=()=>{
   layout.classList.remove('compact','hideRight')
   if(innerWidth<=620&&el!==timeline)layout.classList.toggle('mixFirst',el===right)
   el.scrollIntoView({block:'nearest'})
  }
  switches.append(b)
 }
 stage.after(switches)
 const modesBar=document.createElement('div')
 modesBar.className='modesBar'
 bar.querySelector('small').after(modesBar)
 for(const name of ['AI Director','Storyboard','Pro Editor']){
  const btn=document.createElement('button');btn.textContent=name
  btn.setAttribute('aria-pressed',name==='Pro Editor')
  btn.onclick=async()=>{
   if(name==='AI Director'&&!await (await import('./account.js')).allowAI())return
   for(const el of modesBar.children)el.setAttribute('aria-pressed',el===btn)
   layout.classList.remove('compact','hideRight')
   assist.open=name==='AI Director'
   left.classList.toggle('showBoard',name==='Storyboard')
   left.scrollTop=0
   if(name==='Storyboard'){
    layout.classList.remove('mixFirst')
    left.scrollIntoView({block:'nearest'})
   }
   else if(assist.open){right.scrollTop=0;input.focus()}
   else layout.scrollIntoView({block:'nearest'})
  }
  modesBar.append(btn)
 }
 const transport=$('#play').parentElement
 transport.classList.add('transport')
 a.controls=false
 a.hidden=true
 transport.insertAdjacentHTML('beforeend','<input type=range id=position min=0 step=.01 value=0 aria-label="Seek in video"><output id=counter></output><button id=mute title="Mute preview only">Mute</button>')
 const position=$('#position')
 position.max=p.length
 position.oninput=()=>{a.currentTime=p.start+Math.min(p.length-.001,+position.value)}
 $('#mute').onclick=()=>{
  a.muted=!a.muted
  $('#mute').textContent=a.muted?'Unmute':'Mute'
  $('#mute').setAttribute('aria-pressed',String(a.muted))
 }
 const scrubber=$('#scrub')
 const excerpt=timingPanel
 excerpt.append($('#suggest'),scrubber,$('#here'))

 $('#wide').textContent='Fullscreen';$('#wide').title='Preview in fullscreen'
 const wide=$('#wide')
 top.insertBefore(wide,$('#export'))
 const exit=document.createElement('button')
 exit.textContent='Exit fullscreen'
 exit.onclick=()=>document.exitFullscreen()
 exit.className='exitWide'
 $('.viewerHead').append(exit)
 heading.querySelector('h3').textContent='Timeline'
 $('#split').textContent='Split';$('#split').title='Split the scene at the playhead'
 $('#timing').title='Set lyric timing and accent words'
 const sceneTools=document.createElement('div')
 sceneTools.className='sceneTools'
 sceneTools.innerHTML='<button id=earlier title="Move selected scene earlier">← Earlier</button><button id=later title="Move selected scene later">Later →</button><button id=deleteScene title="Delete selected scene and extend its neighbor">Delete scene</button>'
 heading.querySelector('.row').append(sceneTools)
 function moveScene(by){
  const i=activeScene(),items=clips()
  if(!items[i+by])return
  a.pause()
  items.splice(i+by,0,items.splice(i,1)[0])
  change(items,i+by)
 }
 $('#earlier').onclick=()=>moveScene(-1)
 $('#later').onclick=()=>moveScene(1)
 $('#deleteScene').onclick=async()=>{
  const i=activeScene(),items=clips()
  if(items.length<2)return
  a.pause()
  if(!await ask('Delete scene?','Delete scene '+(i+1)+'? The adjacent scene will fill its time. You can undo this.','Delete scene'))return
  const [removed]=items.splice(i,1)
  const j=Math.min(i,items.length-1)
  items[j]={...items[j],weight:items[j].weight+removed.weight}
  change(items,j)
 }
 const badge=$('.viewerHead small')
 const selectedLabel=document.createElement('button')
 selectedLabel.id='sceneLabel'
 selectedLabel.title='Show settings for this scene'
 selectedLabel.onclick=()=>chooseScene(activeScene())
 badge.after(selectedLabel)
 badge.textContent=p.demo?'SAMPLE · AFTERGLOW':'PREVIEW'
 if(p.demo){
  badge.className='sampleBadge'
  badge.textContent='SAMPLE'
 }
 const trackButton=document.createElement('button')
 trackButton.id='changeTrack';trackButton.textContent=p.demo?'Use my song':'Replace song'
 trackButton.onclick=()=>left.querySelector('[data-go=edit]').click()
 badge.after(trackButton)
 const lyricsButton=document.createElement('button')
 lyricsButton.id='studioLyrics';lyricsButton.onclick=()=>addWords()
 lyricsButton.textContent=p.lines.length?'Edit lyrics':'+ Lyrics'
 trackButton.after(lyricsButton)
 const followScene=(time,force=false)=>{
  const shots=plan(p),i=Math.max(0,shots.findLastIndex(s=>time>=s.at)),jumps=track.querySelectorAll('.jump')
  if(!jumps[i])return
  if(!force&&jumps[i].getAttribute('aria-current')==='true')return
  jumps.forEach((b,n)=>b.setAttribute('aria-current',String(i===n)))
  $('#earlier').disabled=i===0
  $('#later').disabled=i===jumps.length-1
  $('#deleteScene').disabled=jumps.length===1
  selectedLabel.textContent='Scene '+(i+1)+' of '+jumps.length+' · '+shots[i].role
  if(!context.hidden)chooseScene(i,true)
  if(!a.paused){
   const rect=jumps[i].getBoundingClientRect(),area=scroll.getBoundingClientRect()
   if(rect.right>area.right||rect.left<area.left)scroll.scrollLeft+=rect.left-area.left
  }
 }
 $('#preview').addEventListener('timelineedit',()=>followScene(a.currentTime,true))
 a.addEventListener('seeked',()=>{if(root.isConnected)followScene(a.currentTime)})
 const logo=document.createElement('button')
 logo.className='studioHome';logo.dataset.go='home';logo.title='NextTrim home'
 logo.innerHTML='<img width="28" height="28" alt="NextTrim home" src="/favicon.svg">'
 bar.prepend(logo)
 const titleBox=document.createElement('div')
 titleBox.className='projectName'
 titleBox.innerHTML='<input aria-label="Song name" maxlength=180 placeholder="Song name" title="Edit song name"><button title="Hide or show the song title in the video"></button>'
 const title=titleBox.firstChild,visibility=titleBox.lastChild
 title.value=p.title
 const updateVisibility=()=>{
  visibility.textContent=p.hideTitle?'Show title':'Hide title'
  visibility.setAttribute('aria-pressed',String(!!p.hideTitle))
 }
 updateVisibility()
 title.oninput=()=>{
  const value=title.value.trim()
  if(!value)return
  if(p.overlay===p.title)p.overlay=$('#overlay').value=value
  p.title=value;p.pack=null;p.copyDraft=null
 }
 title.onchange=()=>{
  title.value=p.title
  refresh()
 }
 title.onkeydown=e=>{if(e.key==='Enter')title.blur()}
 visibility.onclick=()=>{
  p.hideTitle=!p.hideTitle
  updateVisibility();refresh()
 }
 bar.querySelector('small').replaceWith(titleBox)
 const preview=$('#preview')
 function overTitle(event){
  if(p.hideTitle||!preview.titleAreas?.length)return false
  const rect=preview.getBoundingClientRect()
  const scale=Math.min(rect.width/preview.width,rect.height/preview.height)
  const x=(event.clientX-rect.left-rect.width/2)/scale+preview.width/2
  const y=(event.clientY-rect.top-rect.height/2)/scale+preview.height/2
  if(x<0||y<0||x>preview.width||y>preview.height)return false
  return preview.titleAreas.some(({inverse,left,right,top,bottom})=>{
   const point=inverse.transformPoint({x,y})
   const pad=9*Math.hypot(inverse.a,inverse.b)/scale
   return point.x>=left-pad&&point.x<=right+pad&&point.y>=top-pad&&point.y<=bottom+pad
  })
 }
 function editTitle(){
  const box=popup('<h3>Edit video title</h3><form id="editVideoTitle"><input required maxlength="180" aria-label="Video title" autocomplete="off"><div class="row"><button type="submit">Save title</button><button type="button">Hide title</button></div></form>')
  box.addEventListener('close',()=>preview.scrollIntoView({block:'nearest',behavior:'instant'}),{once:true})
  const field=box.querySelector('input')
  field.value=p.title
  field.focus({preventScroll:true});field.select()
  field.oninput=()=>field.setCustomValidity(field.value.trim()?'':'Enter a title or choose Hide title.')
  box.querySelector('#editVideoTitle').onsubmit=e=>{
   e.preventDefault()
   if(!field.value.trim())return
   title.value=field.value.trim()
   title.oninput();title.onchange()
   box.close()
  }
  box.querySelector('[type=button]').onclick=()=>{visibility.click();box.close()}
 }
 let press
 preview.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse')preview.style.cursor=overTitle(e)?'text':''
 })
 preview.addEventListener('pointerdown',e=>{
  press=null
  if(e.button!==0||!overTitle(e))return
  e.stopImmediatePropagation()
  press={x:e.clientX,y:e.clientY}
 },true)
 preview.addEventListener('pointercancel',()=>press=null)
 preview.addEventListener('click',e=>{
  const hit=press?Math.hypot(e.clientX-press.x,e.clientY-press.y)<12:overTitle(e)
  press=null
  if(hit){e.stopImmediatePropagation();editTitle()}
 },true)
 scenes()
 for(const [panel,side] of [[left,'left'],[right,'right']]){
  const grip=document.createElement('div')
  grip.className='grip '+side
  if(side==='left')panel.after(grip);else panel.before(grip)
  grip.onpointerdown=e=>{
   const r=layout.getBoundingClientRect()
   grip.setPointerCapture(e.pointerId)
   grip.onpointermove=ev=>layout.style.setProperty('--'+side,Math.max(240,Math.min(r.width*.32,side==='left'?ev.clientX-r.left:r.right-ev.clientX))+'px')
   grip.onlostpointercapture=()=>grip.onpointermove=null
  }
 }
 return followScene
}
