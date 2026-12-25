import {account,ready} from './account.js'
export function landing(){
const root=document.querySelector('#exhibit')
const $=q=>root.querySelector(q), all=q=>[...root.querySelectorAll(q)]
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
  reel.play().catch(()=>{})
 }
})
visibility.observe(reel)
const film=$('#film video'),track=$('audio'),letters=$('#type video')
function play(el){
 for(const v of [film,track,letters])if(v!==el)v.pause()
 el.play()
}
function playSample(t){
 if(t!==undefined)film.currentTime=t
 play(film)
}
$('#match').onclick=()=>film.paused?playSample(film.ended?0:undefined):film.pause()
$('#film').onclick=()=>film.paused?playSample():film.pause()
all('.lines button').forEach((b,i)=>b.onclick=()=>playSample([0,3.15,5.25][i]))
film.ontimeupdate=()=>{
 const i=film.currentTime<3.15?0:film.currentTime<5.25?1:2
 all('.lines button').forEach((e,j)=>e.classList.toggle('on',j===i))
 $('.wave').style.setProperty('--time',film.currentTime/(film.duration||9.165)*100+'%')
}
film.onplay=()=>{$('#film span').hidden=true;$('#match').textContent='Pause sample'}
film.onpause=()=>{$('#film span').hidden=false;$('#match').textContent=film.ended?'Replay sample':'Play Sentry sample'}
$('#letters').onclick=$('#type').onclick=()=>letters.paused?play(letters):letters.pause()
letters.onplay=()=>$('#letters').textContent='Ⅱ Pause'
letters.onpause=()=>$('#letters').textContent='▶ Play lyric preview'
const c=$('canvas').getContext('2d')
let ac,meter,data,raf
function draw(){
 c.clearRect(0,0,860,360)
 if(meter)meter.getByteFrequencyData(data)
 // Frequency contours projected in perspective, sampled from the playing track.
 const t=track.currentTime
 c.save()
 c.globalCompositeOperation='lighter'
 for(let j=0;j<46;j++){
  const depth=j/45
  c.beginPath()
  for(let i=0;i<=160;i++){
   const x=i/160,bin=Math.floor(1+190*x*x)
   const energy=meter?(data[bin]+data[bin+1]+data[bin+2])/765:0
   const spread=Math.sin(Math.PI*x)**1.6
   const swell=Math.sin(x*10-depth*3+t*1.5)*54+Math.sin(x*19+depth*4-t)*26
   const y=122+depth*154+spread*(swell-30-energy*(62+30*Math.cos(depth*5+t*2)))
   c.lineTo(430+(x-.5)*(670+depth*190),y)
  }
  c.strokeStyle=j%8===0?'#ffba8f':'#ff5426'
  c.lineWidth=j%8===0?1.85:1.2
  c.globalAlpha=.25+.56*depth
  c.stroke()
 }
 c.restore()
 if(!track.paused)raf=requestAnimationFrame(draw)
}
draw()
$('#listen').onclick=()=>{
 if(!ac){
 ac=new AudioContext();meter=ac.createAnalyser();meter.fftSize=512;data=new Uint8Array(256)
 ac.createMediaElementSource(track).connect(meter).connect(ac.destination)
 }
 ac.resume();track.paused?play(track):track.pause()
}
track.onplay=()=>{$('#listen').textContent='Ⅱ Pause';draw()}
track.onpause=()=>{$('#listen').textContent='▶ Listen to the track';cancelAnimationFrame(raf)}
const observer=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)(e.target.localName==='canvas'?track:e.target).pause()}))
for(const el of [film,letters,$('canvas')])observer.observe(el)


return ()=>{visibility.disconnect();reel.pause();observer.disconnect();for(const v of [film,letters,track])v.pause();cancelAnimationFrame(raf);ac?.close()}
}
