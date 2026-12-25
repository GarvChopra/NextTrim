import {account,ready} from './account.js'
export function landing(){
const root=document.querySelector('#exhibit')
const $=q=>root.querySelector(q)
ready.then(()=>{
 const user=account(),button=$('#creatorPlan')
 if(user?.plan==='creator'){button.textContent='Current plan';button.dataset.account='dashboard'}
 else if(user)button.dataset.account='checkout'
})
if(['#showcase','#templates','#about','#contact'].includes(location.hash))$(location.hash)?.scrollIntoView()

const reel=$('.cinemaBackdrop video')
const reduce=document.documentElement.classList.contains('ntReduce')||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData
const visibility=new IntersectionObserver(([e])=>{
 if(!e.isIntersecting)reel.pause()
 else if(!reduce){
  if(!reel.src)reel.src='/launch/nocturne.mp4'
  reel.play().catch(error=>{
  if(error.name!=='AbortError')document.querySelector('aside').textContent='Preview unavailable. Please try again.'
 }).catch(()=>{})
 }
})
visibility.observe(reel)
// Derive each frame from scroll position so reverse scrolling needs no playback state.
const chapter=$('#editStage'), pin=$('.cutPin'), stage=$('.cutStage')
const steps=[...pin.querySelectorAll('.panelSwitch span')]
const frames=[...stage.querySelectorAll('.cutMonitor img')]
const clips=[...stage.querySelectorAll('.cutClips i')]
const clamp=x=>Math.min(1,Math.max(0,x))
const result=stage.querySelector('video')
const captionWords=stage.querySelectorAll('.cutTitle > *')
const stops=[0,.11,.34,.54,.74,1]
let pendingFrame=0,playing=false
result.onplaying=()=>result.classList.toggle('running',playing)
function showMotion(on){
 if(on===playing)return
 playing=on
 if(on){
  if(!result.src)result.src='/cuts/521.mp4'
  result.play().catch(()=>result.classList.remove('running'))
 }else{
  result.pause()
  result.classList.remove('running')
 }
}
function compose(){
 pendingFrame=0
 const box=chapter.getBoundingClientRect()
 const still=reduce||innerHeight<=490
 const progress=still ? .69:clamp(-box.top/Math.max(1,box.height-pin.offsetHeight))
 const phase=(start,end)=>{
  const t=clamp((progress-start)/(end-start))
  return t*t*(3-2*t)
 }
 const head=phase(.17,.78)
 stage.style.setProperty('--focus',phase(.72,.935))
 stage.style.setProperty('--enter',still?1:clamp(1-box.top/innerHeight))
 stage.style.setProperty('--caption',phase(.33,.52))
 stage.style.setProperty('--mix',phase(.52,.66))
 stage.style.setProperty('--head',head)
 steps.forEach((el,i)=>{
  el.classList.toggle('current',progress>=stops[i]&&(progress<stops[i+1]||i===4))
  el.style.setProperty('--filled',clamp((progress-stops[i])/(stops[i+1]-stops[i])))
 })
 clips.forEach((el,i)=>{
  const t=phase(.055+i*.065,.19+i*.065)
  el.style.opacity=t
  el.style.transform='translate3d('+((1-t)*75)+'%,0,0) scaleX('+(1+.35*(1-t))+')'
  el.classList.toggle('current',i===Math.min(2,Math.floor(head*3)))
  captionWords[i].style.setProperty('--word',phase(.33+i*.055,.4+i*.055))
 })
 frames[1].style.opacity=phase(.386,.425)
 frames[2].style.opacity=phase(.515,.575)
 showMotion(!still&&progress>.61&&box.bottom>0&&!document.hidden)
}
document.addEventListener('visibilitychange',schedule)
function schedule(){
 if(!pendingFrame)pendingFrame=requestAnimationFrame(compose)
}
const inView=new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting&&!reduce)window.addEventListener('scroll',schedule,{passive:true})
 else window.removeEventListener('scroll',schedule)
 schedule()
},{rootMargin:'50% 0px'})
inView.observe(chapter)
window.addEventListener('resize',schedule)
compose()
// Illustrative track for the homepage sequence, independent of project media.
const wave=$('.narration path')
let bars=''
for(let x=1;x<600;x+=4){
 const a=(3+14*Math.sin(x*.035)**2)*(.55+.45*Math.cos(x*3.7)**2)
 bars+='M'+x+' '+(19-a).toFixed(1)+'v'+(2*a).toFixed(1)
}
wave.setAttribute('d',bars)

