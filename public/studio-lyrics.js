import {fastCaptionChoice} from './account.js'
import {captionOptions,isTranscript} from './caption-language.js'
import {ask} from './decision.js'
import {parse,lookup,languageOf,transcribe} from './lyrics.js'

// Each project owns its extraction. Closing the sheet only detaches its view.
const extractions=new WeakMap()
export function studioLyrics(p,popup,apply,notify=()=>{}){
 let job=extractions.get(p)
 const matches=task=>task.song===p.song&&task.start===p.start&&task.length===p.length
 if(job&&!matches(job)){
  job.controller.abort()
  extractions.delete(p)
  job=null
 }
 const box=popup(`<h3 id="lyricHeading">Add lyrics</h3>
 <p class="lyricSong"></p>
 <div class="lyricLinks"><button id="searchLines">Find lyrics</button>
 <button id="importLines">Import TXT / LRC</button><input type="file" hidden accept=".txt,.lrc" id="lyricFile"></div>
 <small>Find lyrics sends the song name and artist to LRCLIB.</small>
 <details class="lyricsQuery"><summary>Edit song name or artist for search</summary>
 <label>Song name<input id="querySong" maxlength="200"></label><label>Artist name<input id="queryArtist" maxlength="200"></label></details>
 <div class="lyricLinks"><button id="extractClip">Extract clip · Creator</button>
 <select id="clipLanguage" aria-label="Vocal language">${captionOptions}</select>
 <button id="stopSearch" hidden>Stop</button></div>
 ${fastCaptionChoice()}<p role="status"></p><div id="songMatches"></div>
 <label>Write or paste your lyrics<textarea rows="6" aria-label="Song lyrics" placeholder="One line at a time&#10;Press Enter for the next line"></textarea></label>
 <div class="lyricScope"><span></span><select aria-label="Lyric placement"><option value="clip">Selected clip</option><option value="full" selected>Full song</option></select></div>
 <p class="lyricHelp">Lines are spaced evenly. To set your own timing, play the clip and tap when each line starts.</p>
 <div class="tapTools"><button id="tapPlay">▶ Play clip</button><button id="tapUndo">Undo tap</button><button id="tapReset">Reset</button></div>
 <button id="tapLine"></button>
 <button id="useLines">Apply lyrics</button>
 ${p.lines.length?'<button id="removeSheetLyrics">Remove all lyrics</button>':''}`)
 box.classList.add('lyricSheet')
 box.setAttribute('aria-labelledby','lyricHeading')
 const q=s=>box.querySelector(s),input=q('textarea'),scope=q('.lyricScope select'),status=q('[role=status]'),find=q('#searchLines')
 const title=q('#querySong'),artist=q('#queryArtist'),choices=q('#songMatches'),extract=q('#extractClip'),halt=q('#stopSearch')
 title.value=p.title||'';artist.value=p.artist||''
 let transcriptHint='',voiceDraft,scopeChanged=false
 const tap=q('#tapLine'),play=q('#tapPlay'),undo=q('#tapUndo'),reset=q('#tapReset')
 const audio=new Audio(),url=URL.createObjectURL(p.song)
 audio.src=url
 const end=p.start+p.length
 const seconds=x=>x.toFixed(1)+'s'
 q('.lyricSong').textContent=p.title+' · '+p.artist+'  /  '+seconds(p.start)+' – '+seconds(end)
 if(p.lines.length)q('h3').textContent='Edit lyrics'
 const original=input.value=p.lyrics||''
 const existing=original&&p.lines.length&&parse(original,p.analysis.duration).length===p.lines.length
 let request,version=0,source=p.lyricSource||'Your draft',record=p.lyricRecord
 let lines=[],times=[],timed=false,frame
 function stop(){
  audio.pause();cancelAnimationFrame(frame);play.textContent='▶ Play clip'
 }
 function cancel(){
  request?.abort();version++;find.disabled=extract.disabled=q('#clipLanguage').disabled=false;halt.hidden=true
  choices.replaceChildren()
 }
 box.addEventListener('close',()=>{if(job&&job.view===showJob)job.view=null;cancel();stop();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)})
 function buttons(){
  undo.disabled=reset.disabled=!times.length
  tap.disabled=audio.paused||times.length>=lines.length
  tap.textContent=times.length===lines.length?'All lines timed':(times.length+1)+' / '+lines.length+'   ·   '+lines[times.length]?.text
 }
 function update(){
  cancel();stop();times=[]
  const text=input.value.trim()
  timed=/\[\d{1,3}:\d/.test(text)
  const prior=voiceDraft?.lines??p.lines
  const keep=voiceDraft?input.value===voiceDraft.lyrics:existing&&input.value===original
  const clip=scope.value==='clip'&&!timed
  lines=keep?prior:parse(text,clip?p.length:p.analysis.duration)
  const correcting=(existing&&source==='Your draft')||(isTranscript(source)&&p.marketTemplate==='voice-cut'&&(voiceDraft||existing))
  const preserve=correcting&&!keep&&(clip||!scopeChanged)&&lines.length===prior.length
  if(preserve){
   lines=lines.map(({text},i)=>{
    const {start,end,wordTimes}=prior[i]
    const line={text,start,end}
    if(wordTimes?.length===text.split(/\s+/).length)line.wordTimes=wordTimes
    return line
   })
  }else if(clip&&!keep)lines=lines.map(l=>({...l,start:p.start+l.start,end:p.start+l.end}))
  q('.lyricScope span').textContent=lines.length+' lines · '+(keep||preserve||timed?'Original timing':'Auto timing')
  scope.hidden=!!(keep||timed)
  const manual=!!lines.length&&clip&&!keep
  for(const el of [tap,q('.tapTools'),q('.lyricHelp')])el.hidden=!manual
  buttons()
 }
 input.oninput=()=>{if(!isTranscript(source))source='Your draft';record=null;status.textContent='';update()}
 scope.onchange=()=>{scopeChanged=true;update()}
 function tick(){
  if(!box.open||audio.paused||audio.currentTime>=end){stop();buttons();return}
  play.textContent='Ⅱ Pause · '+seconds(audio.currentTime-p.start)
  frame=requestAnimationFrame(tick)
 }
 play.onclick=async()=>{
  if(!audio.paused){stop();buttons();return}
  if(audio.currentTime<p.start||audio.currentTime>=end||audio.ended)audio.currentTime=p.start
  try{await audio.play();buttons();tick()}catch{status.textContent='Could not play this track. You can still use auto timing.'}
 }
 tap.onclick=()=>{
  const t=audio.currentTime
  if(audio.paused||t>=end||t<=(times.at(-1)??-1)||times.length>=lines.length)return
  times.push(t)
  if(times.length===lines.length){stop();status.textContent='Timing ready. Apply lyrics to update the video.'}
  buttons()
 }
 undo.onclick=()=>{status.textContent='';stop();audio.currentTime=times.pop();buttons()}
 reset.onclick=()=>{update();audio.currentTime=p.start;status.textContent=''}
 async function install(text,kind,id,hint='',draft){
  if(input.value.trim()&&!await ask('Replace lyrics?','Replace the words in this editor?','Replace lyrics'))return
  if(!box.open)return
  if(kind==='LRCLIB')scope.value='full'
  voiceDraft=draft;transcriptHint=hint
  input.value=text;source=kind;record=id;update()
  if(isTranscript(kind)){status.textContent='Clip extracted. Check the words and timestamps before applying.';return}
  status.textContent=kind==='LRCLIB'?'Match found. Review the words before applying.':'File loaded.'
 }
 find.onclick=async()=>{
  if(!artist.value.trim()||!title.value.trim()){q('.lyricsQuery').open=true;status.textContent='Enter a song name and artist to search.';return}
  cancel();const current=version
  request=new AbortController();find.disabled=extract.disabled=true;halt.hidden=false;status.textContent='Searching…'
  try{
   const hit=await lookup({title:title.value,artist:artist.value,duration:p.analysis.duration,album:p.album},request.signal,true)
   if(!box.open||current!==version)return
   status.textContent=''
   if(hit?.choices){
    status.textContent='Choose your recording. Your track is '+seconds(p.analysis.duration)+'.'
    for(const item of hit.choices){
     const button=document.createElement('button')
     const label=document.createElement('strong'),info=document.createElement('span')
     label.textContent=item.title
     const mismatch=Math.abs(item.duration-p.analysis.duration)>2
     info.textContent=item.artist+' · '+seconds(item.duration)+(item.synced?' · Synced':' · Plain text')+(mismatch?' · Check timing':'')
     button.append(label,info)
     button.onclick=async()=>{
      await install(item.text,'LRCLIB',item.record)
      if(record===item.record&&mismatch)status.textContent='Different recording length. Check timing before applying.'
     }
     choices.append(button)
    }
   }else if(hit)await install(hit.text,'LRCLIB',hit.record)
   else{status.textContent='No match found. Try a shorter song name, extract the clip or paste your lyrics.';q('.lyricsQuery').open=true}
  }catch{if(current===version)status.textContent='Search unavailable. You can still add your own lyrics.'}
  finally{if(current===version){find.disabled=extract.disabled=false;halt.hidden=true}}
 }
 title.oninput=artist.oninput=()=>{cancel();status.textContent=''}
 function lockDraft(pending){
  for(const field of [input,title,artist,scope,q('#importLines'),q('#useLines'),tap,play,undo,reset]){
   field.disabled=pending
  }
  if(!pending)buttons()
 }
 function forget(){
  const fast=q('[data-fast-captions]');if(fast)fast.disabled=false
  if(extractions.get(p)===job)extractions.delete(p)
  if(job)job.view=null
  job=null
 }
 halt.onclick=()=>{job?.controller.abort();forget();lockDraft(false);cancel();status.textContent='Stopped.'}
 async function showJob(){
  if(!box.open||!job)return
  const active=job
  if(!matches(active)){active.controller.abort();forget();lockDraft(false);cancel();return}
  const pending=active.state==='running'
  find.disabled=extract.disabled=q('#clipLanguage').disabled=pending
  const fast=q('[data-fast-captions]')
  if(fast){fast.checked=active.cloud;fast.disabled=pending}
  lockDraft(pending)
  halt.hidden=!pending
  q('#clipLanguage').value=active.mode
  status.textContent=active.message+(pending?' · You can close this window.':'')
  if(pending)return
  if(active.state==='ready'){
   if(input.value!==active.result.text||!isTranscript(source)){
    const {text,source:kind,hint,draft}=active.result
    await install(text,kind,null,hint,draft)
   }
   // Retain the result across Close until explicitly applied or replaced.
  }else forget()
 }
 extract.onclick=async()=>{
  if(job?.state==='running')return
  forget();cancel();stop()
  const snapshot={...p}
  const mode=q('#clipLanguage').value
  const cloud=!!q('[data-fast-captions]')?.checked
  const task={cloud,song:p.song,start:p.start,length:p.length,mode,controller:new AbortController(),
   state:'running',message:'Checking Creator access…',view:showJob}
  job=task;extractions.set(p,task)
  const signal=task.controller.signal
  const notice=message=>{task.message=message;if(task.view)task.view()}
  notice(task.message)
  try{
   const {allowAI}=await import('./account.js')
   if(!await allowAI())throw Error('Clip extraction requires Creator.')
   signal.throwIfAborted()
   notice('Preparing audio…')
   if(snapshot.marketTemplate==='voice-cut'){
    const {narration}=await import('./voice-cut.js')
    const draft=await narration(snapshot,'',mode,signal,notice,cloud)
    task.result={text:draft.lyrics,source:draft.lyricSource,hint:draft.language,draft}
   }else{
    task.result=await transcribe(snapshot,signal,mode,notice,true,false,cloud)
    if(!task.result)throw Error('No clear vocals detected. Try another section or language.')
   }
   task.state='ready';task.message='Captions ready. Review and apply them.'
  }catch(error){
   if(signal.aborted)return
   task.state='error';task.message=error.message
  }
  if(signal.aborted||extractions.get(p)!==task||!matches(task))return
  if(task.view)await task.view()
  else notify(task.state==='ready'?'Captions ready. Open Lyrics to review.':task.message)
 }
 q('#importLines').onclick=()=>q('#lyricFile').click()
 q('#lyricFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  cancel();const current=version
  if(!/\.(lrc|txt)$/i.test(file.name)||file.size>500000){status.textContent='Choose a TXT or LRC file under 500 KB.';return}
  try{const text=await file.text();if(box.open&&current===version)await install(text,'Imported file')}
  catch{status.textContent='File unreadable. Paste the words instead.'}
 }
 if(q('#removeSheetLyrics'))q('#removeSheetLyrics').onclick=async()=>{
  if(!await ask('Remove all lyrics?','Remove every line from the full song, including lines outside this clip?','Remove all lyrics'))return
  job?.controller.abort();forget();stop();box.close()
  document.querySelector('#timing')?.dispatchEvent(new Event('clearlyrics'))
 }
 q('#useLines').onclick=()=>{
  if(!lines.length){status.textContent='Enter a line or import a lyric file.';input.focus();return}
  if(times.length&&times.length!==lines.length){status.textContent='Finish tapping the lines or reset to auto timing.';return}
  if(times.length)lines=lines.map((line,i)=>({...line,start:times[i],end:times[i+1]??end}))
  if(!lines.some(l=>l.start<end&&l.end>p.start)){status.textContent='No lines fall inside this clip. Adjust the timestamps or choose another section.';return}
  const text=input.value.trim()
  if(voiceDraft||text!==original.trim())Object.assign(p,{lyricSource:source,lyricRecord:record,language:languageOf(text,isTranscript(source)?transcriptHint:''),lyricPermission:false,transcriptReviewed:false})
  Object.assign(p,{lines,lyrics:text,original:text,pack:null,copyDraft:null})
  job?.controller.abort();forget();stop();box.close();apply()
 }
 update()
 if(job){job.view=showJob;void showJob()}
}
