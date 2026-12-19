// One time-based score for the Studio canvas, gallery and MP4 frames.
export const starts=[['Lyric','Lyric Video'],['Audio','Music Visualizer'],['Release','Release Promo']]
export function score(format){
 return {arrangement:'Sleeve',format,style:'Cinematic',font:'Auto',color:'#ffce81',ink:'#fffaf0',
  transition:format==='Release'?'flash':'dissolve',transitionMs:260,pace:format==='Cinematic'?'Slow':'Balanced',
  lyricStyle:'Editorial',mode:'Hybrid montage',textY:68,align:'center',intensity:65}
}
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>1-(1-clamp(x))**3
export function beatGrid(p){
 const delta=(p.beatOffset||0)/1000
 return delta?p.analysis.beats.map(b=>b+delta):p.analysis.beats
}
function clipPhrase(scene,index,punch,title,artist){
 if(!punch)return title
 if(scene.clip.phrase)return scene.clip.phrase
 if(index===1)return artist
 if(scene.role==='Chorus'||scene.role==='Verse')return title
 return ''
}
export function musicFrame({c,p,s,index,count,time,images,W,H,unit,fill,box,text,glow,line,arc,pulse,hit,e,power}){
 const X=W/2,Y=H/2,t=time-p.start,left=p.length-t,age=time-s.at
 const last=index===count-1,wide=W>H,lyric=p.format==='Lyric',release=p.format==='Release',cinema=p.format==='Cinematic'
 const frame=Math.floor(time*50),bass=p.analysis.frequencies?.[frame]?.[0]||0
 const accent=p.color,white=p.ink||'#fffaf2',dark='#06080f'
 const title=p.hideTitle?'':p.title
 const cue=(lyric||release&&!last&&index>0&&!s.clip.phrase)&&p.lines.find(r=>r.start<=time&&r.end>time&&r.text.trim())
 const art=images.cover||images.artistImage||images.background
 const end=last&&!cue,opening=index===0&&!cue
 const gap=lyric&&!cue&&!end&&!opening
 const prior=gap&&p.lines.findLast(r=>r.end<=time),upcoming=gap&&p.lines.find(r=>r.start>time)
 const breath=gap&&upcoming&&upcoming.start-(prior?.end??p.start)<1.65
 const sleeve=art&&(end||opening||(!lyric&&!release&&!cinema))
 const inTime=ease(age/.51)
 const fade=Math.min(.45,(s.next-s.at)*.32)
 const cut=s.clip.transition||p.transition||'cut'
 const dur=Math.min(fade,(p.transitionMs||250)/1000)
 const vignette=c.createLinearGradient(0,0,0,H)
 vignette.addColorStop(0,'#050713aa');vignette.addColorStop(.34,'#06081724')
 vignette.addColorStop(.71,'#060716a8');vignette.addColorStop(1,'#050512ee')
 box(0,0,W,H,vignette)
 if(sleeve||end)box(0,0,W,H,'#08081869')
 glow(X+.38*W,H*.24,.72,accent,.09+bass*power*.23)
 if(index&&age<dur&&cut!=='cut'){
  const k=1-ease(age/dur)
  c.save()
  if(cut==='wipe'){box(0,0,W*k,H,dark);box(W*k,0,.006,H,accent)}
  else{c.globalAlpha=k*(cut==='flash'?.32:1);box(0,0,W,H,cut==='flash'?accent:dark)}
  c.restore()
 }
 if(release&&hit>.12&&cut==='flash'){
  c.save();c.globalAlpha=Math.min(.085,hit*.16);box(0,0,W,H,accent);c.restore()
 }
 const low=p.credit?H-.133:H*.92
 // Rolling waveform sampled around the playhead, with a fixed center needle.
 function ribbon(y,w,scale){
  const a=p.analysis.waveform
  for(let j=-48;j<=48;j++){
   const q=clamp((time+j*.027)/p.analysis.duration)
   const amp=a[Math.round(q*(a.length-1))]||0
   const h=.0015+scale*amp*(.4+.6*Math.cos(j/31))*(1+bass*.28)
   if(p.spectrum==='Edges'){
    const side=j<0?0:W
    box(side+(j<0?0:-h),H*.25+Math.abs(j)*H*.01,h,H*.005,j<0?accent:white)
   }else if(p.spectrum==='Halo'){
    const theta=Math.PI*j/48
    line(X+.355*Math.sin(theta),H*.41+.355*Math.cos(theta),X+(.355+h)*Math.sin(theta),H*.41+(.355+h)*Math.cos(theta),accent,.003)
   }else box(X+w*j/97-w/420,y-h,w/210,2*h,j<=0?accent:'#ffffff88')
  }
  if(!['Edges','Halo'].includes(p.spectrum))line(X,y-scale,X,y+scale,white,.002)
 }
 const byline=(release&&index===1&&!cue?'':p.artist||'').toUpperCase()
 text(byline,X,H*.083,.024,W*.81,'label',white)
 if(byline)line(X-.048,H*.112,X+.048,H*.112,accent,.003)
 const edge=.06*W
 line(edge,low,W-edge,low,'#ffffff45',.002)
 line(edge,low,edge+(W-2*edge)*clamp(t/p.length),low,accent,.003)
 if(sleeve){
  const size=H>1.2?.63:.405
  const y=(H>1.2?.415:.37)*H
  const start=opening||end?inTime:1
  const z=size*(.92+.08*start+.028*bass*power+.012*pulse)
  c.save();c.translate(X-.057,y+.065*(1-start))
  c.save();c.translate(z*.29*start,0);c.rotate(t*.93)
  arc(0,0,z*.399,'#07070b',z*.194)
  for(let j=0;j<38;j++)arc(0,0,z*(.16+j*.0086),'#ffffff22',.0013)
  arc(0,0,z*.39,'#ffffff55',.065,0,.24)
  arc(0,0,z*.39,'#ffffff33',.065,Math.PI,Math.PI+.24)
  c.restore()
  c.shadowColor='#000b';c.shadowBlur=unit*.04
  box(-z/2,-z/2,z,z,dark);c.shadowBlur=0
  fill(art,-z/2,-z/2,z,z)
  c.strokeStyle='#ffffff65';c.lineWidth=.002;c.strokeRect(-z/2,-z/2,z,z)
  c.restore()
 }
 if(cue){
  const words=(release?cue.text.toUpperCase():cue.text).trim().split(/\s+/u),elapsed=time-cue.start,d=cue.end-cue.start
  const word=cue.wordTimes?.length===words.length?cue.wordTimes.findLastIndex(at=>at<=time):Math.floor(elapsed/d*words.length)
  const face=p.font==='Auto'?(release||p.lyricStyle==='Kinetic'?'Impact':'Georgia'):p.font
  const size=Math.min(.145,(p.textScale||100)*.0011)
  const max=W*.845
  c.save();c.scale(.001,.001)
  c.font=(release?'':p.lyricStyle==='Editorial'?'italic ':'bold ')+size*1000+'px '+face+', Arial'
  const measure=v=>c.measureText(v).width/1000
  const wrap=target=>{
   const rows=[[]]
   for(const w of words){
    const row=rows.at(-1)
    if(row.length&&measure([...row,w].join(' '))>target)rows.push([w])
    else row.push(w)
   }
   return rows
  }
  let rows=wrap(max)
  const balanced=wrap(Math.min(max,measure(cue.text)/rows.length*1.16))
  if(balanced.length===rows.length)rows=balanced
  const width=Math.max(...rows.map(r=>measure(r.join(' '))))
  const k=Math.min(1,max/Math.max(.01,width),H*.48/(rows.length*size*1.13))
  const h=rows.length*size*1.13*k
  const baseline=Math.max(.18*H+h/2,Math.min(.82*H-h/2,H*(p.textY??68)/100))
  const rise=p.lyricStyle==='Atmospheric'?.56:.26
  const enter=ease(elapsed/Math.min(rise,d*.3)),exit=ease((cue.end-time)/Math.min(.19,d*.28))
  c.globalAlpha=enter*exit
  c.translate(X*1000,(baseline+.048*(exit-enter))*1000)
  c.scale(k,k)
  c.textAlign='left';c.textBaseline='middle';c.shadowBlur=.019*unit;c.shadowColor='#000'
  let n=0
  rows.forEach((row,r)=>{
   let x=p.align==='left'?-max/(2*k):p.align==='right'?max/(2*k)-measure(row.join(' ')):-measure(row.join(' '))/2
   const y=(r-(rows.length-1)/2)*size*1.13
   for(const w of row){
    const active=word===n
    const at=cue.wordTimes?.[n]??cue.start+d*n/words.length
    const lift=active?(release?.037:.012)*(1-ease((time-at)/.24)):0
    c.fillStyle=cue.accents?.includes(n)||p.highlight!=='Line'&&active?accent:white
    c.fillText(w,x*1000,(y-lift)*1000)
    x+=measure(w+' ');n++
   }
  })
  c.restore()
  text(title,X,Math.min(H*.865,low-.048),.027,W*.76,'label',white)
 }else{
  const y=sleeve?H*(H>1.2?.679:.663):Y
  const punch=release&&!opening&&!end
  const tag=end?p.cta:opening?p.overlay:''
  const hero=punch&&s.role==='Callout'
  const phrase=punch&&s.clip.phrase?s.clip.phrase:hero?p.overlay||title:clipPhrase(s,index,punch,title,p.artist)
  const onlyMusic=breath||punch&&!hero&&!phrase
  c.save()
  if(punch||cinema){
   c.globalAlpha=ease(age/.19)
   c.translate(X,y)
   const z=1+.023*pulse+.08*(1-inTime)
   c.scale(z,z);c.translate(-X,-y+.045*(1-inTime))
  }
  if(!onlyMusic)text(phrase,X,y,sleeve?.079:punch?.153:.115,W*.84,punch?'heavy':'italic',white)
  c.restore()
  if(tag&&tag!==phrase)text(tag,X,y+.078*H,.028,W*.78,'label',accent)
  if(!(tag&&H<=1.2)&&!end&&!cinema&&!onlyMusic&&p.spectrum!=='Off'&&!breath)ribbon(Math.min(H*.85,low-.068),W*.65,sleeve?.035:.065)
  if(onlyMusic)text(title,X,Math.min(H*.865,low-.048),.027,W*.76,'label',white)
 }
 if(t<.13||left<.45){c.save();c.globalAlpha=1-clamp(Math.min(t/.13,left/.45));box(0,0,W,H,dark);c.restore()}
}
