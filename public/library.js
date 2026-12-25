import {lyricFilms} from './lyric-films.js'
import {listedEdits} from './music-edits.js'
import {verseTemplates,verseDemo} from './verse.js'
import {loadFilm} from './cinema.js'
import {collection} from './collection.js'
import {creatorAsset,creatorSongs} from './creator-assets.js'
import {account,panel} from './account.js'
import {editions,editionOptions} from './editions.js'
import {score,starts} from './storyframe.js'
import {reel,reels,modes} from './reels.js'
import {waves} from './waves.js'
import {catalog} from './catalog.js'
import {atmosphere} from './layers.js'
import {draw,preload} from './motion.js'
import {analyze} from './engine.js'

const tracks=[
 ['Dawn','dawn','dawn','Romantic','Tender',16,75,'Instrumental Anime'],
 ['Rush','rush','fire','Energetic','Bold',16,150,'Electronic Anime'],
 ['Afterglow','demo','cover','Dream pop','Nocturnal',32,120,'Electronic'],
 ['Paper Planes','paper','mist','Lo-fi','Warm',24,80,'Instrumental'],
 ['Under Glass','veil','moon','Ambient','Melancholic',32,60,'Sad Cinematic'],
 ['Sable','sable','stage','Hip-hop','Bold',25,96,'Rap Instrumental'],
 ['Arc Light','arc','neon','Electronic','Energetic',30,128,'Anime'],
 ['Low Tide','tide','moon','Cinematic','Melancholic',32,60,'Sad Instrumental']
].map(([title,id,art,genre,mood,duration,bpm,tags])=>({id,title,art,genre,mood,duration,bpm,tags,artist:id==='demo'?'Sora Vale':'NextTrim Originals',src:id==='demo'?'demo.wav':id+'.mp3'}))
tracks.unshift({
 id:'auld',title:'Auld Lang Syne',artist:'Bautsch',art:'ridge',genre:'Folk',mood:'Nostalgic',
 duration:43,tags:'Vocals Acoustic Traditional',src:'auld.mp3',license:'CC0 1.0',
 lyrics:"Should auld acquaintance be forgot,\nAnd never brought to mind?\nShould auld acquaintance be forgot,\nAnd auld lang syne?\nFor auld lang syne, my dear,\nFor auld lang syne,\nWe’ll take a cup of kindness yet,\nFor auld lang syne."
})
tracks.push(...catalog)
for(const track of tracks){
 track.kind=['sable','rush','arc'].includes(track.id)?'Beats':track.id==='auld'||track.source&&!/instrumental/i.test(track.title)?'Vocals':'Instrumental'
}
const visuals=[
 ['Night train','neon','Neon cityscapes','Nocturnal'],['Live at dusk','loop','Cinematic footage','Bold','stage'],
 ['Cloud country','mist','Landscapes','Dreamy'],['Solar drift','prism','Abstract motion','Warm',''],
 ['First light','dawn','Anime backgrounds','Tender'],['Burning sky','fire','Anime backgrounds','Bold'],
 ['Moon garden','moon','Landscapes','Melancholic'],['Afterglow','cover','Album artwork','Energetic'],
 ['Silver dust','dust','Particles','Dreamy',''],['Super 8','grain','Film textures','Warm',''],
 ['Penumbra','eclipse','Space','Dreamy'],['Alpine layers','ridge','Nature','Warm'],
 ['Encore','concert','Live stage','Energetic'],['Horizon lights','city','Urban','Bold'],
 ['Monsoon','rain','Weather','Nocturnal']
].map(([title,id,genre,mood,poster])=>({id:'v-'+id,title,genre,mood,art:poster??id,video:poster!=null,src:id+(poster!=null?'.mp4':'.jpg'),tags:poster!=null?'animated footage visual effects':'image'}))
for(const [type,genre,mood] of [['Rain','Weather','Melancholic'],['Snow','Weather','Tender'],['Embers','Particles','Warm'],['Leaks','Light leaks','Warm'],['Aurora','Atmosphere','Dreamy'],['Tunnel','Motion graphics','Energetic'],['Radar','Motion graphics','Bold']]){
 visuals.push({id:'fx-'+type,title:type,genre,mood,tags:'overlay motion animated',art:'effect-'+type,fx:type})
}
for(const [title,genre,mood] of reels)visuals.push({id:'loop-'+reels.findIndex(r=>r[0]===title),title,genre,mood,loop:title,tags:'animated background motion '+genre})
export const templates=[
 ['Word by word','Kinetic typography','Bold','Experimental typography','Lyric','fire','Kinetic'],
 ['Midnight opening','Cinematic reveals','Nocturnal','Cinematic','Cinematic','stage'],
 ['Frequency','Audio visualizers','Energetic','Futuristic','Audio','neon'],
 ['Petal fall','Anime lyrics','Tender','Anime Cinematic','Lyric','dawn','Atmospheric','Romantic'],
 ['Premiere','Release announcements','Warm','Energetic','Release','cover'],
 ['Film diary','Film transitions','Melancholic','Vintage film','Cinematic','moon'],
 ['Quiet type','Editorial motion','Dreamy','Minimal editorial','Lyric','mist'],
 ['Redline','Music trailers','Energetic','Energetic','Cinematic','concert','Kinetic','Action',{camera:'push',transition:'flash',intensity:90}],
 ['After rain','Emotional storytelling','Dreamy','Anime Cinematic','Lyric','rain','Atmospheric','Melancholic',{camera:'rise',grade:'Midnight',transition:'dissolve',transitionMs:900}],
 ['Golden hour','Artist introduction','Warm','Dreamy','Audio','ridge','Editorial','Romantic',{camera:'pull',grade:'Sunset',font:'Georgia'}],
 ['Night shift','Social clips','Bold','Futuristic','Release','city','Kinetic','Cyberpunk',{transition:'wipe',ratio:'1:1',camera:'left'}],
 ['Orbit','Album trailer','Dreamy','Cinematic','Release','eclipse','Editorial','Fantasy',{ratio:'16:9',font:'Georgia',transition:'dissolve',camera:'pull'}],
 ['Street type','Hip-hop','Bold','Experimental typography','Audio','neon','Kinetic','Action',{font:'Impact',transition:'cut',grade:'Midnight'}],
 ['Analog letter','Indie lyrics','Warm','Vintage film','Lyric','mist','Atmospheric','Lo-fi',{camera:'right',font:'Courier New',ratio:'1:1'}],
 ['Gallery','Modern commercial','Tender','Minimal editorial','Release','dawn','Editorial','Romantic',{transition:'wipe',font:'Arial',camera:'rise',intensity:26}]
,['Whiteout','Winter ballad','Tender','Anime Cinematic','Lyric','moon','Atmospheric','Melancholic',{particles:'Snow',setting:'moon',camera:'pull',transition:'dissolve'}],
 ['Northern lights','Landscape trailer','Dreamy','Cinematic','Cinematic','ridge','Editorial','Atmospheric',{atmosphere:'Aurora',setting:'ridge',camera:'rise',ratio:'16:9'}],
 ['Portal','Club visualizer','Energetic','Futuristic','Audio','eclipse','Kinetic','Cyberpunk',{atmosphere:'Tunnel',setting:'eclipse',transition:'flash',ratio:'1:1'}],
 ['Late summer','Retro release','Warm','Vintage film','Release','dawn','Editorial','Romantic',{atmosphere:'Leaks',setting:'dawn',camera:'left',font:'Georgia'}],
 ['Storm lights','Street lyric','Melancholic','Anime Cinematic','Lyric','city','Kinetic','Cyberpunk',{atmosphere:'Rain',setting:'city',camera:'push',transition:'wipe'}]
].map(([title,genre,mood,style,format,art,lyricStyle='Editorial',anime='Melancholic',controls={}],i)=>({id:'t-'+i,title,genre,mood,art,options:{style,format,anime,lyricStyle,...controls}}))
for(const [i,mode] of modes.entries()){
 const base=templates[[2,3,17,1,0,4,16][i]]
 templates.push({...base,id:'route-'+i,title:mode,genre:'Collections',options:{...base.options,setting:'automatic',mode,format:['Audio','Cinematic','Audio','Release','Lyric','Audio','Cinematic'][i],pace:['Fast','Slow','Fast','Balanced','Slow','Fast','Balanced'][i],intro:['Lyric','Automatic','Title','Sleeve','Lyric','Automatic','Title'][i]}})
}
for(const [format,label] of [...starts,['Cinematic','Cinematic teaser']]){
 templates.push({id:'t-sleeve-'+format,title:'Sleeve · '+label,genre:'Collections',mood:'Editorial',art:'dawn',options:score(format)})
}
for(const item of editions)templates.push({id:'t-art-'+item.id,title:item.title+' · Creator',art:item.art,genre:item.genre,mood:'Art direction',options:editionOptions(item)})
// Preserve the old IDs in saved projects without offering those experiments to new users.
for(const id of ['t-2','route-0']){
 const at=templates.findIndex(item=>item.id===id)
 if(at>=0)templates.splice(at,1)
}
templates.unshift(...lyricFilms,...listedEdits)
templates.push(...collection,...verseTemplates)
function trailerCredit(item){
 if(!item.track)return ''
 const url=item.archive?'https://archive.org/details/'+item.archive:'https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg'
 const terms=item.archive?'by/3.0':'publicdomain/zero/1.0'
 return '<p>Preview music · <a href="'+url+'" target="_blank" rel="noopener">'+item.track+'</a> by '+item.by+' · Edited excerpt · <a target="_blank" rel="noopener" href="https://creativecommons.org/'+(item.archive?'licenses/':'')+terms+'/">'+(item.archive?'CC BY 3.0':'CC0')+'</a></p>'
}
export async function authorize(key,{film=false,current=()=>true,warm}={}){
 // A film score is itself a server-authorized resource, including on repeat selections.
 if(film){
  try{
   await loadFilm(key,{verify:creatorAsset(key),warm})
   return current()
  }catch(e){
   if(![401,403].includes(e.status))throw e
   if(current())await panel('pricing',e.message)
   return false
  }
 }
 if(!creatorAsset(key))return true
 const access=await fetch('/account/creator-asset?id='+encodeURIComponent(key),{method:'POST'})
 if(access.ok)return true
 if(access.status===401||access.status===403){
  if(current())await panel('pricing','Preview for free. Choose Creator to use this in your project.')
  return false
 }
 throw Error('Could not check Creator access.')
}
export const data={music:tracks,visuals,templates}
const read=k=>{try{return JSON.parse(localStorage.getItem('promocut.'+k))||[]}catch{return []}}
const write=(k,v)=>{try{localStorage.setItem('promocut.'+k,JSON.stringify(v))}catch{}}
const assetCache=new Map()
export async function asset(src){
 if(!creatorSongs.some(id=>src.endsWith(id+'.mp3'))&&assetCache.has(src))return assetCache.get(src)
 const r=await fetch('/'+src)
 if(!r.ok)throw Error('Asset unavailable')
 const file=new File([await r.blob()],src,{type:r.headers.get('content-type')})
 if(assetCache.size>=8)assetCache.delete(assetCache.keys().next().value)
 assetCache.set(src,file)
 return file
}
let sample
async function example(){
 if(!sample)sample=asset('demo.wav').then(analyze).catch(e=>{sample=null;throw e})
 const cover=new Image()
 cover.src='/cover.jpg'
 const [analysis]=await Promise.all([sample,preload(),cover.decode()])
 const lyrics='We left the city open\nWith all the windows down\nSilver on the water\nAnd no one else around'
 return {cover,project:{analysis,title:'Afterglow',artist:'Sora Vale',start:0,length:15,color:'#ff5632',intensity:70,font:'Auto',date:'',cta:'Out now',link:'',lyrics,lines:lyrics.split('\n').map((text,i)=>({text,start:i*3.75,end:(i+1)*3.75}))}}
}
export async function marketplace({main,choose,hasSong,section}){
 main.innerHTML=`<section id="market">
 <div class="lib-top"><div><small>NEXTTRIM &nbsp; / &nbsp; LIBRARY</small><h2>Marketplace</h2></div>
 <div class="lib-nav">${Object.keys(data).map(k=>`<button data-tab="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div></div>
 <div class=collections></div><div class="lib-tools"><input type=search id=lib-search aria-label="Search assets" placeholder="Search the collection…"><select id=lib-category aria-label="Category"></select><select id=lib-mood aria-label="Mood"></select></div>
 <div class="lib-filters"><button data-view="All">All</button><button data-view="Featured">Featured</button><button data-view="New">Recently added</button><button data-view="Saved">♥ Favorites</button><button data-view="Recent">Recently used</button>
 <select id="lib-tier" aria-label="Access"><option>All plans</option><option>Free</option><option>Creator</option></select><select id="lib-sort" aria-label="Sort library"><option value="">Recommended</option><option value="title">Title A–Z</option><option value="duration">Longest first</option></select></div>
 <div class="lib-note"></div><div id="lib-list"></div>
 <div id=mini hidden><img alt=""><div><strong></strong><div class="mini-artist"></div></div><audio controls></audio><button aria-label="Stop playback">×</button></div><dialog class="lib-modal"><button class="lib-close" aria-label="Close preview">×</button><div class="lib-body"></div></dialog></section>`
 const root=main.firstElementChild,$=q=>root.querySelector(q),list=$('#lib-list'),modal=$('dialog'),body=$('.lib-body'),query=$('#lib-search'),cat=$('#lib-category'),mood=$('#lib-mood')
 let tab=section==='templates'?'templates':'music',view='All',recent=read('used'),saved=new Set(read('favorites')),raf,playing,serial=0
 const mini=$('#mini'),deck=mini.querySelector('audio')
 let group='All',hover=0
 mini.querySelector('button').onclick=()=>{deck.pause();deck.removeAttribute('src');deck.load();mini.hidden=true}
 const previewSrc=a=>creatorSongs.includes(a.id)?'track-previews/'+a.id+'.mp3':a.src
 function listen(a){
  mini.hidden=false
  mini.querySelector('img').src='/'+a.art+'.jpg'
  mini.querySelector('strong').textContent=a.title
  mini.querySelector('.mini-artist').textContent=a.artist
  if(deck.getAttribute('src')!=='/'+previewSrc(a))deck.src='/'+previewSrc(a)
  deck.play().catch(error=>{
   if(error.name!=='AbortError'&&deck.getAttribute('src')==='/'+previewSrc(a))$('.lib-note').textContent='Unable to play '+a.title+'. Try another track or retry.'
  })
 }
 const get=id=>data[tab].find(a=>a.id===id)
 function stop(){
  serial++;cancelAnimationFrame(raf);playing?.pause();playing=null;body.replaceChildren()
  if(modal.open)modal.close()
 }
 const observer=new MutationObserver(()=>{if(!root.isConnected){stop();deck.pause();cancelAnimationFrame(hover);observer.disconnect()}})
 observer.observe(main,{childList:true})
 modal.oncancel=stop;$('.lib-close').onclick=stop
 function switchTab(k){
  tab=k;$('#lib-tier').selectedIndex=0;query.value='';group='All'
  for(const [el,name,label] of [[cat,'genre','All categories'],[mood,'mood','All moods']]){
   const names=data[tab].flatMap(a=>name==='genre'&&a.artist?[a.genre]:[a[name]])
   el.innerHTML='<option value="">'+label+'</option>'+[...new Set(names)].sort().map(x=>'<option>'+x+'</option>').join('')
  }
  render()
 }
 const use=a=>creatorAsset(a.id)&&account()?.plan!=='creator'?`<button class="lib-use" data-use="${a.id}">Unlock Creator ↗</button>`:`<button class="lib-use" data-use="${a.id}">${a.artist?'Use This Track':a.video||a.src?'Add to Project':'Use in Studio'} ↗</button>`
 function render(){
  for(const el of root.querySelectorAll('[data-tab],[data-view]'))el.setAttribute('aria-pressed',el.dataset.tab===tab||el.dataset.view===view)
  const groups={music:['All','Vocals','Instrumental','Beats','Cinematic','Lo-fi','Romantic','Sad','Energetic','Rap','Anime','Ambient'],visuals:['All','Footage','Anime','Animated','Effects','Still images'],templates:['All','Lyric films','Music promos','Lyrics only','Collections','Audio','Lyric','Release','Cinematic','Typography','Transitions']}
  $('.collections').innerHTML=groups[tab].map(g=>'<button data-group="'+g+'" aria-pressed="'+(group===g)+'">'+g+'</button>').join('')
  const tier=$('#lib-tier')
  tier.hidden=tab==='visuals'
  let all=data[tab].filter(a=>{
   if(!tier.hidden&&tier.selectedIndex&&creatorAsset(a.id)!==(tier.value==='Creator'))return false
   if(group==='All')return true
   if(tab==='music')return ['Vocals','Instrumental','Beats'].includes(group)?a.kind===group:[a.genre,a.tags,a.mood].join(' ').toLowerCase().includes(group.toLowerCase())
   if(tab==='visuals')return group==='Footage'?a.video:group==='Animated'?a.loop:group==='Effects'?a.fx:group==='Anime'?a.genre.includes('Anime')||['moon','neon','mist'].includes(a.art):!a.fx&&!a.loop&&!a.video
   return group==='Typography'?a.options.lyricStyle==='Kinetic'||a.options.font:group==='Transitions'?a.options.transition:group===a.genre||a.options.format===group
  })
  if(view==='Featured')all=all.slice(0,4)
  if(view==='New')all=tab==='templates'?all.filter(a=>a.options.design||a.genre==='Music promos'||a.genre==='Lyrics only'):all.slice(-4).reverse()
  if(view==='Saved')all=all.filter(a=>saved.has(a.id))
  if(view==='Recent')all=recent.map(get).filter(a=>all.includes(a))
  all=all.filter(a=>(!cat.value||a.genre===cat.value||a.tags?.split(' ').includes(cat.value))&&(!mood.value||mood.value===a.mood)&&[a.title,a.genre,a.tags,a.artist,a.mood,a.options?.style].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))
  const sort=$('#lib-sort')
  if(tab!=='music'&&sort.value==='duration')sort.value='title'
  sort.options[2].disabled=tab!=='music'
  if(sort.value==='title')all.sort((a,b)=>a.title.localeCompare(b.title))
  if(sort.value==='duration'&&tab==='music')all.sort((a,b)=>b.duration-a.duration)
  $('.lib-note').textContent=tab==='music'?'Choose a track to start a new project.':hasSong?'Add to your current project.':'Add to a draft, then choose your song.'
  list.className=tab
  list.innerHTML=all.map(a=>`<div class="lib-item">
  <button class="lib-art" data-preview="${a.id}" aria-label="Preview ${a.title}">
  ${(a.options?.design||a.genre==='Music promos'||a.genre==='Lyrics only')?`<img loading="lazy" alt="" src="/prints/${a.id}.webp">`:a.loop?`<canvas width=360 height=240 data-loop="${a.loop}"></canvas>`:a.fx?`<canvas width=360 height=240 data-effect="${a.fx}"></canvas>`:a.art?`<img loading="lazy" alt="" src="/${a.art}.jpg">`:`<video muted playsinline preload="metadata" src="/${a.src}#t=0.1"></video>`}
  ${creatorAsset(a.id)?'<strong class="creatorBadge">Creator</strong>':a.artist||a.options?'<strong class="freeFlag">Free</strong>':''}<span>${a.src&&!a.video&&!a.artist?'⤢':'▶'}</span>
  ${a.duration?`<code>0:${a.duration}</code>`:''}</button>
  <button class="lib-fav" data-fav="${a.id}" aria-label="Favorite ${a.title}" aria-pressed="${saved.has(a.id)}">${saved.has(a.id)?'♥':'♡'}</button>
  <div class="lib-meta"><h3>${a.title}</h3>${a.artist?`<div>${a.artist}${a.bpm?' · '+a.bpm+' BPM':a.id==='auld'?' · Vocals':''}</div>`:''}<div>${a.genre} · ${a.mood}</div></div>
  ${a.artist?`<div class=trackLine><button data-listen="${a.id}" aria-label="Play ${a.title}">▶</button><canvas width=360 height=54 data-wave="${a.id}"></canvas><span>${a.kind} · ${a.lyrics?'Lyrics included':'No lyric sheet'} · 0:${a.duration}</span></div>`:''}
  <div class="lib-action"><span>${a.license||(a.options?.design?'NextTrim Originals':'Evaluation only')}</span>${use(a)}</div></div>`).join('')||'<p>No matches here. Try another tab or <button data-reset>clear filters</button>.</p>'
  for(const cv of list.querySelectorAll('[data-wave]')){
   const track=get(cv.dataset.wave),ctx=cv.getContext('2d')
   ctx.fillStyle='#a89d99'
   waves[track.src]?.forEach((h,i)=>ctx.fillRect(i*4,27-h*.25,2,h*.5+1))
   cv.onclick=e=>{listen(track);deck.currentTime=(creatorSongs.includes(track.id)?8:track.duration)*e.offsetX/cv.clientWidth}
  }
  for(const cv of list.querySelectorAll('[data-loop]'))reel(cv.getContext('2d'),cv.dataset.loop,2,360,240)
  for(const canvas of list.querySelectorAll('[data-effect]'))atmosphere(canvas.getContext('2d'),canvas.dataset.effect,2,360,240)
 }
 async function preview(a){
  const token=++serial
  body.innerHTML=`<h3>${a.title}</h3><div class="lib-media"></div><p>${a.artist||'NextTrim Originals'} · ${a.genre} · ${a.mood}</p><p>${a.options?.design?'Lyric film · Replace the footage, sync lyrics and adjust the type in Studio.':a.source?'CC BY 3.0 · Edited excerpt · <a target="_blank" rel="noopener" href="'+a.source+'">Recording credits</a>':a.license?'Recording by Bautsch · CC0 1.0 · MP3 conversion. <a href="https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg" target="_blank" rel="noopener">Source</a>':'Free for project evaluation. No commercial reuse or redistribution.'}</p>${use(a)}`
  if(a.track)body.insertAdjacentHTML('beforeend',trailerCredit(a))
  const media=$('.lib-media')
  modal.showModal()
  deck.pause()
  if(a.options?.design&&!a.score){
   media.innerHTML='<video controls playsinline loop poster="/prints/'+a.id+'.webp" src="/trailers/'+a.id+'.mp4"></video>'
   playing=media.querySelector('video')
  }else if(a.fx||a.loop){
   const cv=document.createElement('canvas')
   cv.width=420;cv.height=570
   media.append(cv)
   function play(t){
    if(serial!==token)return
    const c=cv.getContext('2d')
    c.fillStyle='#101023'
    c.fillRect(0,0,420,570)
    if(a.loop)reel(c,a.loop,t/1000,420,570)
    else atmosphere(c,a.fx,t/1000,420,570)
    raf=requestAnimationFrame(play)
   }
   play(0)
  }else if(a.options){
   media.textContent='Preparing motion preview…'
   const {project,cover}=await example()
   if(serial!==token)return
   media.innerHTML='<canvas width="360" height="640"></canvas><audio controls src="/demo.wav"></audio>'
   playing=media.querySelector('audio')
   const cv=media.querySelector('canvas'),projectData={...project,...a.options}
   if(a.score||a.genre==='Lyrics only')projectData.lines=verseDemo(15)
   if(a.score||a.options.ratio==='16:9'){cv.width=640;cv.height=360}
   else if(a.options.ratio==='1:1')cv.height=cv.width
   let prev=-100
   const tick=t=>{
    if(serial!==token)return
    if(t-prev>=40){prev=t;if(playing.currentTime>=15)playing.currentTime=0;draw(cv,projectData,playing.currentTime,{cover})}
    raf=requestAnimationFrame(tick)
   }
   tick(0)
  }else{
   media.innerHTML=a.video?`<video controls playsinline loop muted src="/${a.src}"></video>`:`<img alt="" src="/${a.art}.jpg">${a.artist?`<audio controls src="/${previewSrc(a)}"></audio>`:''}`
   playing=media.querySelector('audio,video')
  }
  if(playing)await playing.play().catch(()=>{})
  if(a.artist&&token===serial){
   const player=playing
   const file=await asset(previewSrc(a))
   const analysis=await analyze(file)
   if(token!==serial)return
   const canvas=document.createElement('canvas')
   canvas.width=640
   canvas.height=72
   canvas.className='musicWave'
   media.append(canvas)
   const c=canvas.getContext('2d')
   const paint=()=>{
    c.clearRect(0,0,640,72)
    for(let x=0;x<640;x+=5){
     const h=3+64*analysis.waveform[Math.floor(x*analysis.waveform.length/640)]
     c.fillStyle=x/640<player.currentTime/analysis.duration?'#ff6042':'#ddd1c9'
     c.fillRect(x,36-h/2,3,h)
    }
   }
   player.ontimeupdate=paint
   canvas.onclick=e=>player.currentTime=e.offsetX/canvas.clientWidth*analysis.duration
   paint()
  }
 }
 list.onpointerover=async e=>{
  const el=e.target.closest('[data-preview]')
  if(!el||el.contains(e.relatedTarget)||(document.documentElement.classList.contains('ntReduce')||matchMedia('(prefers-reduced-motion: reduce)').matches))return
  const a=get(el.dataset.preview)
  if(a.artist)return
  let active=true
  let video=el.querySelector('video')
  if(a.options?.design&&!a.score){
   video=document.createElement('video')
   video.className='hoverFilm';video.muted=true;video.loop=true;video.playsInline=true
   video.src='/trailers/'+a.id+'.mp4';el.append(video)
  }
  el.onpointerleave=()=>{active=false;cancelAnimationFrame(hover);video?.pause();el.querySelector('.hoverFilm')?.remove()}
  if(video)return video.play().catch(()=>{})
  if(!a.loop&&!a.options&&!a.fx)return
  let sample
  try{sample=a.options?await example():null}catch{return}
  if(!active||!el.isConnected)return
  const cv=document.createElement('canvas')
  cv.width=360;cv.height=266;cv.className='hoverFilm'
  el.append(cv)
  const start=performance.now()
  let last=-100
  function animate(now){
   if(!active||!el.isConnected)return
   const t=(now-start)/1000%15,c=cv.getContext('2d')
   if(now-last>50){
    last=now
    if(a.loop)reel(c,a.loop,t,360,266)
    if(a.fx){c.fillStyle='#181521';c.fillRect(0,0,360,266);atmosphere(c,a.fx,t,360,266)}
    if(sample)draw(cv,{...sample.project,...a.options,...(a.score||a.genre==='Lyrics only'?{lines:verseDemo(15)}:{})},t,{cover:sample.cover})
   }
   hover=requestAnimationFrame(animate)
  }
  animate(start)
 }
 root.onclick=async e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const {tab:k,view:v,fav,preview:id,use:key,reset}=btn.dataset
  if(btn.dataset.group){group=btn.dataset.group;return render()}
  if(btn.dataset.listen){listen(get(btn.dataset.listen));return}
  if(k)return switchTab(k)
  if(v){view=v;return render()}
  if(reset!=null){view='All';return switchTab(tab)}
  if(fav){saved.has(fav)?saved.delete(fav):saved.add(fav);write('favorites',[...saved]);render();$('[data-fav="'+fav+'"]')?.focus({preventScroll:true});return}
  try{
   if(id)return await preview(get(id))
   if(!key)return
   const a=get(key),{artist,title,genre,mood}=a
   stop();const token=serial
   for(const b of root.querySelectorAll('button'))b.disabled=true
   $('.lib-note').textContent='Preparing '+title+'…'
   if(!await authorize(key,{film:!!a.options?.design,current:()=>root.isConnected&&serial===token})){
    if(root.isConnected&&serial===token)$('.lib-note').textContent=''
    return
   }
   const payload=a.loop?{setting:a.loop,fixBackdrop:true}:a.fx?(['Snow','Embers'].includes(a.fx)?{particles:a.fx}:{atmosphere:a.fx}):artist?{title,artist,credit:a.credit,genre,mood,tempo:a.bpm,lyrics:a.lyrics||'',song:await asset(a.src),cover:await asset(a.art+'.jpg')}:a.options?{...a.options,...(a.score&&!hasSong?{ratio:'16:9'}:{})}:{[a.video?'footage':'background']:await asset(a.src)}
   if(!root.isConnected||serial!==token)return
   if(artist)payload.marketSong=key
   if(a.options)payload.marketTemplate=key
   await choose(payload)
   recent=[key,...recent.filter(x=>x!==key)].slice(0,20);write('used',recent)
  }catch{stop();$('.lib-note').textContent='Could not load this asset. Try again or choose another.'}
  finally{if(key)for(const b of root.querySelectorAll('button'))b.disabled=false}
 }
 $('#lib-tier').onchange=$('#lib-sort').onchange=query.oninput=cat.onchange=mood.onchange=render
 switchTab(tab)
}




