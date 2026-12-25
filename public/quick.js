import {collection,artControls,designs} from './collection.js'
import {authorize} from './library.js'
import {parse} from './lyrics.js'
import {renderDesign} from './designs.js'
export function quickPicker(host,p,select,images){
 host.innerHTML=`<div class="qcHead"><h3>Choose a look</h3><button data-go="market" data-section="templates">All templates ↗</button></div>
 <div class="qcFilters"><select aria-label="Collection"><option value="">All collections</option>${[...new Set(collection.map(x=>x.genre))].map(x=>'<option>'+x+'</option>').join('')}</select><select aria-label="Access"><option>All plans</option><option>Free</option><option>Creator</option></select><button aria-label="Previous designs">←</button><button aria-label="Next designs">→</button></div>
 <div class="qcStrip"></div><div class="qcFocus"><video playsinline muted loop controls></video><canvas width="360" height="640" hidden></canvas><div><small></small><h3></h3><button class="primary"></button><button class="qcReset">Clear look</button></div></div><div class="qcAdjust"></div>`
 const q=x=>host.querySelector(x),[group,tier]=host.querySelectorAll('select'),strip=q('.qcStrip'),focus=q('.qcFocus'),apply=q('.primary'),cv=q('canvas'),demo=q('video')
 let page=0,active=designs.get(p.design)||collection[0],start=performance.now(),last=0
 const audio=document.querySelector('.create audio')
 function tick(now){
  if(!host.isConnected){demo.pause();return}
  if(!demo.hidden&&now-last>=200){
   last=now
   const r=demo.getBoundingClientRect()
   if(r.bottom<=0||r.top>innerHeight||document.hidden){if(!demo.paused){demo.pause();demo.dataset.resume='1'}}
   else if(demo.dataset.resume){delete demo.dataset.resume;demo.play().catch(()=>{})}
  }
  if(!cv.hidden&&now-last>=50&&cv.getBoundingClientRect().top<innerHeight&&cv.getBoundingClientRect().bottom>0&&!document.hidden){
   const play=audio&&!audio.paused
   const t=play?audio.currentTime:(p.start||0)+((document.documentElement.classList.contains('ntReduce')||matchMedia('(prefers-reduced-motion:reduce)').matches)?1:(now-start)/1000%Math.max(1,p.length))
   if(host._lyrics!==p.lyrics||host._analysis!==p.analysis){
    host._lyrics=p.lyrics;host._analysis=p.analysis
    host._lines=parse(p.lyrics,p.analysis?.duration||p.length)
   }
   renderDesign(cv,{...p,lines:host._lines,title:p.title||active.title},t,images)
   last=now
  }
  requestAnimationFrame(tick)
 }
 function mark(){
  for(const b of strip.children)b.setAttribute('aria-pressed',b.dataset.id===active.id)
  q('.qcFocus small').textContent=(active.premium?'CREATOR':'FREE')+' / '+active.genre
  q('.qcFocus h3').textContent=active.title
  apply.textContent=p.design===active.id?'Selected ✓':'Use this look'
  apply.disabled=p.design===active.id
  q('.qcReset').hidden=!p.design
  demo.hidden=apply.disabled;cv.hidden=!demo.hidden
  if(demo.hidden)demo.pause()
  else if(demo.dataset.id!==active.id||demo.paused){
   demo.dataset.id=active.id;demo.poster='/prints/'+active.id+'.webp'
   demo.src='/trailers/'+active.id+'.mp4'
   if(!(document.documentElement.classList.contains('ntReduce')||matchMedia('(prefers-reduced-motion: reduce)').matches))demo.dataset.resume='1'
  }
  const adjust=q('.qcAdjust')
  adjust.innerHTML=p.design===active.id?'<label>Accent<input type=color value="'+p.color+'" data-key=color></label>'+artControls(p):''
  adjust.oninput=e=>{const k=e.target.dataset.key;if(k)p[k]=k==='color'?e.target.value:+e.target.value}
 }
 function paint(reset=false){
  const picks=collection.filter(a=>(!group.value||a.genre===group.value)&&(!tier.selectedIndex||a.premium===(tier.value==='Creator')))
  page=(page+Math.ceil(picks.length/4))%Math.ceil(picks.length/4)
  const rows=picks.slice(page*4,page*4+4)
  if(reset)active=rows[0]
  strip.replaceChildren()
  for(const a of rows){
   const b=document.createElement('button');b.dataset.id=a.id;b.title=a.title+' · '+(a.premium?'Creator':'Free');b.innerHTML='<img alt="" src="/prints/'+a.id+'.webp">'+a.title+'<small>'+(a.premium?'Creator':'Free')+'</small>'
   b.onclick=()=>{active=a;mark()};strip.append(b)
  }
  mark()
 }
 group.onchange=tier.onchange=()=>{page=0;paint(true)}
 q('[aria-label="Previous designs"]').onclick=()=>{page--;paint(true)}
 q('[aria-label="Next designs"]').onclick=()=>{page++;paint(true)}
 apply.onclick=async()=>{
  const choice=active
  try{if(await authorize(choice.id)&&host.isConnected&&choice===active){select(choice.options);mark()}}
  catch{apply.textContent='Retry selection'}
 }
 q('.qcReset').onclick=()=>{select({design:null,marketTemplate:null,selectedTemplate:false,format:'Audio'});mark()}
 host.addEventListener('sync-look',mark)
 page=Math.floor(collection.indexOf(active)/4);paint();requestAnimationFrame(tick)
}
