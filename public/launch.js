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
  reel.play().catch(()=>{})
 }
})
visibility.observe(reel)
const track=$('audio'),letters=$('#type video')
function play(el){
 for(const v of [track,letters])if(v!==el)v.pause()
 el.play()
}
$('#letters').onclick=$('#type').onclick=()=>letters.paused?play(letters):letters.pause()
letters.onplay=()=>{ $('#type').dataset.playing='';$('#letters').textContent='Ⅱ Pause' }
letters.onpause=()=>$('#letters').textContent='▶ Play lyric preview'
letters.onended=()=>delete $('#type').dataset.playing
const c=$('canvas').getContext('2d')
let ac,meter,data,raf
// Bass opens the inner fold, midrange and treble shape the outer contours.
function draw(){
 c.clearRect(0,0,1120,660)
 if(meter)meter.getByteFrequencyData(data)
 const t=track.currentTime
 const energy=(a,b)=>meter?data.subarray(a,b).reduce((n,v)=>n+v,0)/(255*(b-a)):0
 const low=energy(1,9),mid=energy(10,50),high=energy(50,160)
 c.save()
 c.translate(560,330)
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
for(const el of [letters,$('canvas')])observer.observe(el)


return ()=>{visibility.disconnect();reel.pause();observer.disconnect();for(const v of [letters,track])v.pause();cancelAnimationFrame(raf);ac?.close()}
}
