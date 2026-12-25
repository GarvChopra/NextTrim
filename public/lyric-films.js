// Shot lists refer to docs/FILM-LICENSES.md. Timing in beats.
const cuts=[
 ['Last Bus','Night drive','anton','ff6338',[17,541,170,687],[4,2,3,3]],
 ['Folded Letters','Postcard','caveat','a22b25',[327,1015,952,50],[8,6,4,6]],
 ['Saltwater','Seaside','bodonimoda','ffe995',[116,115,187,122],[6,4,8,4]],
 ['Wild Type','Botanical','bebasneue','ffefb5',[512,519,521,524],[4,3,2,5]],
 ['Departures Board','Travel','spacemono','ffc556',[1034,1017,469,490],[3,2,3,4]],
 ['In the Margins','Poetry','bodonimoda','784125',[604,576,427,324],[6,6,8,4]],
 ['Shutter Speed','Street','anton','ff5b38',[798,1018,30,170],[2,2,1,3]],
 ['After Rain','Quiet','caveat','c6ffe5',[563,1015,113,749],[8,4,8,6]],
 ['Moon Index','Nocturne','spacemono','f7ce85',[219,805,801,187],[6,3,6,3]],
 ['Southbound','Road movie','barlowcondensed','f0c478',[952,1019,1021,327],[4,4,3,5]],
 ['Proof Sheet','Analogue','bebasneue','ff663b',[651,604,687,798],[3,4,2,3]],
 ['Slow Bloom','Romance','kaushanscript','fee8cb',[519,521,512,524],[8,8,4,8]],
 ['Underline','Indie','caveat','fcd84c',[372,427,50,1003],[5,3,6,2]],
 ['Red Eye','Headline','anton','c4291a',[490,1025,1034,17],[2,1,2,3]],
 ['Daybreak','Panorama','bodonimoda','ffd78e',[285,252,50,472],[8,6,6,8]],
 ['High Water','Reflections','barlowcondensed','d0faff',[113,749,187,387],[4,6,2,6]],
 ['Carbon Paper','Print','spacemono','25221c',[324,1019,651,576],[4,4,6,2]],
 ['Fire Escape','Live','bebasneue','ff876a',[687,541,170,17],[2,3,1,2]],
 ['Between Pages','Duet','bodonimoda','fff0ab',[115,219,285,805],[6,6,4,4]],
 ['Long Exposure','End credits','barlowcondensed','ffcea1',[801,815,472,749,187],[8,8,4,6,8]]
]
export const lyricFilms=cuts.map(([title,mood,font,color,ids,beats],edition)=>{
 const id='lyric-film-'+edition
 return {id,title,mood,edition,genre:'Lyric films',tags:'YouTube 16:9 lyrics song widescreen karaoke',
  score:{font,shots:ids.map((id,j)=>({id,beats:beats[j],mask:mood}))},
  options:{design:id,marketTemplate:id,timeline:null,arrangement:null,format:'Lyric',style:'Cinematic',color:'#'+color,
   tempoScale:100,textScale:100,artScale:100,font:'Auto',setting:'automatic',fixBackdrop:false}}
})
export function lyricFilm(c,p,time,w,h,{entry,v,score,cut},pulse){
 const n=entry.edition,wide=w>h,t=time-p.start,progress=cut.age/cut.duration
 const lines=p.lines||[],i=lines.findLastIndex(l=>l.start<=time),line=lines[i]
 const singing=p.format==='Lyric'&&line&&line.end>time
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3
 const age=singing?time-line.start:0,enter=ease(age/.32),accent=p.color||entry.options.color
 const cream='#fff6e7',dark='#100f13',paper='#eee6d6'
 const face=p.font&&p.font!=='Auto'?p.font:'nt-'+score.font
 const words=singing?line.text.trim().split(/\s+/):[]
 const k=singing?Math.max(0,line.wordTimes?.length===words.length?line.wordTimes.findLastIndex(t=>t<=time):Math.floor(age*words.length/(line.end-line.start))):0
 const key=words[k]||'',size=(p.textScale||100)/100
 const ramp=singing?clamp(age/(line.end-line.start)):0
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 function photo(x=0,y=0,a=w,b=h,shade=.26,z=1,focus=.5){
  const iw=v.videoWidth||v.naturalWidth||v.width,ih=v.videoHeight||v.naturalHeight||v.height
  const clip=cut.clip,q=clip?.camera||p.camera
  const zoom=((clip?.zoomFrom??100)+( (clip?.zoomTo??108)-(clip?.zoomFrom??100))*progress)/100
  const scale=Math.max(1,z*(p.artScale||100)/100*(q==='locked'?1:q==='pull'?1.1-progress*.1:zoom))
  const m=Math.max(a/iw,b/ih)*scale
  const fx=clip?.focus!=null?clip.focus/100:q==='left'?progress:q==='right'?1-progress:focus
  c.save();c.beginPath();c.rect(x,y,a,b);c.clip()
  c.drawImage(v,x+(a-iw*m)*clamp(fx),y+(b-ih*m)*.5,iw*m,ih*m)
  rect(x,y,a,b,'rgba(9,8,16,'+shade+')');c.restore()
 }
 const font=px=>{c.font=px+'px "'+face+'", sans-serif';c.textBaseline='middle'}
 function label(str,x,y,px,max=w*.84,color=cream,align='center'){
  if(!str)return
  font(px);c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y,max)
 }
 function lyric(x,y,width,px,ink=cream,align='center',mode='light'){
  if(!singing)return
  px*=size;font(px)
  const gap=Math.max(7,c.measureText(' ').width),rows=[[]];let used=0
  words.forEach((word,j)=>{
   const a=Math.min(width,c.measureText(word).width)
   if(used&&used+a>width){rows.push([]);used=0}
   rows.at(-1).push({word,j,a});used+=a+gap
  })
  const scale=Math.min(1,230/(px*rows.length))
  c.save();c.translate(x,y);c.scale(scale,scale)
  rows.forEach((row,r)=>{
   const span=row.reduce((sum,o)=>sum+o.a+gap,0)-gap
   let left=align==='left'?0:align==='right'?-span:-span/2
   for(const {word,j,a} of row){
    const at=(r-(rows.length-1)/2)*px*1.13+(1-enter)*18
    if(j===k&&mode==='mark')rect(left-5,at-px*.53,a+10,px*1.06,accent)
    if(j===k&&mode==='underline')rect(left,at+px*.55,a,4,accent)
    if(mode!=='write'||j<=k)label(word,left,at,px,width,j===k&&mode==='light'?accent:j===k&&mode==='mark'?dark:ink,'left')
    left+=a+gap
   }
  })
  c.restore()
 }
 const next=lines[i+1]?.text,prev=lines[i-1]?.text
 rect(0,0,w,h,dark)
 switch(n){
 case 0:
  photo(0,0,w,h,.39,1+.04*pulse)
  label(key.toUpperCase(),w*.07,h*.58,196*size,w*.85,accent,'left')
  lyric(w*.075,h*.78,w*.84,58,cream,'left','underline');break
 case 1:
  rect(0,0,w,h,paper)
  for(const j of [0,1]){
   c.save();c.translate(w*(j?.72:.28),h*.39);c.rotate((j?1:-1)*.045)
   const a=w*.39,b=Math.min(h*.55,a*1.28)
   rect(-a/2-12,-b/2-12,a+24,b+46,'#fffdf6')
   photo(-a/2,-b/2,a,b,.03,j?1.55:1,j?.7:.3);c.restore()
  }
  lyric(w/2,h*.83,w*.84,83,dark,'center','write');break
 case 2:
  photo(0,0,w,h,.29)
  rect(0,h*.74,w,h*.26,'#072a39bd')
  lyric(w/2,h*.855,w*.9,61,cream,'center','underline')
  label(key,w/2,h*.48,123*size,w*.8,cream);break
 case 3:
  photo(0,0,w,h,.62)
  if(key){c.save();font(304*size);c.textAlign='center';c.lineWidth=5;c.strokeStyle=cream
   c.strokeText(key.toUpperCase(),w/2,h*.46,w*.9)
   c.globalCompositeOperation='source-atop';label(key.toUpperCase(),w/2,h*.46,304*size,w*.9,accent);c.restore()}
  lyric(w/2,h*.73,w*.76,74);break
 case 4:
  photo(0,0,w,h*.62,.11)
  rect(0,h*.62,w,h*.38,'#121517')
  label(prev,w*.06,h*.68,29,w*.84,'#989c9b','left')
  lyric(w*.06,h*.8,w*.88,48,cream,'left','mark')
  label(next,w*.06,h*.93,29,w*.84,'#989c9b','left');break
 case 5:{
  rect(0,0,w,h,paper)
  photo(0,0,wide?w*.53:w,wide?h:h*.54,.04)
  const x=wide?w*.59:w*.09
  label(String(Math.max(1,i+1)).padStart(2,'0'),x,h*(wide?.23:.62),55,170,accent,'left')
  lyric(x,h*(wide?.5:.77),w*(wide?.35:.8),67,dark,'left');break}
 case 6:
  photo(0,0,w,h,.37,1+.15*pulse)
  for(let j=0;j<3;j++)photo(w*(.05+j*.305),h*.18,w*.284,h*.47,.08,1+j*.23,.2+j*.3)
  lyric(w/2,h*.8,w*.9,79,cream,'center','mark');break
 case 7:
  photo(0,0,w,h,.38)
  c.save();c.translate(w/2,h*.51);c.rotate(-.07)
  lyric(0,0,w*.8,102,cream,'center','write')
  rect(-w*.23,120,w*.46*ramp,3,accent);c.restore();break
 case 8:{
  const r=330
  c.save();c.beginPath();c.arc(w/2,h*.41,r,0,Math.PI*2);c.clip();photo(w/2-r,h*.41-r,r*2,r*2,.07);c.restore()
  c.beginPath();c.arc(w/2,h*.41,r+15,-Math.PI/2,Math.PI*2*ramp-Math.PI/2);c.strokeStyle=accent;c.lineWidth=5;c.stroke()
  lyric(w/2,h*.86,w*.9,52);break}
 case 9:
  photo(0,h*.12,w,h*.71,.14,1.12,.34+.32*progress)
  label(key.toUpperCase(),w*.945,h*.68,135,w*.82,cream,'right')
  lyric(w*.94,h*.915,w*.88,53,cream,'right');break
 case 10:
  rect(0,0,w,h,'#211c19')
  for(let j=-1;j<2;j++){
   const x=w*(.21+j*.605)-progress*28
   photo(x,h*.13,w*.58,h*.54,j?.58:.04,1+Math.abs(j)*.5)
   for(let a=0;a<12;a++)rect(x+a*w*.049,h*.084,w*.026,20,paper)
  }
  lyric(w/2,h*.81,w*.84,82,cream,'center','underline');break
 case 11:
  photo(0,0,w,h,.4)
  c.save();c.globalAlpha=.24;label(key,w/2,h*.43,268,w*.97,accent);c.restore()
  lyric(w/2,h*.57,w*.84,94,cream,'center','write');break
 case 12:
  photo(0,0,w,h,.33)
  rect(w*.07,h*.54,6,220,accent)
  lyric(w*.1,h*.54+110,w*.79,86,cream,'left','underline')
  label(next,w*.1,h*.54+268,36,w*.76,'#ffffffab','left');break
 case 13:
  rect(0,0,w,h,paper)
  label(key.toUpperCase(),w/2,h*.17,h*.26,w*.92,accent)
  photo(w*.04,h*.32,w*.92,h*.38,.08)
  lyric(w/2,h*.835,w*.88,74,dark);break
 case 14:
  photo(0,0,w,h,.32,1.18,1-progress)
  lyric(w/2,h*.31,w*.81,79)
  rect(w*.45,h*.47,w*.1,2,cream);break
 case 15:
  photo(0,0,w,h,.33)
  lyric(w/2,h*.42,w*.85,108)
  c.save();c.translate(0,h);c.scale(1,-1);c.globalAlpha=.34
  lyric(w/2+8*Math.sin(t*3),h*.42,w*.85,108);c.restore();break
 case 16:{
  photo(0,0,w,h,.15)
  const x=w*.055,y=h*(i%2?.65:.33)
  if(singing)rect(x,y-125,w*.89,250,paper)
  lyric(x+38,y,w*.89-76,56,dark,'left','write');break}
 case 17:
  photo(0,0,w,h,.38,1+.09*pulse)
  for(const j of [-1,0,1]){
   c.save();c.globalAlpha=j?.33:1
   label(key.toUpperCase(),w/2+j*(1-enter)*80,h*.42+j*135,153*size,w*.85,j?cream:accent);c.restore()
  }
  lyric(w/2,h*.805,w*.86,58);break
 case 18:
  if(wide){photo(0,0,w*.498,h,.32);photo(w*.502,0,w*.498,h,.44,1.5,.77)}
  else{photo(0,0,w,h*.497,.34);photo(0,h*.503,w,h*.497,.5,1.44)}
  lyric(w*(wide?.25:.5),h*(wide?.5:.38),w*(wide?.42:.85),65)
  label(next,w*(wide?.75:.5),h*(wide?.5:.62),47,w*(wide?.4:.81),'#fff5');break
 case 19:
  photo(0,0,w,h,.52)
  for(let j=-2;j<=2;j++){
   const y=h*.5+j*149-(1-enter)*32
   if(!j)lyric(w/2,y,w*.88,69,cream,'center','underline')
   else label(lines[i+j]?.text,w/2,y,43,w*.78,j===1||j===-1?'#ffffffa0':'#fff5')
  }
 }
 if(!singing&&p.format!=='Lyric')label(p.title,w/2,h*.52,86,w*.82)
 const join=cut.clip?.transition||p.transition
 if(cut.n&&join!=='cut'){
  const a=1-ease(cut.age/Math.min(.22,cut.duration*.33))
  if(join==='wipe')rect(0,0,w*a,h,dark)
  else if(a>0)rect(0,0,w,h,join==='flash'?'rgba(255,255,255,'+a*.5+')':'rgba(10,8,12,'+a*.54+')')
 }
}
