import {seek} from './footage.js'
import {designs} from './collection.js'

const scores=new Map(),loading=new Map(),faces=new Map(),pool=new Map()
export async function loadFilm(id,{verify=false,warm}={}){
 if(!verify&&scores.has(id))return scores.get(id)
 if(!loading.has(id)){
  const builtin=designs.get(id)?.score
  loading.set(id,(builtin?Promise.resolve(builtin):fetch('/film-score?id='+encodeURIComponent(id)).then(async r=>{
   if(!r.ok)throw Object.assign(Error(r.status===403||r.status===401?'Sign in with Creator to use this film.':'Could not load film. Try again.'),{status:r.status})
   return r.json()
  })).then(async score=>{
   const name=score.font
   if(!faces.has(name)){
    const face=new FontFace('nt-'+name,'url("/type/'+name+'.ttf")')
    faces.set(name,face.load().then(f=>document.fonts.add(f)).catch(err=>{faces.delete(name);throw err}))
   }
   // Start decoding the current shot while the typeface downloads.
   if(warm)warm(score)
   await faces.get(name)
   scores.set(id,score)
   return score
  }).finally(()=>loading.delete(id)))
 }
 return loading.get(id)
}
export function warmShot(project,time,score){
 getClip(mediaKey(project,cutAt(project,time,score).shot))
}
function manualCut(p,time,score){
 const list=p.timeline
 let at=p.start
 for(let n=0;n<list.length;n++){
  const clip=list[n],duration=clip.weight*p.length
  if(at+duration>time||n===list.length-1){
   const take=clip.take??n
   const shot=score.shots[(take+(clip.variation||0))%score.shots.length]
   const next=list[n+1]
   return {shot,n,age:Math.max(0,time-at),duration,clip,following:score.shots[((next?.take??(take+1))+(next?.variation||0))%score.shots.length]}
  }
  at+=duration
 }
}
export function filmPlan(p){
 const score=scores.get(p.design)
 if(!score)return
 const result=[],end=p.start+p.length
 for(let at=p.start;at<end-.00001;){
  const cut=cutAt(p,at+.000001,score)
  const next=Math.min(end,at+cut.duration)
  if(!(next>at))break
  const clip=cut.clip||{take:cut.n,source:cut.n%4,weight:(next-at)/p.length,image:'film'+cut.n}
  result.push({clip,at,next,role:cut.shot.mask,visual:clip.visual||'Film '+cut.shot.id,footage:cut.shot.id,variation:clip.variation||0,world:0,source:clip.source})
  at=next
 }
 return result
}
export function cutAt(p,time,score){
 if(p.timeline?.[0]?.take!=null)return manualCut(p,time,score)
 const offset=(p.beatOffset||0)/1000,beats=p.analysis?.beats||[]
 let n=0,at=p.start,next=at,cursor=0
 while(cursor<beats.length&&beats[cursor]+offset<=at+.04)cursor++
 const pace=100/(p.tempoScale||100),period=60/(p.analysis?.bpm||120)
 while(true){
  const shot=score.shots[n%score.shots.length],count=Math.max(1,Math.round(shot.beats*pace))
  const point=beats[cursor+count-1]+offset
  next=point>at+.04?point:at+count*period
  if(next>time)return {shot,n,age:Math.max(0,time-at),duration:next-at,following:score.shots[(n+1)%score.shots.length]}
  cursor+=count;at=next;n++
 }
}
const portraits=new Set([1034,1021,541,472])
function mediaKey(p,shot){
 return shot.ramp&&p.ratio==='9:16'&&portraits.has(shot.id)?'portrait/'+shot.id:shot.id
}
function getClip(id){
 let v=pool.get(id)
 if(v){pool.delete(id);pool.set(id,v);return v}
 if(pool.size>=5){
  const [old,el]=pool.entries().next().value
  pool.delete(old);el.removeAttribute('src');el.load()
 }
 v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto'
 v.ready=new Promise((ok,fail)=>{
  v.onloadeddata=()=>ok()
  v.onerror=()=>fail(Error('Film footage unavailable. Retry or replace the video.'))
 })
 v.ready.catch(()=>{})
 v.src='/cuts/'+id+'.mp4'
 pool.set(id,v)
 return v
}
function source(p,images,cut){
 const custom=images['clip:'+cut.clip?.visual]
 if(custom)return custom
 const still=images['scene'+(cut.clip?.image??'film'+cut.n)]
 if(still&&!cut.clip?.ignoreImage)return still
 const v=images.footage||getClip(mediaKey(p,cut.shot))
 if(!images.footage&&cut.duration-cut.age<(cut.shot.ramp?1.5:.6))getClip(mediaKey(p,cut.following))
 return v
}
function timestamp(v,p,cut,custom){
 const span=v.duration
 if(cut.clip?.visual&&custom)return ((cut.clip.offset||0)+cut.age*(cut.clip.speed||1))%span
 if(!custom&&cut.shot.ramp){
  const {ramp,from,to}=cut.shot
  const u=Math.min(1,cut.age/cut.duration)
  // Integrate speed, keeping both endpoints fixed even after timeline trims.
  const q=ramp==='brake'?.36*u+.64*(1-(1-u)**3):ramp==='launch'?.36*u+.64*u**3:
   ramp==='rush'?u-.115*Math.sin(2*Math.PI*u):u
  return Math.max(0,Math.min(span-.002,from+(to-from)*q))
 }
 const start=custom?(p.shots?.[cut.n%p.shots?.length]?.time??cut.n*2.25):0
 return Math.min(span-.001,(start+cut.age*(custom?1:Math.min(1,span/cut.duration)))%span)
}
function outgoing(p,t,images,cut,score){
 if(!score.direction||!cut.n||!['blend','fog','sun','dissolve'].includes(cut.clip?.transition||cut.shot.join))return
 const length=Math.min(cut.clip?.transition?(p.transitionMs||260)/1000:.54,cut.duration*.4)
 if(cut.age>=length)return
 const last=cutAt(p,t-cut.age-.001,score)
 const prev=source(p,images,last)
 if(prev===source(p,images,cut))return
 return {prev,last,opacity:1-cut.age/length}
}
async function readyAt(v,p,cut){
 if(v instanceof HTMLImageElement)return
 if(v.ready)await v.ready
 await seek(v,timestamp(v,p,cut,!v.ready))
}
// Offline export waits for the target decoded frame. Preview coalesces outstanding seeks.
export async function prepareFilm(p,t,images={}){
 if(!p.design)return
 const score=await loadFilm(p.design),cut=cutAt(p,t,score),v=source(p,images,cut)
 const tail=outgoing(p,t,images,cut,score)
 await Promise.all([readyAt(v,p,cut),tail&&readyAt(tail.prev,p,tail.last)])
}
const errors=new Map(),buffers=new WeakMap()
export function filmFrame(p,t,images){
 const entry=designs.get(p.design),score=scores.get(p.design)
 if(!entry)return
 if(!score){
  if(!errors.has(p.design)&&!loading.has(p.design))loadFilm(p.design).catch(e=>errors.set(p.design,e.message))
  return errors.get(p.design)||'Loading film…'
 }
 const cut=cutAt(p,t,score),v=source(p,images,cut)
 const tail=outgoing(p,t,images,cut,score)
 const visible=frame=>{
  if(tail&&!(tail.prev instanceof HTMLImageElement)){
   const back=decode(tail.prev,p,tail.last)
   if(typeof back==='string')return {v:frame,cut,score,entry}
   tail.prev=back
  }
  return {v:frame,cut,score,entry,tail}
 }
 if(v instanceof HTMLImageElement)return visible(v)
 const frame=decode(v,p,cut)
 return typeof frame==='string'?frame:visible(frame)
}
function decode(v,p,cut){
 if(v.error)return 'Footage unavailable'
 const target=timestamp(v,p,cut,!v.ready)
 if(v.readyState>=2&&v.videoWidth&&!v.seeking){
  if(Math.abs(v.currentTime-target)<.001)return v
  let frame=buffers.get(v)
  if(!frame){frame=document.createElement('canvas');frame.width=Math.min(960,v.videoWidth);frame.height=Math.round(frame.width*v.videoHeight/v.videoWidth);buffers.set(v,frame)}
  frame.getContext('2d').drawImage(v,0,0,frame.width,frame.height)
  if(Math.abs(v.currentTime-target)>.022)v.currentTime=target
 }
 const frame=buffers.get(v)
 return frame||'Loading shot…'
}
