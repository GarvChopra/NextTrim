import {autoPreview,previewPage} from './auto-preview.js'
import {captionOptions,isTranscript} from './caption-language.js'
import {ask} from './decision.js'
import {snapTime} from './time-grid.js'
import {appendMedia,poster,thumbnail} from './cut-track.js'
import {prepareFilm,loadFilm} from './cinema.js'
import {authorize} from './library.js'
import {creatorAsset} from './creator-assets.js'
import {studioPilot,fastCaptionChoice,maxSeconds,allowAI,account,accountDraftBytes,ready,refresh,panel} from './account.js'
import {accountDraftVersion,openAccountDraft,removeAccountDraft,saveAccountDraft} from './account-draft.js'
import {vault} from './vault.js'
import {films,project} from './showcase.js'
import {embedded,languageOf,metadata,parse,lyricsUI} from './lyrics.js'
import {workspace as mountWorkspace} from './workspace.js'
import {interpret,modes as routes,reels} from './reels.js'
import {syncLayers,fadeLevel,soundtrack,layerPanel} from './layers.js'
import {landing,trackPage} from './front.js'
let disposeHome
import {loadVoiceCut,draw,plan,worlds,preload,emotion} from './motion.js'
import {analyze} from './engine.js'
import {seek,inspect,sourceTime} from './footage.js'
const $=s=>document.querySelector(s),main=$('main'),dialog=$('body > dialog'),modal=dialog.querySelector('div')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const styles=['Cinematic','Minimal editorial','Dreamy','Energetic','Vintage film','Futuristic','Experimental typography','Anime Cinematic']
const formats=['Audio','Lyric','Release','Cinematic'], names=['Audio Teaser','Lyric Teaser','Release Announcement','Cinematic Teaser']
const assets={cover:'Cover artwork',background:'Background',artistImage:'Artist portrait',logo:'Artist logo',footage:'Cinematic footage'}
let p,images={},audio,raf,urls=[],notice,busy=false
const db=new Promise((ok,no)=>{let r=indexedDB.open('promocut',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
let writes=Promise.resolve()
let pendingDraft
window.addEventListener('nt-login',()=>{
 if(p){p.id=crypto.randomUUID();p.pendingExport=null}
 if($('#saveAccountDraft'))$('#saveAccountDraft').hidden=!accountDraftBytes()
 if(main.querySelector('.projects'))projects()
})
function store(action,arg){
 const owner=account()
 // Only combine adjacent writes for this exact draft and owner, never across
 // reads, account changes, deletes or an in-flight database transaction.
 if(action==='put'&&pendingDraft?.source===arg&&pendingDraft.owner===owner?.id){
  pendingDraft.snapshot=structuredClone(arg)
  return pendingDraft.result
 }
 const request=action==='put'?{source:arg,owner:owner?.id,snapshot:structuredClone(arg)}:null
 pendingDraft=request
 const op=writes.then(async()=>{
  if(pendingDraft===request)pendingDraft=null
  const snapshot=request?request.snapshot:arg
  await ready
  if(account()===undefined)await refresh()
  if(owner!==undefined&&owner?.id!==account()?.id)throw Error('Session changed. Save your project again.')
  const user=account()
  const cipher=user&&await vault(user)
  const value=action==='put'&&user?await cipher.seal(snapshot):snapshot
  const database=await db
  if(account()?.id!==user?.id)throw Error('Account changed. Retry your save.')
  const tx=database.transaction('songs','readwrite')
  const songs=tx.objectStore('songs')
  if(action==='get'){
   const row=await new Promise((ok,no)=>{const req=songs.get(value);req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)})
   if(!row||row.owner!==user?.id)return null
   return user?cipher.open(row):row
  }
  if(action!=='getAll'){
   const check=songs.get(action==='put'?value.id:value)
   await new Promise((resolve,reject)=>{
    check.onsuccess=()=>check.result&&check.result.owner!==user?.id?reject(Error('Project belongs to another session.')):resolve()
    check.onerror=()=>reject(check.error)
   })
  }
  const req=songs[action](value)
  const rows=await new Promise((ok,no)=>{tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error)})
  if(action!=='getAll')return rows
  const mine=rows.filter(r=>r.owner===user?.id)
  return user?Promise.all(mine.map(r=>cipher.open(r))):mine
 })
 writes=op.catch(()=>{})
 if(request)request.result=op
 return op
}
function toast(s){clearTimeout(notice);$('aside').textContent=s;notice=setTimeout(()=>$('aside').textContent='',4800)}
window.addEventListener('unhandledrejection',event=>{
 const error=event.reason
 // Other scripts can reject promises in this window. Only report studio failures here.
 const frames=String(error?.stack||'').split('\n').slice(1)
 const modules=['layers.js','app.js','motion.js','engine.js','library.js','footage.js']
 if(!frames.some(frame=>modules.some(file=>frame.includes(location.origin+'/'+file+':'))))return
 toast(error instanceof TypeError?'Something went wrong. Please retry the action.':error.message||'Please try again.')
})
function url(b){const u=URL.createObjectURL(b);urls.push(u);return u}
const preparedClips=new WeakMap()
let flushEdit
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushEdit?.()})
window.addEventListener('pagehide',()=>flushEdit?.())
function screen(html,home=false,section,anchor){
 stopClip()
 flushEdit?.()
 disposeHome?.();disposeHome=null;
 main.querySelectorAll("audio,video").forEach(m=>m.pause());$('aside').textContent='';
 for(const asset of Object.values(images))asset.pause?.()
 audio?.pause();audio=null;cancelAnimationFrame(raf);urls.forEach(URL.revokeObjectURL);urls=[]
 document.body.className=home?'home':''
 main.innerHTML=html
 if(experiments.has(p))return
 const page=home?'home':!html?'market':main.querySelector('.songEdit')?'songEdit':main.querySelector('.page')?.classList[1]
 const draft=['create','songEdit','edit','direction','campaign'].includes(page)?p?.id:null
 const previous=history.state
 const state={nt:page,draft,section,anchor}
 if(previous?.nt!==page||previous.draft!==draft||previous.section!==section||previous.anchor!==anchor){
  if(restoring||previous?.panel)history.replaceState(state,'',location.pathname)
  else history.pushState(state,'',location.pathname)
 }
 const current=main.querySelector('.ideas')?'ideas':main.querySelector('.create')?'create':
  main.querySelector('#health')?'settings':main.querySelector('.projects')?'projects':html===''?'market':''
 for(const button of document.querySelectorAll('header nav button')){
  if(button.dataset.go===current)button.setAttribute('aria-current','page')
  else button.removeAttribute('aria-current')
 }
 scrollTo(0,0)
 trackPage(state)
}
const fresh=()=>({id:crypto.randomUUID(),hideTitle:true,title:'',artist:'',genre:'',mood:'',date:'',link:'',instructions:'',language:'',lyrics:'',lines:[],media:{},exports:{},anime:'Melancholic',style:styles[0],format:'Audio',lyricStyle:'Editorial',font:'Auto',color:'#ff553b',intensity:65,start:0,length:15,ratio:'9:16',resolution:720,cta:'New single'})
async function importSceneClips(project, items, first, files, isCurrent,buildSequence){
 const selected=Array.from(files)
 if(!selected.length)return
 if(selected.length+first>60)throw Error('The timeline can hold up to 60 clips.')
 const clips=[]
 for(const file of selected){
  if(!file.size||file.size>150*1048576)throw Error('Each clip must be under 150 MB.')
  const still=/^image\/(jpeg|png|webp|avif)$/.test(file.type)
  if(!still&&!file.type.startsWith('video/'))throw Error('Choose videos, JPG, PNG, AVIF or WebP images.')
  const video=await media(still?'image':'video',file).catch(()=>null)
  if(!video||!still&&(!Number.isFinite(video.duration)||video.duration<.1))throw Error('Could not open '+file.name+'. Try an MP4 or JPG.')
  if(!isCurrent())return
  clips.push({file,video,key:'Clip '+crypto.randomUUID()})
 }
 if(!isCurrent())return
 const updated=buildSequence?buildSequence(clips.map(c=>c.video.duration||3)):items.slice()
 clips.forEach(({file,video,key},i)=>{
  project.media['clip:'+key]=file
  const index=first+i
  updated[index]={...updated[index],visual:key,ignoreImage:true,offset:0}
  if(project.inStudio)images['clip:'+key]=video
  else preparedClips.set(file,video)
 })
 return updated
}
async function media(k,b){
 if(k==='audio'){
  const track=new Audio()
  await new Promise((resolve,reject)=>{
   track.onloadeddata=resolve
   track.onerror=reject
   track.src=url(b)
  })
  return track
 }
 const video=k==='footage'||k==='video',el=video?document.createElement('video'):new Image()
 if(video){
  el.muted=true;el.playsInline=true
  el.addEventListener('seeked',()=>{if(!busy&&audio?.paused)$('#preview')?.dispatchEvent(new Event('decodedframe'))})
  await new Promise((ok,no)=>{el.onloadeddata=ok;el.onerror=no;el.src=url(b)})
  // Some decoders report loadeddata before a paused frame is drawable.
  // Prime one frame before publishing this source to the timeline.
  if(k==='video'&&el.duration>=.1&&!poster(el)){
   await seek(el,.02)
   poster(el)
  }
 }
 else{
  const local=URL.createObjectURL(b)
  try{el.src=local;await el.decode()}finally{URL.revokeObjectURL(local)}
 }
 return el
}
let runningClip
function stopClip(){
 runningClip?.pause()
 runningClip=null
}
function syncClip(project,time,rendering=false){
 const main=project.timeline?.[0]?.main
 const voice=main||project.marketTemplate==='voice-cut'
 if((project.design&&!main)||!project.timeline?.some(clip=>clip.visual&&images['clip:'+clip.visual]))return stopClip()
 const scene=plan(project).findLast(s=>time>=s.at)
 const video=scene&&(main||time<scene.next)&&images['clip:'+scene.visual]
 if(runningClip!==video||!voice||rendering||audio.paused)stopClip()
 if(!video?.duration)return
 const speed=scene.clip.speed||1
 const position=(scene.clip.offset||0)+(Math.min(time,scene.next-.001)-scene.at)*speed
 const target=scene.clip.fitVoice?Math.min(video.duration-.001,position):position%video.duration
 if(rendering)return seek(video,target)
 // Seeking before every draw puts the decoder back in HAVE_METADATA.
 // Let the muted video play continuously, with narration as the master clock.
 if(voice&&!audio.paused&&!dialog.open&&time<scene.next){
  const starting=runningClip!==video
  runningClip=video
  video.muted=true
  if(video.playbackRate!==speed)video.playbackRate=speed
  const drift=Math.abs(video.currentTime-target)
  if(!video.seeking&&drift>(starting?.025:.12))video.currentTime=target
  if(video.paused&&!(video.ended&&target>=video.duration-.05))video.play().catch(()=>{})
  return
 }
 stopClip()
 if(!video.seeking&&Math.abs(video.currentTime-target)>.025)video.currentTime=target
}
async function loadImages(prepared=new Map()){
 const project=p,loaded=images={}
 const queue=Object.entries(project.media).map(([id,file])=>[id,id.startsWith('clip:')?(file.type.startsWith('image/')?'image':'video'):id,file])
 for(const layer of project.layers||[])if(layer.file)queue.push([layer.id,layer.kind,layer.file])
 async function decode(){
  while(queue.length&&images===loaded&&project===p){
   const [id,kind,file]=queue.shift()
   loaded[id]=prepared.get(file)||await media(kind,file)
  }
 }
 await Promise.all([preload(),decode(),decode(),decode()])
}
const lyrics='We left the city open\nWith all the windows down\nSilver on the water\nAnd no one else around\nStay here in the afterglow\nWhere the hours disappear\nLet the empty roads unfold\nKeep the morning near'
let sample
async function demo(){
 if(!sample)sample=(async()=>{
 const song=await (await fetch('/demo.wav')).blob(),cover=await (await fetch('/cover.jpg')).blob()
 return {...fresh(),hideTitle:false,demo:true,title:'Afterglow',artist:'Sora Vale',genre:'Dream pop',mood:'Nocturnal',date:'2026-11-20',cta:'Out now',lyrics,lines:parse(lyrics,32),song,media:{cover},analysis:await analyze(song)}
 })().catch(error=>{sample=null;throw error})
 return {...structuredClone(await sample),id:crypto.randomUUID()}
}
function waveform(arr,pos=0,start=0,end=1){
 const cv=$('#wave'),c=cv.getContext('2d');c.clearRect(0,0,1200,60)
 for(let i=0;i<1200;i+=6){
 const x=i/1200,h=3+52*(arr[Math.floor(x*arr.length)]||0)
 c.fillStyle=x<start||x>end?'#514542':x<pos?'#ff402b':'#ddcfc6aa'
 c.fillRect(i,30-h/2,3,h)
 }
}
function autoEditPage(){
 screen(previewPage)
 autoPreview(main)
}
function home(anchor){
 screen($('#landing').innerHTML,true,undefined,anchor)
 disposeHome=landing()
}
export async function openFilm(button){
 if(button.dataset.film){
  const draft=await project(films.find(x=>x[0]===button.dataset.film),fresh())
  if(!button.isConnected)return
  p=draft;images={};await editor()
  if(p===draft&&draft.arrangement==='Sleeve'&&audio?.paused)audio.currentTime=.65
  return
 }
  button.disabled=true
  try{
   const draft=await demo()
   const sample={Orbit:['Solar Return','16:9'],Portal:['Phase','1:1'],Frequency:['Signal','16:9']}[button.dataset.sample]
   if(sample){
    const {templates}=await import('./library.js')
    const preset=templates.find(t=>t.title===button.dataset.sample)
    if(!button.isConnected)return
    Object.assign(draft,{arrangement:null,selectedTemplate:true,setting:'automatic',fixBackdrop:false,
     mode:'Hybrid montage',intro:'Automatic',pace:'Balanced'},preset.options,
     {title:sample[0],ratio:sample[1],resolution:720})
    p=draft;images={};await editor();return
   }
   if(!button.isConnected)return
   Object.assign(draft,{media:{},length:15,start:draft.analysis.start,title:'Half Past June'},
    interpret('Emotional anime lyrics, rainy streets and nostalgic light',draft))
   if(button.dataset.sample==='Pulse'){
    draft.timeline=plan(draft).map((scene,i)=>({source:i,weight:(scene.next-scene.at)/draft.length,
      ...(!i?{visual:'Solar tide',ignoreImage:true}:{})}))
    Object.assign(draft,{mode:'Music visualizer',atmosphere:'Off'})
   }
   p=draft;images={};await editor()
  }catch{toast('Could not open this sample. Please retry.')}
  finally{button.disabled=false}
 }
