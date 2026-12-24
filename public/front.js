import {recordAnalyticsView} from './analytics.js'
import {sculpture} from './sculpture.js'
import {account,ready,panel} from './account.js'
const $=s=>document.querySelector(s),menu=$('#profile')
let pending=false,queuedNavigation
function toggle(show){
 menu.hidden=!show
 for(const el of document.querySelectorAll('#person,#more'))el.setAttribute('aria-expanded',String(show))
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menu.hidden){toggle(false);$(account()?'#person':'#more').focus()}
})
export function landing(){
 const trace=$('#voiceTrace'),voice=$('#voiceStory audio')
 ready.then(()=>{
  if(trace.isConnected&&account()?.autoEdit?.enabled)$('[data-start-ai]').textContent='Create with AI ↗'
 })
 const ctx=trace.getContext('2d')
 const peaks=[27, 34, 23, 21, 26, 36, 32, 26, 1, 0, 33, 39, 29, 10, 28, 44, 26, 40, 32, 41, 14, 0, 0, 40, 29, 31, 38, 33, 35, 32, 18, 0, 0, 30, 40, 29, 10, 25, 34, 20, 35, 29, 5, 0, 24, 31, 33, 30, 23, 25, 0, 0, 31, 43, 38, 37, 30, 8, 38, 43, 26, 31, 28, 41, 8, 0, 34, 31, 22, 26, 35, 36, 28, 31, 32, 22, 0, 0, 37, 35, 18, 28, 30, 40, 24, 31, 36, 2, 0, 26, 31, 41, 36, 25, 26, 29, 19, 0, 0, 38, 27, 36, 31, 19, 22, 38, 30, 36, 15, 0, 0, 42, 26, 25, 0, 35, 39, 37, 40, 35, 30, 26, 0, 0]
 const reel=$('#voiceStory video'),marks=[...document.querySelectorAll('[data-jump]')]
 marks.forEach(btn=>btn.onclick=()=>{
  reel.currentTime=Number(btn.dataset.jump)
  reel.play().catch(()=>{})
 })
 reel.ontimeupdate=()=>{
  const active=marks.findLast(btn=>Number(btn.dataset.jump)<=reel.currentTime)
  for(const btn of marks)btn.setAttribute('aria-pressed',String(btn===active))
 }
 trace.onclick=e=>{if(Number.isFinite(voice.duration))voice.currentTime=voice.duration*e.offsetX/trace.clientWidth}
 function paint(){
  ctx.clearRect(0,0,620,92)
  peaks.forEach((v,i)=>{
   ctx.fillStyle=i/peaks.length<voice.currentTime/voice.duration?'#ff653e':'#ebdcca'
   ctx.fillRect(i*5,46-v,3,2*v)
  })
 }
 paint()
 voice.ontimeupdate=paint
 voice.onplay=()=>$('#voiceStory video').pause()
 $('#voiceStory video').onplay=()=>voice.pause()
 for(const poster of document.querySelectorAll('#reelShelf [data-watch] img')){
  const preview=document.createElement('video')
  preview.muted=true;preview.playsInline=true;preview.loop=true;preview.preload='none'
  preview.poster=poster.src;preview.src=poster.parentElement.dataset.watch
  poster.replaceWith(preview)
 }
 const end=sculpture($('.cinema canvas'),$('#listen'),$('#motionSwitch'))
 const player=$('#screening'),movie=player.querySelector('video')
 const works=[
  ['Orbit','Solar Return','Cinematic promo'],
  ['Rain','Half Past June','Animated lyrics'],
  ['Portal','Phase','Experimental geometry'],
  ['Frequency','Signal','Audio-reactive visualizer']
 ]
 const stage=$('.filmScreen'),index=$('.filmIndex')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function choose(i){
  for(const [j,film] of [...stage.children].entries()){
   if(i!==j)film.querySelector('video').pause()
   film.hidden=i!==j
   index.children[j].setAttribute('aria-pressed',String(i===j))
  }
 }
 works.forEach(([id,name,label],i)=>{
  const path='/showcase/'+id
  stage.insertAdjacentHTML('beforeend','<figure hidden><button data-watch="'+path+'.mp4" aria-label="Play '+name+'"><video muted loop playsinline preload="none" poster="'+path+'.webp" src="'+path+'.mp4"></video><span class="playFilm">▶　Play film</span></button><button data-sample="'+id+'" aria-label="Try '+name+' style">Try this style　↗</button></figure>')
  index.insertAdjacentHTML('beforeend','<button aria-pressed="false" data-pick="'+id+'"><img src="'+path+'.webp" alt=""><span><strong>'+name+'</strong>'+label+'</span><span class="filmNo" aria-hidden="true">0'+(i+1)+'</span></button>')
  index.lastElementChild.onclick=()=>{
   choose(i)
   const clip=stage.children[i].querySelector('video')
   if(!reduce.matches){if(clip.paused)clip.play().catch(()=>{});else clip.pause()}
  }
 })
 choose(0)

 for(const btn of document.querySelectorAll('[data-watch]')){
  const v=btn.querySelector('video')
  let hover
  const stop=()=>{clearTimeout(hover);v?.pause()}
  btn.onpointerenter=e=>{
   if(v&&!reduce.matches&&e.pointerType==='mouse')hover=setTimeout(()=>{
    if(btn.isConnected&&btn.offsetWidth&&!player.open&&![...document.querySelectorAll('.launchRack video')].some(el=>!el.paused))v.play().catch(()=>{})
   },180)
  }
  btn.onpointerleave=stop
  if(v)btn.onpointercancel=stop
  btn.onclick=()=>{stop();movie.src=btn.dataset.watch;player.showModal();movie.play().catch(()=>{})}
 }
 player.oncancel=()=>movie.pause()
 player.querySelector('button').onclick=()=>{movie.pause();player.close()}
 player.onclose=()=>{movie.pause();movie.removeAttribute('src');movie.load()}
 const rack=$('.launchRack')
 const lead=$('.heroReel video')
 let visibility
 if(lead&&!reduce.matches){
  visibility=new IntersectionObserver(([e])=>{
   if(!lead.isConnected){visibility.disconnect();return}
   if(e.isIntersecting&&!player.open)lead.play().catch(()=>{})
   else lead.pause()
  })
  visibility.observe(lead)
  player.addEventListener('play',()=>lead.pause(),true)
 }
 const templates=[['art-Tide','Liquid horizon','Bass shapes liquid chrome.'],['art-Type','Type pressure','Timed words drive the type.'],['art-Press','Record press','Vinyl reveals the cover art.'],['music-promo','Release promo','Cut between artwork and lyrics.'],['music-air','Lyric video','Set synced lines over night scenes.']]
 for(const [id,title,detail] of templates){
  rack.insertAdjacentHTML('beforeend','<figure><video controls playsinline preload="none" poster="/showcase/'+id+'.jpg" src="/showcase/'+id+'.mp4" aria-label="'+title+' example"></video><figcaption><strong>'+title+'</strong><span>'+detail+'</span></figcaption><button data-film="'+id+'">Try this style ↗</button></figure>')
 }
 const root=$('#exhibit')
 root.addEventListener('play',e=>{
  if(e.target.paused||player.open&&e.target!==movie)return
  for(const v of root.querySelectorAll('video'))if(v!==e.target)v.pause()
 },true)
 if(['#showcase','#templates','#contact','#about'].includes(location.hash))$(location.hash).scrollIntoView()
 const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stage.querySelectorAll('video').forEach(v=>v.pause())})
 observer.observe(stage)
 return ()=>{visibility?.disconnect();lead?.pause();observer.disconnect();end()}
}
document.body.className='home'
$('main').innerHTML=$('#landing').innerHTML
const dispose=landing()
let visible={nt:'home',draft:null}
export function trackPage(state){
 visible=state
 recordAnalyticsView(state.nt)
 if(state.nt==='home')document.getElementById(state.anchor||'opening')?.scrollIntoView()
}
function jump(anchor){
 const state={nt:'home',draft:null,anchor}
 if(visible.anchor!==anchor)history.pushState(state,'',location.pathname)
 trackPage(state)
}
document.addEventListener('click',async e=>{
 if(e.target.closest('#person,#more'))return toggle(menu.hidden)
 toggle(false)
 const section=e.target.closest('[data-section]')?.dataset.section
 if(section&&$('#exhibit'))return jump(section)
 const b=e.target.closest('[data-go],[data-film],[data-sample]')
 if(!b)return
 if(pending){
  if(b.dataset.go)queuedNavigation=b
  return
 }
 if(b.dataset.go==='templates'&&$('#templates'))return jump('templates')
 if(b.dataset.go==='showcase'&&$('#showcase'))return jump('showcase')
 if(b.dataset.go==='home'&&$('#opening'))return jump()
 pending=true
 const timer=setTimeout(()=>{$('aside').textContent='Opening…'},180)
 try{
  await traversal
  const app=await import('./app.js')
  if(!b.isConnected)return
  if(b.dataset.go)await app.navigate(b)
  else await app.openFilm(b)
  if(!$('#opening'))dispose()
 }catch(err){console.error(err);$('aside').textContent='Could not open this view. Please retry.'}
 finally{
  pending=false
  clearTimeout(timer)
  if($('aside').textContent==='Opening…')$('aside').textContent=''
  const next=queuedNavigation
  queuedNavigation=null
  if(next&&next!==b&&next.isConnected)next.click()
 }
})
function dashboard(){if($('.home #opening')&&account())$('#links [data-go=projects]').click()}
function syncHeader(){
 const user=account()
 document.documentElement.classList.toggle('signed',!!user)
 if(user)$('#person').textContent=user.email.slice(0,1).toUpperCase()
}
ready.then(syncHeader)
window.addEventListener('nt-login',()=>{syncHeader();dashboard()})
// Keep the landing page lightweight until an editor route needs restoring.
const initial=history.state
if(!initial?.nt){
 if(['#showcase','#templates','#about','#contact'].includes(location.hash))visible.anchor=location.hash.slice(1)
 history.replaceState(visible,'')
 recordAnalyticsView('home')
}
let traversal=Promise.resolve()
function revisit(state){
 traversal=traversal.then(async()=>{
  await ready
  toggle(false)
  const accountBox=$('#accountPanel')
  if(accountBox.open&&!state.panel)accountBox.close()
  if(state.nt==='home'&&visible.nt==='home')trackPage(state)
  else if(state.nt!==visible.nt||state.draft!==visible.draft||state.section!==visible.section){
   const app=await import('./app.js')
   if($('#opening')&&state.nt!=='home')dispose()
   await app.restoreView(state)
  }
  if(state.panel)await panel(state.panel)
 }).catch(error=>{
  console.error(error)
  $('aside').textContent='Could not reopen this page. Try My Projects.'
 })
}
window.addEventListener('popstate',e=>{if(e.state?.nt)revisit(e.state)})
if(initial?.nt)revisit(initial)
else if(location.hash==='#projects')ready.then(dashboard)
