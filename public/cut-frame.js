// Film frames use absolute audio time. A paused seek and a 30 fps export share these decisions.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ease=u=>1-(1-clamp(u))**3
const paper='#fff9eb'
const grades={
 express:['#032339','#e79d67',.25],shore:['#351b32','#ef945a',.19],
 ridge:['#082a3a','#b9cfc2',.2],city:['#05071a','#d11223',.28]
}
function shoot(c,v,p,cut,w,h,join,pulse){
 const {shot,age,duration,clip}=cut
 const u=clamp(age/duration)
 const q=clip?.curve==='Linear'?u:clip?.curve==='Ease out'?ease(u):u*u*(3-2*u)
 const iw=v.videoWidth||v.naturalWidth||v.width,ih=v.videoHeight||v.naturalHeight||v.height
 const camera=clip?.camera
 const start=clip?.zoomFrom??(camera==='push'?100:camera==='pull'?128:shot.ramp==='brake'?114:102)
 const end=clip?.zoomTo??(camera==='push'?128:camera==='pull'?100:shot.ramp==='brake'?101:shot.ramp==='coast'?108:118)
 const move=clamp(1-age/.26)**3
 const whip=join==='whip'?move:0
 const push=join==='push'?move:0
 const zoom=Math.max(1,(start+(end-start)*q)/100*(p.artScale||100)/100)+whip*.32+push*.56+(join==='impact'?.12*move:0)
 const scale=Math.max(w/iw,h/ih)*zoom
 const width=iw*scale,height=ih*scale
 const focus=clip?.focus!=null?clip.focus/100:shot.focus
 const pan=camera==='left'?.22*(.5-q):camera==='right'?.22*(q-.5):shot.id===427?.08*(q-.5):shot.ramp==='coast'?.05*(q-.5):0
 const x=clamp(w*.5-width*(focus+pan)+whip*w*.14,w-width,0)
 const y=(h-height)*(camera==='rise'?1-q:.5+.07*(q-.5))
 c.drawImage(v,x,y,width,height)
 if(whip||push){
  c.save()
  for(let i=1;i<=5;i++){
   c.globalAlpha=.19-i*.016
   const s=1+i*.035*push
   c.drawImage(v,x*s+w*(1-s)*.5-whip*w*i*.02,y*s+h*(1-s)*.5,width*s,height*s)
  }
  c.restore()
 }
 return {x,y,width,height}
}
let grain
function finish(c,w,h,t,key,jolt,join){
 const [low,high,strength]=grades[key]
 c.save()
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,high);g.addColorStop(.82,low)
 c.globalCompositeOperation='soft-light';c.globalAlpha=.68;c.fillStyle=g;c.fillRect(0,0,w,h)
 c.globalCompositeOperation='source-over'
 c.fillStyle=low;c.globalAlpha=strength*.48;c.fillRect(0,0,w,h)
 const shade=c.createRadialGradient(w*.49,h*.44,70,w*.5,h*.45,Math.hypot(w,h)*.6)
 shade.addColorStop(0,'#0000');shade.addColorStop(1,'#000b')
 c.globalAlpha=1;c.fillStyle=shade;c.fillRect(0,0,w,h)
 if(!grain){
  grain=document.createElement('canvas');grain.width=grain.height=144
  const ctx=grain.getContext('2d'),tile=ctx.createImageData(144,144)
  let state=29
  for(let i=0;i<tile.data.length;i+=4){
   state=Math.imul(1664525,state)+1013904223|0
   tile.data[i]=tile.data[i+1]=tile.data[i+2]=state>>>24;tile.data[i+3]=255
  }
  ctx.putImageData(tile,0,0)
 }
 c.save()
 c.translate(-Math.floor(t*24)*61%288,-Math.floor(t*24)*89%288)
 c.scale(2,2);c.globalAlpha=key==='shore'?.09:.053
 c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w,h)
 c.restore()
 if(jolt>0){
  if(join==='impact'||join==='flash'||join==='fog'){
   c.globalCompositeOperation='screen'
   c.globalAlpha=jolt*(join==='fog'?.38:.55)
   c.fillStyle=join==='impact'?'#ff3917':paper;c.fillRect(0,0,w,h)
  }else if(join==='sun'){
   const flare=c.createRadialGradient(w*jolt,h*.4,1,w*jolt,h*.4,w*.85)
   flare.addColorStop(0,'#fff5c4');flare.addColorStop(.47,'#ff6b2c99');flare.addColorStop(1,'#e01b1300')
   c.globalCompositeOperation='screen';c.globalAlpha=jolt;c.fillStyle=flare;c.fillRect(0,0,w,h)
  }else if(join==='wipe'||join==='dissolve'||join==='fade'){
   c.fillStyle='#07090c';c.globalAlpha=join==='wipe'?1:jolt;c.fillRect(0,0,join==='wipe'?w*jolt:w,h)
  }
 }
 c.restore()
}
// The snowline in shot 427 is tracked from the actual sky/rock contrast.
// Draw lettering through this matte only on the original aerial take.
let matte
function sky(c,v,rect){
 if(!matte){
  const tmp=document.createElement('canvas');tmp.width=320;tmp.height=120
  matte=tmp.getContext('2d',{willReadFrequently:true})
 }
 matte.drawImage(v,0,0,320,120)
 const pixels=matte.getImageData(0,0,320,120).data
 c.beginPath();c.moveTo(rect.x,rect.y)
 for(let i=0;i<320;i++){
  let row=42
  for(;row<68;row++){
   const k=(row*320+i)*4
   if(pixels[k+2]-pixels[k]<12||pixels[k+2]<157)break
  }
  c.lineTo(rect.x+rect.width*i/320,rect.y+rect.height*row/120)
 }
 c.lineTo(rect.x+rect.width,rect.y);c.closePath();c.clip()
}
function fit(c,text,x,y,size,maxWidth,color,font,spacing=0){
 c.font=size+'px '+font+', Arial, sans-serif'
 c.letterSpacing=spacing+'px'
 c.fillStyle=color
 c.fillText(text,x,y,maxWidth)
}
function release(c,p,key,t,w,h,face,fade){
 const title=p.overlay||(!p.hideTitle&&p.title)
 if(!title&&!p.artist)return
 const end=p.length-t,late=end<Math.min(p.length*.25,2.35)
 const opening=t<Math.min(2,p.length*.24)
 if(!late&&!opening&&(p.format==='Lyric'||key!=='city'))return
 const artist=p.artist||'',name=title||artist
 const city=key==='city',intro=city&&!late
 const accent=p.color||paper
 c.save()
 c.textAlign='center';c.textBaseline='middle'
 c.globalAlpha=fade
 c.shadowColor='#000c';c.shadowBlur=7
 const y=clamp(p.textY!=null&&p.textY!==70?p.textY/100:.48,.24,.72)*h
 const size=clamp((p.textScale||100)/100,.65,1.35)
 if(intro){
  const bars=t/p.length
  if(bars<.145){
   c.translate(w*.47,h*.31)
   c.rotate(-.063)
   fit(c,(artist||name).toUpperCase(),0,0,Math.min(158,h*.14)*size,w*.76,paper,face)
  }else if(bars>.22&&bars<.47){
   // Reveal the title as if it were behind the downtown lights.
   c.translate(w*.47,y)
   c.rotate(-.055)
   const j=ease((bars-.22)/.049)
   c.beginPath();c.rect(-w*.46,-h*.24,w*.92,h*.48);c.clip()
   c.globalCompositeOperation='screen'
   fit(c,name.toUpperCase(),0,(1-j)*h*.37,Math.min(348,h*.34)*size,w*.86,accent,face)
   c.globalAlpha*=.8
   c.globalCompositeOperation='source-over'
   c.strokeStyle=paper;c.lineWidth=1.7
   c.strokeText(name.toUpperCase(),-4,(1-j)*h*.37-6,w*.86)
  }else if(bars>.59&&bars<.71&&p.date){
   fit(c,p.date,w*.47,h*.62,84,w*.75,paper,face,6)
  }
 }else{
  const lead=key==='shore'?name:name.toUpperCase()
  fit(c,lead,w*.48,y,Math.min(h*.16,158)*size,w*.81,paper,face)
  if(artist&&artist!==name)fit(c,artist.toUpperCase(),w*.48,y-129,32,w*.76,paper,'Arial',6)
  const copy=[p.cta,p.date].filter(Boolean).join('  /  ')
  if(late&&copy)fit(c,copy.toUpperCase(),w*.48,y+136,35,w*.77,accent,'Arial',3)
 }
 c.restore()
}
function words(c,p,line,time,key,cut,face,w,h,masked){
 const tokens=line.text.trim().split(/\s+/)
 const starts=line.wordTimes?.length===tokens.length?line.wordTimes:tokens.map((_,i)=>line.start+(line.end-line.start)*i/tokens.length)
 const current=starts.findLastIndex(s=>s<=time)
 if(current<0)return
 const strong=key==='express'||key==='city',mountain=key==='ridge',soft=key==='shore'
 const count=strong?4:6
 const first=Math.floor(current/count)*count
 const group=tokens.slice(first,first+count)
 const age=time-starts[first],rise=1-ease((age+.04)/.32)
 const accent=p.color||'#ffe9b6',ink=p.ink||paper
 const u=clamp(cut.age/cut.duration)
 const y=p.textY!=null&&p.textY!==70?p.textY/100:masked?.438-.031*u:cut.shot.anchor
 const side=p.align==='left'?.095:p.align==='right'?.855:.475
 const anchor=clamp(y,.22,.72)*h
 if(soft){
  c.save()
  const light=cut.shot.id===50
  const shadow=c.createLinearGradient(0,anchor-h*.19,0,anchor+h*.19)
  shadow.addColorStop(0,'#150e1500')
  shadow.addColorStop(.5,light?'#150e15b0':'#150e155e')
  shadow.addColorStop(1,'#150e1500')
  c.fillStyle=shadow;c.fillRect(0,anchor-h*.19,w,h*.38)
  c.restore()
 }
 const align=p.align==='left'||p.align==='right'?p.align:'center'
 c.save()
 c.textBaseline='middle';c.textAlign='left'
 const main=clamp((p.textScale||100)/100,.65,1.35)
 const cap=strong||mountain
 const fontSize=Math.min(h*.149,soft?99:mountain?208:191)*main
 const lines=[]
 if(strong&&group.length>1){
  const n=key==='city'?1:group.length-1
  lines.push([0,n],[n,group.length])
 }else if(group.join(' ').length>18&&group.length>1){
  const n=Math.ceil(group.length/2);lines.push([0,n],[n,group.length])
 }else lines.push([0,group.length])
 const step=Math.min(h*.122,fontSize*(soft?1.02:.79))
 const full=lines.length===1
 c.shadowColor='#030408da';c.shadowBlur=soft?9:5;c.shadowOffsetY=2
 for(const [i,[lo,hi]] of lines.entries()){
  c.save()
  const parts=group.slice(lo,hi).map(s=>cap?s.toUpperCase():s)
  const hot=strong&&i===Number(key==='express')
  const px=strong&&!full&&!hot?fontSize*.49:fontSize
  c.font=px+'px '+face+', Arial, sans-serif'
  c.letterSpacing=mountain?1+rise*6+'px':strong?'0px':'-.6px'
  const gap=c.measureText(' ').width,spans=parts.map(s=>c.measureText(s).width)
  const width=spans.reduce((a,b)=>a+b,0)+gap*(parts.length-1)
  const scale=Math.min(1,w*.79/Math.max(1,width))
  const dx=key==='express'?-rise*118:soft?(u-.5)*20:0
  const baseX=align==='center'?w*side-width*scale/2:align==='left'?w*side:w*side-width*scale
  const baseY=anchor+(i-(lines.length-1)/2)*step+(strong?0:rise*24)
  c.translate(baseX+dx,baseY)
  if(key==='city')c.transform(1,-.036,-.09,1,0,0)
  c.scale(scale,1)
  if(strong){
   c.beginPath();c.rect(-15,-px*.65,width+30,px*1.3);c.clip()
  }
  let x=0
  for(let j=0;j<parts.length;j++){
   const k=first+lo+j,now=k===current,elapsed=time-starts[k]
   const advance=ease((age-j*.027+(starts[first]<.1?.22:0))/.18)
   const glyph=parts[j]
   c.save()
   c.globalAlpha=(soft&&k>current?.76:1)*clamp((line.end-time)/.07)
   c.fillStyle=hot||now&&p.highlight!=='Line'?accent:ink
   if(soft&&now)c.font='italic '+px+'px '+face+', Georgia, serif'
   if(mountain&&masked)c.shadowBlur=0
   const bump=strong&&now?8*Math.exp(-elapsed*11):0
   c.fillText(glyph,x,(strong?(1-advance)*px*.91:0)-bump,spans[j]+.5)
   c.restore()
   x+=spans[j]+gap
  }
  c.restore()
 }
 c.restore()
}
export function musicEdit(c,p,time,w,h,f,pulse){
 const {score,cut,v,tail}=f,key=score.direction
 const t=time-p.start,clip=cut.clip
 const join=cut.n?(clip?.transition||cut.shot.join):'cut'
 const duration=clip?.transition?(p.transitionMs||260)/1000:join==='sun'||join==='fog'?.48:.18
 const jolt=clamp(1-cut.age/duration)**2
 const rect=shoot(c,v,p,cut,w,h,join,pulse)
 if(tail){
  c.save();c.globalAlpha=tail.opacity*tail.opacity*(3-2*tail.opacity)
  shoot(c,tail.prev,p,tail.last,w,h,'cut',0);c.restore()
 }
 finish(c,w,h,t,key,jolt,tail&&join==='dissolve'?'blend':join)
 const face=p.font&&p.font!=='Auto'?p.font:'nt-'+score.font
 const line=p.format==='Lyric'&&p.lines?.find(l=>l.start<=time&&time<l.end&&l.text.trim())
 const masked=cut.shot.id===427&&v.ready&&!clip?.visual
 const ending=p.length-t
 if(line){
  c.save()
  if(masked&&(p.textY??70)===70)sky(c,v,rect)
  words(c,p,line,time,key,cut,face,w,h,masked)
  c.restore()
 }else{
  const endCard=ending<Math.min(p.length*.25,2.35)
  if(endCard&&key==='city'){c.fillStyle='#06040499';c.fillRect(0,0,w,h)}
  release(c,p,key,t,w,h,face,ease(Math.min(t,ending)/.22))
 }
}
