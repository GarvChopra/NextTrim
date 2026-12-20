import {catalog} from './catalog.js'
import {editions,editionOptions} from './editions.js'
import {score} from './storyframe.js'
import {parse} from './lyrics.js'
import {analyze} from './engine.js'

// Timed excerpt from Airplane Mode by Josh Woodward, CC BY 3.0.
// https://archive.org/details/jamendo-124697 · https://creativecommons.org/licenses/by/3.0/
const cues="[00:00]<00:00>Place <00:00.4>where <00:00.66>people <00:01.24>used <00:01.47>to <00:01.67>be\n[00:02.13]<00:02.13>A <00:02.26>land <00:02.52>that’s <00:02.77>called <00:03.0>reality\n[00:04.26]<00:04.26>You’ll <00:04.48>find <00:04.8>me <00:05.12>there\n[00:06.24]\n[00:11.66]<00:11.66>I <00:11.89>won’t <00:12.33>be <00:12.59>catching <00:13.12>up <00:13.39>on <00:13.74>Reddit\n[00:15.12]\n[00:16.45]<00:16.45>I <00:16.62>won’t <00:17.10>be <00:17.36>watching <00:18.04>any <00:18.73>news\n[00:20.07]\n[00:21.13]<00:21.13>I’ll <00:21.46>let <00:21.79>the <00:21.92>planet <00:22.43>spin <00:22.93>without <00:23.61>me\n[00:24.10]<00:24.10>’Cause <00:24.40>everything <00:25.22>has <00:25.52>been\n[00:25.95]<00:25.95>without <00:26.51>me <00:26.97>sometime\n[00:28.48]"
export const films=[
 ['art-Tide','Liquid horizon','Bass shapes liquid chrome.',1000100,'mist','#dc675b',[]],
 ['art-Type','Type pressure','Timed words drive the type.',1057411,'neon','#ff471f',[]],
 ['art-Press','Record press','Vinyl reveals the cover art.',1035128,'dawn','#ed5833',['dawn','mist','dawn','moon','mist','moon','dawn']],
 ['music-promo','Release promo','Cut between artwork and lyrics.',1057411,'fire','#ff9468',["fire","stage","eclipse","fire","stage","fire","eclipse","stage","fire","stage","fire"]],
 ['music-air','Lyric video','Set synced lines over night scenes.',1057411,'neon','#86f7ff',["moon","neon","moon","rain","neon","moon","rain","neon","moon","rain","neon"]]
]
export async function project([slug,, ,id,art,color,scenes],base){
 const track=catalog.find(t=>t.id==='song'+id)
 const load=async url=>{
  const r=await fetch('/'+url)
  if(!r.ok)throw Error('Missing sample')
  return r.blob()
 }
 const images=new Map()
 const image=key=>{
  if(!images.has(key))images.set(key,load(key+'.jpg'))
  return images.get(key)
 }
 const [song,cover,...shots]=await Promise.all([load(track.src),image(art),...scenes.map(image)])
 const analysis=await analyze(song)
 const item=editions.find(v=>'art-'+v.id===slug)
 const lyrics=id===1057411?cues:''
 const media={cover}
 shots.forEach((blob,i)=>media['scene'+i]=blob)
 return {...base,...(item?editionOptions(item):score(slug==='music-air'?'Lyric':'Release')),
  title:id===1000100?'I Will Not Let You Let Me Down':track.title,artist:track.artist,
  credit:track.credit,genre:track.genre,mood:track.mood,song,analysis,media,color,
  lyrics,original:lyrics,lines:parse(lyrics,analysis.duration),lyricSource:lyrics?'Licensed sample':'',
  overlay:slug==='art-Press'?'On repeat':slug==='music-promo'?'OUT NOW':'',
  start:0,length:item?20:30,cta:'Listen now',fadeIn:.12,fadeOut:.85,volume:92,selectedTemplate:true}
}
export function mountFilms(rack,fresh,open,toast){
 let loading=false
 for(const film of films){
  const [slug,title,caption]=film
  const card=document.createElement('figure')
  card.innerHTML=`<video aria-label="${title} example" controls playsinline preload="none" poster="/showcase/${slug}.jpg" src="/showcase/${slug}.mp4"></video>
    <figcaption><strong>${title}</strong><span>${caption}</span></figcaption>
    <button data-film="${slug}" aria-label="Try this style — ${title}">Try this style ↗</button>`
  const button=card.querySelector('button')
  button.onclick=async()=>{
   if(loading)return
   loading=true
   rack.querySelectorAll('video').forEach(v=>v.pause())
   const label=button.textContent
   rack.querySelectorAll('button').forEach(b=>b.disabled=true)
   button.textContent='Opening Studio…'
   try{
    const draft=await project(film,fresh())
    if(rack.isConnected)await open(draft)
   }catch{if(rack.isConnected)toast('Could not load this sample. Check your connection and retry.')}
   finally{
    button.textContent=label
    rack.querySelectorAll('button').forEach(b=>b.disabled=false)
    loading=false
   }
  }
  rack.append(card)
 }
}
