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
const templates=[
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
,['Whiteout','Winter ballad','Tender','Anime Cinematic','Lyric','moon','Atmospheric','Melancholic',{atmosphere:'Snow',setting:'moon',camera:'pull',transition:'dissolve'}],
 ['Northern lights','Landscape trailer','Dreamy','Cinematic','Cinematic','ridge','Editorial','Atmospheric',{atmosphere:'Aurora',setting:'ridge',camera:'rise',ratio:'16:9'}],
 ['Portal','Club visualizer','Energetic','Futuristic','Audio','eclipse','Kinetic','Cyberpunk',{atmosphere:'Tunnel',setting:'eclipse',transition:'flash',ratio:'1:1'}],
 ['Late summer','Retro release','Warm','Vintage film','Release','dawn','Editorial','Romantic',{atmosphere:'Leaks',setting:'dawn',camera:'left',font:'Georgia'}],
 ['Storm lights','Street lyric','Melancholic','Anime Cinematic','Lyric','city','Kinetic','Cyberpunk',{atmosphere:'Rain',setting:'city',camera:'push',transition:'wipe'}]
].map(([title,genre,mood,style,format,art,lyricStyle='Editorial',anime='Melancholic',controls={}],i)=>({id:'t-'+i,title,genre,mood,art,options:{style,format,anime,lyricStyle,...controls}}))
const data={music:tracks,visuals,templates}
const read=k=>{try{return JSON.parse(localStorage.getItem('promocut.'+k))||[]}catch{return []}}
const write=(k,v)=>{try{localStorage.setItem('promocut.'+k,JSON.stringify(v))}catch{}}
const assetCache=new Map()
async function asset(src){
 if(assetCache.has(src))return assetCache.get(src)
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
export async function marketplace({main,choose,hasSong}){
 main.innerHTML=`<section id="market">
 <div class="lib-top"><div><small>NEXTTRIM &nbsp; / &nbsp; FREE LIBRARY</small><h2>Marketplace</h2></div>
 <div class="lib-nav">${Object.keys(data).map(k=>`<button data-tab="${k}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div></div>
 <div class="lib-tools"><input type=search id=lib-search aria-label="Search assets" placeholder="Search the collection…"><select id=lib-category aria-label="Category"></select><select id=lib-mood aria-label="Mood"></select></div>
 <div class="lib-filters"><button data-view="All">All</button><button data-view="Featured">Featured</button><button data-view="New">Recently added</button><button data-view="Saved">♥ Favorites</button><button data-view="Recent">Recently used</button>
 <select id="lib-sort" aria-label="Sort library"><option value="">Recommended</option><option value="title">Title A–Z</option><option value="duration">Longest first</option></select></div>
 <div class="lib-note"></div><div id="lib-list"></div>
 <dialog class="lib-modal"><button class="lib-close" aria-label="Close preview">×</button><div class="lib-body"></div></dialog></section>`
 const root=main.firstElementChild,$=q=>root.querySelector(q),list=$('#lib-list'),modal=$('dialog'),body=$('.lib-body'),query=$('#lib-search'),cat=$('#lib-category'),mood=$('#lib-mood')
 let tab='music',view='All',recent=read('used'),saved=new Set(read('favorites')),raf,playing,serial=0
 const get=id=>data[tab].find(a=>a.id===id)
 function stop(){
  serial++;cancelAnimationFrame(raf);playing?.pause();playing=null;body.replaceChildren()
  if(modal.open)modal.close()
 }
 const observer=new MutationObserver(()=>{if(!root.isConnected){stop();observer.disconnect()}})
 observer.observe(main,{childList:true})
 modal.oncancel=stop;$('.lib-close').onclick=stop
 function switchTab(k){
  tab=k;query.value=''
  for(const [el,name,label] of [[cat,'genre','All categories'],[mood,'mood','All moods']]){
   const names=data[tab].flatMap(a=>name==='genre'&&a.artist?[a.genre,...a.tags.split(' ')]:[a[name]])
   el.innerHTML='<option value="">'+label+'</option>'+[...new Set(names)].sort().map(x=>'<option>'+x+'</option>').join('')
  }
  render()
 }
 const use=a=>`<button class="lib-use" data-use="${a.id}">${a.artist?'Use This Track':a.video||a.src?'Add to Project':'Use in Studio'} ↗</button>`
 function render(){
  for(const el of root.querySelectorAll('[data-tab],[data-view]'))el.setAttribute('aria-pressed',el.dataset.tab===tab||el.dataset.view===view)
  let all=data[tab]
  if(view==='Featured')all=all.slice(0,4)
  if(view==='New')all=all.slice(-4).reverse()
  if(view==='Saved')all=all.filter(a=>saved.has(a.id))
  if(view==='Recent')all=recent.map(get).filter(Boolean)
  all=all.filter(a=>(!cat.value||a.genre===cat.value||a.tags?.split(' ').includes(cat.value))&&(!mood.value||mood.value===a.mood)&&[a.title,a.genre,a.tags,a.artist,a.mood,a.options?.style].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()))
  const sort=$('#lib-sort')
  sort.options[2].disabled=tab!=='music'
  if(sort.value==='title')all.sort((a,b)=>a.title.localeCompare(b.title))
  if(sort.value==='duration'&&tab==='music')all.sort((a,b)=>b.duration-a.duration)
  $('.lib-note').textContent=tab==='music'?'Choose a track to start a new project.':hasSong?'Add to your current project.':'Add to a draft, then choose your song.'
  list.className=tab
  list.innerHTML=all.map(a=>`<div class="lib-item">
  <button class="lib-art" data-preview="${a.id}" aria-label="Preview ${a.title}">
  ${a.fx?`<canvas width=360 height=240 data-effect="${a.fx}"></canvas>`:a.art?`<img loading="lazy" alt="" src="/${a.art}.jpg">`:`<video muted playsinline preload="metadata" src="/${a.src}#t=0.1"></video>`}
  <span>${a.src&&!a.video&&!a.artist?'⤢':'▶'}</span>
  ${a.duration?`<code>0:${a.duration}</code>`:''}</button>
  <button class="lib-fav" data-fav="${a.id}" aria-label="Favorite ${a.title}" aria-pressed="${saved.has(a.id)}">${saved.has(a.id)?'♥':'♡'}</button>
  <div class="lib-meta"><h3>${a.title}</h3>${a.artist?`<div>${a.artist}${a.bpm?' · '+a.bpm+' BPM':a.id==='auld'?' · Vocals':''}</div>`:''}<div>${a.genre} · ${a.mood}</div></div>
  <div class="lib-action"><span>${a.license||'Evaluation only'}</span>${use(a)}</div></div>`).join('')||'<p>No matches here. Try another tab or <button data-reset>clear filters</button>.</p>'
  for(const canvas of list.querySelectorAll('[data-effect]'))atmosphere(canvas.getContext('2d'),canvas.dataset.effect,2,360,240)
 }
 async function preview(a){
  const token=++serial
  body.innerHTML=`<h3>${a.title}</h3><div class="lib-media"></div><p>${a.artist||'NextTrim Originals'} · ${a.genre} · ${a.mood}</p><p>${a.source?'CC BY 3.0 · Edited excerpt · <a target="_blank" rel="noopener" href="'+a.source+'">Recording credits</a>':a.license?'Recording by Bautsch · CC0 1.0 · MP3 conversion. <a href="https://commons.wikimedia.org/wiki/File:AuldLangSyne.ogg" target="_blank" rel="noopener">Source</a>':'Free for project evaluation. No commercial reuse or redistribution.'}</p>${use(a)}`
  const media=$('.lib-media')
  modal.showModal()
  if(a.fx){
   const cv=document.createElement('canvas')
   cv.width=420;cv.height=570
   media.append(cv)
   function play(t){
    if(serial!==token)return
    const c=cv.getContext('2d')
    c.fillStyle='#101023'
    c.fillRect(0,0,420,570)
    atmosphere(c,a.fx,t/1000,420,570)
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
   let prev=-100
   const tick=t=>{
    if(serial!==token)return
    if(t-prev>=40){prev=t;if(playing.currentTime>=15)playing.currentTime=0;draw(cv,projectData,playing.currentTime,{cover})}
    raf=requestAnimationFrame(tick)
   }
   tick(0)
  }else{
   media.innerHTML=a.video?`<video controls playsinline loop muted src="/${a.src}"></video>`:`<img alt="" src="/${a.art}.jpg">${a.artist?`<audio controls src="/${a.src}"></audio>`:''}`
   playing=media.querySelector('audio,video')
  }
  if(playing)await playing.play().catch(()=>{})
  if(a.artist&&token===serial){
   const player=playing
   const file=await asset(a.src)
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
 root.onclick=async e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const {tab:k,view:v,fav,preview:id,use:key,reset}=btn.dataset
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
   const payload=a.fx?{atmosphere:a.fx}:artist?{title,artist,credit:a.credit,genre,mood,tempo:a.bpm,lyrics:a.lyrics||'',song:await asset(a.src),cover:await asset(a.art+'.jpg')}:a.options?{...a.options}:{[a.video?'footage':'background']:await asset(a.src)}
   if(!root.isConnected||serial!==token)return
   await choose(payload)
   recent=[key,...recent.filter(x=>x!==key)].slice(0,20);write('used',recent)
  }catch{stop();$('.lib-note').textContent='Could not load this asset. Try again or choose another.'}
  finally{if(key)for(const b of root.querySelectorAll('button'))b.disabled=false}
 }
 $('#lib-sort').onchange=query.oninput=cat.onchange=mood.onchange=render
 switchTab(tab)
}




