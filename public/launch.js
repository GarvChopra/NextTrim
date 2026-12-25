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
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData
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
const panels=[...root.querySelectorAll('[data-panel]')]
const stage=$('.editorView'), shot=$('.editorView img')
function framePanel(name){
 const offset=stage.scrollWidth-stage.clientWidth
 stage.scrollLeft=name==='Text'?offset/2:0
}
shot.onload=()=>framePanel('Text')
framePanel('Text')
for(const b of panels)b.onclick=()=>{
 const panel=b.dataset.panel
 shot.onload=()=>framePanel(panel)
 shot.src='/launch/'+panel+'.webp'
 shot.alt='NextTrim Studio with '+b.textContent+' controls'
 for(const item of panels)item.setAttribute('aria-pressed',String(item===b))
}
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
 if(now-previous<32&&previous>0&&visible&&!reduce)return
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
 c.rotate(-.27)
 c.globalCompositeOperation='lighter'
 for(let j=0;j<66;j++){
  const d=j/65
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
 visibility.disconnect();observer.disconnect();resize.disconnect()
 for(const v of [reel,letters,track])v.pause()
 clearTimeout(wordTimer);cancelAnimationFrame(raf);ac?.close()
}
}