const track=$('audio'),letters=$('#type video')
function play(el){
 for(const v of [track,letters])if(v!==el)v.pause()
 el.play().catch(error=>{
  if(error.name!=='AbortError')document.querySelector('aside').textContent='Preview unavailable. Please try again.'
 })
}
$('#letters').onclick=$('#type').onclick=()=>letters.paused?play(letters):letters.pause()
letters.onplay=()=>{ $('#type').dataset.playing='';$('#letters').textContent='Ⅱ Pause' }
letters.onpause=()=>$('#letters').textContent='▶ Play lyric preview'
letters.onended=()=>delete $('#type').dataset.playing
const words=[...root.querySelectorAll('.verseArt b')]
const canvas=$('canvas'),c=canvas.getContext('2d')
let visible=false,wordTimer,index=0,previous=0
function nextWord(){
 for(const [n,word] of words.entries())word.classList.toggle('current',n===index)
 const delay=[450,460,850,380,270,780,440,1300][index]
 index=(index+1)%words.length
 wordTimer=setTimeout(nextWord,delay)
}
function sizeCanvas(){
 const {width,height}=canvas.getBoundingClientRect()
 const scale=Math.min(devicePixelRatio||1,1800/width,1250/height)
 canvas.width=Math.round(width*scale)
 canvas.height=Math.round(height*scale)
 draw()
}
let ac,meter,data,raf
// Bass opens the inner fold, midrange and treble shape the outer contours.
function draw(now=performance.now()){
 cancelAnimationFrame(raf)
 if(visible&&!reduce)raf=requestAnimationFrame(draw)
 if(now-previous<(innerWidth<=760?50:32)&&previous>0&&visible&&!reduce)return
 previous=now
 const w=canvas.width,h=canvas.height,mobile=canvas.clientWidth<=760
 c.clearRect(0,0,w,h)
 if(meter)meter.getByteFrequencyData(data)
 const t=reduce?0:now*.00042
 const energy=(a,b)=>meter?data.subarray(a,b).reduce((n,v)=>n+v,0)/(255*(b-a)):0
 const low=energy(1,9),mid=energy(10,50),high=energy(50,160)
 c.save()
 c.translate(w*(mobile ? .51 : .78),h*(mobile ? .26 : .5))
 const scale=mobile?Math.min(w/710,h/1200):Math.min(w/1150,h/720)
 c.scale(scale,scale)
 const sweep=reduce?0:clamp(1-canvas.getBoundingClientRect().top/innerHeight)-1
 c.rotate(-.27+sweep*.34)
 c.scale(1+.14*sweep,1+.14*sweep)
 c.globalCompositeOperation='lighter'
 const folds=mobile?32:66
 for(let j=0;j<folds;j++){
  const d=j/(folds-1)
  c.beginPath()
  for(let k=0;k<=200;k++){
   const angle=Math.PI*k/100
   const fold=Math.sin(angle*3+d*3+t*.8)*(45+mid*34)
   const ripples=Math.cos(angle*6-d*4-t)*(13+high*42)
   const radius=148+d*100+fold+ripples+low*35*(1-d)
   c.lineTo(Math.cos(angle)*radius*1.43+95*(d-.5),Math.sin(angle)*radius*.86)
  }
  c.closePath()
  c.strokeStyle=j%11===0?'#ffcca1':'#ff4b1c'
  c.globalAlpha=.32+.44*d
  c.lineWidth=j%11===0?1.8:1.25
  c.stroke()
 }
 c.restore()
}
const resize=new ResizeObserver(()=>{previous=0;sizeCanvas()})
resize.observe(canvas)
sizeCanvas()
$('#listen').onclick=()=>{
 if(!window.AudioContext)return track.paused?play(track):track.pause()
 if(!ac){
 ac=new AudioContext();meter=ac.createAnalyser();meter.fftSize=512;data=new Uint8Array(256)
 ac.createMediaElementSource(track).connect(meter).connect(ac.destination)
 }
 ac.resume();track.paused?play(track):track.pause()
}
track.onplay=()=>{$('#listen').textContent='Ⅱ Pause track';draw()}
track.onpause=()=>{$('#listen').textContent='▶ Play track'}
const observer=new IntersectionObserver(entries=>{
 for(const e of entries){
  if(e.target===canvas){
   visible=e.isIntersecting
   if(visible)draw()
   else{track.pause();cancelAnimationFrame(raf)}
  }else{
   clearTimeout(wordTimer)
   if(!e.isIntersecting)letters.pause()
   else if(!reduce)nextWord()
  }
 }
})
observer.observe(canvas)
observer.observe($('.verseShow'))
return ()=>{
 inView.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);cancelAnimationFrame(pendingFrame)
 document.removeEventListener('visibilitychange',schedule);showMotion(false)
 visibility.disconnect();observer.disconnect();resize.disconnect()
 for(const v of [reel,letters,track])v.pause()
 clearTimeout(wordTimer);cancelAnimationFrame(raf);ac?.close()
}
}
