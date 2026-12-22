// Match terms supplied by the editor. Offer near matches for review only.
const normalize=word=>word.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'')
function distance(a,b){
 let previous=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){
  const next=[i]
  for(let j=1;j<=b.length;j++)next.push(Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]!==b[j-1])))
  previous=next
 }
 return previous[b.length]
}
export function suggestions(word,vocabulary){
 const key=normalize(word)
 if(key.length<3)return []
 return vocabulary.split(/[,\n]/).map(x=>x.trim()).filter(Boolean).slice(0,64)
  .map(term=>({term,d:distance(key,normalize(term))})).filter(x=>x.term!==word&&x.d<=Math.max(1,Math.floor(key.length*.34)))
  .sort((a,b)=>a.d-b.d).slice(0,3).map(x=>x.term)
}
// Rank nearby spellings only when the user opens a word for review.
export function contextSuggestions(word, vocabulary, lines, row){
 const nearby = lines.slice(Math.max(0,row-2),row+3)
 const terms = nearby.flatMap(line=>line.text.match(/[\p{L}][\p{L}\p{M}-]*/gu)||[])
 const names = terms.filter(term=>term!==word && /^\p{Lu}/u.test(term))
 return [...new Set([...suggestions(word,vocabulary), ...suggestions(word,names.join(','))])].slice(0,3)
}
export function replaceWord(line,index,replacement){
 const words=line.text.trim().split(/\s+/)
 const parts=replacement.trim().split(/\s+/).filter(Boolean)
 if(!parts.length||index<0||index>=words.length)return line
 const times=words.map((_,i)=>line.wordTimes?.[i]??line.start+(line.end-line.start)*i/words.length)
 const start=times[index],end=times[index+1]??line.end
 times.splice(index,1,...parts.map((_,i)=>start+(end-start)*i/parts.length))
 words.splice(index,1,...parts)
 return {...line,confidence:undefined,text:words.join(' '),wordTimes:times,accents:undefined}
}
export function captionReview(host,p,a,commit,openLyrics){
 host.innerHTML='<div class="reviewHead"><h3>Transcript</h3><button type="button" class="getWords">Extract lyrics</button></div><div class="reviewLines"></div><form class="reviewWord" hidden><label>Selected word<input maxlength="120" required></label><div class="termMatches"></div><button>Apply correction</button></form><div class="reviewHistory"><button type="button">Undo correction</button><button type="button">Redo</button></div>'
 host.querySelector('.getWords').onclick=openLyrics
 const list=host.querySelector('.reviewLines'),form=host.querySelector('form'),field=form.querySelector('input'),terms=form.querySelector('.termMatches')
 const [undo,redo]=host.querySelectorAll('.reviewHistory button')
 const past=[],future=[]
 let selected
 function render(){
  list.replaceChildren();form.hidden=true
  undo.disabled=!past.length;redo.disabled=!future.length
  p.lines.forEach((line,row)=>{
   const group=document.createElement('div')
   const time=document.createElement('small')
   time.textContent=(line.start-p.start).toFixed(1)+'s'
   if(line.end<=p.start||line.start>=p.start+p.length)return
   group.append(time)
   const words=line.text.trim().split(/\s+/)
   words.forEach((word,i)=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=word
    if(line.confidence?.[i]<.65){b.classList.add('uncertainWord');b.title='Low recognition confidence. Listen and review.'}
    b.onclick=()=>{
     a.pause();a.currentTime=line.wordTimes?.[i]??line.start+(line.end-line.start)*i/words.length
     selected={row,i,line};form.hidden=false;field.value=word;field.focus();field.select()
     terms.replaceChildren()
     for(const term of contextSuggestions(word,p.captionVocabulary||'',p.lines,row)){
      const option=document.createElement('button')
      option.type='button';option.textContent=term;option.onclick=()=>{field.value=term;form.requestSubmit()};terms.append(option)
     }
    }
    group.append(b)
   })
   list.append(group)
  })
 }
 function change(lines){
  commit({lines,lyrics:lines.map(x=>x.text).join('\n'),original:lines.map(x=>x.text).join('\n'),pack:null,copyDraft:null,transcriptReviewed:false,lyricPermission:false})
  render()
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(!selected||p.lines[selected.row]!==selected.line||!field.value.trim())return render()
  const next=p.lines.slice()
  next[selected.row]=replaceWord(selected.line,selected.i,field.value)
  past.push({before:p.lines,after:next});if(past.length>40)past.shift()
  future.length=0;change(next)
 }
 function restore(from,to,reverse){
  const entry=from.pop()
  if(!entry||p.lines!==(reverse?entry.after:entry.before)){past.length=future.length=0;render();return}
  to.push(entry);change(reverse?entry.before:entry.after)
 }
 undo.onclick=()=>restore(past,future,true);redo.onclick=()=>restore(future,past,false)
 render()
 return render
}
