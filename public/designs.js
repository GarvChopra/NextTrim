import {lyricFilm} from './lyric-films.js'
import {musicEdit} from './cut-frame.js'
import {filmFrame} from './cinema.js'
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3
const {sin,cos,PI}=Math
const ink='#101015',paper='#fff7df'
const grades={Cinema:'#001b35',Romance:'#622322',Anime:'#202069',Street:'#171017',Vintage:'#693c16',Noir:'#04172b',Editorial:'#181020','Pop & indie':'#63262c'}
const scratch=new WeakMap()
function animation(c,kind,phase,w,h,accent){
 if(phase>=1)return
 const a=1-ease(phase)
 c.save();c.globalAlpha=a
 if(kind==='fade'||kind==='wash'||kind==='flash'){
  c.fillStyle=kind==='fade'?ink:kind==='wash'?accent:paper;c.fillRect(0,0,w,h)
 }else if(kind==='iris'){
  c.fillStyle=ink;c.beginPath();c.rect(0,0,w,h);c.arc(w/2,h/2,Math.hypot(w,h)*(1-a)*.55,0,2*PI);c.fill('evenodd')
 }else if(kind==='split'||kind==='shutter'){
  c.fillStyle=ink
  for(let j=0;j<6;j++)c.fillRect(j%2?w*(1-a):0,j*h/6,w*a,h/6+1)
 }else{
  c.fillStyle=kind==='wipe'?accent:ink;c.fillRect(0,0,w*a,h)
 }
 c.restore()
}
function photography(c,f,p,t,w,h,beat){
 const {cut:{n,shot,age,duration},v,entry}=f
 const u=clamp(age/duration),genre=entry.genre,frame=shot.mask,flip=n%2?1:-1
 const anime=genre==='Anime',retro=genre==='Vintage',noir=genre==='Noir',street=genre==='Street'
 const id=Number(p.design.slice(3)),punch=(p.intensity??68)/68
 const fill=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 // Rotoscope-style stepped color and contour lines derived from the decoded footage.
 let src=v
 if(anime||noir||street||retro){
  let small=scratch.get(c)
  if(!small){small=document.createElement('canvas');scratch.set(c,small)}
  const width=anime?Math.min(1100,Math.max(510,c.canvas.width)):Math.min(1280,Math.max(640,c.canvas.width))
  const height=Math.min(1920,Math.round(width*(v.videoHeight||v.height)/(v.videoWidth||v.width)))
  if(small.width!==width||small.height!==height){small.width=width;small.height=height}
  const a=small.getContext('2d',{willReadFrequently:anime})
  a.filter=anime?'saturate(155%) contrast(122%)':retro?'sepia(34%) contrast(112%)':noir?'grayscale(70%) contrast(136%) brightness(78%)':id%2?'grayscale(85%) contrast(142%)':'contrast(129%)'
  a.drawImage(v,0,0,width,height)
  if(anime){
   const img=a.getImageData(0,0,width,height),px=img.data
   for(let j=0;j<px.length;j+=4){
    const edge=Math.abs(px[j+1]-px[j+5])+Math.abs(px[j+1]-px[j+width*4+1])
    if(edge>66){px[j]=25;px[j+1]=22;px[j+2]=52}
    else{px[j]=(px[j]&224)+21;px[j+1]=(px[j+1]&224)+12;px[j+2]=(px[j+2]&224)+30}
   }
   a.putImageData(img,0,0)
  }
  src=small
 }
 const clip=f.cut.clip||{},cam=clip.camera
 const eased=clip.curve==='Linear'?u:clip.curve==='Ease out'?ease(u):u*u*(3-2*u)
 const zoom=(p.artScale||100)/100*((clip.zoomFrom??100)*(1-eased)+(clip.zoomTo??100)*eased)/100*(cam==='push'?1+.2*u:cam==='pull'?1.2-.2*u:1)
 function photo(x=0,y=0,W=w,H=h,m=1,pan=.5,mirror=false){
  const sw=src.videoWidth||src.width,sh=src.videoHeight||src.height
  const k=Math.max(W/sw,H/sh)*Math.max(1,zoom*m*(1.05+.09*(n%2?u:1-u)+beat*(street?.06:.012)*punch))
  const ix=clamp((clip.focus!=null?clip.focus/100:pan)+(cam==='left'?-1:cam==='right'?1:flip)*(u-.5)*(cam?.4:.14)),iy=cam==='rise'?.85-.7*u:.5+.19*sin(id*.8+n+u)
  c.save();c.beginPath();c.rect(x,y,W,H);c.clip()
  if(mirror){c.translate(x*2+W,0);c.scale(-1,1)}
  c.drawImage(src,x+(W-sw*k)*ix,y+(H-sh*k)*iy,sw*k,sh*k)
  c.restore()
 }
 const matte=frame==='card'||frame==='inset'&&genre==='Editorial'?paper:ink
 fill(0,0,w,h,matte)
 function rounded(x,y,W,H,r){c.beginPath();c.roundRect(x,y,W,H,r);c.clip()}
 switch(frame){
 case 'scope':photo(0,h*.087,w,h*.826);break
 case 'twin':{
  const s=w>h
  for(let j=0;j<2;j++)photo(s?j*w*.506:0,s?0:j*h*.506,s?w*.494:w,s?h:h*.494,j?1.42:1,.34+j*.33)
  break
 }
 case 'mirror':photo(0,0,w/2,h,1,.37);photo(w/2,0,w/2,h,1,.37,true);break
 case 'inset':case 'card':{
  c.save();c.translate(w/2,h/2);c.rotate(frame==='card'?-.07+.025*u:0)
  photo(-.414*w,-.402*h,w*.828,h*.711)
  c.restore();break
 }
 case 'crop':photo(0,0,w,h*.71);fill(0,h*.71,w,6,p.color);break
 case 'pier':photo(w*.25,0,w*.68,h);photo(0,0,w*.2,h,1.6,.16);break
 case 'orbit':case 'oval':{
  if(frame==='orbit'){photo();fill(0,0,w,h,'#0d071dc9')}
  c.save();c.beginPath();c.ellipse(w*.5,h*.48,frame==='oval'?w*.39:420,frame==='oval'?h*.411:420,0,0,PI*2);c.clip();photo(0,0,w,h,1.12);c.restore();break
 }
 case 'frame':case 'tv':case 'film':{
  c.save();rounded(w*.058,h*.068,w*.884,h*.864,frame==='tv'?120:36)
  photo(w*.058,h*.068,w*.884,h*.864)
  if(frame==='tv')for(let y=0;y<h;y+=7)fill(0,y,w,2,'#08031866')
  c.restore()
  if(frame==='film')for(let j=-1;j<h/88+1;j++)for(const x of [w*.018,w*.958])fill(x,j*88+(t*44)%88,w*.024,43,paper)
  break
 }
 case 'contact':for(let j=0;j<6;j++){const k=w>h?3:2;photo(j%k*w/k,Math.floor(j/k)*h*k/6,w/k-10,h*k/6-10,1+j*.12,.15*j)}break
 case 'window':case 'blind':case 'rails':case 'speed':{
  photo()
  const count=frame==='window'?3:frame==='blind'?8:frame==='speed'?15:5
  for(let j=0;j<count;j++){
   const x=((j/count+t*(frame==='speed'?.87:.08))%1)*w
   if(frame==='blind')fill(0,x*h/w,w,53,'#0905196c')
   else if(frame==='rails')photo(x,0,32,h,1.4,j/count)
   else fill(x,0,frame==='window'?36:6,h,frame==='window'?'#0b0a16bb':'#fffceb55')
  }
  break
 }
 case 'tear':case 'panel':case 'comic':{
  photo()
  c.save();c.beginPath();c.moveTo(-5,0)
  for(let j=0;j<=45;j++)c.lineTo(w*(.23+.33*j/45)+(frame==='tear'?17*sin(j*85):0),h*j/45)
  c.lineTo(0,h);c.closePath();c.lineWidth=20;c.strokeStyle=paper;c.stroke();c.clip()
  photo(0,0,w*.62,h,1.5,.24,frame==='comic');c.restore()
  if(frame==='comic'){fill(.57*w,.07*h,w*.37+12,h*.27+12,paper);photo(.57*w+6,.07*h+6,w*.37,h*.27,1,.83)}
  break
 }
 case 'slats':for(let j=0;j<4;j++)photo(j*w/4,0,w/4-7,h,1+j*.18,j*.3);break
 case 'dip':photo(0,0,w,h*.67);photo(0,h*.68,w,h*.32,1.65,.5,true);break
 case 'bars':photo();for(let j=0;j<4;j++)photo(0,h*(.1+j*.25),w,h*.06,1.45,.2*j);break
 case 'gate':photo();fill(0,0,w*(.22-.17*u),h,ink);fill(w*(.78+.17*u),0,w*.23,h,ink);break
 case 'horizon':photo();photo(0,h*.62,w,h*.38,1.6);fill(0,h*.62,w,3,paper);break
 case 'ticket':photo(0,h*.17,w,h*.66);for(let j=0;j<w;j+=32)fill(j,h*.86,14,3,p.color);break
 case 'map':photo();fill(0,0,w*.27,h,'#03061499');photo(w*.055,h*.08,w*.248,h*.24,1.4,.3);break
 default:photo()
 }
 fill(0,0,w,h,grades[genre]+(noir?'5e':'30'))
 const shade=c.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#09081733');shade.addColorStop(.4,'#0303111e');shade.addColorStop(1,'#0904138a')
 fill(0,0,w,h,shade)
 if(retro||frame==='tear'){
  const k=Math.floor(t*14)
  for(let j=0;j<28;j++)fill(w*(.5+.49*sin(j*23+k)),h*(.5+.49*cos(j*43-k)),1+j%4,2,'#fffce977')
  if(k%8<3)fill(w*(.7+.12*sin(k)),0,2,h,'#fff1d752')
  const g=c.createLinearGradient(0,0,w*.39,0)
  g.addColorStop(0,'#ff551b6c');g.addColorStop(1,'#ff5a1900')
  fill(0,0,w,h,g)
 }
 if(n>0&&clip.transition!=='cut')animation(c,clip.transition==='dissolve'?'fade':clip.transition||f.score.cut,age/Math.min(.32,duration*.35),w,h,p.color)
}

