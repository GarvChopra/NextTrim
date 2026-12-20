import {ask} from './decision.js'
import {parse,lookup,languageOf} from './lyrics.js'

export function studioLyrics(p,popup,apply){
 const box=popup(`<h3 id="lyricHeading">Add lyrics</h3>
 <p class="lyricSong"></p>
 <div class="lyricLinks"><button id="searchLines">Find lyrics</button>
 <button id="importLines">Import TXT / LRC</button><input type="file" hidden accept=".txt,.lrc" id="lyricFile"></div>
 <small>Find lyrics sends the song title and artist to LRCLIB.</small>
 <p role="status"></p>
 <label>Write or paste your lyrics<textarea rows="6" aria-label="Song lyrics" placeholder="One line at a time&#10;Press Enter for the next line"></textarea></label>
 <div class="lyricScope"><span></span><select aria-label="Lyric placement"><option value="clip">Selected clip</option><option value="full">Full song</option></select></div>
 <p class="lyricHelp">Lines are spaced evenly. To set your own timing, play the clip and tap when each line starts.</p>
 <div class="tapTools"><button id="tapPlay">▶ Play clip</button><button id="tapUndo">Undo tap</button><button id="tapReset">Reset</button></div>
 <button id="tapLine"></button>
 <button id="useLines">Apply lyrics</button>`)
 box.classList.add('lyricSheet')
 box.setAttribute('aria-labelledby','lyricHeading')
 const q=s=>box.querySelector(s),input=q('textarea'),scope=q('select'),status=q('[role=status]'),find=q('#searchLines')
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
  request?.abort();version++;find.disabled=false
 }
 box.addEventListener('close',()=>{cancel();stop();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)})
 function buttons(){
  undo.disabled=reset.disabled=!times.length
  tap.disabled=audio.paused||times.length>=lines.length
  tap.textContent=times.length===lines.length?'All lines timed':(times.length+1)+' / '+lines.length+'   ·   '+lines[times.length]?.text
 }
 function update(){
  cancel();stop();times=[]
  const text=input.value.trim()
  timed=/\[\d{1,3}:\d/.test(text)
  const keep=existing&&input.value===original
  const clip=scope.value==='clip'&&!timed
  lines=keep?p.lines:parse(text,clip?p.length:p.analysis.duration)
  const preserve=existing&&!keep&&clip&&source==='Your draft'&&lines.length===p.lines.length
  if(preserve){
   lines=lines.map((l,i)=>({...l,start:p.lines[i].start,end:p.lines[i].end}))
  }else if(clip&&!keep)lines=lines.map(l=>({...l,start:p.start+l.start,end:p.start+l.end}))
  q('.lyricScope span').textContent=lines.length+' lines · '+(keep||preserve||timed?'Original timing':'Auto timing')
  scope.hidden=!!(keep||timed)
  const manual=!!lines.length&&clip&&!keep
  for(const el of [tap,q('.tapTools'),q('.lyricHelp')])el.hidden=!manual
  buttons()
 }
 input.oninput=()=>{source='Your draft';record=null;status.textContent='';update()}
 scope.onchange=update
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
 async function install(text,kind,id){
  if(input.value.trim()&&!await ask('Replace lyrics?','Replace the words in this editor?','Replace lyrics'))return
  input.value=text;source=kind;record=id;update()
  status.textContent=kind==='LRCLIB'?'Match found. Review the words before applying.':'File loaded.'
 }
 find.onclick=async()=>{
  if(!p.artist?.trim()||!p.title?.trim()){status.textContent='Add a title and artist in song details to search.';return}
  cancel();const current=version
  request=new AbortController();find.disabled=true;status.textContent='Searching…'
  try{
   const hit=await lookup({...p,duration:p.analysis.duration},request.signal)
   if(!box.open||current!==version)return
   status.textContent=''
   if(hit)await install(hit.text,'LRCLIB',hit.record)
   else{status.textContent='No match found. Type or paste your own lyrics below.';input.focus()}
  }catch{if(current===version)status.textContent='Search unavailable. You can still add your own lyrics.'}
  finally{if(current===version)find.disabled=false}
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
 q('#useLines').onclick=()=>{
  if(!lines.length){status.textContent='Enter a line or import a lyric file.';input.focus();return}
  if(times.length&&times.length!==lines.length){status.textContent='Finish tapping the lines or reset to auto timing.';return}
  if(times.length)lines=lines.map((line,i)=>({...line,start:times[i],end:times[i+1]??end}))
  if(!lines.some(l=>l.start<end&&l.end>p.start)){status.textContent='No lines fall inside this clip. Adjust the timestamps or choose another section.';return}
  const text=input.value.trim()
  if(text!==original.trim())Object.assign(p,{lyricSource:source,lyricRecord:record,language:languageOf(text),lyricPermission:false,transcriptReviewed:false})
  Object.assign(p,{lines,lyrics:text,original:text,pack:null,copyDraft:null})
  stop();box.close();apply()
 }
 update()
}
