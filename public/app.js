import {mountStory} from "./story.js"
let disposeStory
import {draw,plan,worlds,preload,emotion} from './motion.js'
import {analyze} from './engine.js'
import {seek,inspect,sourceTime} from './footage.js'
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),modal=$('dialog div')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const styles=['Cinematic','Minimal editorial','Dreamy','Energetic','Vintage film','Futuristic','Experimental typography','Anime Cinematic']
const formats=['Audio','Lyric','Release','Cinematic'], names=['Audio Teaser','Lyric Teaser','Release Announcement','Cinematic Teaser']
const assets={cover:'Cover artwork',background:'Background',artistImage:'Artist portrait',logo:'Artist logo',footage:'Cinematic footage'}
let p,images={},audio,raf,urls=[],notice,busy=false
const db=new Promise((ok,no)=>{let r=indexedDB.open('promocut',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
async function store(action,arg){
 const tx=(await db).transaction('songs','readwrite'),req=tx.objectStore('songs')[action](arg)
 return new Promise((ok,no)=>{tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error)})
}
function toast(s){clearTimeout(notice);$('aside').textContent=s;notice=setTimeout(()=>$('aside').textContent='',4800)}
window.addEventListener('unhandledrejection',event=>{
 const error=event.reason
 // Other scripts can reject promises in this window. Only report studio failures here.
 const frames=String(error?.stack||'').split('\n').slice(1)
 const modules=['app.js','motion.js','engine.js','library.js','footage.js']
 if(!frames.some(frame=>modules.some(file=>frame.includes(location.origin+'/'+file+':'))))return
 toast(error instanceof TypeError?'Something went wrong. Please retry the action.':error.message||'Please try again.')
})
function url(b){const u=URL.createObjectURL(b);urls.push(u);return u}
function screen(html,home=false){disposeStory?.();disposeStory=null;
 main.querySelectorAll("audio,video").forEach(m=>m.pause());$('aside').textContent='';
 audio?.pause();cancelAnimationFrame(raf);urls.forEach(URL.revokeObjectURL);urls=[]
 document.body.className=home?'home':''
 main.innerHTML=html
 const current=main.querySelector('.ideas')?'ideas':main.querySelector('.create')?'create':
  main.querySelector('#health')?'settings':main.querySelector('.projects')?'projects':html===''?'market':''
 for(const button of document.querySelectorAll('header nav button')){
  if(button.dataset.go===current)button.setAttribute('aria-current','page')
  else button.removeAttribute('aria-current')
 }
 scrollTo(0,0)
}
const fresh=()=>({id:crypto.randomUUID(),title:'',artist:'',genre:'',mood:'',date:'',link:'',instructions:'',language:'',lyrics:'',lines:[],media:{},exports:{},anime:'Melancholic',style:styles[0],format:'Audio',lyricStyle:'Editorial',font:'Auto',color:'#ff553b',intensity:65,start:0,length:15,ratio:'9:16',resolution:720,cta:'New single'})
async function media(k,b){
 const video=k==='footage',el=video?document.createElement('video'):new Image()
 if(video){el.muted=true;el.playsInline=true;await new Promise((ok,no)=>{el.onloadeddata=ok;el.onerror=no;el.src=url(b)})}
 else{
  const local=URL.createObjectURL(b)
  try{el.src=local;await el.decode()}finally{URL.revokeObjectURL(local)}
 }
 return el
}
async function loadImages(){
 await preload()
 const loaded=images={}
 for(const [k,b] of Object.entries(p.media)){
  if(images!==loaded)return
  loaded[k]=await media(k,b)
 }
}
const lyrics='We left the city open\nWith all the windows down\nSilver on the water\nAnd no one else around\nStay here in the afterglow\nWhere the hours disappear\nLet the empty roads unfold\nKeep the morning near'
let sample
async function demo(){
 if(!sample)sample=(async()=>{
 const song=await (await fetch('/demo.wav')).blob(),cover=await (await fetch('/cover.jpg')).blob()
 return {...fresh(),demo:true,title:'Afterglow',artist:'Sora Vale',genre:'Dream pop',mood:'Nocturnal',date:'2026-11-20',cta:'Out now',lyrics,lines:parse(lyrics,32),song,media:{cover},analysis:await analyze(song)}
 })()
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
async function home(){
 screen($('#landing').innerHTML,true)
 const a=audio=new Audio('/demo.wav'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 
 if(reduced){$('#hero video').autoplay=false;$('#hero video').pause()}
 $('#sound').onclick=async()=>{
  if(!a.paused)return a.pause()
  try{await a.play()}catch(error){
   if(audio===a&&error.name!=='AbortError')toast('Could not play the demo. Check your browser audio settings.')
  }
 }
 $('#wave').onclick=e=>a.currentTime=e.offsetX/e.target.clientWidth*32
 a.onplay=()=>$('#sound').textContent='Ⅱ';a.onpause=()=>{if($('#sound'))$('#sound').textContent='▶'}
 let d
 const cover=new Image()
 try{
  await preload()
  d=await demo()
  if(audio!==a)return
  cover.src='/cover.jpg'
  await cover.decode()
 }catch(error){
  console.error('PromoCut preview failed',error)
  if(audio===a)toast('Demo previews could not load. Refresh to retry.')
  return
 }
 if(audio!==a)return
 $('.grid').innerHTML=formats.map((f,i)=>`<button data-go="demo" data-format="${f}"><canvas width=360 height=500></canvas>▶ &nbsp;${names[i]}</button>`).join('')
 const previews=[...document.querySelectorAll('.grid canvas')]
 disposeStory=mountStory(d.analysis.waveform)
 let last=-500
 function tick(t){
 if(t-last>75){last=t;waveform(d.analysis.waveform,a.currentTime/32);$('#timer').textContent='0:'+String(Math.floor(a.currentTime)).padStart(2,'0')+' / 0:32'
 previews.forEach((cv,i)=>{
  if(cv.getBoundingClientRect().top>=innerHeight+80||(reduced&&cv.dataset.drawn))return
  draw(cv,{...d,format:formats[i],style:styles[[0,1,4,2][i]]},reduced?2:1+t/1000%13,{cover})
  if(reduced)cv.dataset.drawn='yes'
 })
 }
 raf=requestAnimationFrame(tick)
 }tick(0)
}
function parse(text,duration){
 const rows=text.split(/\r?\n/).filter(x=>x.trim()),timed=[]
 for(const row of rows)for(const m of row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g))timed.push({start:+m[1]*60+Number(m[2]),text:row.replace(/\[\d+:\d+(?:\.\d+)?\]/g,'').trim()})
 return (timed.length?timed.sort((a,b)=>a.start-b.start):rows.map((text,i)=>({text,start:+(duration*i/rows.length).toFixed(3)}))).map((r,i,all)=>({...r,end:all[i+1]?.start??duration}))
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
 if(file.size>(k==='footage'?150:15)*1048576||file.type.includes('svg'))throw Error()
 const project=p,img=await media(k,file)
 if(k==='footage'){
  toast('Scanning footage for cuts…')
  const shots=await inspect(img)
  if(project!==p||!e.target.isConnected)return
  p.shots=shots
  toast('Footage ready · '+shots.length+' candidate shots')
 }
 if(project!==p||!e.target.isConnected)return
 images[k]=img;p.media[k]=file;if($("#scenes")){scenes();await save()}
 if(k==='cover'){
 const c=document.createElement('canvas').getContext('2d');c.drawImage(img,0,0,1,1)
 const rgb=[...c.getImageData(0,0,1,1).data].slice(0,3)
 p.color='#'+rgb.map(n=>Math.round(50+n*205/Math.max(1,...rgb)).toString(16).padStart(2,'0')).join('')
 if($('#color'))$('#color').value=p.color
 }
 e.target.title=assets[k]+' ready'
 }catch{toast('Use a playable video up to 150 MB or raster image up to 15 MB.');e.target.value=''}
 }
}
function create(){
 screen(`<section class="page create"><div class=bar><small>CREATE STUDIO</small><div class=row><button data-go=market>Browse marketplace ↗</button><button data-go=demo>Try Demo ↗</button></div></div><h2>Start with your song.</h2>
 <div class=pair><div class=panel><label id=drop><span class=uploadIcon aria-hidden=true>↑</span><strong>Drop your song here</strong><span class=choose>Choose audio</span><input id=audio type=file accept="audio/*,.m4a"><span>MP3, WAV, M4A · Up to 150 MB</span></label><div id=info role=status></div><div id=excerpt hidden><canvas id=wave width=1200 height=60></canvas><label id=cut></label><input type=range id=startAt aria-label="Excerpt start" step=.01 min=0></div><audio controls></audio>
 <h3>Track details</h3><div class=pair>${field('title','Song title')+field('artist','Artist name')+field('genre','Genre')+field('mood','Mood')}</div>
 ${field('date','Release date','date')+field('link','Streaming link','url')}</div>
 <div class=panel><h3>Lyrics & visuals</h3><label>Lyrics · Optional<textarea rows=7 id=lyrics data-key=lyrics placeholder="Paste lyrics, one line at a time">${esc(p.lyrics)}</textarea></label>
 <label>Import TXT or LRC<input type=file id=lrc accept=".txt,.lrc"></label>${field('language','Language')}
 <details><summary>Artwork & footage · Optional</summary>${assetFields()}</details>${field('instructions','Creative notes')}</div></div>
 <div class=bar><p>Audio stays on this device until export.</p><button class=primary id=next>Creative direction →</button></div></section>`)
 bind();bindAssets()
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
 audio=$('audio')
 function info(){audio.src=url(p.song)
 const a=p.analysis,slider=$('#startAt')
 $('#excerpt').hidden=false
 slider.max=Math.max(0,a.duration-p.length);slider.value=p.start
 const display=()=>{
 $('#cut').textContent='Start '+p.start.toFixed(2)+'s · Energy '+Math.round((a.intensity||0)*100)+'%'
 waveform(a.waveform,audio.currentTime/a.duration,p.start/a.duration,(p.start+p.length)/a.duration)
 }
 slider.oninput=()=>{p.start=+slider.value;audio.currentTime=p.start;display()}
 $('#wave').onclick=e=>{slider.value=a.duration*e.offsetX/e.target.clientWidth;slider.oninput()}
 audio.ontimeupdate=()=>{if(slider.isConnected)display()}
 display()
 $('#info').textContent=(p.song.name||'Sample track')+' · '+(p.song.size/1048576).toFixed(1)+' MB · '+p.analysis.duration.toFixed(1)+'s · '+p.analysis.bpm+' BPM (est.)'}
 if(p.song)info()
 let version=0
 async function upload(file){
 if(!file)return
 const panel=$("#info");let n=++version;$('#next').disabled=true;panel.setAttribute('aria-busy','true');panel.textContent='Finding tempo and highlights…'
 try{
 if(file.size>150*1048576||!file.name.match(/\.(mp3|wav|m4a|ogg|aac|flac)$/i))throw Error()
 const a=await analyze(file);if(!panel.isConnected)return; if(a.duration<1||n!==version)throw Error()
 p.analysis=a;p.pack=null;p.song=file;p.demo=false;p.start=a.start;p.length=Math.min(15,a.duration);p.lines=[];p.exports={};if(!p.title)$('#title').value=p.title=file.name.replace(/\.[^.]+$/,'');info()
 }catch{if(n===version){toast('Invalid audio. Choose a playable song of at least 1 second, up to 150 MB.');$('#info').textContent='';if(p.song)info()}}
 finally{if(n===version&&panel.isConnected){panel.removeAttribute('aria-busy');$('#next').disabled=false}}
 }
 $('#audio').onchange=e=>upload(e.target.files[0]);
 const drop=$('#drop')
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')}
 drop.ondragleave=()=>drop.classList.remove('dragging')
 drop.ondrop=e=>{
  e.preventDefault()
  drop.classList.remove('dragging')
  upload(e.dataTransfer.files[0])
 }
 $('#lrc').onchange=async e=>{const f=e.target.files[0];if(f&&f.size<500000)$('#lyrics').value=p.lyrics=await f.text();else toast('Select a text file below 500 KB')}
 $('#next').onclick=()=>{
 if(!p.song)return toast('Choose a song first.')
 if(!p.title.trim())return toast('Enter a song title.')
 if(p.original!==p.lyrics||!p.lines.length)p.lines=parse(p.lyrics,p.analysis.duration)
 p.original=p.lyrics;p.pack=null
 const tone=emotion(p.mood+' '+p.lyrics)
 if(!p.selectedTemplate)p.anime=worlds[tone]||(p.analysis.bpm>135?'Action':p.analysis.bpm<90?'Romantic':'Melancholic')
 let hint=p.genre+' '+p.mood
 if(!p.selectedTemplate)p.style=/anime/i.test(hint)?'Anime Cinematic':/dance|rock|fast|energetic/i.test(hint)?'Energetic':/pop|love|soft|romantic/i.test(hint)?'Dreamy':/electro|techno/i.test(hint)?'Futuristic':/jazz|retro/i.test(hint)?'Vintage film':p.style
 direction()
 }
}
async function direction(){
 screen(`<section class="page direction"><small>CREATIVE DIRECTION</small><h2>Set the tone.</h2><div class=pair><div>
 <h3>${esc(p.title)} · ${p.analysis.bpm} BPM</h3><p id=highlight>Suggested highlight from ${p.start.toFixed(2)}s · ${p.length.toFixed(1)} seconds</p>
 ${treatment('Visual treatment')+field('color','Accent','color')}
 <div id=concept></div><button class=outline id=ai>Generate with AI ↗</button><p>Optional · Requests consent before sending text.</p>
 <div class=row><button data-go=edit>← Details</button><button class=primary id=open>Open editor →</button></div></div>
 <div class=stage><canvas width=450 height=800></canvas></div></div></section>`)
 await loadImages();if(!$('#open'))return
 function update(){
 const pack=p.pack
 const cuts=plan(p);$('#highlight').textContent='Suggested highlight from '+p.start.toFixed(2)+'s · '+p.length.toFixed(1)+' seconds'
 const analysis=p.analysis
 $('#concept').innerHTML='<small>'+esc(pack?.provider||'OFFLINE · LOCAL ANALYSIS')+'</small><p>'+esc(pack?[pack.concept,pack.progression,pack.segmentReason].join(' '):[(analysis.sections||[]).length+' sections',analysis.transitions?.length+' transitions',analysis.chorus!=null?'Possible chorus at '+Number(analysis.chorus).toFixed(1)+'s':'No clear repeated peak'].join(' · '))+'</p><details><summary>Four-scene storyboard</summary>'+cuts.map((s,i)=>'<p><b>'+s.at.toFixed(2)+'s</b> &nbsp; '+esc(s.ai?[s.ai.theme,s.ai.emotion,s.ai.action,s.ai.camera,s.ai.transition].join(' · '):(p.style==='Anime Cinematic'?worlds[s.world]:s.environment)+' · '+Math.round(s.mean*100)+'% energy')+'</p>').join('')+'</details><details><summary>Audio structure · estimates</summary>'+(analysis.sections||[]).map(s=>'<p>'+s.start.toFixed(1)+'s · '+esc(s.role)+' · '+esc(s.vocals)+'</p>').join('')+'</details>'
 }
 update();bind(update)
 let t=performance.now()
 function loop(){draw($('.stage canvas'),p,p.start+1+(performance.now()-t)/1000%(Math.max(1,p.length-2)),images);raf=requestAnimationFrame(loop)}loop()
 $('#open').onclick=editor
 $('#ai').onclick=async e=>{
 if(!confirm('Send song details, lyrics, creative notes, asset types and analysis summary to configured providers (Gemini, Groq, OpenRouter, in order)? Free services may retain or train on text. No audio or artwork leaves your device.'))return
 const btn=e.target;btn.disabled=true;btn.textContent='Directing…'
 const {title,artist,genre,mood,date,link,language,instructions,style,color,lyrics,start,length,analysis:{duration,bpm}}=p
 try{
 const r=await post('/ai',JSON.stringify({title,artist,genre,mood,date,link,language,instructions,style,color,lyrics:lyrics.slice(0,12000),start,length,duration,bpm,format:p.format,anime:p.style==='Anime Cinematic'?p.anime:'',candidates:[p.start,0,p.analysis.start,p.analysis.start30,...(p.analysis.highlights||[]).map(x=>x.start)],sections:p.analysis.sections?.slice(0,24),energy:p.analysis.energy.filter((_,i)=>i%50===0),assets:Object.keys(p.media).join(', ')}))
 const pack=await r.json();if(!btn.isConnected)return
 p.start=pack.start;p.pack=pack;if(p.style==='Anime Cinematic')pack.style=p.style;$('#style').value=p.style=pack.style;$('#color').value=p.color=pack.color;$('#worlds').hidden=p.style!=='Anime Cinematic';update()
 }catch(e){toast(e.message+' Offline tools available.')}finally{btn.disabled=false;btn.textContent='Generate with AI ↗'}
 }
}
function dimensions(px){
 const long=Math.round(px*16/9)
 return p.ratio==='9:16'?[px,long]:p.ratio==='1:1'?[px,px]:[long,px]
}
async function save(){p.updated=Date.now();await store('put',p)}
async function editor(){
 screen(`<section class="page edit"><div class=bar><small>03 / STUDIO · ${p.demo?'SAMPLE · ':''}${esc(p.title)}</small>
 <div class=row><button id=save>Save project</button><button id=results>Campaign & copy →</button><button id=export class=primary>Export MP4 ↗</button></div></div>
 <h3>${esc(p.title)} &nbsp; <code>${p.analysis.bpm} BPM · ${p.analysis.duration.toFixed(1)}s</code></h3>
 <div class=editor><div class=panel><small>COMPOSITION</small><h3>Video format</h3>
 <div class=row>${formats.map((f,i)=>`<button data-f="${f}">${names[i]}</button>`).join('')}</div>
 ${treatment('Treatment')+select('lyricStyle','Lyric motion',['Editorial','Kinetic','Atmospheric'])}
 <div class=row><button id=timing>Lyric timing (${p.lines.length})</button><button data-go=edit>Edit song & lyrics</button></div>
 <details><summary>Change artwork & footage</summary>${assetFields()}</details>
 <button data-go=market>Marketplace ↗</button><br><br><button id=direct>← Creative direction</button></div>
 <div class="stage panel"><canvas id=preview></canvas><canvas width=1200 height=60 id=wave></canvas><audio controls></audio>
 <div class=bar><code id=clock></code><button id=suggest>Use suggested highlight</button></div>
 <input id=scrub aria-label="Excerpt start" type=range step=.01 min=0>
 <div class=row><button id=here>Start at playhead</button><button id=play>▶ Play excerpt</button></div></div>
 <div class=panel><small>OUTPUT</small><h3>Video settings</h3>${select('ratio','Aspect ratio',['9:16','1:1','16:9'])+select('length','Duration in seconds',[...new Set([15,30,p.length])].filter(n=>n<=p.analysis.duration))+select('resolution','Resolution (px)',[720,1080])+select('font','Typeface',['Auto','Georgia','Arial','Impact','Courier New'])+field('color','Accent','color')+field('intensity','Motion intensity','range')}
 <details><summary>Release details</summary>${field('cta','Call to action')+field('date','Date','date')+field('link','Streaming link')}</details>
 <button class=outline id=all>Export core campaign</button></div></div><h3>Storyboard</h3><div id=scenes></div></section>`)
 audio=$('audio');audio.src=url(p.song);await loadImages();if(!$('#preview'))return
 const cv=$('#preview'),scrub=$('#scrub'),a=audio; $('#wave').onclick=e=>a.currentTime=p.analysis.duration*e.offsetX/e.target.clientWidth
 function sync(){
 ;[cv.width,cv.height]=dimensions(450)
 scrub.max=Math.max(0,p.analysis.duration-p.length);scrub.value=p.start=Math.max(0,Math.min(p.start,+scrub.max));a.currentTime=p.start
 document.querySelectorAll('[data-f]').forEach(el=>{el.className=el.dataset.f===p.format?'active':'';el.onclick=()=>{p.format=el.dataset.f;sync();scenes();if(p.format==='Lyric'&&!p.lines.length)toast('Add lyrics in Edit song & lyrics.')}})
 }
 sync();scenes()
 bind(k=>{
  if(k==='ratio'||k==='length')sync()
  if(k!=='intensity')scenes()
 })
 bindAssets()
 const workspace=$('.edit')
 let timer
 workspace.onchange=event=>{
  if(event.target.type==="file")return
  scenes()
  clearTimeout(timer)
  timer=setTimeout(()=>{if(workspace.isConnected&&!busy)save()},550)
 }
 $('#save').onclick=async()=>{await save();toast('Saved to My Projects')}
 $('#direct').onclick=direction;$('#results').onclick=results
 $('#timing').onclick=timing
 $('#suggest').onclick=()=>{p.start=p.length===30?p.analysis.start30:p.analysis.start;sync()}
 $('#here').onclick=()=>{p.start=a.currentTime;sync()}
 scrub.oninput=()=>{p.start=+scrub.value;a.currentTime=p.start}
 $('#play').onclick=()=>{a.currentTime=p.start;a.play()}
 $('#export').onclick=()=>render([p.format]);$('#all').onclick=()=>render(formats.slice(0,3))
 let last=0
 function tick(now){
 if(!busy&&now-last>32){
 last=now
 let t=a.currentTime
 if(t>=p.start+p.length&&!a.paused&&!dialog.open){a.pause();a.currentTime=t=p.start}
 const v=images.footage
 if(v&&(p.format==='Cinematic'||p.style==='Anime Cinematic')&&!v.seeking){
  const target=sourceTime(v,p,t)
  if(Math.abs(v.currentTime-target)>.032)v.currentTime=target
 }
 draw(cv,p,t,images)
 waveform(p.analysis.waveform,t/p.analysis.duration,p.start/p.analysis.duration,(p.start+p.length)/p.analysis.duration)
 $('#clock').textContent=t.toFixed(2)+'s · Cut '+p.start.toFixed(2)+' – '+(p.start+p.length).toFixed(2)+'s'
 if($('#stamp'))$('#stamp').textContent=t.toFixed(2)+' s'
 }
 raf=requestAnimationFrame(tick)
 }tick(50)
 await save()
}
function timing(){
 if(!p.lines.length)return toast('Add lyrics under Edit song & lyrics first.')
 modal.innerHTML=`<h3>Lyric timing · seconds</h3><p>${/\[\d+:/.test(p.lyrics)?'LRC timestamps':'Approximate timing'} · Adjust start and end. Tap Set to mark a start at playback.</p>
 <div class=row><button id=toggle>Play / pause</button><code id=stamp></code></div><input type=range min=0 max=${p.analysis.duration} value=${audio.currentTime} step=.01 id=seek aria-label="Seek song">
 <div class=timing>Line <div>Start</div><div>End</div></div>${p.lines.map((r,i)=>`<div class=timing><input value="${esc(r.text)}"><input type=number min=0 step=.01 value=${r.start}><input type=number min=0 step=.01 value=${r.end}><button>Set</button></div>`).join('')}`
 $('#toggle').onclick=()=>audio.paused?audio.play():audio.pause();$('#seek').oninput=e=>audio.currentTime=e.target.value
 modal.querySelectorAll('.timing').forEach((row,n)=>{
 if(!n)return
 const [text,start,end,btn]=row.children,r=p.lines[n-1]
 text.oninput=()=>r.text=text.value;start.oninput=()=>r.start=+start.value;end.oninput=()=>r.end=+end.value
 btn.onclick=()=>{r.start=+audio.currentTime.toFixed(2);start.value=r.start}
 })
 dialog.onclose=()=>{const prior=parse(p.lyrics,p.analysis.duration);if(p.lines.some((l,i)=>l.text!==prior[i]?.text)){p.lyrics=p.lines.map(l=>l.text).join('\n');p.original=p.lyrics;p.pack=null}p.lines=[...p.lines];modal.innerHTML='';audio.pause();audio.currentTime=p.start;dialog.onclose=null}
 dialog.showModal()
}
async function post(path,body){
 const res=await fetch(path,{method:'POST',body})
 if(!res.ok)throw Error((await res.json()).error||'Request failed')
 return res
}
async function render(list){
 if(busy)return
 if(list.includes('Lyric')&&!p.lines.some(r=>r.text.trim()&&r.end>p.start&&r.start<p.start+p.length&&r.end>r.start))return toast('Add timed lyrics within this cut first.')
 busy=true;audio.pause();let id,stop=false
 modal.innerHTML='<h3></h3><progress></progress><p>Keep this tab open while encoding locally.</p><button>Cancel export</button>'
 $('dialog form').hidden=true;modal.querySelector('button').onclick=()=>stop=true;dialog.oncancel=e=>{e.preventDefault();stop=true};dialog.showModal()
 const cv=document.createElement('canvas'),[width,height]=dimensions(p.resolution);cv.width=width;cv.height=height
 const {start,length}=p,N=Math.round(length*30),progress=$('progress');progress.max=N*list.length
 try{
 for(const [j,format] of list.entries()){
 modal.querySelector('h3').textContent='Rendering '+format+' · '+(j+1)+' / '+list.length
 id=(await (await post('/begin?'+new URLSearchParams({width,height,start,length}),p.song)).json()).id
 let batch=[]
 for(let i=0;i<N;i++){
 if(stop)throw Error('Export cancelled')
 const t=start+i/30,v=images.footage
 if(v&&(format==='Cinematic'||p.style==='Anime Cinematic'))await seek(v,sourceTime(v,p,t))
 draw(cv,{...p,format},t,images)
 batch.push(await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.93)))
 if(batch.length===10||i===N-1){await post('/frame?id='+id,new Blob(batch));batch=[];progress.value=j*N+i+1}
 }
 const file=await (await post('/finish?id='+id)).blob();id=null
 p.exports[format]={file,width,height,length};await save()
 }
 dialog.close();results()
 }catch(e){if(id)await post('/cancel?id='+id).catch(()=>{});toast(e.message)}
 finally{busy=false;dialog.close();dialog.oncancel=null;$('dialog form').hidden=false;modal.innerHTML=''}
}
function offline(){
 const {title:t,artist:a,genre:g,mood:m,date,link}=p,by=a?' by '+a:'',song=t+by
 return {provider:'Offline · templates',titles:[a?a+' — '+t:t+' | New single',song+' | Lyric teaser','First listen: '+song,t+' • '+(g||'Music')+' preview','Inside the sound of '+song],description:['Listen to “'+t+'”'+by+'.',[m,g].filter(Boolean).join(' '),date?'Release date: '+date:'',link].filter(Boolean).join('\n'),hashtags:[t,a,g,'NewMusic'].map(x=>x.replace(/[^\p{Letter}\p{Mark}\p{Number}]/gu,'')).filter(Boolean).map(x=>'#'+x).join(' '),caption:['Turn it up. “'+t+'”'+by+'.',date,link].filter(Boolean).join(' ')}
}
function results(){
 const pack=p.pack||offline(),downloads=[]
 const items=[['YouTube titles',pack.titles.join('\n')],['YouTube description',pack.description],['Hashtags',pack.hashtags],['Instagram caption',pack.caption]]
 screen(`<section class="page campaign"><div class=bar><small>CAMPAIGN · ${p.demo?'SAMPLE':''}</small><button data-go=studio>← Back to editor</button></div><h2>${esc(p.title)}</h2>
 <div class=grid>${Object.entries(p.exports).map(([k,{file,width,height,length}])=>{const src=URL.createObjectURL(file);downloads.push(src);return `<div><video controls playsinline preload="metadata" src="${src}"></video><strong>${names[formats.indexOf(k)]}</strong><code>${width} × ${height} · ${width===height?"1:1":width>height?"16:9":"9:16"} · Ready · ${length.toFixed(1)}s</code><div class=row><a href="${src}" download="PromoCut-${k}.mp4">Download ↓</a><button data-edit=${k}>Edit</button><button data-redo=${k}>Regenerate</button></div></div>`}).join('')}</div>
 ${Object.keys(p.exports).length?'':'<p>Export a video in the studio to add it here.</p>'}
 <small>MARKETING COPY / ${esc(pack.provider)}</small><div class=pair>${items.map(([name,value])=>`<div><div class=bar><h3>${name}</h3><button class=copy>Copy</button></div><textarea rows=6>${esc(value)}</textarea></div>`).join('')}</div></section>`)
 urls=downloads;main.querySelectorAll('.copy').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(b.parentElement.nextElementSibling.value);toast('Copied')})
 main.querySelectorAll('[data-edit],[data-redo]').forEach(b=>b.onclick=async()=>{p.format=b.dataset.edit||b.dataset.redo;await editor();if(b.dataset.redo)render([p.format])})
}
async function projects(){
 const rows=(await store('getAll')).sort((a,b)=>(b.updated||0)-(a.updated||0))
 screen(`<section class="page projects"><small>ON THIS DEVICE</small><h2>My Projects</h2>${rows.length?'':'<p>Save a song in the studio to find it here.</p>'}${rows.map(r=>`<div class="project bar"><strong>${esc(r.title)} · ${esc(r.artist)}</strong><div class=row><button>Open</button><button>Rename</button><button>Delete</button><button>Duplicate</button></div></div>`).join('')}<button class=primary data-go=create>Create project ↗</button></section>`)
 main.querySelectorAll('.project').forEach((row,i)=>{
 const [open,rename,del,duplicate]=row.querySelectorAll('button'),r=rows[i]
 duplicate.onclick=async()=>{await store("put",{...r,id:crypto.randomUUID(),title:r.title+" copy",exports:{},updated:Date.now()});projects()}
 open.onclick=()=>{p=r;editor()}
 rename.onclick=async()=>{const name=prompt('Song title',r.title)?.trim();if(name){r.title=name;r.pack=null;await store('put',r);if(p?.id===r.id)p=r;projects()}}
 del.onclick=async()=>{if(confirm('Delete this project, its media and local exports?')){await store('delete',r.id);if(p?.id===r.id){p=null;images={}}projects()}}
 })
}
async function settings(){
 screen('<section class=page><small>SETTINGS</small><h2>AI connections</h2><div id=health>Checking server…</div><button class=outline data-go=settings>Refresh</button></section>')
 const status=await (await fetch('/health')).json()
 if(!$('#health'))return
 $('#health').innerHTML=`<p>${esc(status.active)} · ${status.offline?'Offline mode':status.fallback?'Fallback in use':'Online mode'} · ${status.cacheHits} cached responses</p>
 ${status.providers.map(v=>`<section class=project><h3>${esc(v.name)} · ${esc(v.status)}</h3><code>${esc(v.model)} · ${v.configured?'Configured':'Key missing'} · ${v.available?'Available':'Unavailable'}</code>
 <p>${v.requests} requests · ${v.rateLimits} rate limits · Last success ${v.lastSuccess?new Date(v.lastSuccess).toLocaleString():'—'} · Reported tokens ${v.tokens??'—'} ${v.retryAt?'· Retry after '+new Date(v.retryAt).toLocaleString():''}</p></section>`).join('')}
 <p>Server totals since restart. Remaining provider credits are unknown.</p>`
}
function ideas(){
 screen(`<section class="page ideas"><small>IDEA MACHINE</small><h2>What’s the story?</h2>
 <form id=brief><h3>YouTube titles, description & hashtags</h3><label>Project<select id=kind><option value=song>Song</option><option value=film>Film</option></select></label>
 <label>Title or topic<textarea required id=topic maxlength=300 placeholder="A midnight train through a city of memories"></textarea></label>
 <div class=row><button class=primary type=submit>Generate with AI ↗</button><button type=button id=local>Use templates</button></div>
 <p>AI sends your topic to configured providers. Templates run in your browser.</p></form><div id=ideas></div></section>`)
 const form=$('#brief')
 async function generate(remote){
 const topic=$('#topic').value.trim(),kind=$('#kind').value
 if(!topic)return toast('Enter a topic first.')
 const out=$('#ideas')
 let pack
 if(remote){
 if(!confirm('Send this topic to configured Gemini, Groq or OpenRouter providers? They may retain inputs.'))return
 form.inert=true;out.textContent='Writing campaign copy…'
 try{pack=await (await post('/idea',JSON.stringify({topic,kind}))).json()}
 catch{toast('AI unavailable. Showing local templates.')}
 finally{form.inert=false}
 }
 if(!out.isConnected)return
 const film=kind==='film'
 pack??={provider:'Local templates',titles:[topic,topic+' | '+(film?'Official trailer':'First listen'),(film?'A first look at ':'The sound of ')+topic,topic+' — Behind the scenes',topic+' | '+(film?'Film preview':'Lyric teaser')],description:(film?'Watch the first scenes from ':'Listen to a preview of ')+topic+'. What stayed with you?',hashtags:(film?'#Film #Trailer ':'#Music #FirstListen ')+topic.split(/\s+/).filter(x=>x.length>3).slice(0,3).map(x=>'#'+x.replace(/[^\p{L}\p{N}]/gu,'')).join(' ')}
 out.innerHTML='<small>'+esc(pack.provider)+'</small>'+[['YouTube titles',pack.titles.join('\n')],['Description',pack.description],['Hashtags',pack.hashtags]].map(([k,v])=>`<div class=bar><h3>${k}</h3><button>Copy</button></div><textarea rows="${k==='YouTube titles'?5:2}">${esc(v)}</textarea>`).join('')
 out.querySelectorAll('button').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(b.parentElement.nextElementSibling.value);toast('Copied')})
 }
 form.onsubmit=e=>{e.preventDefault();generate(true)}
 $('#local').onclick=()=>generate(false)
}
const libraryCache=new Map()
async function browse(){
 const {marketplace}=await import('./library.js')
 screen('')
 await marketplace({main,hasSong:!!p?.song,choose:async item=>{
 if(item.song){
 const a=libraryCache.get(item.title)||await analyze(item.song)
 if(item.tempo && a.bpm!==item.tempo){
  a.bpm=item.tempo
  a.beats=Array.from({length:Math.ceil(a.duration*a.bpm/60)},(_,i)=>60*i/a.bpm)
 }
 libraryCache.set(item.title,a)
 p={...fresh(),...item,media:item.cover?{cover:item.cover}:{},analysis:a,start:a.start,length:Math.min(15,a.duration)}
 delete p.cover
 return create()
 }
 p??=fresh()
 if(item.background)p.media.background=item.background
 else if(item.footage){
 const video=await media('footage',item.footage)
 p.shots=await inspect(video);p.media.footage=item.footage;p.format='Cinematic'
 }else{Object.assign(p,item);p.selectedTemplate=true}
 if(p.song)return editor()
 create();toast('Added to your draft. Choose a song.')
 }})
}
function scenes(){
 const panel=$('#scenes')
 if(!panel)return
 panel.innerHTML=''
 plan(p).forEach((scene,i)=>{
 const card=document.createElement('div')
 card.innerHTML=`<button class=shot><canvas width=220 height=160></canvas>${scene.at.toFixed(1)}s · ${esc(scene.ai?.theme||scene.environment)}</button><button class=variant>New take ↻</button><label>Replace image<input type=file accept="image/png,image/jpeg,image/webp"></label>`
 panel.append(card)
 const key='scene'+i
 const time=(scene.at+scene.next)/2
 draw(card.querySelector('canvas'),p,time,images)
 card.querySelector('.shot').onclick=()=>audio.currentTime=time
 card.querySelector('.variant').onclick=()=>{
 p.variations??=[0,0,0,0];p.variations[i]++
 audio.currentTime=time;scenes();save()
 }
 card.querySelector('input').onchange=async e=>{
 const f=e.target.files[0]
 if(!f||f.size>15*1048576)return toast('Select an image up to 15 MB.')
 const img=await media(key,f)
 if(!card.isConnected)return
 p.media[key]=f;images[key]=img;audio.currentTime=time;scenes();save()
 }
 })
}

document.onclick=async e=>{
 const b=e.target.closest('[data-go]');if(!b||busy)return
 switch(b.dataset.go){
 case 'demo':p=await demo();p.format=b.dataset.format||'Audio';if(b.dataset.format)p.style=styles[[0,1,4,2][formats.indexOf(p.format)]];editor();break
 case 'showcase':if(!$('#showcase'))home();$('#showcase').scrollIntoView({behavior:'smooth'});break
 case 'ideas':ideas();break
 case 'market':browse();break
 case 'settings':settings();break
 case 'projects':projects();break
 case 'home':home();break
 case 'edit':create();break
 case 'studio':if(p?.song){editor();break}
 case 'create':p=fresh();images={};create();break
 }
}
home()

