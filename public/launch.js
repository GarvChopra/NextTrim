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

const tools=all('#about button'), stage=$('.ntStage img')
function show(i){
 tools.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 stage.src=stage.parentElement.href='/launch/'+['Text','Effects','Layers','Music'][i]+'.webp'
 $('#hint').textContent=['Time each line against the waveform.','Fine-tune camera motion and transitions.','Stack footage, images and text.','Set the in point for your soundtrack.'][i]
}
tools.forEach((b,i)=>b.onclick=()=>show(i))
show(document.body.className==='c'?1:0)
const film=$('#film video'),track=$('audio'),letters=$('#type video'),row=$('.strip')
function play(el){
 for(const v of [film,track,letters])if(v!==el)v.pause()
 el.play()
}
function coast(t){
 if(!row.dataset.ordered){
  row.append(row.firstElementChild)
  row.dataset.ordered='1'
  $('.source small').textContent='Matched sequence'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)row.animate([{transform:'translateY(-10px)',opacity:.3},{transform:'none',opacity:1}],{duration:420})
 }
 if(t!==undefined)film.currentTime=t
 play(film)
}
$('#match').onclick=()=>coast(0)
$('#film').onclick=()=>film.paused?coast():film.pause()
all('.lines button').forEach((b,i)=>b.onclick=()=>coast([0,1.4,2.75][i]))
film.ontimeupdate=()=>{
 const i=film.currentTime<1.4?0:film.currentTime<2.75?1:2
 all('.strip img,.lines button').forEach((e,j)=>e.classList.toggle('on',j%3===i))
 $('.wave').style.setProperty('--time',film.currentTime/4.98*100+'%')
}
film.onplay=()=>$('#film span').textContent='Ⅱ Pause'
film.onpause=()=>$('#film span').textContent='▶ Finished edit'
$('#letters').onclick=$('#type').onclick=()=>letters.paused?play(letters):letters.pause()
letters.onplay=()=>$('#letters').textContent='Ⅱ Pause'
letters.onpause=()=>$('#letters').textContent='▶ Play type study'
const c=$('canvas').getContext('2d')
let ac,meter,data,raf
function draw(){
 c.clearRect(0,0,860,360)
 if(meter)meter.getByteFrequencyData(data)
 c.strokeStyle=getComputedStyle(root).getPropertyValue('--ac')
 for(let i=0;i<143;i++){
  const x=i/143, v=meter?data[Math.floor(1+Math.abs(x-.5)**2*550)]/255:0
  const a=8+Math.sin(x*Math.PI)*(22+v*88)
  const y=180+Math.sin(x*10+track.currentTime*1.7)*52+Math.cos(x*21-track.currentTime)*18
  c.globalAlpha=.25+.75*Math.sin(x*Math.PI)
  c.strokeStyle=i%5===0?'#ffd6ac':'#ff603d'
  c.beginPath();c.lineWidth=3
  c.moveTo(i*6,y-a);c.lineTo(i*6,y+a);c.stroke()
 }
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


return ()=>{observer.disconnect();for(const v of [film,letters,track])v.pause();cancelAnimationFrame(raf);ac?.close()}
}
