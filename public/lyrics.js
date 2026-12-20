import {ask} from './decision.js'
const stamp=/\[(\d{1,3}):([0-5]?\d(?:[.:]\d{1,3})?)\]/g
const wordStamp=/<(\d{1,3}):([0-5]?\d(?:\.\d{1,3})?)>/g
const seconds=m=>Number(m[1])*60+Number(m[2].replace(':','.'))
const rounded=n=>Math.round(n*1000)/1000
export function displayName(filename){
 const stem=filename.replace(/\.[^.]+$/,'').replace(/\s*[([]?\d{2,4}\s*kbps[)\]]?$/i,'').trim()
 const parts=stem.split(/\s+[-–—]\s+/)
 return parts.length===2&&parts[0].toLowerCase()===parts[1].toLowerCase()?parts[0]:stem
}
export function parse(text,duration){
 const offset=Number(text.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!/^\[(?:ar|ti|al|by|offset|lang|re|ve|length|au):/i.test(s))
 const cues=[]
 for(const line of lines){
  const marks=[...line.matchAll(stamp)]
  for(const m of marks){
   const start=Math.max(0,rounded(seconds(m)+offset))
   if(start>duration)continue
   const lyric=line.replace(stamp,'').trim()
   const words=[...lyric.matchAll(wordStamp)]
   const value=lyric.replace(wordStamp,'').trim()
   const cue={text:value,start}
   if(words.length&&words.length>=value.split(/\s+/u).length)
    cue.wordTimes=words.slice(0,value.split(/\s+/u).length).map(w=>rounded(seconds(w)+offset+seconds(m)-seconds(marks[0])))
   cues.push(cue)
  }
 }
 const timed=lines.some(line=>line.match(stamp))
 const list=timed?cues.sort((a,b)=>a.start-b.start):lines.map((text,i)=>({text,start:rounded(duration*i/lines.length)}))
 return list.map((r,i)=>({...r,end:list[i+1]?.start??duration})).filter(r=>r.text&&r.end>r.start)
}

export function languageOf(text,hint=''){
 if(/^(hin?|hindi)$/i.test(hint))return 'Hindi'
 if(/^(eng?|english)$/i.test(hint))return 'English'
 if(/[\u0900-\u097f]/u.test(text))return 'Hindi (estimated)'
 if(/\b(the|you|love|my|your|for|is|are|we|and|with|this|that|in|hello|night|me)\b/i.test(text))return 'English (estimated)'
 return hint==='und'?'':hint
}

export function embedded(meta,duration){
 const choices=[]
 for(const tag of meta.lyrics||[]){
  const raw=typeof tag==='string'?tag:tag.text
  const sync=tag.syncText||[]
  if(sync.length&&tag.timeStampFormat===2){
   const rows=sync.filter(s=>Number.isFinite(s.timestamp)&&s.text?.trim()).map(s=>('['+Math.floor(s.timestamp/60000)+':'+((s.timestamp%60000)/1000).toFixed(3)+']'+s.text.trim()))
   if(rows.length)choices.push({text:rows.join('\n'),hint:tag.language})
  }
  if(!raw&&sync.length&&tag.timeStampFormat!==2)choices.push({text:sync.map(s=>s.text).join('\n'),hint:tag.language})
  if(raw?.trim())choices.push({text:raw.trim(),hint:tag.language})
 }
 const usable=choices.filter(x=>x.text.length<=500000&&parse(x.text,duration).length)
 const item=usable.find(x=>x.text.match(stamp))||usable[0]
 if(item)return {...item,source:'Embedded',hint:item.hint||meta.language}
}
const clean=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
export function matchRecord(rows,{title,artist,album,duration}){
 const matches=rows.filter(r=>clean(r.trackName)===clean(title)&&clean(r.artistName)===clean(artist)&&Math.abs(Number(r.duration)-duration)<=2&&!r.instrumental&&(r.syncedLyrics||r.plainLyrics))
 matches.sort((a,b)=>Number(clean(b.albumName)===clean(album))-Number(clean(a.albumName)===clean(album))||Number(!!b.syncedLyrics)-Number(!!a.syncedLyrics)||Math.abs(a.duration-duration)-Math.abs(b.duration-duration))
 const record=matches[0]
 if(!record)return null
 const text=record.syncedLyrics?.trim()||record.plainLyrics?.trim()
 return text&&text.length<=500000&&parse(text,duration).length?{text,source:'LRCLIB',record:record.id}:null
}

const memory=new Map()
async function cached(key,produce){
 const store='nexttrim.lyric.'+key
 let hit=memory.get(store)
 try{hit??=JSON.parse(localStorage.getItem(store))}catch{}
 if(hit?.until>Date.now())return hit.value
 const value=await produce()
 const item={until:Date.now()+(value?7*86400000:600000),value}
 if(memory.size>24)memory.delete(memory.keys().next().value)
 memory.set(store,item)
 try{
  const keys=Object.keys(localStorage).filter(k=>k.startsWith('nexttrim.lyric.'))
  for(const k of keys)if(JSON.parse(localStorage.getItem(k))?.until<Date.now())localStorage.removeItem(k)
  if(keys.length>=20)localStorage.removeItem(keys[0])
  localStorage.setItem(store,JSON.stringify(item))
 }catch{}
 return value
}
export function lookup(track,signal){
 const {title,artist,album,duration}=track
 if(!title?.trim()||!artist?.trim()||!duration)return Promise.resolve(null)
 const params=new URLSearchParams({track_name:title.trim(),artist_name:artist.trim()})
 return cached('search.'+params+':'+Math.round(duration)+':'+(album||''),async()=>{
  const res=await fetch('https://lrclib.net/api/search?'+params,{signal:AbortSignal.any([signal,AbortSignal.timeout(7000)]),credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error('Lookup unavailable')
  return matchRecord(await res.json(),track)
 })
}
export function metadata(file){
 return new Promise(resolve=>{
  const worker=new Worker('/metadata-worker.js',{type:'module'})
  const finish=value=>{clearTimeout(timer);worker.terminate();resolve(value)}
  const timer=setTimeout(()=>finish({}),10000)
  worker.onmessage=({data})=>finish(data)
  worker.onerror=()=>finish({})
  worker.postMessage(file)
 })
}

export function timedTranscript(chunks,duration){
 const stamp=t=>{const ms=Math.round(t*1000);return '['+Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3)+']'}
 const lines=[]
 let last=-1
 for(let i=0;i<chunks.length;i++){
  const {timestamp:[start,end],text}=chunks[i]
  const value=text.replace(/[♪♫]/gu,'').trim()
  if(!Number.isFinite(start)||start<0||start<=last||start>=duration||!(end===null||end>start))continue
  if(/^(music|instrumental|applause|singing)$/i.test(value)||!/\p{L}/u.test(value)||value.length>200||/^[[(♪]|thank(?:s| you) for watching|subscribe|subtitles by|amara\.org|(.{2,30})\1{3,}/iu.test(value))continue
  let j=i
  while(chunks[j+1]?.text.replace(/[♪♫]/gu,'').trim()===value)j++
  if(j-i>=3){i=j;continue}
  lines.push(stamp(start)+value)
  if(end!=null)lines.push(stamp(Math.min(end,duration)))
  last=start
 }
 return lines.join('\n')
}

function browserTranscript(samples,language,signal,notice){
 signal.throwIfAborted()
 return new Promise((resolve,reject)=>{
  const worker=new Worker('/voice-worker.js',{type:'module'})
  const finish=(fn,value)=>{worker.terminate();signal.removeEventListener('abort',stop);fn(value)}
  const stop=()=>finish(reject,signal.reason)
  signal.addEventListener('abort',stop,{once:true})
  worker.onerror=()=>finish(reject,Error('Speech recognition could not start. Retry in a recent browser or paste lyrics.'))
  worker.onmessage=({data})=>{
   if(data.status)return notice(data.status)
   if(data.error)return finish(reject,Error(data.error))
   finish(resolve,timedTranscript(data.chunks,duration))
  }
  const duration=samples.length/16000
  notice('Loading speech model on this device…')
  worker.postMessage({samples,language},[samples.buffer])
 })
}

async function transcribe(p,signal,language,notice){
 const song=p.song
 const local=['localhost','127.0.0.1'].includes(location.hostname)&&await fetch('/local-transcript',{signal}).then(r=>r.ok?r.json():null).then(data=>data?.ready).catch(()=>false)
 signal.throwIfAborted()
 const run=async()=>{
  if(p.analysis.duration>300)throw Error('Local transcription supports up to five minutes. Import LRC for longer songs.')
  const ctx=new OfflineAudioContext(1,1,16000)
  const buffer=await ctx.decodeAudioData(await song.arrayBuffer())
  signal.throwIfAborted()
  if(!local){
   const samples=new Float32Array(buffer.length)
   for(let channel=0;channel<buffer.numberOfChannels;channel++){
    const data=buffer.getChannelData(channel)
    for(let i=0;i<samples.length;i++)samples[i]+=data[i]/buffer.numberOfChannels
   }
   if(!samples.some(x=>Math.abs(x)>.003))return null
   const text=await browserTranscript(samples,language,signal,notice)
   return text?{text,source:'Local transcript',hint:language}:null
  }
  const pcm=new Int16Array(buffer.length)
  for(let channel=0;channel<buffer.numberOfChannels;channel++){
   const data=buffer.getChannelData(channel)
   for(let i=0;i<pcm.length;i++)pcm[i]+=Math.trunc(Math.max(-1,Math.min(1,data[i]))*32767/buffer.numberOfChannels)
  }
  const res=await fetch('/local-transcript',{method:'POST',body:pcm,signal})
  if(!res.ok)throw Error('Local speech recognition is unavailable or busy. Import LRC or enter lyrics manually.')
  const {text,language:hint}=await res.json()
  return text?{text,source:'Local transcript',hint}:null
 }
 return p.audioId?cached((local?'voice2.':'browser1.'+language+'.')+p.audioId,run):run()
}

export function lyricsUI(p,root){
 const $=id=>root.querySelector('#'+id)
 const box=$('lyrics'),status=$('lyricNotice'),rights=$('rights'),review=$('checkWords')
 let request,revision=0
 function cancel(){
  revision++;request?.abort()
  $('cancelLyrics').hidden=true
  $('voiceLanguage').disabled=$('findLyrics').disabled=$('voiceLyrics').disabled=false
 }
 function display(){
  $('rightsRow').hidden=!box.value.trim()||(!p.lyricSource&&p.demo)
  rights.checked=!!p.lyricPermission
  $('reviewRow').hidden=p.lyricSource!=='Local transcript'
  review.checked=!!p.transcriptReviewed
  if(p.lyricSource)status.textContent=p.lyricSource+' · '+(box.value.match(stamp)?'Synced lines':'Estimated line timing')+(p.lyricSource==='Local transcript'?' · Uncertain. Check every line.':'')
 }
 function install(item){
  p.lyricSource=item.source;p.lyricRecord=item.record
  p.lyricPermission=false;p.transcriptReviewed=false
  p.original=p.lyrics=box.value=item.text
  p.lines=parse(p.lyrics,p.analysis.duration)
  p.language=$('language').value=languageOf(item.text,item.hint)
  p.pack=null
  display()
 }
 async function find(voice=false,automatic=false){
  if(voice&&!await (await import('./account.js')).allowAI())return
  if(!p.song){status.textContent='Upload a song first.';return}
  if(!voice&&(!p.artist.trim()||!p.title.trim())){
   status.textContent='Add title and artist to search, or choose Extract lyrics from audio.'
   return
  }
  if(box.value.trim()&&!automatic&&!await ask('Find new lyrics?','Replace your lyrics and timing if a match is found?','Find lyrics'))return
  cancel()
  const token=revision
  request=new AbortController()
  $('cancelLyrics').hidden=false
  $('voiceLanguage').disabled=$('findLyrics').disabled=$('voiceLyrics').disabled=true
  status.textContent=voice?'Transcribing on this computer…':'Looking for matching lyrics…'
  try{
   const item=voice?await transcribe(p,request.signal,$('voiceLanguage').value,message=>{if(token===revision)status.textContent=message}):await lookup({...p,duration:p.analysis.duration},request.signal)
   if(token!==revision||!root.isConnected)return
   if(item)install(item)
   else status.textContent=voice?'No reliable words detected. Enter lyrics manually.':'No match found. Choose Extract lyrics from audio to use your uploaded song.'
  }catch(error){
   if(token===revision)status.textContent=voice?error.message:'Search unavailable. Choose Extract lyrics from audio or try again.'
  }finally{if(token===revision)cancel()}
 }
 $('findLyrics').onclick=()=>find()
 $('voiceLyrics').onclick=()=>find(true)
 $('cancelLyrics').onclick=()=>{cancel();status.textContent='Stopped.'}
 for(const key of ['title','artist','lyrics'])$(key).addEventListener('input',()=>{
  if(!dry())cancel()
  if(key==='lyrics'){
   p.lyricPermission=false;p.transcriptReviewed=false
   if(!box.value.trim())p.lyricSource=null
   else if(!p.lyricSource)p.lyricSource='Your draft'
   if(!p.language||p.language.includes('estimated'))$('language').value=p.language=languageOf(box.value)
   status.textContent=box.value.trim()?'Edited lyrics':''
   display()
  }
 })
 function dry(){return $('cancelLyrics').hidden}
 $('allowLookup').onchange=()=>{
  if(!$('allowLookup').checked){cancel();status.textContent='Online matching off.'}
 }
 rights.onchange=()=>p.lyricPermission=rights.checked
 review.onchange=()=>p.transcriptReviewed=review.checked
 if(['localhost','127.0.0.1'].includes(location.hostname))import('./account.js').then(m=>m.account()?.plan==='creator'?fetch('/local-transcript'):null).then(r=>r?.ok?r.json():null).then(data=>{if(data?.ready)$('voiceLanguage').hidden=true}).catch(()=>{})
 display()
 return {
  cancel,
  reset(){
   cancel()
   if(p.song){
    box.value=p.lyrics=p.original=''
    p.language=$('language').value=''
    p.lyricSource=null;p.lyricPermission=false;p.transcriptReviewed=false
   }
   status.textContent='Reading tags…'
   display()
  },
  async load(meta){
   p.audioId=meta.id;p.album=meta.album||''
   const item=embedded(meta,p.analysis.duration)
   if(box.value.trim()){status.textContent='Kept your lyrics.';return}
   if(item){install(item);return}
   if(meta.artist&&meta.title&&$('allowLookup').checked)await find(false,true)
   else status.textContent='No embedded lyrics. Find lyrics by song name or extract them from audio.'
  }
 }
}
