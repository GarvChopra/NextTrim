import {renderPromo} from './promo-frame.js'
import {verseFrame} from './verse.js'
import {filmPlan} from './cinema.js'
import {renderDesign} from './designs.js'
import {editionFrame} from './editions.js'
import {beatGrid,musicFrame} from './storyframe.js'
import {reels,reel} from './reels.js'
import {mediaPlan,drawMedia} from './cut-track.js'
import {paintLayers} from './layers.js'
// Absolute-time scene choreography shared by playback and export.
export const worlds=['Melancholic','Cyberpunk','Romantic','Fantasy','Action','Atmospheric','Lo-fi']
const backgrounds=['moon','neon','dawn','mist','fire','traveler','rain','city','concert','eclipse','ridge','cover'],art=[]
let pending
export function preload(){
 return pending??=Promise.all(backgrounds.map(async(name,i)=>{
  const img=new Image()
  img.src='/'+name+(i===5?'.webp':'.jpg')
  await img.decode()
  art[i]=img
 })).catch(error=>{pending=null;throw error})
}
const tau=2*Math.PI,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**4
const palettes=['#80cbff','#fe49af','#ffd2bb','#7bffe8','#ff6535','#80ffe1','#ffca91']
const environments=['ocean','city','sky','mountains','tunnel','orbit']
const modes=['Cinematic','Minimal editorial','Dreamy','Energetic','Vintage film','Futuristic','Experimental typography']
export function emotion(text){
 if(/lo[ -]?fi|jazz|study|chill|café/i.test(text))return 6
 if(/ambient|atmospheric|aurora|mist|fog|haze/i.test(text))return 5
 if(/burn|fight|fire|rage| दौड़|आग|तूफ़ान|war\b|storm|run\b|shatter/i.test(text))return 4
 if(/city|neon|lightning|electric|midnight|शहर|nightlife/i.test(text))return 1
 if(/tear|lost|rain|gone|alone|cold|pain|broken|empty|दर्द|याद|तन्हा/i.test(text))return 0
 if(/love|heart|sun|warm|kiss|gold|प्यार|दिल|रोशनी|morning/i.test(text))return 2
 if(/star|dream|fly|sky|cloud|magic|सपने|आसमान/i.test(text))return 3
 return -1
}
export function plan(p){
 if(p.timeline?.[0]?.main)return mediaPlan(p)
 if(p.design){const film=filmPlan(p);if(film?.length)return film}
 const grid=beatGrid(p),a=p.analysis,start=p.start,end=start+p.length
 const edges=[start]
 for(let i=1;i<4;i++){
  const target=start+p.length*i/4,radius=p.length*.078
  const beats=grid.filter(b=>Math.abs(b-target)<radius)
  const score=b=>{const f=Math.round(b*50);return (a.onsets[f]||0)*.4+(a.energy[f]||0)*.2+(a.transitions?.some(x=>Math.abs(b-x)<.23)?.25:0)-.35*Math.abs(b-target)/radius}
  edges.push(beats.sort((x,y)=>score(y)-score(x))[0]??target)
 }
 edges.push(end)
 let previous=-1
 const baseScenes=edges.slice(0,-1).map((at,i)=>{
  const next=edges[i+1],lines=p.lines.filter(l=>l.start<next&&l.end>at)
  const cue=emotion(lines.map(l=>l.text).join(' '))
  const energy=a.energy.slice(Math.floor(at*50),Math.ceil(next*50))
  const mean=energy.reduce((x,y)=>x+y,0)/Math.max(1,energy.length)
  const ai=p.pack?.scenes?.[i]
  const primary=Math.max(0,worlds.indexOf(p.anime))
  const base=ai?environments.indexOf(ai.environment)%5:cue
  const alt=[[1,3],[4,0],[3,0],[2,0],[1,3],[0,3],[2,1]][primary]
  const variation=Math.max(0,Math.floor(p.variations?.[i]||0))
  let chosen=i===0||i===3?primary:base>=0&&base!==primary?base:alt[i-1]
  if(i===2&&chosen===previous)chosen=alt.find(v=>v!==previous)
  previous=chosen
  const world=(chosen+variation*3)%worlds.length
  const offset={Audio:0,Lyric:2,Release:3,Cinematic:1}[p.format]
  const hint=[p.genre,p.mood,p.style].join(' ')
  const sequence=/rap|hip.?hop|trap/i.test(hint)?[1,4,5,1]:/electro|futur|techno/i.test(hint)?[5,4,1,5]:/sad|melanch|romantic|dream/i.test(hint)?[0,3,2,0]:null
  const index=ai?environments.indexOf(ai.environment):sequence?.[i]??(Math.round(mean*10)+i+offset+Math.floor(a.bpm/10))%6
  return {at,next,world,mean,cue,ai,variation,environment:environments[(index+variation)%6]}
 })
 // Split the four story beats into independently editable shots, retaining the provider's arc.
 const density=p.pace==='Slow'?[1,1,2,1]:p.pace==='Fast'||p.length>=24?[2,3,4,2]:[2,2,2,1]
 const auto=[]
 for(const [source,scene] of baseScenes.entries()){
  const span=scene.next-scene.at
  const count=Math.min(density[source],Math.max(1,Math.floor(span/.86)))
  let last=scene.at
  for(let j=1;j<=count;j++){
   const target=scene.at+span*j/count
   const nearby=grid.filter(x=>Math.abs(x-target)<Math.min(.24,span/count*.24))
   const boundary=j===count?scene.next:nearby.sort((x,y)=>Math.abs(x-target)-Math.abs(y-target))[0]??target
   auto.push({source,weight:(boundary-last)/p.length,image:auto.length,part:j-1})
   last=boundary
  }
 }
 const sequence=p.timeline?.length?p.timeline:auto
 const style=p.mode||'Hybrid montage'
 const anime=style==='Atmospheric anime'||p.style==='Anime Cinematic'
 const night=/rain|city|street|neon/i.test([p.instructions,p.setting,p.mood,p.atmosphere].join(' '))
 const warm=/love|romantic|sunset|gold|warm/i.test([p.mood,p.instructions,p.grade].join(' '))
 const plates=night?['rain','Night express','neon','city','Paper lanterns','Signal towers','moon']:warm?['dawn','Paper lanterns','ridge','Solar tide','mist','Firefly garden','fire']:['moon','Blue hour','concert','Deep space','city','Solar tide','ridge']
 let cursor=start
 return sequence.map((clip,index)=>{
  const at=cursor
  cursor=index===sequence.length-1?end:cursor+clip.weight*p.length
  const original=baseScenes[clip.source]
  const variation=clip.variation??original.variation
  const delta=variation-original.variation
  const world=(original.world+3*delta+worlds.length*100)%worlds.length
  const role=index===0?'Hook':index===sequence.length-1?'Signature':index===sequence.length-2?'Callout':clip.source===0?'Atmosphere':clip.source===1?(clip.part?'Pulse':'Verse'):clip.part?'Montage':'Chorus'
  const seed=Math.floor(a.bpm+baseScenes[0].mean*19+Math.max(0,worlds.indexOf(p.anime)))
  const aiPlate={ocean:'Polar sea',city:'city',sky:'dawn',mountains:'ridge',tunnel:'Prism corridor',orbit:'Deep space'}[original.ai?.environment]
  const abstract=reels[(seed+index*5+variation)%reels.length][0]
  let visual=style==='Cinematic abstract'?reels[6+(index*5+variation)%9][0]
   :style==='Music visualizer'?reels[9+(seed+index+variation)%6][0]
   :aiPlate&&!clip.part&&!variation?aiPlate
   :anime&&!night&&!clip.part&&!variation?'illustration'
   :clip.part&&!night&&!warm?abstract:plates[(index+variation+(night||warm?0:seed))%plates.length]
  if(p.setting&&p.setting!=='automatic'&&(!index||p.fixBackdrop)&&!variation)visual=p.setting
  visual=clip.visual||visual
  return {...original,source:clip.source,at,next:cursor,clip,variation,world,visual,role}
 })
}
let cached,key
let renderVoice
export async function loadVoiceCut(){
 const voice=await import('./voice-cut.js')
 renderVoice=voice.drawVoice
 return voice
}
export function draw(canvas,p,time,images={}){
 if(canvas.id==='preview')canvas.titleAreas=[]
 const title=p.hideTitle?'':p.title
 const c=canvas.getContext('2d'),unit=Math.min(canvas.width,canvas.height)
 const W=canvas.width/unit,H=canvas.height/unit,X=W/2,Y=H/2
 const a=p.analysis,t=Math.max(0,time-p.start),anime=p.style==='Anime Cinematic',style=modes.indexOf(p.style)
 if(p.timeline?.[0]?.main&&p.marketTemplate!=='voice-cut'){
  drawMedia(c,p,time,images)
  paintLayers(c,p,t,images,0)
  return
 }
 if(p.marketTemplate?.startsWith('t-verse-')&&p.format==='Lyric'){
  verseFrame(c,p,time)
  paintLayers(c,p,t,images,0)
  return
 }
 if(p.design){
  const pulse=renderDesign(canvas,p,time,images)
  if(pulse!==undefined){paintLayers(c,p,t,images,pulse);return}
 }
 const cache=[p.beatOffset,p.arrangement,p.instructions,p.grade,p.setting,p.mode,p.pace,p.fixBackdrop,p.atmosphere,a,p.timeline,p.start,p.length,p.lines,p.anime,p.pack,p.lines.length,p.lyrics,p.format,p.style,p.genre,p.mood,p.variations?.join()]
 if(!key||cache.some((v,i)=>key[i]!==v)){key=cache;cached=plan(p)}
 const index=Math.max(0,cached.findLastIndex(s=>s.at<=time)),s=cached[index],ai=s.ai
 if(p.marketTemplate==='voice-cut'&&renderVoice&&images['clip:'+s.visual]){
  renderVoice(c,p,time,images,s)
  paintLayers(c,p,t,images,0)
  return
 }
 if(p.marketTemplate?.startsWith('t-promo-')){
  const override=s.clip?.visual||s.variation||p.fixBackdrop
  const plate=override?art[backgrounds.indexOf(s.visual)] : null
  const beat=renderPromo(c,p,time,images,s,index,plate)
  paintLayers(c,p,t,images,beat)
  return
 }
 const i=s.source??index
 const local=Math.max(0,time-s.at),u=clamp(local/(s.next-s.at)),remain=s.next-time
 const frame=Math.floor(time*50),e=a.energy[frame]||0
 const power=p.intensity/100*(ai?(.5+ai.intensity/100):1)
 const beat=(a.beats.findLast(b=>b+(p.beatOffset||0)/1000<=time)??-99)+(p.beatOffset||0)/1000,age=time-beat
 const pulse=Math.exp(-age*7)*power,hit=(a.onsets[frame]||0)*power
 const world=s.world,accent=ai?.color||(anime?palettes[world]:p.color),white='#fff9ef',black='#080917'
 const lyric=p.format==='Lyric',release=p.format==='Release',audio=p.format==='Audio',film=p.format==='Cinematic'
 const bold=style===3||style===6||world===4&&anime,mono=style===5||anime&&world===1
 const font=p.font!=='Auto'?p.font:ai?({mono:'Consolas',sans:'Arial',serif:'Georgia'}[ai.type]):bold?'Impact':mono?'Consolas':style===1?'Arial':'Georgia'
 const source=images.cover||images.artistImage||images.background
 const variant=s.variation,custom=!s.clip?.ignoreImage&&images['scene'+(s.clip?.image??i)]
 const camera=s.clip?.camera||p.camera||(!variant&&ai?.camera)||['rise','left','push','pull','right'][(i+variant)%5]
 let xpan=camera==='locked'?.5:camera==='left'?.82-.64*u:camera==='right'?.18+.64*u:.5+.25*Math.sin(2*u+i+variant)
 const ypan=camera==='locked'?.5:camera==='rise'?.68-.5*u:.31+.12*Math.sin(variant+i)
 let zoom=camera==='locked'?1.03:1.03+(.13+.09*power)*(camera==='pull'?1-u:u)+.009*pulse+.09*(variant%3)+.19*(1-ease(local/.64))*(bold?1:.23)
 if(p.arrangement){
  const k=s.clip.curve==='Linear'?u:s.clip.curve==='Ease out'?ease(u):u*u*(3-2*u)
  const from=(s.clip.zoomFrom??100)/100,to=(s.clip.zoomTo??115)/100
  const amount=camera==='pull'?1-k:k
  zoom=camera==='locked'?from:from+(to-from)*amount+.028*(a.frequencies?.[frame]?.[0]||0)*power+.013*pulse
  if(s.clip.focus!=null)xpan=s.clip.focus/100
 }
 const lofi=anime&&(world===6||p.anime==='Lo-fi'&&world!==4)
 const aurora=anime&&(world===5||p.anime==='Atmospheric')
 const plate=art[world===5?(i===3?3:0):world===6?(i===3?2:1):world]
 c.save();c.setTransform(unit,0,0,unit,0,0)
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(x,y,x2,y2,color,width=.002){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
 function glow(x,y,r,color,opacity){
  c.save();c.globalAlpha=clamp(opacity)
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');box(x-r,y-r,2*r,2*r,g);c.restore()
 }
 function fill(img,x=0,y=0,w=W,h=H,z=1,fx=.5,fy=.5){
  const iw=img?.videoWidth||img?.width,ih=img?.videoHeight||img?.height
  if(!iw||!ih)return
  const k=Math.min(iw/w,ih/h)/z
  const sx=img.focusX==null?(iw-w*k)*fx:Math.max(0,Math.min(iw-w*k,img.focusX*iw-w*k/2))
  c.drawImage(img,sx,(ih-h*k)*fy,w*k,h*k,x,y,w,h)
 }
 function text(value,x,y,size,width=W*.86,kind='normal',color=white,align='center'){
  if(!value)return
  c.save();c.scale(.001,.001);c.textAlign=align;c.textBaseline='middle'
  const label=kind==='label',heavy=kind==='heavy'
  if(!label){
   size*=Number(p.textScale??100)/100
   color=p.ink||color
  }
  c.font=(label||heavy?'bold ':kind==='italic'?'italic ':'')+size*1000+'px '+(label?'Arial':heavy?'Impact':font)+', sans-serif'
  c.letterSpacing=label?size*182+'px':'0px'
  c.fillStyle=color;c.shadowColor='#03030aca';c.shadowBlur=.013*unit
  const rendered=label||heavy?String(value).toUpperCase():value
  if(value===title){
   const fit=Math.min(1,width*1000/Math.max(1,c.measureText(rendered).width))
   c.translate(x*1000,y*1000);c.scale(fit,fit)
   if(canvas.titleAreas&&c.globalAlpha>0){
    const metrics=c.measureText(rendered)
    canvas.titleAreas.push({inverse:c.getTransform().inverse(),left:-metrics.actualBoundingBoxLeft,right:metrics.actualBoundingBoxRight,top:-metrics.actualBoundingBoxAscent,bottom:metrics.actualBoundingBoxDescent})
   }
   c.fillText(rendered,0,0)
  }else c.fillText(rendered,x*1000,y*1000,width*1000)
  c.restore()
 }
 function arc(x,y,r,color,stroke=.002,start=0,end=tau){
  c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=stroke;c.strokeStyle=color;c.stroke()
 }
 function scenery(){
  const env=s.environment
  box(0,0,W,H,black)
  glow(W*xpan,.4*H,W*.93,accent,.85)
  glow(W*.22,H*.55,W*.65,style===2?'#6e70ff':'#263869',.72)
  if(env==='orbit'){
   const r=.31+.12*u,cx=X+.16*Math.sin(t*.56),cy=Y-.1
   c.save();c.translate(cx,cy);c.rotate(-.38)
   glow(0,0,r*1.48,accent,.85)
   const sphere=c.createRadialGradient(-r*.6,-r*.85,0,0,0,r*1.6)
   sphere.addColorStop(0,white);sphere.addColorStop(.13,accent);sphere.addColorStop(.47,'#1b1a34');sphere.addColorStop(.78,black)
   c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=sphere;c.fill()
   for(let n=0;n<64;n++){
    const radius=r*(1.25+n*.016)+.009*Math.sin(n+t)
    c.beginPath();c.ellipse(0,0,radius,radius*.18,0,-.59,Math.PI+.59)
    c.strokeStyle=n%7?accent+'63':white+'ae';c.lineWidth=.0014*(1+e);c.stroke()
   }
   c.restore()
  }else if(env==='sky'||env==='ocean'||env==='mountains'){
   const sun=H*(.38-.1*u)
   glow(X,sun,.54,accent,.72)
   c.beginPath();c.arc(X,sun,.155+.009*pulse,0,tau);c.fillStyle=white;c.fill()
   for(let j=0;j<4;j++){
    c.beginPath();c.moveTo(0,H)
    for(let k=0;k<=100;k++){
     const x=k/100,phase=x*19+t*.16*(1+j)+j*17
     c.lineTo(x*W,H*(.49+j*.064)+(.06*Math.cos(phase)+.033*Math.sin(2.8*phase)+.01*Math.sin(10*phase))*(env==='ocean'?.12:1))
    }
    c.lineTo(W,H);c.fillStyle=['#30233daf','#161532bc','#131425','#08091b'][j];c.fill()
   }
   if(env==='ocean')for(let j=0;j<55;j++){
    const x=X+.22*Math.sin(j*73+t)*j/55,y=H*(.49+j*.009)
    line(x-.025,y,x+.035,y,accent+'72',.002+j*.00004)
   }
  }else if(env==='city'){
   for(let l=0;l<3;l++)for(let j=0;j<30;j++){
    const x=(j/22-u*.045*(l+1)**1.7)*W,y=H*(.24+.15*l+.37*Math.abs(Math.sin(j*1.97+4*l)))
    box(x,y,W*.047,H,['#35304e','#1c1830',black][l])
    line(x,y,x+W*.04,y,accent+'80')
    if(j%4===0)line(x+.01,y,x+.01,y-.08,black)
    for(let k=0;k<16;k++)if((k+j)%3)box(x+.005,y+.01+k*.028,W*.014,.003,k%4?accent+'86':white+'8a')
   }
   for(let n=0;n<17;n++){
    const x=W*((t*.47+n*.318)%1.3-.15),y=H*(.79+n*.006)
    line(x,y,x+.12,y,n%2?accent:'#b5efff',.001+n*.00022)
   }
  }else{
   for(let j=0;j<16;j++){
    const r=((j+t*1.2)%16/16)**3*1.8
    arc(X,Y,r+.001,accent+'7c',.001+.003*r)
   }
  }
 }
 const footage=images.footage
 const useFootage=footage&&(film||anime||p.arrangement)&&(i===1||i===2)
 const provided=[images.background,images.artistImage,images.background,images.cover][i]
 const clipVideo=images['clip:'+s.visual]
 const generated=s.visual==='illustration'?plate:art[backgrounds.indexOf(s.visual)]
 const backdrop=custom||clipVideo||(!p.fixBackdrop&&!s.clip?.visual&&!s.clip?.ignoreImage&&(useFootage?footage:images.background||(!s.clip?.part&&i===1&&images.artistImage)))||generated
 if(['Tide','Type','Press'].includes(p.arrangement)){
  c.restore()
  editionFrame(c,p,cached,index,time,images,generated||plate)
  paintLayers(c,p,t,images,pulse)
  return
 }
 if((!backdrop&&!reels.some(r=>r[0]===s.visual))||(style===1&&!custom))scenery()
 else box(0,0,W,H,black)
 if(backdrop){
  c.save();c.globalAlpha=(anime||useFootage||custom||clipVideo) ? .99 : style===1 ? .31 : .94
  fill(backdrop,0,0,W,H,zoom,xpan,ypan);c.restore()
 }
 if(!backdrop&&reels.some(r=>r[0]===s.visual)){
  c.save()
  c.translate((1-zoom)*W*xpan,(1-zoom)*H*ypan)
  c.scale(zoom,zoom)
  reel(c,s.visual,t*(.42+power),W,H,e)
  c.restore()
 }
 if(p.arrangement==='Sleeve'){
  musicFrame({c,p,s,index,count:cached.length,time,images,W,H,unit,fill,box,text,glow,line,arc,pulse,hit,e,power})
  c.restore()
  paintLayers(c,p,t,images,pulse)
  return
 }
 if(p.mode==='Promo trailer'){box(0,0,W,.065*H,black);box(0,.935*H,W,.065*H,black)}
 // Moving light passes and offset streaks track the camera instead of the text.
 c.save();c.globalCompositeOperation='screen'
 const hx=W*(.07+.86*xpan),hy=H*(.08+.45*ypan)
 glow(hx,hy,.68,accent,.13+.07*e+.09*pulse)
 if(style!==1){
  c.save();c.translate(hx,hy);c.scale(1,.013)
  glow(0,0,W*.57,white,.09+.1*pulse);c.restore()
  for(let j=0;j<5;j++){
   const d=.74+.28*j
   glow(hx+(X-hx)*d,hy+(Y-hy)*d,.016+j*.012,j%2?accent:white,.04+.032*pulse)
  }
 }
 c.restore()
 if(anime){
  c.save();c.globalCompositeOperation='screen'
  for(let n=0;n<8;n++){
   c.save();c.translate(W*((.19*n+.035*t)%1.6-.3),H*(.12+.064*(n%4)));c.scale(1,.13)
   glow(0,0,.34+.07*Math.sin(n),white,.13);c.restore()
  }
  glow(W*(.15+.7*u),H*.27,.65,accent,.16+.09*pulse);c.restore()
  if(aurora){
   c.save();c.globalCompositeOperation='screen'
   for(let j=0;j<3;j++){
    const hue=['#35e4e4','#79ffbc','#a490ff'][j]
    const band=c.createLinearGradient(0,-H*.02,0,H*.44)
    band.addColorStop(0,hue+'00');band.addColorStop(.6,hue+'60');band.addColorStop(1,hue+'00')
    c.fillStyle=band
    for(let k=0;k<180;k++){
     const x=k/180,v=x*7+j*2.1+t*.6
     const y=H*(.23+.085*Math.sin(v)+.021*Math.cos(v*3.1)+.08*j)
     c.globalAlpha=.35+.36*Math.abs(Math.cos(k*1.71+t))+.14*pulse
     c.fillRect(x*W,0,W/178,y)
    }
   }
   c.restore()
   for(let j=0;j<6;j++){
    c.save();c.translate(W*((j*.57+t*.03)%1.8-.4),H*(.55+j*.055));c.scale(1,.18)
    glow(0,0,.73,'#a2e8ec',.12);c.restore()
   }
  }
  if(!p.fixBackdrop&&!provided&&!useFootage&&!custom&&!lofi&&(i===3||i===0&&!aurora||i===2&&aurora)){
   const actor=art[5],h=H*(i===3?.62:i===2?.49:[.72,.83,.66,.57,.85][world]||.72)+.05*u
   if(actor){
    const width=h*actor.width/actor.height
    const x=X+W*(i===3?-.19:i===2?.23:[.18,-.16,-.18,.22,-.1][world]||.1)+.16*(.5-xpan)+.03*Math.cos(t*.68)
    glow(x,H-h+.19,.35,accent,.41)
    c.drawImage(actor,x-width/2,H-h+.04-.065*u+(i===1?.09:0),width,h)
   }
  }
  if(lofi){
   // Passing commuter train window, reflected cabin lights and condensation.
   box(0,0,W,H,'#a058312c')
   for(let j=0;j<6;j++){
    const x=W*((j*.37+t*.65)%2.22-.12)
    box(x,0,.018,H,'#111128bb')
    line(x,H*.17,x+.084,H*.1,'#1d14239c',.008)
   }
   for(let j=0;j<56;j++){
    const x=W*((j*.618+.02*xpan)%1),y=H*((j*.37+t*.026*(j%4))%1)
    arc(x,y,.003+.001*(j%3),'#ffffe77f',.0015,.3,2.4)
   }
   box(0,H*.807,W,H*.2,'#161326')
   box(0,H*.807,W,.006,'#e6a375')
   box(0,.06*H,W,.024,'#1a1524')
   const post=W*(.13+.06*xpan)
   box(post,0,.045,H*.81,'#181627');box(post+.045,0,.003,H*.81,'#f5b478')
   const cupX=W*.79,cupY=H*.81
   arc(cupX+.042,cupY-.038,.023,'#322337',.012)
   box(cupX-.05,cupY-.078,.1,.078,'#282337')
   box(cupX-.05,cupY-.078,.1,.005,'#f9c791')
   for(let j=0;j<24;j++){
    const v=(j/24+t*.49)%1
    glow(cupX+.017*Math.sin(8*v+t),cupY-.078-.18*v,.014+.025*v,'#ffeacf',.13*(1-v))
   }
   glow(W*.16,H*.12,.41,'#ffa141',.34)
  }
 }
 const shade=c.createLinearGradient(0,0,0,H)
 shade.addColorStop(0,'#04051655');shade.addColorStop(.44,lyric?'#05041575':'#04091612');shade.addColorStop(1,'#040412ef');box(0,0,W,H,shade)
 if(style!==1&&(!p.particles||p.particles==='Auto')){
  for(let j=0;j<(anime?75:44);j++){
   const depth=.35+(j%8)/8,wind=power*(.06+.04*s.mean)*depth
   const x=W*((j*.618+wind*t+.04*Math.cos(j+t))%1.24-.12),y=H*((j*.717+100+(world===0?1:-1)*wind*t)%1)
   const r=(.0015+.0027*depth)*(1+.33*e)
   if(anime&&world===0)line(x,y,x-.009,y+.05*depth,'#c4e7ff66',.001)
   else if(anime&&world===2){c.save();c.translate(x,y);c.rotate(j+t*1.8);c.beginPath();c.ellipse(0,0,r*2.5,r*(.8+.6*Math.sin(t*3+j)),0,0,tau);c.fillStyle='#ffdfebbd';c.fill();c.restore()}
   else if(anime&&world===4)line(x,y,x-.037*depth,y+.02,accent+'ae',r*.54)
   else box(x,y,r,r,j%4?white+'95':accent)
  }
 }
 if(anime&&world===1)for(let j=0;j<7;j++)box(0,((j*.14+t*.08)%1)*H,W,.003,'#54efff52')
 if(anime&&world===4)for(let j=0;j<32;j++){
  const theta=j*2.4,r=.6+.2*Math.cos(j+t*5)
  line(X+r*Math.cos(theta),Y+r*Math.sin(theta),X+1.4*Math.cos(theta),Y+1.4*Math.sin(theta),'#fff2',.002)
 }

 const intro=ease(local/.66),exit=clamp(remain/.38),lift=.11*(1-intro)
 function reveal(value,x,y,size,width,kind='normal',delay=0,color=white){
  const m=ease((local-delay+(index===0?.44:.15))/.8)
  c.save();c.beginPath();c.rect(x-width/2-.04,y-size*.8,width+.08,size*1.64);c.clip()
  text(value,x,y+(1-m)*size*1.62,size,width,kind,color);c.restore()
 }
 const titleKind=bold?'heavy':style===2||style===4?'italic':'normal'
 function sleeve(x,y,r){
  const img=source||plate
  c.save();c.translate(x,y);c.rotate((1-intro)*.18+.022*Math.sin(t))
  c.shadowColor='#000c';c.shadowBlur=.08*unit;c.shadowOffsetY=.04*unit
  box(-r/2-.003,-r/2-.003,r+.006,r+.006,white);c.shadowColor='transparent'
  fill(img,-r/2,-r/2,r,r,source?1.12-.1*u:1.7-.25*u,.5,.27)
  c.restore()
 }
 function bars(y,span){
  for(let n=0;n<88;n++){
   const k=frame+n-44,j=n%3
   const h=.003+.145*((a.frequencies[k]?.[j]||0)+.36*(a.energy[k]||0))*Math.sin(n*Math.PI/88)
   box(X+span*(n/88-.5),y-h/2,span/155,h,n<44?white:accent)
  }
 }
 const phrase=p.lines.find(l=>l.start<=time&&l.end>time)?.text
 const introKind=p.intro||'Automatic'
 if(index===0&&introKind!=='Automatic'){
  if(introKind==='Sleeve')sleeve(X,Y-.08,.57)
  reveal(introKind==='Lyric'?phrase||title:title,X,introKind==='Sleeve'?H*.81:Y,.105,.9,titleKind)
 }else if(!lyric&&s.clip?.part&&s.role!=='Signature'){
  if(s.role==='Callout'){
   reveal(p.cta||title,X,Y,.09,.84,'label')
   reveal(p.artist,X,Y+.11,.03,.84,'italic',.12)
  }else if(p.mode==='Animated cover'){
   sleeve(X,Y,.52+.07*pulse);bars(H*.82,W*.62)
  }else if(s.role==='Pulse'||p.mode==='Music visualizer'){
   bars(Y,W*.84);reveal(p.artist||title,X,Y+.15,.035,.85,'label')
  }else if(p.mode==='Promo trailer'){
   reveal(p.pack?.hook||phrase||title,X,Y,.082,.88,'heavy')
  }else{
   reveal(phrase||p.artist||title,X,H*.65,.059,.88,'italic')
  }
 }else if(audio){
  if(i===0){
   reveal(p.artist,X,H*.14,.026,.83,'label')
   reveal(title,X,H*.72,.126,.89,titleKind,.08)
   bars(H*.86,W*.72)
  }else if(i===1){
   const cy=Y-.045
   glow(X,cy,.54,black,.88)
   c.save();c.translate(X,cy);c.rotate(t*.16)
   for(let k=0;k<124;k++){
    const power=a.frequencies[frame+Math.round(22*Math.cos(k*tau/124))]?.[k%3]||0
    c.rotate(tau/124)
    box(.238+e*.022,0,.012+.14*power,.003,k%4?white:accent)
   }
   arc(0,0,.224+e*.02,accent);c.restore()
   c.save();c.beginPath();c.arc(X,cy,.205,0,tau);c.clip()
   fill(source||plate,X-.21,cy-.21,.42,.42,1.42+.1*u);c.restore()
   text(title,X,H*(p.credit?.83:.9),.042,.82,'label')
  }else if(i===2){
   for(let n=0;n<9;n++){
    c.beginPath()
    for(let j=0;j<=120;j++){
     const x=j/120,amp=a.energy[frame+j-60]||0
     const y=Y+(.17+amp*.16)*Math.sin(x*9+t*2+n*.17)*Math.sin(x*Math.PI)
     c.lineTo(W*x,y+.01*n)
    }
    c.strokeStyle=n===0?white:accent+'99';c.lineWidth=.002;c.stroke()
   }
   c.save();c.translate(X,Y);c.rotate(-.12);text(title,0,0,.16,W*(.94+u*.3),'heavy');c.restore()
  }else{
   sleeve(X,H*.36,.48+.04*intro)
   reveal(title,X,H*.715,.1,.85,titleKind)
   reveal(p.artist,X,H*.83,.028,.79,'label',.18)
   box(X-.07,H*.9,.14*intro,.005,accent)
  }
 }else if(lyric){
  const cue=p.lines.findLast(l=>l.start<=time&&l.end>time)
  text(p.artist,X,.09*H,.023,.8,'label')
  text(title,X,(p.credit?.84:.91)*H,.042,.8,'italic')
  if(cue){
   const age=time-cue.start,d=cue.end-cue.start,kinetic=p.lyricStyle==='Kinetic',soft=p.lyricStyle==='Atmospheric'
   const words=cue.text.trim().split(/\s+/u)
   const rows=[];let row=[]
   for(const word of words){
    if(row.length&&(row.join(' ').length+word.length>(W>1.1?21:12)||kinetic&&row.length>=2)){rows.push(row);row=[]}
    row.push(word)
   }
   if(row.length)rows.push(row)
   const size=Math.min(kinetic?.14:.11,.59*H/Math.max(1,rows.length)/1.23)
   const active=cue.wordTimes?.length===words.length?cue.wordTimes.findLastIndex(t=>t<=time):Math.min(words.length-1,Math.floor(age/d*words.length))
   let n=0
   c.save();c.globalAlpha=clamp((d-age)/Math.min(.19,d*.2))
   c.translate(X,Y+(soft?.045*Math.cos(t):0)+(i%2?.06:-.04))
   if(kinetic)c.rotate(i%2?.043:-.048)
   glow(0,0,.61,'#08091a',.64)
   rows.forEach((row,j)=>{
    const y=(j-(rows.length-1)/2)*size*1.17
    const face=(kinetic?'Impact':font)+', sans-serif'
    c.font=(soft?'italic ':'')+(size*1000)+'px '+face
    const widths=row.map(w=>c.measureText(w).width/1000),gap=size*.25
    const total=widths.reduce((a,b)=>a+b,0)+gap*(row.length-1)
    const scale=Math.min(1,W*.86/total)
    let x=-total/2
    c.save();c.scale(scale,1)
    c.beginPath();c.rect(x-.08,y-size*.58,total+.16,size*1.16);c.clip()
    row.forEach((word,k)=>{
     const reveal=index===0&&t<=.5&&cue.start<=p.start?1:ease((age+.055-n*Math.min(.09,.28*d/words.length))/Math.min(soft?.72:.39,d*.4))
     const hot=n===active||cue.accents?.includes(n)
     c.save();c.translate(x+widths[k]/2+(kinetic?.12*(1-reveal):0),y+size*1.15*(1-reveal))
     if(hot&&kinetic)c.scale(1+.055*pulse,1+.055*pulse)
     c.scale(.001,.001);c.textAlign='center';c.textBaseline='middle'
     c.fillStyle=hot?accent:white;c.shadowColor='#000';c.shadowBlur=.014*unit
     c.fillText(word,0,0);c.restore()
     x+=widths[k]+gap;n++
    });c.restore()
   })
   c.restore()
  }
 }else if(release){
  const date=/^\d{4}-\d\d-\d\d$/.test(p.date)?new Date(p.date+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):p.date
  if(i===0){
   const hook=p.pack?.hook||p.lines.find(l=>l.end>p.start&&l.text.trim())?.text||p.cta
   line(X-.29*intro,Y-.115,X+.29*intro,Y-.115,accent,.005)
   reveal(hook,X,Y,.086,.86,'italic')
   reveal(p.artist,X,Y+.135,.022,.81,'label',.3)
  }else if(i===1){
   box(0,0,W,H,'#06061255')
   reveal(p.artist,X,Y-.108,.032,.8,'label')
   reveal(title,X,Y+.03,.165,.91,titleKind,.17)
  }else if(i===2){
   sleeve(X,Y-.04,.6+.1*intro)
   text(title,X,Y+.386,.048,.84,'italic')
  }else{
   glow(X,Y,.79,black,.86)
   reveal(title,X,Y-.21,.087,.86,titleKind)
   reveal(p.cta,X,Y,.092,.88,'label',.13)
   reveal(date,X,Y+.17,.035,.89,'label',.23)
   reveal(p.link,X,Y+.28,.028,.85,'normal',.33)
  }
 }else{
  box(0,0,W,H*.073,black);box(0,H*.927,W,H*.073,black)
  if(i===0)reveal(p.artist,X,H*.765,.032,.84,'label')
  if(i===1){
   const lyric=p.lines.find(l=>l.end>s.at&&l.start<s.next)
   if(lyric)reveal(lyric.text,X,.74*H,.055,.83,'italic',.18)
  }
  if(i===2)reveal(title,X,Y,.158,.9,titleKind)
  if(i===3){
   reveal(title,X,.69*H,.08,.88,'italic')
   reveal([p.cta,p.date].filter(Boolean).join('   /   '),X,H*.8,.025,.86,'label',.2)
  }
 }
 if(p.spectrum==='Ribbon')bars(H*.77,W*.76)
 if(p.spectrum==='Halo'){
  c.save();c.translate(X,Y);c.rotate(.07*t)
  for(let j=0;j<84;j++){
   c.rotate(tau/84)
   const amplitude=a.frequencies[Math.max(0,frame+Math.round(Math.sin(j*tau/84)*23))]?.[j%3]||0
   box(.33+.038*pulse,0,.006+amplitude*.084,.0028,j%3?accent+'b0':white+'b0')
  }
  c.restore()
 }
 if(p.spectrum==='Edges'){
  for(let j=0;j<45;j++){
   const width=.005+.095*(a.energy[frame+j-22]||0)*(.5+.4*Math.cos(j+t))
   for(const x of [0,W-width])box(x,H*(.23+j*.012),width,.003,accent+'cb')
  }
 }
 if(images.logo)fill(images.logo,.04,.04,.09,.09)
 if(p.grade==='Sunset')box(0,0,W,H,'#ff640024')
 if(p.grade==='Midnight')box(0,0,W,H,'#3832a330')
 if(p.overlay&&!(p.hideTitle&&p.overlay===p.title)){
  const align=p.align||'center'
  const x=align==='center'?X:align==='left'?W*.07:W*.93
  const y=H*(p.textY??70)/100
  const offset=p.entrance==='Rise'?.12*(1-ease(local/.55)):0
  c.save()
  c.globalAlpha=p.entrance==='Still'?1:ease(local/.42)
  text(p.overlay,x,y+offset,.065,W*.86,'normal',p.ink||white,align)
  c.restore()
 }
 const span=Number(p.transitionMs??420)/1000
 const transition=s.clip?.transition||p.transition||ai?.transition||(bold?'cut':i===2?'wipe':'dissolve')
 const incoming=cached[index+1]?.clip?.transition||p.transition||cached[index+1]?.ai?.transition
 if(index<cached.length-1&&remain<span*.75&&incoming!=='cut'&&(!bold||incoming)){
  c.save()
  const q=(1-clamp(remain/(span*.75)))**2
  if((incoming||((i===1)?'wipe':'dissolve'))==='wipe'){
   box(W*(1-q),0,W*q,H,black);box(W*(1-q),0,.006,H,accent)
  }else{
   c.globalAlpha=.7*q;box(0,0,W,H,black)
  }
  c.restore()
 }
 if(index>0&&local<span&&transition!=='cut'){
  c.save()
  if(transition==='wipe'){
   const w=(1-ease(local/span))*W
   box(0,0,w,H,black);box(w,0,.006*(w/W),H,accent)
  }else if(transition!=='cut'){
   c.globalAlpha=clamp(1-local/span)*(transition==='flash'?.26:.78)
   box(0,0,W,H,transition==='flash'?accent:black)
  }
  c.restore()
 }
 if(hit>.1)glow(X,0,W,accent,Math.min(.12,hit*.13))
 if(index===cached.length-1){c.globalAlpha=1-clamp(remain/.48);box(0,0,W,H,'#000000')}
 c.restore()
 paintLayers(c,p,t,images,pulse)
}
