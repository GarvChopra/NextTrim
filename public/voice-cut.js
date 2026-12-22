import {captionText} from './caption-language.js'
import {languageOf,parse,transcribe} from './lyrics.js'
import {footage} from './cut-track.js'

// Keep supplied timestamps. Plain narration is grouped into short phrases
// and distributed by word count across the selected excerpt.
export async function narration(project,script,language,signal,notice,cloud=false){
 const {start,length}=project
 let lines,source,text,hint
 if(script){
  if(language==='hinglish'||(language==='auto'&&/[\u0900-\u097f]/u.test(script)))hint='hinglish'
  const words=captionText(script,hint).split(/\s+/)
  lines=[]
  for(let i=0;i<words.length;i+=4){
   lines.push({start:start+length*i/words.length,end:start+length*Math.min(words.length,i+4)/words.length,text:words.slice(i,i+4).join(' ')})
  }
  source='Your draft'
  text=lines.map(line=>line.text).join('\n')
 }else{
  const result=await transcribe(project,signal,language,notice,true,true,cloud)
  hint=result?.hint
  source=cloud?'Groq transcript':'Local transcript'
  notice?.('Synchronizing captions…')
  if(result?.words){
   lines=[]
   let phrase=[]
   for(const word of result.words){
    const token=word.text.trim()
    const at=start+word.timestamp[0]
    if(!token||at>=start+length)continue
    const previous=phrase.at(-1)
    if(previous&&(phrase.length>=4||at-previous.end>.35||/[.!?।]$/.test(previous.token)))phrase=[]
    if(!phrase.length)lines.push({start:at,end:at,text:'',wordTimes:[]})
    const line=lines.at(-1)
    const end=Math.min(start+length,start+(word.timestamp[1]??length))
    phrase.push({token,end})
    line.text=phrase.map(w=>w.token).join(' ')
    line.wordTimes.push(at)
    if(Number.isFinite(word.confidence)){line.confidence??=[];line.confidence.push(word.confidence)}
    line.end=Math.max(end,at+.01)
   }
   lines.forEach((line,i)=>{line.end=Math.min(line.end,lines[i+1]?.start??start+length)})
   lines=lines.filter(line=>line.end>line.start)
   text=lines.map(line=>line.text).join('\n')
  }else{
   if(!result?.text)throw Error('No speech found. Paste your script or choose another section.')
   text=result.text
   lines=parse(text,project.analysis.duration)
  }
 }
 if(!lines.length)throw Error('Paste your script to create captions.')
 return {lines,language:languageOf(text,hint),lyrics:text,original:text,lyricSource:source,lyricPermission:false,transcriptReviewed:false}
}

export function sequence(project,lines,count,durations=[]){
 const {start,length}=project
 const edges=[start]
 const total=durations.reduce((n,d)=>n+d,0)
 let consumed=0
 for(let i=1;i<count;i++){
  consumed+=durations[i-1]||0
  const ideal=start+length*(total?consumed/total:i/count)
  const radius=total?Math.min(.45,length*Math.min(durations[i-1],durations[i])/total*.22):length/count*.35
  const near=lines.map(line=>line.start).filter(t=>Math.abs(t-ideal)<radius)
  edges.push(near.sort((a,b)=>Math.abs(a-ideal)-Math.abs(b-ideal))[0]??ideal)
 }
 edges.push(start+length)
 return edges.slice(0,-1).map((at,i)=>{
  const span=edges[i+1]-at
  const speed=durations[i]/span
  const clip={source:i%4,image:i,weight:span/length,transition:i%3===1?'flash':'cut'}
  // Use the full take for a modest slowdown. Very short clips loop at normal speed.
  if(speed>=.5)return {...clip,speed:Math.min(1,speed),fitVoice:true}
  return clip
 })
}

// Turn a long continuous take into editable shots without repeating the opening.
export function voiceShots(p,items,lines){
 if(items.length!==1||p.length<7)return items
 const take=items[0],count=Math.min(45,Math.round(p.length/3.6))
 let elapsed=0
 return sequence(p,lines,count).map((shot,i)=>{
  const offset=elapsed*(take.speed||1)
  elapsed+=shot.weight*p.length
  const [zoomFrom,zoomTo]=[[100,108],[116,109],[103,103],[111,122],[108,100]][i%5]
  return {...take,source:shot.source,image:i,weight:shot.weight,offset,zoomFrom,zoomTo,transition:'cut'}
 })
}

export function drawVoice(c,p,time,images,scene){
 const {width:w,height:h}=c.canvas
 const video=images['clip:'+scene.visual]
 if(!footage(c,p,time,video,scene,true))return
 c.save()
 const shade=c.createLinearGradient(0,h*.32,0,h)
 shade.addColorStop(0,'#0000')
 shade.addColorStop(1,'#060611b8')
 c.fillStyle=shade
 c.fillRect(0,0,w,h)
 const line=p.lines.find(l=>l.start<=time&&time<l.end)
 if(line&&p.format==='Lyric'){
  const words=line.text.trim().split(/\s+/)
  const times=words.map((_,i)=>line.wordTimes?.[i]??line.start+i*(line.end-line.start)/words.length)
  const current=Math.max(0,times.findLastIndex(t=>t<=time))
  const first=Math.floor(current/4)*4
  const size=Math.min(w,h)*.095*(p.textScale??100)/100
  const font=p.font&&p.font!=='Auto'?p.font:'Arial'
  c.font='900 '+size+'px '+font+', sans-serif'
  c.textBaseline='middle'
  c.shadowColor='#000c'
  c.shadowBlur=size*.13
  c.shadowOffsetY=size*.06
  for(let row=0;row<2;row++){
   const index=first+row*2
   const pair=words.slice(index,index+2)
   const widths=pair.map(word=>c.measureText(word).width)
   const total=widths.reduce((sum,width)=>sum+width,0)+(pair.length>1?size*.24:0)
   c.save()
   c.translate(w*.5,h*(p.textY??67)/100+(row-.5)*size*1.16)
   const fit=Math.min(1,w*.86/Math.max(total,1))
   c.scale(fit,fit)
   let x=-total/2
   pair.forEach((word,i)=>{
    const active=index+i===current
    c.fillStyle=active?p.color:'#fff'
    const lift=active&&p.captionMotion!=='Still'?size*.12*Math.exp(-Math.max(0,time-times[current])*16):0
    c.fillText(word,x,-lift)
    x+=widths[i]+size*.24
   })
   c.restore()
  }
 }
 c.restore()
}