// Each line defines type blocking, baseline and entrance. Coordinates use the short edge.
const directions=[
 ['platform',.72,112,'track'],['tide',.51,91,'rise'],['route',.65,100,'stamp'],['split',.58,119,'float'],
 ['sign',.49,123,'neon'],['spine',.45,94,'fold'],['letter',.55,120,'pen'],['alarm',.66,145,'slam'],
 ['exchange',.5,74,'track'],['orbit',.5,82,'spread'],
 ['diagonal',.59,120,'pen'],['sky',.32,116,'float'],['caption',.72,83,'rise'],['dash',.46,144,'track'],
 ['vertical',.52,81,'fold'],['garland',.6,102,'float'],['date',.67,65,'stamp'],['burst',.55,139,'slam'],
 ['poster',.5,168,'slam'],['ticker',.67,152,'track'],['stop',.64,76,'stamp'],['echo',.5,153,'slam'],
 ['paste',.47,130,'fold'],['chrome',.51,128,'neon'],['receipt',.54,92,'stamp'],['block',.5,167,'track'],
 ['stack',.47,132,'rise'],['ink',.55,126,'pen'],['sun',.44,134,'spread'],['post',.68,111,'pen'],
 ['duet',.5,93,'fold'],['bloom',.5,125,'float'],['note',.55,69,'stamp'],['memory',.55,114,'pen'],
 ['home',.53,121,'pen'],['sub',.72,62,'stamp'],['flick',.53,94,'rise'],['holiday',.52,121,'float'],
 ['lab',.64,104,'track'],['jot',.54,119,'pen'],
 ['cover',.55,135,'fold'],['proof',.48,68,'stamp'],['issue',.54,153,'track'],['scissor',.52,157,'slam'],
 ['border',.47,91,'spread'],['fashion',.49,130,'rise'],
 ['signal',.58,60,'stamp'],['veil',.56,99,'spread'],['evidence',.67,89,'track'],['radio',.45,123,'fold'],
 ['sink',.53,136,'slam'],['catalog',.57,78,'float'],
 ['soda',.51,155,'slam'],['pencil',.46,132,'pen'],['road',.52,116,'track'],['club',.51,120,'neon'],
 ['sticker',.52,139,'fold'],['zine',.52,124,'stamp'],['stereo',.49,141,'slam'],['credits',.48,97,'float']
]
function lyrics(c,p,f,time,w,h,beat){
 const id=+p.design.slice(3),[style,base,nominal,move]=directions[id]
 // Keep the same film and typography when changing the teaser copy.
 const teaser=['Audio','Release','Cinematic'].includes(p.format)
 let line
 if(teaser){
  if(p.hideTitle)return
  const fraction=(time-p.start)/p.length
  if(p.format==='Cinematic'&&fraction<.7)return
  const cards=p.format==='Release'?[p.artist,p.title,p.date||p.link]:p.format==='Audio'?[p.title,p.artist]:[p.title]
  const captions=cards.filter(Boolean)
  const start=p.start+(p.format==='Cinematic'?.7:0)*p.length
  const span=(p.start+p.length-start)/(captions.length||1)
  const index=Math.max(0,Math.min(captions.length-1,Math.floor((time-start)/span)))
  line={text:captions[index]||f.entry.title,start:start+index*span,end:start+(index+1)*span}
 }else line=p.lines?.find(l=>time>=l.start&&time<l.end)
 const intro=!line&&(!p.lines?.length||time<p.lines[0].start)
 if(!line&&(!intro||p.hideTitle))return
 const phrase=(line?.text||p.title||f.entry.title).trim()
 if(!phrase)return
 const start=line?.start??p.start,end=line?.end??p.start+p.length
 const words=phrase.split(/\s+/),N=words.length
 const stamps=line?.wordTimes?.length===N?line.wordTimes:words.map((_,j)=>start+(end-start)*j/N)
 const active=stamps.findLastIndex(t=>t<=time)
 if(active<0)return
 const a=p.color,white=p.ink||'#fff7e7'
 const face=p.font&&p.font!=='Auto'?p.font:'nt-'+f.score.font
 const cap=['anton','bebasneue','barlowcondensed'].includes(f.score.font)
 const contains=(...keys)=>keys.includes(style)
 const left=contains('platform','route','letter','spine','stop','receipt','lab','issue','border','evidence','catalog','road','pencil')
 const single=contains('burst','alarm','echo','block','lab','stereo','radio','scissor','flick','soda')
 const count=single?1:contains('poster','stack','ticker','cover','exchange','duet','sticker','zine','split','paste','fashion','vertical','sky','dash')?2:3
 const rows=single?1:Math.min(3,Math.ceil(N/count))
 const size=Math.min(230,nominal*(p.textScale||100)/100,h*.56/rows)
 const step=size*(cap?1.09:1.18)
 const x=left?w*.105:w*.5,y=Math.max(step*rows*.55+24,Math.min(h-step*rows*.55-24,h*base))
 const progress=ease((time-start)/.42),open=clamp((time-start)*6)
 const rule=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function tag(text,x,y,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=white;c.font='25px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,0,w*.62);c.restore()
 }
 const number=String(f.cut.n+1).padStart(2,'0'),clock=new Date(Math.max(0,time)*1000).toISOString().slice(14,19)
 const byline=p.artist||p.title||''
 switch(style){
 case 'platform':rule(x,y-step*rows*.55-22,w*.27*progress,5,a);tag(number,w*.84,h*.2);break
 case 'tide':rule(w*.25,y+step*rows*.6,w*.5*progress,2,a);break
 case 'route':tag(clock,w*.19,h*.16);rule(x-24,y-step*rows/2,4,step*rows,a);break
 case 'split':tag(byline,w*.5,h*.22);break
 case 'spine':case 'vertical':case 'border':tag(byline,w*.92,h*.5,-PI/2);rule(w*.87,h*.19,2,h*.62*progress,a);break
 case 'exchange':case 'duet':rule(0,h*.5,w,2,a);break
 case 'orbit':case 'sun':tag(byline,w*.5,h*.76);break
 case 'caption':case 'sub':rule(0,y-step*rows*.57,w,step*rows*1.14,'#0a0b1377');break
 case 'date':case 'evidence':tag(clock+'  /  '+number,w*.5,h*.19);break
 case 'ticker':case 'receipt':case 'lab':tag(number+'   /   '+clock,w*.25,h*.17);rule(w*.1,h*.21,w*.8,4,a);break
 case 'stop':rule(x-28,y-step*rows*.59,w*.83,step*rows*1.18,'#090908eb');break
 case 'home':case 'jot':case 'post':tag(byline,w*.5,h*.82);break
 case 'proof':case 'catalog':case 'issue':tag(number,w*.81,h*.13);tag(byline,w*.5,h*.84);break
 case 'signal':rule(w*.5-40,h*.34,80*open,4,a);break
 case 'credits':tag(byline,w*.5,y+rows*step*.58+25);break
 }
 const list=single?[Math.max(0,active)]:words.map((_,i)=>i)
 const per=Math.ceil(list.length/rows)
 for(let r=0;r<rows;r++){
  const ids=list.slice(r*per,r*per+per)
  if(!ids.length)continue
  const lineY=(r-(rows-1)/2)*step
  const hero=contains('stack','cover','poster','fashion','issue','sky')&&r===Math.floor(rows/2)
  const px=size*(hero?1.17:contains('stack','cover','poster','fashion','issue','sky')?.76:1)
  c.font=px+'px "'+face+'",sans-serif'
  const names=ids.map(j=>cap||contains('stack','cover','signal','proof','sun')?words[j].toUpperCase():words[j])
  const widths=names.map(str=>c.measureText(str).width),gap=px*(move==='spread'?.42:.24)
  const length=widths.reduce((s,v)=>s+v,0)+gap*(ids.length-1)
  const available=contains('spine','border','vertical')?w*.69:w*.77
  const fit=Math.min(1,available/Math.max(1,length))
  c.save();c.translate(x,y+lineY)
  if(contains('sign','diagonal','holiday','chrome','club','ink','zine'))c.rotate(-.103)
  if(contains('paste','jot','sticker','scissor','pencil'))c.rotate((r%2?1:-1)*.055)
  if(contains('exchange','duet','split','paste','dash','zine')&&rows>1)c.translate((r%2?1:-1)*w*.058,0)
  if(contains('dash','ticker','road'))c.transform(1,0,-.19,1,0,0)
  if(contains('sink'))c.translate(0,32*progress)
  if(style==='garland')c.rotate(.061*sin(time+r))
  if(style==='stereo')c.translate((r%2?1:-1)*46*beat,0)
  if(style==='chrome')c.transform(1,-.07,.18,1,0,0)
  if(style==='bloom')c.scale(.88+.12*progress,.88+.12*progress)
  if(style==='memory')c.translate(0,28*cos(time*.7))
  if(style==='tide')c.translate(20*sin(time*1.8),0)
  if(style==='signal')c.translate(8*sin(Math.floor(time*16)),0)
  c.scale(fit,1)
  let pos=left?0:-length/2
  const strip=contains('poster','sticker','paste','zine','proof','block','scissor','caption')
  if(strip)rule(pos-14,-px*.5,length+28,px,contains('poster','scissor','block')?ink:r%2?a:paper)
  for(let k=0;k<ids.length;k++){
   const j=ids[k],hot=j===active,at=stamps[j],arrive=ease((time-at)/Math.max(.04,Math.min(.24,(end-start)/N*.55)))
   const bright=move==='pen'||move==='stamp'||single||contains('note','dash','pencil')
   if(time>=at||!bright){
    const str=names[k],cw=widths[k],accent=hot||hero
    c.save();c.translate(pos+cw/2,0)
    c.textBaseline='middle';c.textAlign='center'
    c.fillStyle=strip&&!contains('poster','scissor','block')?ink:accent?a:white
    c.globalAlpha=(time<at?.69:1)*(bright?1:.4+.6*open)
    if(!strip){c.shadowColor='#080815';c.shadowBlur=8*Math.min(c.canvas.width,c.canvas.height)/1000;c.shadowOffsetY=2}
    const motion=hot?1-arrive:0
    if(move==='track')c.translate(-px*(.24*motion+.34*(1-progress)),0)
    if(move==='rise'||move==='float')c.translate(0,px*(.24*motion+.3*(1-progress))+(move==='float'?7*sin(time*2+j):0))
    if(move==='fold')c.scale(1,1-motion*.82)
    if(move==='slam'){const k=1+.17*motion+.026*beat;c.scale(k,k)}
    if(move==='spread')c.translate((k-ids.length/2)*px*.16*(1-progress),0)
    if(style==='burst')c.rotate(.089*sin(active*5))
    if(style==='garland')c.translate(0,24*cos(k*1.2+time))
    if(style==='holiday')c.rotate(.085*sin(k*1.8))
    if(style==='jot')c.rotate(.07*cos(j*3+Math.floor(time*6)))
    if(style==='pencil')c.translate(0,3*sin(j+Math.floor(time*7)))
    if(style==='veil')c.globalAlpha*=.6+.4*open
    if(style==='sun')c.translate(0,54*(1-progress))
    if(move==='neon'){c.shadowColor=a;c.shadowBlur=c.canvas.width*.021;c.fillStyle=hot?white:a}
    if(move==='pen'){c.beginPath();c.rect(-cw*.63,-px,Math.max(.06,arrive)*cw*1.3,px*2);c.clip()}
    if(contains('echo','stereo','radio','burst','chrome','soda','veil','club','ticker','alarm','sink')){
     c.strokeStyle=a;c.lineWidth=2
     if(contains('echo','stereo','radio','ticker','alarm')){
      c.strokeText(str,0,-px);c.strokeText(str,0,px)
     }else c.strokeText(str,6+beat*8,6)
    }
    if(contains('signal','ink','letter','date','pencil','receipt','route','border')&&hot){
     const color=c.fillStyle
     rule(-cw/2,.51*px,cw*arrive,4,a);c.fillStyle=color
    }
    if(strip&&hot){const textColor=c.fillStyle;rule(-cw/2,px*.45,cw*arrive,px*.055,textColor);c.fillStyle=textColor}
    c.fillText(str,0,0)
    c.restore()
   }
   pos+=widths[k]+gap
  }
  c.restore()
 }
}
export function renderDesign(canvas,p,time,images={}){
 const f=filmFrame(p,time,images)
 if(!f)return
 const c=canvas.getContext('2d'),unit=Math.min(canvas.width,canvas.height)/1000
 const w=canvas.width/unit,h=canvas.height/unit
 const offset=(p.beatOffset||0)/1000,last=p.analysis?.beats?.findLast(t=>t<=time-offset)
 const pulse=Math.exp(-8*(time-offset-(last??-10)))
 c.save()
 try{
  c.setTransform(unit,0,0,unit,0,0)
  if(typeof f==='string'){
   c.fillStyle=ink;c.fillRect(0,0,w,h);c.fillStyle=paper;c.font='38px Arial';c.textAlign='center';c.fillText(f,w/2,h/2,w*.92);return 0
  }
  if(f.entry.genre==='Lyric films'){lyricFilm(c,p,time,w,h,f,pulse);return pulse}
  if(f.score.direction){musicEdit(c,p,time,w,h,f,pulse);return pulse}
  photography(c,f,p,time,w,h,pulse)
  lyrics(c,p,f,time,w,h,pulse)
 }finally{c.restore()}
 return pulse
}