const field=(k,name,type='text')=>`<label>${name}<input id="${k}" data-key="${k}" type="${type}" value="${esc(p[k])}"></label>`
const select=(k,name,list)=>`<label>${name}<select id="${k}" data-key="${k}">${list.map(v=>`<option ${p[k]==v?'selected':''}>${v}</option>`).join('')}</select></label>`
function treatment(label){
 p.anime??='Melancholic'
 return select('style',label,styles)+'<div id="worlds" data-scene="'+esc(p.anime)+'" '+(p.style==='Anime Cinematic'?'':'hidden')+'>'+select('anime','Anime direction',worlds)+'<p>Use the scene preview or add your own artwork.</p></div>'
}
function bind(after=()=>{}){
 main.querySelectorAll('[data-key]').forEach(el=>{
  el.oninput=()=>{
   const key=el.dataset.key
   p[key]=typeof p[key]==='number'?+el.value:el.value
   const worldsPanel=$('#worlds')
   if(worldsPanel){
    worldsPanel.hidden=p.style!=='Anime Cinematic'
    worldsPanel.dataset.scene=p.anime
   }
   after(key)
  }
 })
}
function assetFields(){return Object.entries(assets).map(([k,label])=>`<label>${label} ${p.media[k]?'✓ <button type=button data-remove='+k+'>Remove</button>':''}<input type=file id=${k} accept="${k==='footage'?'video':'image'}/*"></label>`).join('')}
function bindAssets(){
 main.querySelectorAll('[data-remove]').forEach(el=>el.onclick=e=>{e.preventDefault();delete p.media[el.dataset.remove];delete images[el.dataset.remove];el.parentNode.firstChild.textContent=assets[el.dataset.remove];el.remove()})
 for(const k in assets)$('#'+k).onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
 if(!file.size||file.size>(k==='footage'?150:15)*1048576||file.type.includes('svg')||!file.type.startsWith(k==='footage'?'video/':'image/'))throw Error()
 const project=p,img=await media(k,file)
 if(k==='footage'){
  toast('Scanning footage for cuts…')
  const shots=await inspect(img)
  if(project!==p||!e.target.isConnected)return
  p.shots=shots
  toast('Footage ready · '+shots.length+' candidate shots')
 }
 if(project!==p||!e.target.isConnected)return
 images[k]=img;p.media[k]=file
 if(k==='background')p.fixBackdrop=false
 if(k==='cover'){
 const c=document.createElement('canvas').getContext('2d');c.drawImage(img,0,0,1,1)
 const rgb=[...c.getImageData(0,0,1,1).data].slice(0,3)
 p.color='#'+rgb.map(n=>Math.round(50+n*205/Math.max(1,...rgb)).toString(16).padStart(2,'0')).join('')
 if($('#color'))$('#color').value=p.color
 }
 if(k==='footage'&&$('#scenes')&&!p.design&&!p.arrangement){p.format='Cinematic';document.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('active',b.dataset.f===p.format))}
 e.target.title=assets[k]+' ready'
 if($('#scenes')){scenes();save();toast(assets[k]+' added')}
 }catch{toast('Use a playable video up to 150 MB or raster image up to 15 MB.');e.target.value=''}
 }
}
function lengths(project){
 const full=project.analysis.duration
 return [...new Set([15,20,24,30,40,60,Math.min(full,maxSeconds()),project.length,full])]
  .filter(n=>n>0&&n<=full).sort((a,b)=>a-b)
}
function lengthLabel(n,full){
 const seconds=n.toFixed(1)+' s'
 return n===full?'Full track · '+seconds:seconds
}
function create(editing=false,workflow=""){
 const extra=editing?`<div class="pair songOptions"><div>
 ${select("format","Video type",formats)}
 <div class=pair>${field('genre','Genre')+field('mood','Mood')}</div>
 ${field('date','Release date','date')+field('link','Streaming link','url')}
 </div><div><h3>Lyrics & visuals</h3><details><summary>Find or transcribe lyrics</summary><div class=lyricTools>
 <label><input type=checkbox id=allowLookup> Auto-match tagged songs on LRCLIB</label>
 <p>Find lyrics and auto-match send the song title and artist to LRCLIB. Duration is checked on this device.</p>
 <div class=row><button id=findLyrics>Find lyrics</button><button type=button id=voiceLyrics>Extract lyrics from audio</button><select id=voiceLanguage aria-label="Audio language">${captionOptions}</select><button type=button id=cancelLyrics hidden>Stop</button></div>
 ${fastCaptionChoice()}<p>On device by default · Up to 5 minutes. First use downloads a speech model. Check the words before export.</p>
 <p id=lyricNotice role=status></p></div></details>
 <label>Lyrics · Optional<textarea rows=3 id=lyrics data-key=lyrics placeholder="Paste one line per row, or import timed LRC">${esc(p.lyrics)}</textarea></label>
 <div class=lyricTools><label id=reviewRow hidden><input id=checkWords type=checkbox> I reviewed the uncertain transcript.</label>
 <label id=rightsRow hidden><input id=rights type=checkbox> I own or have permission to use these lyrics in this video.</label></div>
 <label>Import TXT or LRC<input type=file id=lrc accept=".txt,.lrc"></label>${field('language','Language')}
 <details><summary>Replace footage or add artwork</summary>${assetFields()}</details>${field('instructions','Creative notes')}</div></div>`:''
 screen(`<section class="page create songSetup ${editing?'songEdit':''}">
 <h2>${editing?'Edit song & lyrics':workflow==='Lyric'?'Lyrics Video':workflow==='Audio'?'Music Visualizer':'Quick Create'}</h2>
 <p class=lede>${editing?'Update your track, lyrics and release details.':'Add your track, choose a length and open Studio.'}</p>
 ${editing?'':'<div class="voiceMode" role="group" aria-label="What are you making?"><button type=button id=musicMode aria-pressed=true><b>Music video</b></button><button type=button id=voiceMode aria-pressed=false><b>Voiceover <em>Creator</em></b></button></div><div class="quickLayout"><div class="quickMedia">'}
 <div class="trackFile"><label id=drop><span class=uploadIcon aria-hidden=true>↑</span><strong>Drop your song here</strong><span class=choose>Choose audio</span><input id=audio type=file accept="audio/*,.m4a"><span>MP3, WAV, M4A · Up to 150 MB</span></label><div id=info role=status></div></div>

 <video id="sourcePreview" hidden playsinline preload="auto" aria-label="Narrated clip preview"></video>
 <div id=excerpt hidden>
 <div class=cutHeader><div>Song section <output id=cut for="startAt duration"></output></div>
 <label>Length<select id=duration required></select></label></div>
 ${editing?'':'<label id="outputShape">Video format<select id="quickRatio"><option value="9:16">Reels & Shorts · 9:16</option><option value="16:9">YouTube · 16:9</option><option value="1:1">Square · 1:1</option></select></label>'}
 <canvas id=wave width=1200 height=60></canvas>
 <input type=range id=startAt aria-label="Excerpt start" step=.01 min=0>
 <button type=button id=audition>▶ Play selection</button>
 </div>
 ${editing?'':`
 <div class="sceneUploads">
  <label class="addFootage"><span>Add clips or photos</span><input id="starterClips" type="file" accept="video/*,image/jpeg,image/png,image/webp,image/avif" multiple></label>
  <div id="clipList"></div>
 </div>
 </div><div class="quickSettings">
 <div hidden id="voiceScript">
  <h3>Captions</h3>
  <div class="captionModes" role="group" aria-label="Caption source">
   <button type="button" data-caption="auto" aria-pressed="true">Auto captions</button>
   <button type="button" data-caption="script" aria-pressed="false">Add script</button>
  </div>
  <label id="omitCaption"><input type="checkbox"> No captions</label>
  <div id="autoFields">
   <label>Language<select id="spoken">${captionOptions}</select></label>
   <small>Hindi speech appears in Roman letters in Auto mode.</small>
   ${fastCaptionChoice()}
   <label>Names & terms (optional)<input id="captionTerms" maxlength="600" placeholder="Names, brands or technical terms"></label>
  </div>
  <div id="scriptFields" hidden>
   <label>Your script<textarea id="narration" rows="7" placeholder="Paste or type what you say in the recording"></textarea></label>
   <small>Timing is estimated. Adjust it in Studio.</small>
  </div>
 </div>`}
 <div class="pair songNames">${field('title','Song name *')+field('artist','Artist name *')}</div>
 ${extra}

 <output id=buildStatus role=status></output>
 <div class=songActions>${editing?'<button id=next>Creative direction</button>':''}
 <button class=primary id=quick>${editing?'Back to Studio':'Continue to Studio'} →</button></div>${editing?'':'</div></div>'}</section>`)
 bind()
 const duration=$('#duration'),submit=$('#quick')
 if(!editing){
  const settings=$('.quickSettings'),uploads=$('.sceneUploads')
  settings.insertBefore(uploads,$('#buildStatus'))
 }
 const voiceMode=$('#voiceMode')
 const shape=$('#quickRatio')
 if(shape)shape.value=p.ratio
 let needsLength=!editing&&!p.inStudio
 const files=[]
 let sourceVideo
 let captionMode='auto'
 function refreshUpload(){
  if(editing)return
  $('.sceneUploads span').textContent=voice&&!files.length?'Add clips or photos':'Add clips or photos (optional)'
  $('#drop .choose').textContent=p.song?'Replace file':voice?'Choose video or audio':'Choose audio'
  $('#drop>span:last-child').textContent=voice?'MP4, MOV, WebM or audio · Up to 150 MB':'MP3, WAV, M4A · Up to 150 MB'
  const guide=files.includes(p.song)
   ?'Your video includes the voice. Check the clip below.'
   :'Upload a video with speech, or pair a voice recording with clips or photos.'
  $('.songSetup .lede').textContent=voice?guide:'Add your track, choose a length and open Studio.'
  const action={auto:'Generate captions',script:'Use script in Studio',off:'Open in Studio'}[captionMode]
  submit.textContent=(voice?action:'Continue to Studio')+' →'
 }
 function showFiles(){
  refreshUpload()
  const list=$('#clipList')
  list.replaceChildren()
  files.forEach((file,i)=>{
   const row=document.createElement('div'),name=document.createElement('span')
   name.textContent=(i+1)+'. '+file.name
   row.append(name)
   for(const [label,title,delta] of [['↑','Earlier',-1],['↓','Later',1],['×','Remove',0]]){
    const button=document.createElement('button')
    button.type='button';button.textContent=label;button.ariaLabel=title+' '+file.name
    button.disabled=!files[i+delta]
    button.onclick=()=>{files.splice(i,1);if(delta)files.splice(i+delta,0,file);showFiles()}
    row.append(button)
   }
   list.append(row)
  })
 }
 if(!editing)$('#starterClips').onchange=e=>{
  const additions=Array.from(e.target.files)
  e.target.value=''
  if(files.length+additions.length>12)return toast('Choose up to 12 clips or photos in total.')
  files.push(...additions)
  showFiles()
 }
 let voice=false,job
 if(voiceMode){
  $('#musicMode').onclick=()=>setMode(false)
  voiceMode.onclick=()=>setMode(true)
  const omit=$('#omitCaption input')
  omit.onchange=()=>{
   const selected=$('#voiceScript [data-caption][aria-pressed=true]')
   captionMode=omit.checked?'off':selected.dataset.caption
   $('#autoFields').hidden=captionMode!=='auto'
   $('#scriptFields').hidden=captionMode!=='script'
   refreshUpload()
  }
  $('#voiceScript').onclick=e=>{
   const button=e.target.closest('[data-caption]')
   if(!button||job)return
   omit.checked=false
   captionMode=button.dataset.caption
   for(const option of document.querySelectorAll('#voiceScript [data-caption]')){
    option.setAttribute('aria-pressed',option===button)
   }
   $('#autoFields').hidden=captionMode!=='auto'
   $('#scriptFields').hidden=captionMode!=='script'
   if(captionMode==='script')$('#narration').focus()
   refreshUpload()
  }
 }
 async function setMode(next){
  if(voice===next||job||$('#info').hasAttribute('aria-busy'))return
  if(!voice&&account()?.plan!=='creator'&&!await allowAI())return
  if(!voiceMode.isConnected)return
  voice=next
  $('#outputShape').hidden=voice
  if(!voice&&p.song){needsLength=true;info()}
  player.pause()
  if(!voice)player.hidden=true
  $('#audio').accept=voice?'audio/*,video/mp4,video/webm,video/quicktime':'audio/*,.m4a'
  $('.songSetup').classList.toggle('voiceSetup',voice)
  voiceMode.setAttribute('aria-pressed',voice)
  $('#musicMode').setAttribute('aria-pressed',!voice)
  $('#voiceScript').hidden=!voice
  $('.cutHeader div').firstChild.textContent=voice?'Voice section ':'Song section '
  $('.songNames').hidden=voice
  $('#drop strong').textContent=voice?'Choose a video or voice recording':'Drop your song here'
  refreshUpload()
  if(voice&&p.song){p.start=0;p.length=p.analysis.duration;info()}
 }
 async function buildVoice(){
  if(!files.length||files.length>12){$('#starterClips').focus();return toast('Add a clip or photo to show while your voice plays.')}
  const script=captionMode==='script'?$('#narration').value.trim():''
  if(captionMode==='script'&&!script){
   $('#narration').focus()
   return toast('Paste your script or select Auto captions.')
  }
  const project=p,controller=job=new AbortController()
  const current=()=>project===p&&submit.isConnected&&!controller.signal.aborted
  const status=$('#buildStatus'),report=message=>{if(current())status.textContent=message}
  const inputs=[...$('.songSetup').querySelectorAll('input,textarea,select,button')].filter(el=>!el.disabled)
  inputs.forEach(el=>el.disabled=true)
  const cancel=document.createElement('button')
  cancel.textContent='Cancel'
  cancel.onclick=()=>{controller.abort();status.textContent='Cancelled'}
  submit.after(cancel)
  try{
   const access=await fetch('/account/creator-asset?id=voice-cut',{method:'POST',signal:controller.signal})
   if(!current())return
   if(!access.ok)return panel('pricing','Voiceover edits require Creator.')
   const voiceCut=await loadVoiceCut()
   if(!current())return
   project.captionVocabulary=$('#captionTerms').value.trim()
   report('Preparing audio…')
   let caption={lines:[],lyrics:'',original:'',lyricSource:null}
   if(captionMode!=='off'){
    const speech=new AbortController()
    const skip=document.createElement('button')
    skip.textContent='Skip captions and edit'
    skip.onclick=()=>speech.abort()
    if(!script)cancel.before(skip)
    try{
     caption=await voiceCut.narration(project,script,$('#spoken').value,AbortSignal.any([controller.signal,speech.signal]),report,!!$('#voiceScript [data-fast-captions]')?.checked)
    }catch(error){
     if(!speech.signal.aborted)throw error
    }finally{skip.remove()}
   }
   if(!current())return
   report('Placing your clips…')
   const assigned=await importSceneClips(project,[],0,files,current,durations=>voiceCut.sequence(project,caption.lines,files.length,durations))
   if(!assigned||!current())return
   const timeline=voiceCut.voiceShots(project,assigned,caption.lines)
   Object.assign(project,caption,{timeline,marketTemplate:'voice-cut',selectedTemplate:true,design:null,arrangement:null,ratio:'9:16',format:'Lyric',hideTitle:true,title:project.title||'Voiceover edit',artist:project.artist||'Narrator',color:'#ffb344',textY:67})
   report('Preparing preview…')
   return editor()
  }catch(error){report(error.message+' Choose Add script or No captions to continue.')}
  finally{job=null;inputs.forEach(el=>el.disabled=false);cancel.remove()}
 }
 submit.disabled=!p.song
 $('#title').placeholder='Enter song name'
 $('#title').required=true
 $('#artist').placeholder='Artist or band'
 $('#artist').required=true
 $('#artist').addEventListener('input',e=>e.target.setCustomValidity(''))
 if(editing&&p.format==='Lyric'&&!p.lyrics)$('#lyrics').focus({preventScroll:true})
 const lyricUI=editing?lyricsUI(p,$(".create")):null
 if(editing){
 bindAssets()
 for(const [key,choices] of Object.entries({
  genre:['Cinematic','Electronic','Hip-hop','Lo-fi','Ambient','Pop','Rock','Anime'],
  mood:['Romantic','Melancholic','Energetic','Dreamy','Atmospheric','Nocturnal']
 })){
  const list=document.createElement('datalist')
  list.id=key+'-choices'
  for(const choice of choices)list.append(new Option(choice,choice))
  main.append(list)
  $('#'+key).setAttribute('list',list.id)
 }
 }
 const player=audio=$('#sourcePreview')
 const play=$('#audition')
 const stamp=t=>Math.floor(Math.round(t*10)/600)+':'+(Math.round(t*10)%600/10).toFixed(1).padStart(4,'0')
 play.onclick=()=>{
  if(!player.paused)return player.pause()
  player.currentTime=p.start
  player.play().catch(()=>toast('Could not play this file.'))
 }
 let stopFrame
 function checkEnd(){
  if(!player.isConnected||player.paused)return
  if(player.currentTime>=p.start+p.length){player.pause();return}
  stopFrame=requestAnimationFrame(checkEnd)
 }
 player.onplay=()=>{play.textContent='Ⅱ Pause';cancelAnimationFrame(stopFrame);checkEnd()}
 audio.onpause=()=>play.textContent='▶ Play selection'
 function info(){
 audio.hidden=!voice||!/^video\//.test(p.song.type)
 audio.src=url(p.song)
 const a=p.analysis,slider=$('#startAt')
 $('#excerpt').hidden=false
 duration.replaceChildren()
 for(const n of lengths(p)){
  const label=lengthLabel(n,a.duration)
  duration.add(new Option(!editing&&n!==a.duration?'Reel · '+label:label,n))
 }
 if(needsLength&&!voice){
  const placeholder=new Option('Full track or reel?','')
  placeholder.disabled=true
  duration.prepend(placeholder)
  duration.value=''
 }else duration.value=p.length
 duration.onchange=()=>{
  needsLength=false
  slider.disabled=play.disabled=false
  p.length=+duration.value
  slider.max=Math.max(0,a.duration-p.length)
  slider.oninput()
 }
 slider.max=Math.max(0,a.duration-p.length);slider.value=p.start
 const display=()=>{
 if(!duration.value){
  slider.hidden=false
  slider.disabled=play.disabled=true
  $('#cut').textContent=''
  $('#buildStatus').textContent='Choose full track or a shorter reel.'
  waveform(a.waveform,0,0,1)
  return
 }
 slider.disabled=play.disabled=false
 slider.hidden=p.length===a.duration
 $('#cut').textContent=stamp(p.start)+' – '+stamp(p.start+p.length)
 $('#buildStatus').textContent=p.length>maxSeconds()+.01?'You can edit the full track. Export limit on this server is '+maxSeconds()+'s.':''
 waveform(a.waveform,audio.currentTime/a.duration,p.start/a.duration,(p.start+p.length)/a.duration)
 }
 slider.oninput=()=>{p.start=Math.min(+slider.value,a.duration-p.length);audio.currentTime=p.start;display()}
 $('#wave').onclick=e=>{slider.value=a.duration*e.offsetX/e.target.clientWidth;slider.oninput()}
 slider.oninput()
 audio.ontimeupdate=()=>{if(slider.isConnected){if(!audio.paused&&audio.currentTime>=p.start+p.length)audio.pause();display()}}
 display()
 $('#drop').classList.add('ready');$('#info').textContent=(p.song.name||'Sample track')+' · '+stamp(a.duration)}
 if(p.song)info()
 refreshUpload()
 let version=0
 async function upload(file){
 if(!file||job)return
 const panel=$("#info");let n=++version;lyricUI?.cancel();submit.disabled=true;if(editing)$('#next').disabled=true;panel.setAttribute('aria-busy','true');panel.textContent='Finding tempo and highlights…'
 try{
 const narratedVideo=voice&&/\.(mp4|webm|mov)$/i.test(file.name)
 if(narratedVideo&&files.length>=12&&!files.includes(sourceVideo))return toast('Remove a clip to make room for your video.')
 if(file.size>150*1048576||!narratedVideo&&!file.name.match(/\.(mp3|wav|m4a|ogg|aac|flac)$/i))throw Error()
 const [a,meta]=await Promise.all([analyze(file),metadata(file)])
 if(!panel.isConnected||n!==version)return
 if(a.duration<1)throw Error()
 const replacing=!!p.song
 if(replacing&&!p.demo&&(p.lyrics||p.timeline||Object.keys(p.exports).length)&&!await ask('Replace song?','Replace this song and reset lyrics and exports while keeping the visual edit?','Replace song')){info();return}
 p.hideTitle=true
 lyricUI?.reset()
 const name=meta.title?.trim()
 const taggedName=name&&name!==file.name&&!/\.(mp[34]|wav|ogg|m4a|aac|flac)$/i.test(name)?name:undefined
 for(const [key,value] of Object.entries({title:taggedName,artist:meta.artist,genre:meta.genre})){
  if(replacing||!p[key]){p[key]=value||'';if($('#'+key))$('#'+key).value=p[key]}
 }
 p.markers=[];p.beatOffset=0;p.analysis=a;p.pendingExport=null;p.copyDraft=null;p.credit=null;p.pack=null;if(!replacing)p.timeline=null;p.marketSong=null;p.song=file;p.demo=false;p.start=a.start;p.length=Math.min(15,a.duration);p.lines=[];p.exports={}
 const previous=files.indexOf(sourceVideo)
 if(previous>=0)files.splice(previous,1)
 sourceVideo=narratedVideo?file:null
 if(sourceVideo)files.unshift(sourceVideo)
 if(!editing){needsLength=true;showFiles()}
 if(voice||p.marketTemplate==='voice-cut'){p.start=0;p.length=a.duration}
 info()
 if(editing)await lyricUI.load(meta)
 else{
  const item=embedded(meta,a.duration)
  p.audioId=meta.id;p.album=meta.album||'';p.lyrics=item?.text||'';p.lyricSource=item?.source
  p.language=languageOf(p.lyrics,item?.hint||meta.language)
  p.lyricPermission=false;p.transcriptReviewed=false
 }
 }catch{if(n===version){toast('Invalid audio. Choose a playable song of at least 1 second, up to 150 MB.');$('#info').textContent='';if(p.song)info()}}
 finally{if(n===version&&panel.isConnected){panel.removeAttribute('aria-busy');submit.disabled=!p.song;if(editing)$('#next').disabled=false}}
 }
 $('#audio').onchange=e=>{const file=e.target.files[0];e.target.value='';upload(file)}
 const drop=$('#drop')
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')}
 drop.ondragleave=()=>drop.classList.remove('dragging')
 drop.ondrop=e=>{
  e.preventDefault()
  drop.classList.remove('dragging')
  upload(e.dataTransfer.files[0])
 }
 if(editing)$('#lrc').onchange=async e=>{const f=e.target.files[0];if(f&&f.size<500000){lyricUI?.cancel();$('#lyrics').value=await f.text();$('#lyrics').dispatchEvent(new Event('input'));}else toast('Select a text file below 500 KB')}
 $('#quick').onclick=()=>prepare(true)
 if(editing)$('#next').onclick=()=>prepare(false)
 async function prepare(quick){
 if(submit.disabled)return toast('Finishing song analysis. You can stop lyric lookup to continue.')
 lyricUI?.cancel()
 if(!p.song)return toast(voice?'Choose a video or voice recording first.':'Choose a song first.')
 if(!duration.value){duration.focus();return toast('Choose full track or a reel length first.')}
 if(voice)return buildVoice()
 if(shape)p.ratio=shape.value
 p.title=p.title.trim()
 if(!p.title){$('#title').focus();return toast('Enter the song name.')}
 p.artist=p.artist.trim()
 if(!p.artist){
  const field=$('#artist')
  field.setCustomValidity('Enter the artist or band name.')
  field.focus();toast(field.validationMessage)
  return
 }
 if(p.original!==p.lyrics||!p.lines.length)p.lines=parse(p.lyrics,p.analysis.duration)
 p.original=p.lyrics;p.pack=null;p.copyDraft=null
 const tone=emotion(p.mood+' '+p.lyrics)
 if(!p.selectedTemplate&&!p.inStudio)p.anime=worlds[tone]||(p.analysis.bpm>135?'Action':p.analysis.bpm<90?'Romantic':'Melancholic')
 let hint=p.genre+' '+p.mood
 if(!p.selectedTemplate&&!p.inStudio)p.style=/anime/i.test(hint)?'Anime Cinematic':/dance|rock|fast|energetic/i.test(hint)?'Energetic':/pop|love|soft|romantic/i.test(hint)?'Dreamy':/electro|techno/i.test(hint)?'Futuristic':/jazz|retro/i.test(hint)?'Vintage film':p.style

 if(p.instructions&&p.appliedInstructions!==p.instructions){Object.assign(p,interpret(p.instructions,p));p.appliedInstructions=p.instructions}
 if(files?.length){
  const project=p
  submit.disabled=true
  try{
   const items=await importSceneClips(project,[],0,files,()=>p===project&&submit.isConnected,d=>appendMedia(project,[],d))
   if(!items)return
   p.timeline=items
  }catch(error){return toast(error.message)}
  finally{submit.disabled=false}
 }
 if(quick)return editor()
 direction()
 }
}
async function generate(p){
 if(p.lyricSource&&!p.lyricPermission)throw Error('Confirm lyric permissions first.')
 const {title,artist,genre,mood,date,link,language,instructions,style,color,lyrics,start,length,analysis:{duration,bpm}}=p
 const r=await post('/ai',JSON.stringify({title,artist,genre,mood,date,link,language,instructions,style,color,look:JSON.stringify({setting:p.setting,lighting:p.grade,atmosphere:p.atmosphere,size:p.textScale,transitionMs:p.transitionMs}),lyrics:lyrics.slice(0,12000),start,length,duration,bpm,format:p.format,anime:p.style==='Anime Cinematic'?p.anime:'',candidates:[p.start,0,p.analysis.start,p.analysis.start30,...(p.analysis.highlights||[]).map(x=>x.start)],sections:p.analysis.sections?.slice(0,24),energy:p.analysis.energy.filter((_,i)=>i%50===0),assets:Object.keys(p.media).join(', ')}))
 const pack=await r.json()
 if(pack.setting){
  p.atmosphere=pack.atmosphere||'Off'
  p.ink=pack.textColor||'#fff9ef'
  if(pack.headlineMode&&pack.headlineMode!=='none'){
   p.overlay=pack.headlineMode==='artist'?p.artist:p.title
   p.entrance=pack.headlineMotion
   p.textY={upper:18,center:50,lower:82}[pack.headlinePosition]
  }
  p.setting=pack.setting
  p.grade=pack.lighting
  const relative=instructions.match(/\b(larger|bigger|smaller)\s+(?:text|type|typography|font|headline)\b/i)
  const factor=relative?.[1].toLowerCase()==='smaller'?0.8:1.25
  p.textScale=relative?Math.min(175,Math.max(50,Math.round((p.textScale??100)*factor))):{small:78,regular:100,large:132}[pack.typeSize]
  p.transitionMs={fast:140,medium:420,slow:900}[pack.pace]
  p.camera=''
  p.transition=''
 }
 p.start=pack.start
 p.pack=pack
 if(p.style==='Anime Cinematic')pack.style=p.style
 p.style=pack.style;p.color=pack.color
 return pack
}
async function direction(){
 screen(`<section class="page direction"><small>CREATIVE DIRECTION</small><h2>Set the tone.</h2><div class=pair><div>
 <h3>${esc(p.title)} · ${p.analysis.bpm} BPM</h3><p id=highlight>Suggested highlight from ${p.start.toFixed(2)}s · ${p.length.toFixed(1)} seconds</p>
 ${treatment('Visual treatment')+field('color','Accent','color')}
 ${field('instructions','Describe your video or request a change')}<div id=concept></div><button class=outline id=ai>Generate with AI ↗</button><p>Creator only · Requests consent before sending text.</p>
 <div class=row><button data-go=edit>← Details</button><button class=primary id=open>Open editor →</button></div></div>
 <div class=stage><canvas width=450 height=800></canvas></div></div></section>`)
 await loadImages();if(!$('#open'))return
 function update(){
 const pack=p.pack
 const cuts=plan(p);$('#highlight').textContent='Suggested highlight from '+p.start.toFixed(2)+'s · '+p.length.toFixed(1)+' seconds'
 const analysis=p.analysis
 $('#concept').innerHTML='<small>'+(pack?'NextTrim AI':'Track analysis')+'</small><p>'+esc(pack?[pack.concept,pack.progression,pack.segmentReason].join(' '):[(analysis.sections||[]).length+' sections',analysis.transitions?.length+' transitions',analysis.chorus!=null?'Possible chorus at '+Number(analysis.chorus).toFixed(1)+'s':'No clear repeated peak'].join(' · '))+'</p><details><summary>Scene storyboard</summary>'+cuts.map((s,i)=>'<p><b>'+s.at.toFixed(2)+'s</b> &nbsp; '+esc(s.ai?[s.ai.theme,s.ai.emotion,s.ai.action,s.ai.camera,s.ai.transition].join(' · '):(p.style==='Anime Cinematic'?worlds[s.world]:s.environment)+' · '+Math.round(s.mean*100)+'% energy')+'</p>').join('')+'</details><details><summary>Audio structure · estimates</summary>'+(analysis.sections||[]).map(s=>'<p>'+s.start.toFixed(1)+'s · '+esc(s.role)+' · '+esc(s.vocals)+'</p>').join('')+'</details>'
 }
 update();bind(update)
 let t=performance.now()
 function loop(){draw($('.stage canvas'),p,p.start+1+(performance.now()-t)/1000%(Math.max(1,p.length-2)),images);raf=requestAnimationFrame(loop)}loop()
 $('#open').onclick=editor
 $('#ai').onclick=async e=>{
 if(!await allowAI())return
 if(p.lyricSource&&!p.lyricPermission)return toast('Confirm lyric rights in Edit song & lyrics before using AI.')
 if(!await ask('Share with NextTrim AI?','Send song details, lyrics, creative notes, asset types and analysis summary to NextTrim AI? External AI services may retain or train on submitted text. No audio or artwork leaves your device.','Send details'))return
 const btn=e.target;btn.disabled=true;btn.textContent='Directing…'
 try{
 const pack=await generate(p);if(!btn.isConnected)return;$('#style').value=p.style=pack.style;$('#color').value=p.color=pack.color;$('#worlds').hidden=p.style!=='Anime Cinematic';update()
 }catch(e){toast('NextTrim AI is unavailable right now. You can still open the editor.')}finally{btn.disabled=false;btn.textContent='Generate with AI ↗'}
 }
}
function dimensions(px){
 const long=Math.round(px*16/9)
 return p.ratio==='9:16'?[px,long]:p.ratio==='1:1'?[px,px]:[long,px]
}
const experiments=new WeakSet()
async function save(project=p){
 if(experiments.has(project))return
 project.updated=Date.now()
 const write=store('put',project)
 await write
}
export async function studioTest(){
 if(location.pathname!=='/studio-test')return
 const {launch,editable}=await import('./studio-test.js')
 const seconds=Number(new URLSearchParams(location.search).get('edit'))
 if([12,60,180].includes(seconds)){
  const fixture=await editable(seconds)
  p={...fresh(),...fixture,analysis:await analyze(fixture.song)}
  experiments.add(p)
  return editor()
 }
 main.inert=true
 await launch(async fixture=>{
  p={...fresh(),...fixture,analysis:await analyze(fixture.song)}
  experiments.add(p)
  await editor()
  if(!audio||$('.edit')?.hasAttribute('aria-busy'))throw Error('Studio could not load the test clips')
  busy=true
  audio.pause()
  for(const asset of Object.values(images))asset.pause?.()
  return {project:p,frame:async(canvas,t)=>{
   if(!experiments.has(p))throw Error('Test session ended')
   await syncClip(p,t,true)
   await syncLayers(p,images,t,false,true)
   draw(canvas,p,t,images)
   if(Math.round(t*30)%6===0){
    const preview=$('#preview')
    preview.getContext('2d').drawImage(canvas,0,0,preview.width,preview.height)
   }
  }}
 },()=>{busy=false})
}
async function editor(){
 if(p.marketTemplate==='voice-cut'){
  const draft=p
  if(!await allowAI()||draft!==p)return
  try{await loadVoiceCut()}catch{return toast('Could not load the voiceover template. Please retry.')}
  if(draft!==p)return
 }
 if(!p.artist?.trim()){create();$('#artist').focus();return toast('Enter the artist or band name.')}
 if(p.design){
  const draft=p
  try{await loadFilm(p.design)}catch(e){return panel('pricing',e.message)}
  if(draft!==p)return
 }
 p.inStudio=true
 p.textScale??=100
 p.textY??=70
 p.transitionMs??=420
 p.setting??='automatic'
 p.align??='center'
 p.entrance??='Still'
 p.grade??='Original'
 p.atmosphere??='Off'
 const undo=[],redo=[]
 // Quick Create already decoded these files to validate their duration.
 // Hand their object URLs across navigation once, then let Studio own them.
 const prepared=new Map()
 for(const file of Object.values(p.media)){
  const element=preparedClips.get(file)
  if(!element)continue
  preparedClips.delete(file)
  prepared.set(file,element)
  urls=urls.filter(src=>src!==element.src)
 }
 screen(`<section class="page edit" aria-busy="true"><div class=bar><small>ADVANCED STUDIO · ${p.demo?'SAMPLE · ':''}${esc(p.title)}</small>
 <div class=row><button id=save>Save project</button><button id=saveAccountDraft ${accountDraftBytes()?'':'hidden'}>Save account copy</button><button id=results>Campaign & copy →</button><button id=export class=primary>Export MP4 ↗</button></div></div>
 <div id=exportStatus hidden><span role=status></span> <button type=button>Check credits</button><button type=button aria-label="Dismiss notice">×</button></div>
 <h3>${esc(p.title)} &nbsp; <code>${p.analysis.bpm} BPM · ${p.analysis.duration.toFixed(1)}s</code></h3>
 <div class=editor><div class=panel><small>COMPOSITION</small><details id=stack><summary>Layers & audio mix</summary><div id=layers></div></details><h3>Video format</h3>
 <div class=row>${formats.map((f,i)=>`<button data-f="${f}">${names[i]}</button>`).join('')}</div>
 ${treatment('Treatment')+select('lyricStyle','Lyric motion',['Editorial','Kinetic','Atmospheric'])}
 <div class=row><button id=timing>Lyric timing (${p.lines.length})</button><button data-go=edit>Edit song & lyrics</button></div>
 <details><summary>Change artwork & footage</summary>${assetFields()}</details>
 <button data-go=market>Marketplace ↗</button><br><br><button id=direct>← Creative direction</button></div>
 <div class="stage panel"><canvas id=preview></canvas><canvas width=1200 height=60 id=wave></canvas><audio controls></audio>
 <div class=bar><code id=clock></code><button id=suggest>Use suggested highlight</button></div>
 <input id=scrub aria-label="Excerpt start" type=range step=.01 min=0>
 <div class=row><button id=here>Start at playhead</button><button id=play>▶ Preview</button></div></div>
 <div class=panel><small>OUTPUT</small><h3>Video settings</h3>${select('ratio','Aspect ratio',['9:16','1:1','16:9'])+select('length','Duration in seconds',lengths(p))+select('resolution','Resolution (px) · 360 draft',[360,720,1080])+select('font','Typeface',['Auto','Georgia','Arial','Impact','Courier New'])+field('color','Accent','color')+field('intensity','Motion intensity','range')}
 <details id=typography><summary>Text & motion</summary>
 ${field('overlay','Headline')+select('align','Alignment',['left','center','right'])+field('textY','Vertical position','range')+field('textScale','Text size','range')+field('ink','Text color','color')+select('entrance','Headline animation',['Still','Fade','Rise'])+select('camera','Camera',['','locked','push','pull','left','right','rise'])+select('transition','Transition',['','cut','wipe','dissolve','flash'])+field('transitionMs','Transition duration (ms)','range')+select('setting','Environment',['automatic','rain','city','eclipse','concert','ridge','moon','neon','dawn','mist','fire',...reels.map(r=>r[0])])+select('atmosphere','Motion overlay',['Off','Aurora','Rain','Snow','Embers','Tunnel','Radar','Leaks'])+select('grade','Lighting',['Original','Sunset','Midnight'])}
 <label>My templates<select id=looks></select></label><div class=row><button id=storeLook>Save as template</button><button id=loadLook>Apply</button></div></details>
 <details><summary>Release details</summary>${field('cta','Call to action')+field('date','Date','date')+field('link','Streaming link')}</details>
 <button class=outline id=all>Export core campaign</button></div></div><div class=bar><h3>Timeline</h3><div class=row><button id=undo disabled>Undo</button><button id=redo disabled>Redo</button><button id=split>Split at playhead</button></div></div><div id=track></div><div id=lanes></div><h3>Storyboard</h3><div id=scenes></div></section>`)
 const studio=$('.edit'),draft=p
 const pending=document.createElement('div')
 pending.className='openingStudio'
 pending.setAttribute('role','status')
 pending.textContent='Opening Studio…'
 studio.before(pending)
 audio=studio.querySelector('.stage audio')
 audio.src=url(p.song)
 for(const el of prepared.values())if(el.tagName==='VIDEO')urls.push(el.src)
 try{await loadImages(prepared)}catch{
  if(studio.isConnected){
   pending.textContent='Could not open this media. '
   const retry=document.createElement('button')
   retry.textContent='Retry'
   retry.onclick=editor
   pending.append(retry)
  }
  return
 }
 if(!studio.isConnected||p!==draft)return
 pending.remove()
 studio.removeAttribute('aria-busy')
 const cv=$('#preview'),scrub=$('#scrub'),a=audio; $('#wave').onclick=e=>a.currentTime=p.analysis.duration*e.offsetX/e.target.clientWidth
 function sync(reset=false){
 const position=a.currentTime
 ;[cv.width,cv.height]=dimensions(450)
 scrub.max=Math.max(0,p.analysis.duration-p.length);scrub.value=p.start=Math.max(0,Math.min(p.start,+scrub.max));if($('#position'))$('#position').max=p.length
 a.currentTime=reset||position<p.start||position>=p.start+p.length?p.start:position
 for(const el of document.querySelectorAll('[data-f]'))el.classList.toggle('active',el.dataset.f===p.format)
 }
 for(const option of $('#length').options){
  const n=Number(option.value)
  option.value=String(n)
  option.textContent=lengthLabel(n,p.analysis.duration)
 }
 for(const [id,min,max,value] of [['textScale',50,175,p.textScale],['transitionMs',50,1200,p.transitionMs]]){
  const el=$('#'+id)
  el.min=min
  el.max=max
  el.value=value
 }
 for(const el of [$('#camera'),$('#transition')])el.options[0].textContent='Automatic'
 const look=['design','marketTemplate','artScale','tempoScale','depth','warp','arrangement','highlight','texture','particles','spectrum','mode','intro','pace','fixBackdrop','atmosphere','setting','style','anime','lyricStyle','font','color','intensity','textScale','ink','align','textY','camera','transition','transitionMs','grade','entrance']
 const presets=new Map(JSON.parse(localStorage.getItem('nexttrim.templates')||'[]'))
 const legacy=localStorage.getItem('nexttrim.look')
 if(legacy&&!presets.has('Saved look'))presets.set('Saved look',JSON.parse(legacy))
 const listLooks=()=>{
  $('#looks').replaceChildren()
  for(const name of presets.keys())$('#looks').add(new Option(name,name))
  $('#loadLook').disabled=!presets.size
 }
 listLooks()
 $('#storeLook').onclick=async()=>{
  const name=await ask('Name this template','Save this look for your next edit.','Save template','Look '+(presets.size+1))
  if(!name)return
  const fields=Object.fromEntries(look.map(k=>[k,p[k]]))
  fields.textLayers=p.layers.filter(layer=>layer.kind==='text')
  presets.set(name,structuredClone(fields))
  localStorage.setItem('nexttrim.templates',JSON.stringify([...presets]))
  listLooks()
  $('#looks').value=name
  toast('Template saved on this device')
 }
 $('#loadLook').onclick=async()=>{
  const preset=presets.get($('#looks').value)
  if(!preset)return
  const key=preset.design||preset.marketTemplate||(preset.arrangement&&'t-art-'+preset.arrangement)
  if(key&&!await authorize(key))return
  p.design=p.marketTemplate=null
  for(const key of look)if(key in preset)p[key]=preset[key]
  if(preset.textLayers?.length){
   const other=p.layers.filter(l=>l.kind!=='text')
   p.layers=other.concat(structuredClone(preset.textLayers)).slice(0,12)
  }
  editor()
 }
 layerPanel(p,images,cv,a,media,save,toast)
 const clips=()=>plan(p).map((scene,i)=>scene.clip||{source:i,weight:(scene.next-scene.at)/p.length})
 const snapshot=()=>({items:p.timeline,time:a.currentTime,markers:p.markers})
 const lyricState=()=>Object.fromEntries(['lines','lyrics','original','lyricSource','lyricRecord','lyricPermission','transcriptReviewed','pack','copyDraft'].map(k=>[k,p[k]]))
 function replaceLyrics(patch){
  Object.assign(p,patch)
  scenes()
  cv.dispatchEvent(new Event('lyricsedit'))
  cv.dispatchEvent(new Event('timelineedit'))
  $('#undo').disabled=!undo.length
  $('#redo').disabled=!redo.length
  save()
 }
 function applyTimeline(items,time=a.currentTime,markers=p.markers){
  p.markers=markers
  p.timeline=items
  a.currentTime=time
  $('#undo').disabled=!undo.length
  $('#redo').disabled=!redo.length
  scenes()
  cv.dispatchEvent(new Event('timelineedit'))
  save()
 }
 function change(items,focus,markers){
  undo.push(snapshot())
  if(undo.length>200)undo.shift()
  redo.length=0
  const scene=Number.isInteger(focus)&&plan({...p,timeline:items})[focus]
  applyTimeline(items,scene?(scene.at+scene.next)/2:a.currentTime,markers)
 }
 function restore(from,to){
  if(!from.length)return
  if(from.at(-1).lyricEdit){
   to.push({lyricEdit:lyricState()})
   replaceLyrics(from.pop().lyricEdit)
   return
  }
  to.push(snapshot())
  const {items,time,markers}=from.pop()
  applyTimeline(items,Math.max(p.start,Math.min(time,p.start+p.length-.001)),markers||[])
 }
 $('#undo').onclick=()=>restore(undo,redo)
 $('#redo').onclick=()=>restore(redo,undo)
 $('#split').onclick=()=>{
  const time=a.currentTime
  const index=plan(p).findIndex(s=>time>s.at+.1&&time<s.next-.1)
  if(index<0||clips().length>=60)return toast('Split inside a scene, up to 60 clips')
  const items=clips(),clip=items[index]
  const weight=(time-plan(p)[index].at)/p.length
  const image=crypto.randomUUID()
  const offset=(clip.offset||0)+(time-plan(p)[index].at)*(clip.speed||1)
  const original='scene'+(clip.image??clip.source)
  if(p.media[original]){
   p.media['scene'+image]=p.media[original]
   images['scene'+image]=images[original]
  }
  items.splice(index,1,{...clip,weight},{...clip,image,offset,weight:clip.weight-weight})
  change(items,index+1)
 }
 const track=$('#track')
 track.change=change
 function trimBoundary(i,time){
  const items=clips(),shot=plan(p)[i]
  const total=items[i].weight+items[i+1].weight
  const weight=(time-shot.at)/p.length
  if(weight<=0||weight>=total||Math.abs(weight-items[i].weight)<.000001)return
  items[i]={...items[i],weight}
  items[i+1]={...items[i+1],weight:total-weight}
  change(items)
 }
 track.onpointerdown=e=>{
  const handle=e.target.closest('[data-trim]')
  if(!handle||e.button!==0||!e.isPrimary)return
  const i=Number(handle.dataset.trim),shots=plan(p),shot=shots[i]
  const left=handle.parentElement,right=left.nextElementSibling
  const end=shots[i+1].next,width=track.getBoundingClientRect().width
  if(end-shot.at<=.2)return
  const bubble=document.createElement('output')
  bubble.className='trimReadout'
  track.append(bubble)
  a.pause()
  let time=shot.next
  handle.setPointerCapture(e.pointerId)
  function paint(){
   left.style.flexGrow=time-shot.at
   right.style.flexGrow=end-time
   bubble.style.left=100*(time-p.start)/p.length+'%'
   bubble.textContent=(time-p.start).toFixed(2)+' s'
  }
  paint()
  handle.onpointermove=ev=>{
   const target=shot.next+(ev.clientX-e.clientX)*p.length/width
   time=Math.max(shot.at+.1,Math.min(end-.1,snapTime(p,target,width,[],ev.shiftKey)))
   paint()
   a.currentTime=time-.001
  }
  handle.onpointercancel=()=>{time=shot.next;paint()}
  handle.onlostpointercapture=()=>{
   bubble.remove()
   handle.onpointermove=handle.onpointercancel=handle.onlostpointercapture=null
   if(handle.isConnected)trimBoundary(i,time)
  }
 }
 track.onkeydown=e=>{
  if(!e.target.matches('[data-trim]')||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const i=Number(e.target.dataset.trim),shots=plan(p)
  const t=shots[i].next+(e.key==='ArrowLeft'?-1:1)/30
  if(t<shots[i].at+.1||t>shots[i+1].next-.1)return
  a.pause();a.currentTime=t-.001
  trimBoundary(i,t)
  track.children[i].querySelector('[data-trim]').focus({preventScroll:true})
 }
 sync(true);scenes()
 bind(k=>{
  if(k==='style'&&p.style!=='Anime Cinematic'&&p.mode==='Atmospheric anime')p.mode='Hybrid montage'
 if(k==='ratio'||k==='length')sync()
  if(k==='setting')p.fixBackdrop=p.setting!=='automatic'
 if(k==='length')layerPanel(p,images,cv,a,media,save,toast)
  if(k!=='intensity'&&!['textScale','textY','transitionMs','overlay','ink'].includes(k))scenes()
 })
 bindAssets()
 const followScene=mountWorkspace({p,a,demo,media,images,save,toast,scenes,change,clips,generate,sync,editor,analyze,parse,importSceneClips})
 const workspace=$('.edit')
 let timer
 function scheduleSave(){
  const project=p
  clearTimeout(timer)
  flushEdit=()=>{
   clearTimeout(timer)
   flushEdit=null
   return save(project).then(()=>true,()=>{toast('Could not save edits. Check browser storage and select Save again.');return false})
  }
  timer=setTimeout(flushEdit,550)
 }
 workspace.addEventListener('input',event=>{
  if(event.target.matches('[data-key],.projectName input,#endCard'))scheduleSave()
 })
 workspace.onchange=event=>{
  if(event.target.closest('#layers,#track,#browserTools'))return
  if(event.target.matches('input[type=file],#position'))return
  scenes()
  scheduleSave()
 }
 $('#save').onclick=async e=>{
  const button=e.currentTarget,caption=button.textContent
  button.disabled=true;button.textContent='Saving…'
  try{await save();if(button.isConnected)toast('Saved to My Projects')}
  catch{toast('Save failed. Check browser storage and try again.')}
  finally{button.disabled=false;button.textContent=caption}
 }
 $('#saveAccountDraft').onclick=async e=>{
  const button=e.currentTarget,project=p,user=account(),limit=accountDraftBytes()
  if(!user||!limit)return
  if(!await ask('Save an account copy?', 'Upload one encrypted copy of this draft and its source media, up to 16 MB. Open it from My Projects on another device. Finished MP4s stay on this device.', 'Save account copy'))return
  if(project!==p||account()?.id!==user.id)return
  button.disabled=true
  button.textContent='Saving account copy…'
  try{
   await save(project)
   if(account()?.id!==user.id)throw Error('Account changed. Try again.')
   await saveAccountDraft(user,project,limit)
   if(button.isConnected)toast('Account copy saved. Open it from My Projects.')
  }catch(error){if(button.isConnected)toast(error.message)}
  finally{button.disabled=false;button.textContent='Save account copy'}
 }
 $('#direct').onclick=direction;$('#results').onclick=results
 function clearLyrics(){
  undo.push({lyricEdit:lyricState()})
  redo.length=0
  replaceLyrics({lines:[],lyrics:'',original:'',lyricSource:null,lyricRecord:null,lyricPermission:false,transcriptReviewed:false,pack:null,copyDraft:null})
  toast('All lyrics removed. Use Undo to restore them.')
 }
 $('#timing').onclick=()=>timing(clearLyrics)
 $('#timing').addEventListener('clearlyrics',clearLyrics)
 $('#suggest').onclick=()=>{p.start=p.length===30?p.analysis.start30:p.analysis.start;sync(true);scenes();save()}
 $('#here').onclick=()=>{p.start=a.currentTime;sync();scenes();save()}
 scrub.oninput=()=>{p.start=+scrub.value;a.currentTime=p.start}
 $('#play').onclick=()=>{
  if(!a.paused)return a.pause()
  if(a.currentTime<p.start||a.currentTime>=p.start+p.length-.01)a.currentTime=p.start
  a.play().catch(e=>{if(e.name!=='AbortError')toast('Cannot play audio. Try another track.')})
 }
 a.onplay=()=>{if(cv.isConnected)$('#play').textContent='Ⅱ Pause'}
 a.onpause=()=>{if(cv.isConnected){stopClip();$('#play').textContent='▶ Preview'}}
 a.onended=()=>{if(!dialog.open&&cv.isConnected)a.currentTime=p.start}
 if(studioPilot())deviceControls(p)
 if(experiments.has(p)){
  $('#save').disabled=true
  $('#save').textContent='Temporary project'
  $('#saveAccountDraft').disabled=true
 }
 $('#confirmExport').onclick=()=>{ $('#outputDialog').close();render([p.format]) }
 $('#all').onclick=()=>{ $('#outputDialog').close();render(formats.slice(0,3)) }
 let last=0
 let dirty=true
 let waveStart,waveEnd,waveSource,excerptWave
 const invalidate=()=>{dirty=true}
 for(const event of ['input','click','change','pointermove','timelineedit']){
  main.querySelector('.edit').addEventListener(event,invalidate)
 }
 a.addEventListener('seeked',invalidate)
 cv.addEventListener('decodedframe',invalidate)
 a.addEventListener('pause',invalidate)
 function tick(now){
 if(!busy&&now-last>(a.paused?(dirty?15:250):32)){
 dirty=false
 last=now
 let t=a.currentTime
 if(!dialog.open){
  if(t>=p.start+p.length&&!a.paused){a.pause();a.currentTime=t=p.start}
  if(t<p.start||t>=p.start+p.length)a.currentTime=t=Math.max(p.start,Math.min(t,p.start+p.length-.001))
  a.volume=(p.volume??100)/100*fadeLevel(p,t-p.start)
  followScene(t)
 }
 if(dialog.open)a.volume=(p.volume??100)/100
 const v=images.footage
 if(!p.design&&v&&(p.marketTemplate?.startsWith('t-promo-')||p.arrangement||p.format==='Cinematic'||p.style==='Anime Cinematic')&&!v.seeking){
  const target=sourceTime(v,p,t)
  if(Math.abs(v.currentTime-target)>.032)v.currentTime=target
 }
 syncClip(p,t)
 syncLayers(p,images,t-p.start,!a.paused)
 draw(cv,p,t,images)
 cv.decorateSelection?.()
 const wave=p.analysis.waveform
 if(waveSource!==wave||waveStart!==p.start||waveEnd!==p.start+p.length){
  waveSource=wave
  waveStart=p.start
  waveEnd=p.start+p.length
  const scale=wave.length/p.analysis.duration
  excerptWave=wave.slice(Math.floor(waveStart*scale),Math.ceil(waveEnd*scale))
 }
 waveform(excerptWave,(t-p.start)/p.length)
 if(p.analysis.beats?.length){
  const ctx=$('#wave').getContext('2d')
  ctx.fillStyle='#fff9e3'
  for(const beat of p.analysis.beats){
   const x=1200*(beat+(p.beatOffset||0)/1000-p.start)/p.length
   if(x>=0&&x<1200)ctx.fillRect(x,0,1.5,8)
  }
 }
 $('#clock').textContent='Cut '+p.start.toFixed(1)+' – '+(p.start+p.length).toFixed(1)+'s'
 if(!dialog.open){
  $('#position').value=t-p.start
  $('#counter').textContent=(t-p.start).toFixed(1)+' / '+p.length.toFixed(1)+'s'
 }

 }
 raf=requestAnimationFrame(tick)
 }tick(50)
 await save()
}
function timing(clear){
 if(dialog.open)return
 const returnTime=audio.currentTime
 audio.pause()
 if(!p.lines.length){$('#timing').dispatchEvent(new Event('addwords'));return}
 dialog.classList.add('lineSheet')
 modal.innerHTML=`<div class="lyricsHead"><h3>Lyrics</h3><button id="lyricsDone" class="primary">Done</button></div>
 <div class="linePlayback"><button id=toggle>▶ Play</button><input type=range min=0 max=${p.analysis.duration} value=${audio.currentTime} step=.01 id=seek aria-label="Seek song"><code id=stamp></code></div>
 <div class="lyricsTools"><button id=allLines>Full song</button><button id=clearLyrics>Remove all lyrics</button><button id=preciseLyrics aria-pressed=false>Adjust timing</button></div>
 <div class="lyricsPaper">
 ${p.lines.map((r,i)=>`<div class="editableCue"><textarea rows="1" aria-label="Lyric ${i+1}" spellcheck="false" placeholder="Type a lyric">${esc(r.text)}</textarea><details class="oneLine" name="lyricRow"><summary>${esc(r.text)}</summary><div class=timing><input value="${esc(r.text)}"><input type=number min=0 step=.01 value=${r.start}><input type=number min=0 step=.01 value=${r.end}><button>Start here</button></div></details></div>`).join('')}</div>`
 const player=audio
 const onTime=()=>{
  const time=player.currentTime
  const elapsed=Math.max(0,time-(full?0:p.start))
  $('#stamp').textContent=Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0')
  $('#seek').value=time
  $('#toggle').textContent=player.paused?'▶ Play':'Ⅱ Pause'
  const active=p.lines.findIndex(l=>time>=l.start&&time<l.end)
  if(active!==playing){rows[playing]?.closest('.editableCue').classList.remove('playing');rows[active]?.closest('.editableCue').classList.add('playing');playing=active}
  if(!full&&time>=p.start+p.length&&!player.paused)player.pause()
 }
 const rows=[...modal.querySelectorAll('.timing')]
 let full=false,playing=-1
 function filterLines(){
  rows.forEach((row,i)=>row.closest('.editableCue').hidden=!full&&(p.lines[i].end<=p.start||p.lines[i].start>=p.start+p.length))
  $('#allLines').textContent=full?'Back to clip':'Full song'
  $('#seek').min=full?0:p.start
  $('#seek').max=full?p.analysis.duration:p.start+p.length
 }
 const paper=modal.querySelector('.lyricsPaper')
 const fields=[...paper.querySelectorAll('textarea')]
 const resize=el=>{el.style.height='auto';el.style.height=el.scrollHeight+'px'}
 const fit=()=>fields.forEach(el=>{if(el.offsetWidth)resize(el)})
 const observer=new ResizeObserver(fit)
 $('#clearLyrics').onclick=async()=>{
  player.pause()
  if(await ask('Remove all lyrics?','Remove every line from the full song, including lines outside this clip?','Remove all lyrics')){
   dialog.close()
   clear()
  }
 }
 $('#lyricsDone').onclick=()=>dialog.close()
 $('#preciseLyrics').onclick=e=>{
  const detailed=paper.classList.toggle('precise')
  e.currentTarget.setAttribute('aria-pressed',detailed)
  e.currentTarget.textContent=detailed?'Edit text':'Adjust timing'
  fit()
 }
 $('#allLines').onclick=()=>{full=!full;filterLines();if(!full)player.currentTime=p.start;paper.scrollTop=0;fit();onTime()}
 $('#toggle').onclick=()=>{
  if(!player.paused)return player.pause()
  if(!full&&(player.currentTime<p.start||player.currentTime>=p.start+p.length))player.currentTime=p.start
  player.play().catch(()=>toast('Unable to play track.'))
 }
 $('#seek').oninput=e=>player.currentTime=Number(e.target.value)
 filterLines()
 for(const event of ['timeupdate','play','pause'])player.addEventListener(event,onTime)
 onTime()
 rows.forEach((row,i)=>{
  const n=i+1
  row.querySelectorAll('input').forEach((input,k)=>input.setAttribute('aria-label',['Line','Start','End'][k]+' '+n))
 const [text,start,end,btn]=row.children,r=p.lines[n-1]
 for(const [el,label] of [[start,'Start (s)'],[end,'End (s)']]){
  const wrap=document.createElement('label')
  wrap.textContent=label;el.before(wrap);wrap.append(el)
 }
 const cues=document.createElement('div')
 cues.className='wordCues'
 row.after(cues)
 let selected=0
 function words(){
  cues.replaceChildren()
  const tokens=r.text.trim().split(/\s+/u).filter(Boolean)
  tokens.forEach((word,i)=>{
   const b=document.createElement('button')
   b.textContent=word
   b.setAttribute('aria-pressed',!!r.accents?.includes(i))
   b.title='Toggle highlight · '+(r.wordTimes?.[i]??(r.start+(r.end-r.start)*i/tokens.length)).toFixed(2)+'s'
   b.onclick=()=>{
    selected=i
    const accents=new Set(r.accents)
    if(accents.has(i))accents.delete(i);else accents.add(i)
    r.accents=[...accents]
    words()
   }
   cues.append(b)
  })
  if(!tokens.length)return
  const mark=document.createElement('button')
  mark.textContent='Time “'+tokens[selected]+'” here'
  mark.onclick=()=>{
   const t=Number(audio.currentTime.toFixed(3))
   if(t<r.start||t>=r.end)return toast('Move the playhead inside this line.')
   const times=r.wordTimes||tokens.map((_,i)=>r.start+i*(r.end-r.start)/tokens.length)
   if(t<=times[selected-1]||t>=times[selected+1])return toast('Keep words in time order.')
   times[selected]=t;r.wordTimes=times;words()
  }
  cues.append(mark)
 }
 row.parentElement.ontoggle=()=>{if(row.parentElement.open)words()}
 const field=fields[i]
 const update=value=>{
  row.parentElement.querySelector('summary').textContent=r.text=value
  delete r.accents;delete r.wordTimes;selected=0
  if(row.parentElement.open)words()
 }
 text.oninput=()=>{field.value=text.value;update(text.value)}
 field.oninput=()=>{field.value=field.value.replace(/\n+/g,' ');text.value=field.value;update(field.value);resize(field)}
 field.onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing)return
  e.preventDefault()
  fields.slice(i+1).find(el=>el.offsetWidth)?.focus()
 }
 function setTime(){
  r.start=Math.min(p.analysis.duration-.01,Math.max(0,+start.value))
  r.end=Math.min(p.analysis.duration,Math.max(r.start+.01,+end.value))
  delete r.wordTimes;words()
 }
 start.oninput=end.oninput=setTime
 start.onchange=end.onchange=()=>{start.value=r.start;end.value=r.end}
 btn.onclick=()=>{start.value=+audio.currentTime.toFixed(2);setTime();start.value=r.start;end.value=r.end}
 })
 dialog.onclose=()=>{
  for(const event of ['timeupdate','play','pause'])player.removeEventListener(event,onTime)
  observer.disconnect()
  dialog.classList.remove('lineSheet')
  const prior=parse(p.lyrics,p.analysis.duration);if(p.lines.some((l,i)=>l.text!==prior[i]?.text)){p.lyrics=p.lines.map(l=>l.text).join('\n');p.original=p.lyrics;p.lyricSource??='Your draft';p.lyricPermission=false;p.transcriptReviewed=false;p.pack=null}p.lines=[...p.lines];modal.innerHTML='';audio.pause();audio.currentTime=returnTime;dialog.onclose=null;scenes();save()}
 dialog.showModal()
 observer.observe(paper);fit()
 dialog.scrollTop=0
}
async function post(path,body,timeout=150000){
 const res=await fetch(path,{method:'POST',body,signal:AbortSignal.timeout(timeout)})
 if(!res.ok){
  const data=await res.json().catch(()=>null)
  throw Error(data?.error||'Request failed ('+res.status+'). Please retry.')
 }
 return res
}
const renderFiles=new WeakMap()
function exportKey(format){
 const {analysis,exports,pendingExport,updated,copyDraft,exportName,markers,...inputs}=p
 return JSON.stringify({...inputs,format},(_,value)=>{
  if(!(value instanceof Blob))return value
  if(!renderFiles.has(value))renderFiles.set(value,crypto.randomUUID())
  return renderFiles.get(value)
 })
}
const completed=new WeakMap()
let checking=false
async function reservation(owner){
 // An existing refresh may have started before cancellation. Always read again.
 try{
  const res=await fetch('/account',{cache:'no-store',signal:AbortSignal.timeout(8000)})
  if(!res.ok)return
  const {account:a}=await res.json()
  if(a?.id===owner&&account()?.id===owner&&Number.isInteger(a.reserved))return a.reserved
 }catch{}
}
function showReservation(owner,held,cancelling){
 const box=$('#exportStatus')
 if(!box)return
 if(held===0){
  box.hidden=true
  toast(cancelling?'Export cancelled':'No export credit is reserved.')
  return
 }
 box.hidden=false
 box.querySelector('span').textContent=(cancelling?'Cancellation pending. ':'')+
  (held>0?'An export credit is still reserved. Wait before exporting again.':'Could not verify your credits. Check again before exporting.')
 const button=box.querySelector('button')
 box.lastElementChild.onclick=()=>{box.hidden=true}
 button.onclick=async()=>{
  button.disabled=true
  const count=await reservation(owner)
  if(box.isConnected&&!box.hidden&&!busy)showReservation(owner,count,cancelling)
  button.disabled=false
  refresh().catch(()=>{})
 }
}
async function drawExportFrame(canvas,project,t,videoLayers){
 const v=images.footage
 if(project.design&&!project.timeline?.[0]?.main)await prepareFilm(project,t,images)
 else if(v&&(project.marketTemplate?.startsWith('t-promo-')||project.arrangement||project.format==='Cinematic'||project.style==='Anime Cinematic'))await seek(v,sourceTime(v,project,t))
 await syncClip(project,t,true)
 if(videoLayers)await syncLayers(project,images,t-project.start,false,true)
 draw(canvas,project,t,images)
}
function deviceAllowed(project){
 if(!studioPilot())throw Error('Local test unavailable')
 if(project.pendingExport?.request)throw Error('Resolve the pending cloud export first')
 if(!experiments.has(project)&&(creatorAsset(project.marketSong||'')||creatorAsset(project.design||project.marketTemplate||'')||
   project.layers?.some(l=>l.role==='voice'||l.mask&&l.mask!=='None'||l.turn||(l.finishScale??100)!==100||l.ease&&l.ease!=='Linear')||
   ['Tide','Type','Press'].includes(project.arrangement)||project.media?.logo))throw Error('This project needs cloud entitlement checks')
 if(project.length>maxSeconds()+.01)throw Error('Shorten this cut to the export limit')
}
function deviceControls(project){
 import('./studio-encode.js').then(m=>m.sweep()).catch(()=>{})
 const output=$('#outputDialog'),cloud=$('#confirmExport')
 cloud.textContent='Export in cloud · 1 credit'
 cloud.insertAdjacentHTML('beforebegin','<div id="deviceRoute"><p role="status"></p><button type="button" id="localExport" disabled>Export on this device</button><small>Staging · Watermarked test · No credits or uploads. Cloud sends media to the server and checks your plan.</small></div>')
 const local=$('#localExport'),info=$('#deviceRoute p')
 let generation=0
 async function check(){
  const id=++generation
  local.disabled=true
  info.textContent='Checking codecs and storage…'
  try{
   deviceAllowed(project)
   const {capability}=await import('./studio-encode.js')
   const {bytes}=await capability(project,...dimensions(Number(project.resolution)))
   if(id!==generation)return
   info.textContent='Device supported · About '+Math.ceil(bytes/1e6)+' MB. Keep this tab open.'
   local.disabled=false
  }catch(e){
   if(id===generation)info.textContent='Cloud recommended. '+e.message
  }
 }
 $('#export').addEventListener('click',check)
 output.addEventListener('input',e=>{if(['resolution','ratio'].includes(e.target.id))check()})
 local.onclick=()=>{output.close();render([project.format],false,true)}
}
async function localExport(project){
 const controller=new AbortController(),signal=controller.signal
 const [width,height]=dimensions(Number(project.resolution))
 let result,url,lock
 busy=true
 audio.pause()
 for(const asset of Object.values(images))asset.pause?.()
 modal.innerHTML='<h3>Exporting on this device</h3><progress max="100"></progress><p role="status">Preparing audio…</p><button id="cancelLocal">Cancel export</button>'
 const info=modal.querySelector('p'),cancel=modal.querySelector('button')
 dialog.querySelector('form').hidden=true
 const abort=()=>{controller.abort();cancel.disabled=true;info.textContent='Cancelling…'}
 cancel.onclick=abort
 dialog.oncancel=e=>{e.preventDefault();abort()}
 dialog.showModal()
 try{
  deviceAllowed(project)
  const {encode}=await import('./studio-encode.js')
  lock=await navigator.wakeLock?.request('screen').catch(()=>null)
  const layers=project.layers?.some(l=>l.kind==='video')
  const frame=(canvas,t)=>drawExportFrame(canvas,project,t,layers)
  result=await encode({project,frame},width,signal,f=>{
   const percent=Math.floor(f*100)
   modal.querySelector('progress').value=percent
   info.textContent=percent+'% · Keep this tab open'
  },height)
  signal.throwIfAborted()
  url=URL.createObjectURL(result.blob)
  modal.innerHTML='<h3>MP4 ready</h3><p></p><a id="deviceDownload" class="primary">Download MP4</a>'
  modal.querySelector('p').textContent=(result.ms/1000).toFixed(1)+'s · '+(result.blob.size/1e6).toFixed(1)+' MB · Download before closing.'
  const link=$('#deviceDownload')
  link.href=url
  link.download=(project.exportName||'NextTrim')+'-test.mp4'
  link.dataset.ms=result.ms
  link.dataset.frames=result.frames
 }catch(e){
  modal.innerHTML='<h3></h3><p></p>'
  modal.querySelector('h3').textContent=signal.aborted?'Export cancelled':'Device export stopped'
  modal.querySelector('p').textContent=(signal.aborted?'':e.message+'. ')+'No file uploaded or credits spent. Your edit is still open.'
  if(!signal.aborted){
   const fallback=document.createElement('button')
   fallback.id='cloudFallback'
   fallback.textContent='Upload and export in cloud · 1 credit'
   fallback.onclick=()=>{dialog.close();if(p===project)render([project.format])}
   modal.append(fallback)
  }
 }finally{
  lock?.release().catch(()=>{})
  busy=false
  dialog.oncancel=null
  dialog.querySelector('form').hidden=false
  dialog.addEventListener('close',()=>{
   if(url)URL.revokeObjectURL(url)
   result?.cleanup()
   if(!dialog.open)modal.innerHTML=''
  },{once:true})
 }
}
async function render(list,force=false,local=false){
 if(busy||checking)return
 const requested=p
 if(p.length>maxSeconds()+.01)return toast('Export limit is '+maxSeconds()+' seconds. Choose a shorter section under Trim song.')
 if((p.lyricSource||!p.demo)&&p.lyrics.trim()){
  if(isTranscript(p.lyricSource)&&!p.transcriptReviewed){
   if(!await ask('Review transcription','Have you reviewed and corrected the transcribed lyrics?','Reviewed'))return
   p.transcriptReviewed=true
  }
  if(!p.lyricPermission){
   if(!await ask('Lyrics permission','Lyrics from '+(p.lyricSource||'your draft')+' do not include usage permission. Do you own or have permission to include them in this video? Cancel to skip export.','I have permission'))return
   p.lyricPermission=true
  }
 }
 if(!p.design&&p.marketTemplate!=='voice-cut'&&p.arrangement!=='Type'&&list.includes('Lyric')&&!p.lines.some(r=>r.text.trim()&&r.end>p.start&&r.start<p.start+p.length&&r.end>r.start))return toast('Add timed lyrics within this cut first.')
 if(requested!==p||busy||checking)return
 if(local)return localExport(p)
 if(!force){
  list=list.filter(format=>{
   const file=p.exports[format]?.file
   return !file||completed.get(file)!==exportKey(format)
  })
  if(!list.length)return results()
 }
 const lockedAssets=[p.marketSong,p.design||p.marketTemplate].filter(creatorAsset)
 if(p.layers?.some(l=>l.role==='voice')&&!lockedAssets.includes('voice-cut'))lockedAssets.push('voice-cut')
 const premium=lockedAssets.length>0||['Tide','Type','Press'].includes(p.arrangement)||p.media?.logo||p.layers?.some(l=>l.mask&&l.mask!=='None'||l.turn||(l.finishScale??100)!==100||l.ease&&l.ease!=='Linear')
 const current=p
 checking=true
 try{await refresh()}catch{return toast('Could not check export credits. Retry shortly.')}finally{checking=false}
 if(current!==p||!$('#export'))return
 const user=account()
 if(!user)return panel('login','Sign in to export. Your edit stays open.')
 if(experiments.has(current))return toast('Open a saved project for cloud export. Temporary test projects cannot spend credits.')
 if(user.reserved!==0)return showReservation(user.id,user.reserved,false)
 $('#exportStatus').hidden=true
 if(user.plan==='free'&&lockedAssets.length)return panel('pricing','This project uses a Creator template or song.')
 if(user.plan==='free'&&(premium||Number(p.resolution)>720))return panel('pricing',premium?'Use a basic style without custom branding or advanced layer motion to export on Free.':'Choose 720p or 360p in Output to export on Free.')
 const retry=!force&&p.pendingExport?.request&&p.pendingExport.key===exportKey(list[0])
 if(!retry&&user.remaining<list.length)return panel('pricing','This export needs '+list.length+' credit(s). You have '+user.remaining+' left. Editing and previews are still available.')
 busy=true;$('#export').disabled=$('#all').disabled=true;audio.pause();for(const asset of Object.values(images))asset.pause?.();let id,ticket,stop=false
 modal.innerHTML='<h3></h3><canvas id="encoding" width=320 height=180></canvas><progress></progress><p>Keep this tab open while encoding.</p><button>Cancel export</button><button id="writeCopy">Edit campaign text while exporting</button><div id="writing" hidden><label>Description<textarea rows=5></textarea></label><label>Instagram caption<textarea rows=4></textarea></label></div>'
 dialog.querySelector('form').hidden=true;modal.querySelector('button').onclick=()=>stop=true;dialog.oncancel=e=>{e.preventDefault();stop=true};dialog.showModal()
 $('#writeCopy').onclick=()=>{
  const writing=$('#writing')
  writing.hidden=!writing.hidden
  $('#encoding').hidden=!writing.hidden
  $('#writeCopy').textContent=writing.hidden?'Edit campaign text while exporting':'Show video progress'
  const copy=p.copyDraft||p.pack||offline()
  for(const [i,key] of ['description','caption'].entries()){
   const field=writing.querySelectorAll('textarea')[i]
   field.value=copy[key]
   field.oninput=()=>{p.copyDraft={description:copy.description,caption:copy.caption,...p.copyDraft,[key]:field.value}}
  }
 }
 const cv=document.createElement('canvas'),[width,height]=dimensions(p.resolution);cv.width=width;cv.height=height
 const {start,length}=p,N=Math.round(length*30),progress=$('progress');progress.max=N*list.length
 try{
 modal.querySelector('h3').textContent='Preparing audio…'
 p.pendingExport={formats:list,started:Date.now(),request:retry?p.pendingExport.request:crypto.randomUUID(),key:exportKey(list[0])}
 await save()
 const mix=await soundtrack(p)
 for(const [j,format] of list.entries()){
 modal.querySelector('h3').textContent='Rendering '+format+' · '+(j+1)+' / '+list.length
 const project={...p,format}
 const queued=await (await post('/queue?'+new URLSearchParams({request:p.pendingExport.request,assets:lockedAssets.join(','),features:premium?'premium':'basic',resolution:p.resolution}))).json()
 let file
 if(queued.replay)file=await (await post('/recover?id='+queued.replay)).blob()
 else{
 ticket=queued.id
 while(!stop){
  const {ahead}=await (await post('/queue?id='+ticket)).json()
  if(!ahead)break
  modal.querySelector('h3').textContent='Waiting · '+ahead+' ahead'
  await new Promise(resolve=>setTimeout(resolve,1200))
 }
 if(stop)throw Error('Export cancelled')
 modal.querySelector('h3').textContent='Rendering '+format+' · '+(j+1)+' / '+list.length
 id=(await (await post('/begin?'+new URLSearchParams({width,height,start:mix.start,length,ticket,customFade:p.fadeOut?1:0}),mix.song)).json()).id
 ticket=null
 const hasVideoLayers=p.layers?.some(l=>l.kind==='video')
 let captures=[],batch=[],pending=Promise.resolve(),uploadError
 const flush=async()=>{
  await pending
  if(uploadError)throw uploadError
  if(stop)throw Error('Export cancelled')
  const frames=new Blob(batch)
  batch=[]
  pending=post('/frame?id='+id,frames).catch(error=>{uploadError=error})
 }
 for(let i=0;i<N;i++){
 if(stop)throw Error('Export cancelled')
 await drawExportFrame(cv,project,start+i/30,hasVideoLayers)
 // toBlob snapshots at invocation. Keep at most three uncompressed frames outstanding.
 captures.push(new Promise(ok=>cv.toBlob(ok,'image/jpeg',.93)))
 if(captures.length<3 && batch.length+captures.length<16 && i<N-1)continue
 const frames=await Promise.all(captures)
 captures=[]
 if(frames.some(frame=>!frame))throw Error('Frame capture failed')
 batch.push(...frames)
 if(batch.length>=16||i===N-1)await flush()
 progress.value=j*N+i+1
 if(!$('#encoding').hidden&&(i%8===0||i===N-1)){
  const monitor=$('#encoding'),scale=Math.min(320/width,180/height)
  const ctx=monitor.getContext('2d')
  ctx.clearRect(0,0,320,180)
  ctx.drawImage(cv,(320-width*scale)/2,(180-height*scale)/2,width*scale,height*scale)
  modal.querySelector('p').textContent='Frame '+(i+1)+' of '+N+' · Keep this tab open'
 }
 }
 await pending
 if(uploadError)throw uploadError
 if(stop)throw Error('Export cancelled')
 modal.querySelector('h3').textContent='Encoding and checking MP4…'
 modal.querySelector('button').disabled=true
 dialog.oncancel=e=>e.preventDefault()
 file=await (await post('/finish?id='+id)).blob();id=null
 modal.querySelector('button').disabled=false
 dialog.oncancel=e=>{e.preventDefault();stop=true}
 }
 if(!file.size||file.type!=='video/mp4')throw Error('Invalid MP4 response')
 completed.set(file,exportKey(format))
 p.exports[format]={file,width,height,length,previous:p.exports[format]?.file,cuts:plan(project).map(s=>s.at-start)}
 p.pendingExport=j+1<list.length?{formats:list.slice(j+1),started:Date.now(),request:crypto.randomUUID(),key:exportKey(list[j+1])}:null
 try{
  await save()
 }catch(error){
  if(error.name!=='QuotaExceededError')throw error
  dialog.close()
  results()
  $('.campaign h2').insertAdjacentHTML('afterend','<p role="alert">Device storage is full. Download your completed MP4 now before leaving this page.</p>')
  return
 }
 }
 dialog.close();results()
 }catch(e){
  const cancelling=stop
  dialog.oncancel=event=>event.preventDefault()
  modal.querySelector('button').disabled=true
  if(cancelling){
   modal.querySelector('h3').textContent='Checking cancellation…'
   p.pendingExport=null
   await save().catch(()=>{})
  }
  const cleanup=id?'/cancel?id='+id:ticket?'/queue?leave&id='+ticket:null
  const acknowledged=!cleanup||await post(cleanup,undefined,8000).then(()=>true,()=>false)
  if(!cancelling){
   const held=id?await reservation(user.id):0
   if(held!==0)showReservation(user.id,held,false)
   toast((e.message||'Export failed')+(held===0&&acknowledged?' · Select Export MP4 to retry.':''))
  }
  else if(ticket&&!acknowledged)toast('Could not confirm queue removal. Wait before trying again.')
  else if(!id)toast('Export cancelled')
  else{
   let held=await reservation(user.id)
   if(!acknowledged&&held>0){
    // A lost response may have left this job active. Retry only this job once.
    await post(cleanup,undefined,8000).catch(()=>{})
    held=await reservation(user.id)
   }
   showReservation(user.id,held,true)
  }
 }
 finally{refresh().catch(()=>{});busy=false;if($('#export'))$('#export').disabled=$('#all').disabled=false;dialog.close();dialog.oncancel=null;dialog.querySelector('form').hidden=false;modal.innerHTML=''}
}
function offline(){
 const {title:t,artist:a,genre:g,mood:m,date,link}=p,by=a?' by '+a:'',song=t+by
 return {titles:[a?a+' — '+t:t+' | New single',song+' | '+names[formats.indexOf(p.format)],'First listen: '+song,t+' • '+(g||'Music')+' preview','Inside the sound of '+song],description:['Listen to “'+t+'”'+by+'.',[m,g].filter(Boolean).join(' '),date?'Release date: '+date:'',link].filter(Boolean).join('\n'),hashtags:[t,a,g,'NewMusic'].map(x=>x.replace(/[^\p{Letter}\p{Mark}\p{Number}]/gu,'')).filter(Boolean).map(x=>'#'+x).join(' '),caption:['Turn it up. “'+t+'”'+by+'.',date,link].filter(Boolean).join(' ')}
}
function results(){
 const pack={...(p.pack||offline()),...p.copyDraft},downloads=[]
 const items=[['YouTube titles',pack.titles.join('\n')],['YouTube description',pack.description],['Hashtags',pack.hashtags],['Instagram caption',pack.caption]]
 const files=Object.entries(p.exports),name=k=>names[formats.indexOf(k)]
 const player=([k,{file,width,height,length,previous,cuts}])=>{
  const src=URL.createObjectURL(file)
  downloads.push(src)
  let compare=''
  if(previous){
   const old=URL.createObjectURL(previous)
   downloads.push(old)
   compare=`<button data-old="${old}" data-now="${src}">View previous</button>`
  }
  return `<section class=cutPlayer data-format="${k}">
   <video controls playsinline preload="metadata" src="${src}"></video>
   <div class=cutInfo><strong>${name(k)}</strong><code>${width} × ${height} · ${Number(length.toFixed(1))}s</code></div>
   <div class=cutActions><a class=primary href="${src}" download="${esc(p.exportName||'NextTrim')}-${k}.mp4">Download MP4 ↓</a><button data-still>Save frame</button><button data-edit=${k}>Edit</button><button data-redo=${k}>Regenerate</button>${compare}</div>
   ${cuts?.length?`<details class="sceneOptions">
    <summary>Scenes (${cuts.length})</summary>
    <div class=cutChapters>${cuts.map((s,i)=>`<button data-time="${s}" aria-pressed="false" title="Preview at ${Number(s.toFixed(1))}s">Scene ${i+1}</button>`).join('')}</div>
    <button class="rerender" hidden></button>
   </details>`:''}
   </section>`
 }
 screen(`<section class="page campaign"><div class=bar><small>CAMPAIGN · ${p.demo?'SAMPLE':'STUDIO'}</small><button data-go=studio>← Back to editor</button></div><h2>${esc(p.title)}</h2>
 <div class=delivery><div><div class=cutTabs>${files.length>1?files.map(([k])=>`<button data-tabcut="${k}">${name(k)}</button>`).join(''):''}</div>
 ${files.map(player).join('')||'<p>Export a video in the studio to add it here.</p>'}
 ${p.credit?'<p class=attribution>'+esc(p.credit)+' · Edited excerpt · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a></p>':''}</div>
 <section class=copyDesk><div class=bar><small>CAMPAIGN COPY</small><button id=copyFile>Save text ↓</button></div>
 ${items.map(([name,value],i)=>`<div><div class=bar><h3>${name}</h3><button class=copy>Copy</button></div><textarea aria-label="${name}" rows=${[5,3,2,2][i]}>${esc(value)}</textarea></div>`).join('')}</section></div></section>`)
 urls=downloads
 function show(key){
  for(const el of main.querySelectorAll('.cutPlayer')){
   el.hidden=el.dataset.format!==key
   if(el.hidden)el.querySelector('video').pause()
  }
  for(const el of main.querySelectorAll('[data-tabcut]'))el.setAttribute('aria-pressed',el.dataset.tabcut===key)
 }
 show(p.exports[p.format]?p.format:files[0]?.[0])
 main.querySelectorAll('[data-tabcut]').forEach(b=>b.onclick=()=>show(b.dataset.tabcut))
 main.querySelectorAll('[data-still]').forEach(button=>button.onclick=async()=>{
  const video=button.closest('section').querySelector('video')
  video.pause()
  if(video.readyState<2||video.seeking)return toast('Play or seek to a frame first.')
  const cv=document.createElement('canvas')
  cv.width=video.videoWidth;cv.height=video.videoHeight
  const c=cv.getContext('2d')
  let frame
  try{
   frame=new VideoFrame(video)
   c.drawImage(frame,0,0,cv.width,cv.height)
  }catch{c.drawImage(video,0,0)}
  finally{frame?.close()}
  const stamp=video.currentTime.toFixed(2)
  const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'))
  if(!blob||!button.isConnected)return
  const link=document.createElement('a')
  link.href=url(blob);link.download='NextTrim-'+stamp+'s.png';link.click()
 })
 main.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{
  const video=b.closest('section').querySelector('video')
  const section=b.closest('section'),again=section.querySelector('.rerender')
  const index=[...b.parentElement.children].indexOf(b)
  for(const el of b.parentElement.children)el.setAttribute('aria-pressed',el===b)
  if(again){
   again.hidden=false;again.textContent='Regenerate scene '+(index+1)
   again.onclick=async()=>{
    const shots=plan(p)
    if(!shots[index]||Math.abs(shots[index].at-p.start-Number(b.dataset.time))>.01)return toast('Timing changed. Export your current edit first.')
    p.format=section.dataset.format
    p.timeline=shots.map((s,i)=>index===i?{...s.clip,variation:s.variation+1,ignoreImage:true,visual:null}:s.clip)
    await editor()
    if($('#preview'))render([p.format],true)
   }
  }
  video.currentTime=+b.dataset.time
  video.play().catch(()=>{})
 })
 main.querySelectorAll('[data-old]').forEach(b=>b.onclick=()=>{
  const v=b.closest('section').querySelector('video'),old=v.src===b.dataset.old
  v.src=old?b.dataset.now:b.dataset.old
  b.textContent=old?'View previous':'View latest'
  const section=b.closest('section')
  const options=section.querySelector('.sceneOptions')
  if(options)options.hidden=!old
  const download=section.querySelector('a')
  download.href=v.src;download.textContent=old?'Download MP4 ↓':'Download previous ↓'
  v.play().catch(()=>{})
 })
 $('#copyFile').onclick=()=>{
  const link=document.createElement('a')
  link.href=url(new Blob([[...main.querySelectorAll('.copyDesk textarea')].map((e,i)=>items[i][0]+'\n'+e.value).join('\n\n')],{type:'text/plain'}))
  link.download='NextTrim-campaign.txt';link.click()
 }
 main.querySelectorAll('.copy').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(b.parentElement.nextElementSibling.value);toast('Copied')})
 main.querySelectorAll('[data-edit],[data-redo]').forEach(b=>b.onclick=async()=>{p.format=b.dataset.edit||b.dataset.redo;await editor();if(b.dataset.redo)render([p.format],true)})
}
async function projects(){
 if(flushEdit&&!await flushEdit())return
 const rows=(await store('getAll')).sort((a,b)=>(b.updated||0)-(a.updated||0))
 screen(`<section class="page projects"><div class="projectIntro"><small>YOUR WORKSPACE</small><h2>My Projects</h2><div class=row><button class=primary data-go=create>New project ↗</button>${account()?'<button data-account=dashboard>'+account().remaining+' credits · Export history</button><button data-account=history>Billing</button>':''}</div></div><h3>Recent drafts · This device</h3>${rows.length?'':'<p>Save a song in the studio to find it here.</p>'}${rows.map(r=>`<div class="project bar"><strong>${esc(r.title)} · ${esc(r.artist)}<br><small>${r.updated?new Date(r.updated).toLocaleString():"Saved draft"}</small></strong><div class=row><button>Open</button><button>Rename</button><button>Delete</button><button>Duplicate</button></div></div>`).join('')}</section>`)
 if(accountDraftBytes()){
  const section=document.createElement('section')
  section.innerHTML='<h3>Account copy</h3><p role="status">Checking for an account copy…</p><div data-account-draft-actions hidden><div class="row"><button id="openAccountDraft">Open as a new device draft</button><button id="removeAccountDraft">Remove account copy</button></div></div>'
  $('.projectIntro').after(section)
  showAccountDraft(section,account())
 }
 main.querySelectorAll('.project').forEach((row,i)=>{
 const [open,rename,del,duplicate]=row.querySelectorAll('button'),r=rows[i]
 duplicate.onclick=async()=>{await store("put",{...r,id:crypto.randomUUID(),pendingExport:null,title:r.title+" copy",exports:{},updated:Date.now()});projects()}
 if(r.pendingExport){
  const retry=document.createElement('button')
  retry.textContent='Restart interrupted export'
  retry.onclick=async()=>{
   p=r
   await editor()
   if(p===r&&$('#preview'))r.pendingExport.key=exportKey(r.pendingExport.formats[0]),render(r.pendingExport.formats)
  }
  row.append(retry)
 }
 open.onclick=()=>{p=r;editor()}
 rename.onclick=async()=>{const name=await ask('Song name','Rename this project.','Save',r.title);if(name){r.title=name;r.pack=null;await store('put',r);if(p?.id===r.id)p=r;projects()}}
 del.onclick=async()=>{if(await ask('Delete project?','Delete this project, its media and local exports?','Delete project')){await store('delete',r.id);if(p?.id===r.id){p=null;images={}}projects()}}
 })
}
async function showAccountDraft(section,user){
 const status=section.querySelector('[role=status]'),actions=section.querySelector('[data-account-draft-actions]')
 const buttons=section.querySelectorAll('button')
 actions.hidden=true
 try{
  const version=await accountDraftVersion(user)
  if(!section.isConnected||account()?.id!==user.id)return
  status.textContent=version?'Open the saved copy here. Changes you make are saved on this device.':'Use Save account copy in Studio to open a draft on another device.'
  if(!version)return
  actions.hidden=false
  section.querySelector('#openAccountDraft').onclick=async()=>{
   for(const button of buttons)button.disabled=true
   try{
    const draft=await openAccountDraft(user)
    if(!section.isConnected||account()?.id!==user.id)return
    await save(draft)
    if(!section.isConnected||account()?.id!==user.id)return
    p=draft
    await editor()
   }catch(error){if(section.isConnected)status.textContent=error.message}
   finally{for(const button of buttons)button.disabled=false}
  }
  section.querySelector('#removeAccountDraft').onclick=async()=>{
   if(!await ask('Remove account copy?', 'This removes the copy you can open across devices. Drafts already on a device will stay there.', 'Remove account copy'))return
   if(!section.isConnected||account()?.id!==user.id)return
   for(const button of buttons)button.disabled=true
   try{
    await removeAccountDraft(user,version)
    if(section.isConnected)await showAccountDraft(section,user)
   }catch(error){if(section.isConnected)status.textContent=error.message}
   finally{for(const button of buttons)button.disabled=false}
  }
 }catch(error){
  if(section.isConnected)status.textContent=error.message
 }
}
async function settings(){
 screen('<section class="page settings"><small>SETTINGS</small><h2>NextTrim AI</h2><div class="panel bar"><div><h3>AI Engine Status</h3><div id="health" role="status">Checking availability…</div></div><button class="outline" data-go="settings">Refresh</button></div></section>')
 const indicator=$('#health')
 try{
  const response=await fetch('/health',{cache:'no-store'})
  if(!response.ok)throw Error()
  const {available}=await response.json()
  indicator.textContent=available?'Available':'Currently unavailable'
  indicator.classList.toggle('ready',available)
 }catch{
  indicator.textContent='Could not check status'
 }
}
function ideas(){
 screen(`<section class="page ideas"><small>IDEA MACHINE</small><h2>What’s the story?</h2>
 <form id=brief><h3>YouTube titles, description & hashtags</h3><label>Project<select id=kind><option value=song>Song</option><option value=film>Film</option></select></label>
 <label>Title or topic<textarea required id=topic maxlength=300 placeholder="A midnight train through a city of memories"></textarea></label>
 <div class=row><button class=primary type=submit>Generate with AI ↗</button><button type=button id=local>Use templates</button></div>
 <p>Creator includes AI writing. Use templates for free.</p></form><div id=ideas></div></section>`)
 const form=$('#brief')
 async function generate(remote){
 if(remote&&!await allowAI())return
 const topic=$('#topic').value.trim(),kind=$('#kind').value
 if(!topic)return toast('Enter a topic first.')
 const out=$('#ideas')
 let pack
 if(remote){
 if(!await ask('Share with NextTrim AI?','Send this topic to NextTrim AI? External AI services may retain submitted text.','Send topic'))return
 form.inert=true;out.textContent='Writing campaign copy…'
 try{pack=await (await post('/idea',JSON.stringify({topic,kind}))).json()}
 catch{toast('NextTrim AI is unavailable. You can still edit your draft.')}
 finally{form.inert=false}
 }
 if(!out.isConnected)return
 const film=kind==='film'
 pack??={titles:[topic,topic+' | '+(film?'Official trailer':'First listen'),(film?'A first look at ':'The sound of ')+topic,topic+' — Behind the scenes',topic+' | '+(film?'Film preview':'Lyric teaser')],description:(film?'Watch the first scenes from ':'Listen to a preview of ')+topic+'. What stayed with you?',hashtags:(film?'#Film #Trailer ':'#Music #FirstListen ')+topic.split(/\s+/).filter(x=>x.length>3).slice(0,3).map(x=>'#'+x.replace(/[^\p{L}\p{N}]/gu,'')).join(' ')}
 out.innerHTML='<small>YOUTUBE COPY</small>'+[['YouTube titles',pack.titles.join('\n')],['Description',pack.description],['Hashtags',pack.hashtags]].map(([k,v])=>`<div class=bar><h3>${k}</h3><button>Copy</button></div><textarea rows="${k==='YouTube titles'?5:2}">${esc(v)}</textarea>`).join('')
 out.querySelectorAll('button').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(b.parentElement.nextElementSibling.value);toast('Copied')})
 }
 form.onsubmit=e=>{e.preventDefault();generate(true)}
 $('#local').onclick=()=>generate(false)
}
const libraryCache=new Map()
async function browse(section){
 const {marketplace}=await import('./library.js')
 screen('',false,section)
 await marketplace({main,section,hasSong:!!p?.song,choose:async item=>{
 if(item.song){
 const a=libraryCache.get(item.song.name)||await analyze(item.song)
 if(item.tempo && a.bpm!==item.tempo){
  a.bpm=item.tempo
  a.beats=Array.from({length:Math.ceil(a.duration*a.bpm/60)},(_,i)=>60*i/a.bpm)
 }
 libraryCache.set(item.song.name,a)
 const film=p?.marketTemplate?.startsWith('t-promo-')?{marketTemplate:p.marketTemplate,format:'Release',selectedTemplate:true,color:p.color,font:p.font,textScale:p.textScale,hideTitle:p.hideTitle}:p?.marketTemplate?.startsWith('t-verse-')?{marketTemplate:p.marketTemplate,format:'Lyric',selectedTemplate:true,color:p.color,font:p.font,textScale:p.textScale}:p?.design?{ratio:p.ratio,design:p.design,marketTemplate:p.design,selectedTemplate:true,format:p.format||'Lyric',color:p.color,font:p.font,textScale:p.textScale,artScale:p.artScale,tempoScale:p.tempoScale}:{}
 p={...fresh(),...item,...film,media:item.cover?{cover:item.cover}:{},analysis:a,start:a.start,length:Math.min(15,a.duration)}
 delete p.cover
 if(p.lyrics)p.lines=parse(p.lyrics,a.duration)
 return create()
 }
 p??=fresh()
 if(item.background){p.fixBackdrop=false;p.setting='automatic';p.media.background=item.background}
 else if(item.footage){
 const video=await media('footage',item.footage)
 p.shots=await inspect(video);p.media.footage=item.footage;if(!p.design)p.format='Cinematic'
 }else{if(item.format){p.arrangement=null;p.design=null;}Object.assign(p,item);if(item.format)p.selectedTemplate=true}
 if(p.song)return editor()
 create();toast('Added to your draft. Choose a song.')
 }})
}
function scenes(){
 const panel=$('#scenes')
 if(!panel)return
 panel.innerHTML=''
 const shots=plan(p)
 const track=$('#track')
 track.refreshGrid?.(shots)
 track.replaceChildren()
 $('#lyricLane')?.render?.()
 shots.forEach((scene,i)=>{
 const block=document.createElement('div')
 block.dataset.scene=i
 block.style.flexGrow=scene.next-scene.at
 const next=shots[i+1]
 block.innerHTML='<button class="jump">'+(i+1)+' · '+(scene.next-scene.at).toFixed(1)+'s</button>'

 if(next)block.innerHTML+='<button title="Drag to trim · Arrow keys move one frame" aria-label="Trim boundary '+(i+1)+'" data-trim="'+i+'"></button>'
 const jump=block.querySelector('.jump')
 jump.onclick=()=>audio.currentTime=(scene.at+scene.next)/2
 const clipFile=p.media['clip:'+scene.visual]
 jump.title=clipFile?.name?clipFile.name+' · '+jump.textContent:jump.textContent
 jump.draggable=true
 jump.setAttribute('aria-label','Scene '+(i+1)+', '+(scene.next-scene.at).toFixed(1)+' seconds')
 if(next){
  const join=document.createElement('button')
  join.className='clipJoin'
  join.title=join.ariaLabel='Transition after scene '+(i+1)
  join.textContent='⋈'
  block.append(join)
 }
 track.append(block)
 const card=document.createElement('div')
 card.innerHTML=`<button class=shot><canvas width=220 height=160></canvas>${scene.at.toFixed(1)}s · ${esc(scene.role+' · '+(scene.visual==='illustration'?worlds[scene.world]:scene.visual))}</button><button class=variant>New take ↻</button><label>Replace image<input type=file accept="image/png,image/jpeg,image/webp"></label>`
 panel.append(card)
 const key='scene'+(scene.clip?.image??scene.source??i)
 const time=(scene.at+scene.next)/2
 if(clipFile)thumbnail(card.querySelector('canvas'),images['clip:'+scene.visual])
 else if(!p.design)draw(card.querySelector('canvas'),p,time,images)
 const thumb=document.createElement('canvas')
 thumb.width=132;thumb.height=64
 thumb.getContext('2d').drawImage(card.querySelector('canvas'),0,0,132,64)
 if(p.design&&!clipFile){
  const frame=images['scene'+scene.clip.image]
  const poster=frame&&!scene.clip.ignoreImage?frame:new Image()
  const paint=()=>{for(const cv of [thumb,card.querySelector('canvas')])cv.getContext('2d').drawImage(poster,0,0,cv.width,cv.height)}
  if(poster===frame)paint()
  else{poster.onload=paint;poster.src='/cuts/'+scene.footage+'.webp'}
 }
 block.querySelector('.jump').prepend(thumb)
 card.querySelector('.shot').onclick=()=>audio.currentTime=time
 card.querySelector('.variant').onclick=()=>{
 if(scene.clip){
  p.timeline=shots.map(x=>x.clip).map((clip,n)=>n===i?{...clip,variation:scene.variation+1,visual:null,ignoreImage:true}:clip)
 }else{
  p.variations??=[0,0,0,0]
  p.variations[i]++
 }
 audio.currentTime=time;scenes();save()
 }
 card.querySelector('input').onchange=async e=>{
 const f=e.target.files[0]
 if(!f||!['image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.size>15*1048576)return toast('Select a JPG, PNG or WebP image up to 15 MB.')
 let img
 try{img=await media(key,f)}catch{e.target.value='';return toast('Cannot read this image. Try another JPG, PNG or WebP.')}
 if(!card.isConnected||busy)return
 if(scene.clip.main||p.marketTemplate==='voice-cut'){
  const visual='Still '+crypto.randomUUID()
  p.media['clip:'+visual]=f;images['clip:'+visual]=img
  track.change(p.timeline.map((c,n)=>i===n?{...c,visual,ignoreImage:true,offset:0}:c),i)
  return
 }
 p.media[key]=f;images[key]=img;if(p.timeline)p.timeline=p.timeline.map((c,n)=>i===n?{...c,visual:null,ignoreImage:false}:c);audio.currentTime=time;scenes();save();toast('Scene image updated')
 }
 })
 const gap=p.start+p.length-shots.at(-1).next
 if(gap>.005){
  const tail=document.createElement('button')
  tail.className='clipGap';tail.style.flexGrow=gap
  tail.textContent='+ Add clip · '+gap.toFixed(1)+'s'
  tail.title='Last frame holds here. Add a clip or use Fit to audio.'
  tail.onclick=()=>$('#appendClip').click()
  track.append(tail)
 }
}

export async function navigate(b){
 if(busy)return
 switch(b.dataset.go){
 case 'demo':p=await demo();p.format=b.dataset.format||'Audio';if(b.dataset.format)p.style=styles[[0,1,4,2][formats.indexOf(p.format)]];editor();break
 case 'showcase':home('showcase');break
 case 'ideas':ideas();break
 case 'market':await browse(b.dataset.section);break
 case 'settings':settings();break
 case 'projects':await projects();break
 case 'home':home();break
 case 'edit':create(true);break
 case 'studio':if(!p?.song)p=await demo();editor();break
 case 'autoedit':return autoEditPage()
 case 'voice':{
  const current=p
  if(!await allowAI()||current!==p||!b.isConnected)return
  if(flushEdit&&!await flushEdit())return
  try{if(current)await save(current)}catch{return toast('Could not save the current project. Check device storage.')}
  if(current!==p||!b.isConnected)return
  p=fresh();images={};create()
  $('#voiceMode').click()
  break
 }
 case 'create':
  if(flushEdit&&!await flushEdit())return
  if(p?.song)try{await save(p)}catch{return toast('Save your current project before starting another.')}
  p=fresh();images={}
  if(['Audio','Lyric'].includes(b.dataset.format))p.format=b.dataset.format
  create(false,b.dataset.format);break
 }
}

// Only store a route and opaque project ID. Media stays in the local project store.
let restoring=false
export async function restoreView(state){
 if(busy){
  history.pushState({nt:'edit',draft:p.id},'',location.pathname)
  return toast('Finish or cancel the export before leaving Studio.')
 }
 restoring=true
 try{
  for(const box of document.querySelectorAll('dialog[open]')){
   if(!box.open)continue
   await new Promise(done=>{
    box.addEventListener('close',done,{once:true})
    box.close()
   })
  }
  if(flushEdit)await flushEdit()
  if(state.draft&&p?.id!==state.draft){
   const saved=await store('get',state.draft)
   if(!saved){
    if(state.nt==='create'){p=fresh();images={};return create()}
    await projects()
    return toast('This draft is unavailable on this device or account.')
   }
   p=saved;images={}
  }
  switch(state.nt){
   case 'autoedit':return autoEditPage()
   case 'create':return create()
   case 'songEdit':return create(true)
   case 'edit':return await editor()
   case 'direction':return await direction()
   case 'campaign':return results()
   case 'projects':return await projects()
   case 'market':return await browse(state.section)
   case 'settings':return await settings()
   case 'ideas':return ideas()
   default:return home(state.anchor)
  }
 }finally{restoring=false}
}
