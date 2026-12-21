const ink='#101015', white='#fff8e9'
const {sin,cos,PI,abs,floor,min,max}=Math
const tau=PI*2
export function renderPromo(c,p,time,images,scene,index,backdrop){
 const key=p.marketTemplate.slice(8)
 const w=c.canvas.width,h=c.canvas.height
 const t=max(0,time-p.start),duration=p.length
 const beatTime=time-(p.beatOffset||0)/1000
 const beats=p.analysis?.beats||[]
 const beat=beats.findLastIndex(value=>value<=beatTime)
 const age=beat>=0?beatTime-beats[beat]:Infinity
 const pulse=Math.exp(-age*7)*(p.intensity??65)/65
 const phase=beat<0?floor(t*2):beat
 const local=max(0,time-scene.at)
 const enter=1-Math.exp(-local*8)
 const accent=p.color||'#ff8855'
 const title=p.hideTitle?'':p.title||''
 const artist=p.artist||''
 const call=p.date&&p.cta?p.cta+' · '+p.date:p.date||p.cta||''
 const cue=p.lines?.find(l=>l.start<=time&&time<l.end&&l.text.trim())
 const headline=scene.clip?.phrase||p.overlay||title||artist
 const face=p.font&&p.font!=='Auto'?p.font:null
 const size=(p.textScale||100)/100
 const base=min(w/600,h/890)
 const H=h/base,W=w/base
 const visual=scene.visual
 const image=(!scene.clip?.ignoreImage&&images['scene'+(scene.clip?.image??scene.source??index)])||
  images['clip:'+visual]||backdrop||images.footage||images.background||images.cover||images.artistImage
 const dark='#17171d'
 c.save()
 c.setTransform(base,0,0,base,w/2,h/2)
 function box(x,y,width,height,color){
  c.fillStyle=color;c.fillRect(x-width/2,y-height/2,width,height)
 }
 function fill(color){box(0,0,W+2,H+2,color)}
 function ring(x,y,r,color,stroke=0){
  c.beginPath();c.arc(x,y,r,0,tau)
  if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}
  else{c.fillStyle=color;c.fill()}
 }
 function pose(x,y,angle,draw,sx=1,sy=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);draw();c.restore()
 }
 function mask(x,y,width,height,draw){
  c.save();c.beginPath();c.rect(x-width/2,y-height/2,width,height);c.clip();draw();c.restore()
 }
 function type(text,x,y,px,color=white,width=510,font='Impact',weight=700){
  if(!text)return
  c.font=weight+' '+px+'px '+(face||font)+', Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
  c.fillText(text,x,y,width)
 }
 function grade(a,b){
  const g=c.createLinearGradient(0,-H/2,0,H/2)
  g.addColorStop(0,a);g.addColorStop(1,b);fill(g)
 }
 function photo(x,y,width,height,zoom=1,offset=0){
  mask(x,y,width,height,()=>{
   const iw=image?.videoWidth||image?.naturalWidth||image?.width
   const ih=image?.videoHeight||image?.naturalHeight||image?.height
   if(iw&&ih){
    const scale=max(width/iw,height/ih)*zoom
    c.drawImage(image,x-iw*scale/2+offset,y-ih*scale/2,iw*scale,ih*scale)
   }else{
    const g=c.createLinearGradient(x,y-height/2,x,y+height/2)
    g.addColorStop(0,'#25223e');g.addColorStop(.62,accent);g.addColorStop(1,'#30243b')
    box(x,y,width,height,g)
    ring(x+width*.16,y-height*.1,width*.14,white)
    for(let i=0;i<4;i++){
     c.beginPath();c.moveTo(x-width/2,y+height/2)
     for(let j=0;j<=48;j++){
      const v=j/48
      c.lineTo(x+width*(v-.5),y+height*(.03+i*.11+.09*sin(8*v+i+t*.14)+.025*cos(33*v+i)))
     }
     c.lineTo(x+width/2,y+height/2);c.fillStyle=['#493651','#332943','#241f32',ink][i];c.fill()
    }
   }
  })
 }
 function full(){photo(0,0,W,H,1.12+.05*sin(t)+.025*pulse);fill('#09091a66')}
 function record(x,y,r){
  ring(x,y,r,'#111019')
  for(let i=4;i<23;i++)ring(x,y,r*i/23,'#ffffff27',1)
  pose(x,y,t*1.4,()=>{
   ring(0,0,r*.36,accent);ring(0,0,7,ink)
   type(artist,0,-r*.18,14,ink,r*.5)
   box(0,r*.68,2,r*.45,'#ffffff88')
  })
 }
 function perforations(y){
  for(let i=-8;i<=8;i++)box(i*48+(t*42)%48,y,24,13,white)
 }
 function skyline(y,depth){
  for(let i=0;i<25;i++){
   const x=(i*54+t*depth)%1350-675
   const height=95+130*(1+sin(i*28.72))
   box(x,y-height/2,54,height,depth>20?ink:'#292342')
   for(let j=0;j<height/27-1;j++)if(sin(i*j+3)>0)box(x+9,y-21-j*27,12,5,accent)
  }
 }
 function tag(text,x,y,width=320,bg=accent,fg=ink){
  box(x,y,width,43,bg);type(text,x,y,21,fg,width-24,'Arial')
 }
 fill(ink)
 const drift=sin(t*.85)
 const kick=1+.045*pulse
 const reveal=1-Math.exp(-t*5)
 const progress=min(1,local/max(.1,scene.next-scene.at))
 const camera=scene.clip?.camera||p.camera
 const pan=camera==='left'?-1:camera==='right'?1:0
 const zoom=camera==='push'?1+.1*progress:camera==='pull'?1.1-.1*progress:1
 const scale=zoom*(pan||camera==='rise'?1.09:1)*(camera==='locked'?1:1+.012*pulse+.016*progress)
 c.save()
 c.translate(pan*(progress-.5)*42,camera==='rise'?(progress-.5)*55:0)
 c.scale(scale,scale)
 const distance=1-enter
 const upper=headline.toUpperCase()
 let lyricY=273,lyricColor=white,lyricWidth=495
 switch(key){
 case 'gate': {
  full()
  const aperture=165*enter+20*pulse+22*progress
  for(const side of [-1,1]){
   box(0,side*(H/2+aperture),W,H,'#080909')
   box(0,side*(aperture+5),W,1,accent)
   for(let i=-14;i<=14;i++)box(i*20,side*(aperture+13),1,i%5?5:14,'#ffe6c399')
   mask(0,side*43,540,86,()=>type(upper,side*210*distance,5,99,white,506,'Georgia'))
  }
  type(String(index+1).padStart(2,'0')+'   /   '+String(Math.floor(t*24)).padStart(4,'0'),0,-267,17,accent,328,'Courier New')
  tag(call,0,125,270);break
 }
 case 'vinyl': {
  grade('#421622',accent)
  const r=200+48*distance
  pose(59,-50,-.18,()=>{
   record(72*reveal,0,r)
   for(const a of [.45,3.59]){
    c.beginPath();c.arc(72*reveal,0,r-6,a,a+.43);c.arc(72*reveal,0,76,a+.43,a,true);c.fillStyle='#f8c9a526';c.fill()
   }
   pose(185,-212,.24+.05*drift,()=>{
    box(0,75,10,150,'#c5b9a5');ring(0,0,26,ink);ring(0,0,17,'#a49b91')
    pose(-13,164,.76,()=>{box(0,0,28,58,white);box(0,24,21,9,accent)})
   })
  })
  pose(-123+30*drift,-31,.085,()=>{
   c.shadowColor='#0009';c.shadowBlur=25*base;box(0,0,284,284,white);c.shadowBlur=0
   photo(0,-21,272,231);type(upper,0,118,29,ink,262)
  })
  type(artist,0,205,34,ink);break
 }
 case 'torn': {
  full()
  const rough=i=>sin(i*178)*11+cos(i*32)*6
  pose(0,-42,-.135+.04*pulse,()=>{
   for(const side of [-1,1]){
    c.beginPath()
    for(let i=-40;i<=40;i++)c.lineTo(10*i,side*(94+rough(i)+distance*50))
    for(let i=40;i>=-40;i--)c.lineTo(10*i,side*(62+rough(i+6)))
    c.fillStyle=white;c.fill()
   }
   box(0,0,720,143,accent)
   const letters=Array.from(upper).slice(0,52),cell=min(92,505/letters.length)
   letters.forEach((letter,i)=>{
    const offset=max(0,1-local*6+i/letters.length)
    pose(cell*(i-(letters.length-1)/2),offset*75*sin(i*5)+rough(i)*.36,.085*sin(i*28+phase),()=>{
     if(i%3===1)box(0,0,cell,99,ink)
     type(letter,0,4,102,i%3===1?white:ink,cell*.97)
    })
   })
  })
  tag(call,65,132,310,white);break
 }
 case 'letter':
  fill('#622b37')
  pose(-76,-66,-.21,()=>{box(0,0,395,492,white);photo(0,-31,366,400)})
  pose(15+35*drift,4+108*distance,.075*drift+.07,()=>{
   box(0,0,438,368,'#fff2d5')
   for(let i=-3;i<=3;i++)box(0,i*46,411,1,'#bfab9c')
   photo(154,-120,76,89);ring(122,-92,37,'#922533aa',3)
   for(let i=0;i<4;i++)box(155,-101+i*7,100,1,'#922533aa')
   type(artist,-63,-112,22,ink,242,'Courier New')
   type(headline.slice(0,Math.ceil(reveal*headline.length)),0,-22,48,ink,398,'Georgia',400)
   type(call,12,114,24,'#9b313d',370,'Courier New')
  });break
 case 'rails': {
  grade('#191841',accent)
  ring(-111,-140,110,'#ffefbf')
  for(let i=0;i<16;i++)box(((i*137+t*9)%1100)-550,-267+i*12,90+65*cos(i),2+i%4,'#ffcfbf65')
  skyline(205,14);skyline(304,48)
  for(let i=0;i<5;i++)pose(0,-211+i*10,.11,()=>box(0,0,W*2,2,ink))
  for(let i=-2;i<=2;i++)pose(i*890+(t*410)%890,0,0,()=>{
   box(0,0,22,H,ink);box(0,-223,106,12,ink);box(14,0,2,H,accent)
  })
  box(0,155+H/4,W,H/2,ink)
  for(let i=0;i<3;i++)box(0,166+i*9,W,3,'#343149')
  pose(0,0,-.37,()=>box(-95+120*drift,0,64,H*2,'#ffefd512'))
  box(0,82,W,105,'#121021cf');type(headline,0,85,51,white,490,'Georgia');break
 }
 case 'count': {
  fill(dark)
  const remain=max(0,duration-t)
  for(let i=0;i<60;i++)pose(0,-60,i*tau/60,()=>{
   box(0,-221,i%5?2:5,i%5?9:26,i/60<remain/duration?accent:'#544a47')
  })
  mask(0,-60,390,208,()=>{
   for(let i=0;i<=1;i++)type(String(max(0,Math.ceil(remain)-i)).padStart(2,'0'),0,-49+212*(i-Math.pow(1-(remain%1||1),7)),221*kick)
  })
  box(0,-60,388,6,dark)
  type(upper,0,191,44,accent);break
 }
 case 'mirror': {
  for(const side of [-1,1])pose(0,0,0,()=>{
   const edge=Math.ceil(W/2)
   for(let i=0;i<28;i++){
    const x=i*edge/28
    const bend=sin(5*x/edge+t*2)*(.2+pulse)*38
    // Sample only the refracted strip instead of redrawing the entire photo through each clip.
    const iw=image?.videoWidth||image?.naturalWidth||image?.width
    const ih=image?.videoHeight||image?.naturalHeight||image?.height
    if(iw&&ih){
     const fit=max((edge+130)/iw,H/ih)*1.14
     const strip=edge/28+.5/base
     c.drawImage(image,iw/2+(x-edge/2-bend)/fit,(ih-H/fit)/2,strip/fit,H/fit,x,-H/2,strip,H)
    }else mask(x+edge/56,0,edge/28+1,H,()=>photo(edge/2+bend,0,edge+130,H,1.14))
   }
  },side,1)
  fill('#07102b6b')
  pose(0,-54,-PI/2,()=>{box(0,0,545,60,ink);type(upper,0,2,43,accent,506)})
  break
 }
 case 'play': {
  grade('#153726',ink)
  for(let i=4;i>=0;i--){
   const shift=sin(t*.93+i*.56)*i
   pose(21*shift,-98-i*9,.068*shift,()=>{
    box(0,0,357,357,i%2?white:accent)
    photo(0,0,351,351,kick)
    if(i)box(0,0,351,351,'#061f20ae')
   })
  }
  type(headline,0,125,34,white,375,'Arial')
  box(0,169,368,4,'#ffffff44');box(-184+184*t/duration,169,368*t/duration,5,accent)
  ring(-184+368*t/duration,169,8,accent);tag(call,0,-319,278);break
 }
 case 'tape': {
  photo(0,-32,W,548,1.1,4*sin(32*t))
  const roll=(t*144)%535-302
  mask(0,-32,W,548,()=>{
   for(let j=0;j<10;j++)mask(0,roll+j*4,W,5,()=>photo(0,-32,W,548,1.18,34*sin(j+t*27)*pulse))
  })
  for(let y=-306;y<240;y+=6)box(0,y,W,2,'#11112844')
  type('PLAY  ►',-155,-255,25,white,132,'Courier New')
  type('00:'+String(floor(t)).padStart(2,'0')+':'+String(floor(t*24)%24).padStart(2,'0'),152,199,23,white,154,'Courier New')
  for(const k of [-1,0,1])type(upper,k*6*pulse,-21+k*3,69,[accent,'#81deee',white][k+1])
  box(0,roll,W,4,'#ffffff66');break
 }
 case 'fold': {
  fill(white)
  pose(0,-18,-.08+.06*drift,()=>{
   const theta=.52+.35*sin(t*1.5)+.38*distance
   for(const side of [-1,1]){
    const project=u=>840/(840-u*sin(theta))
    const span=180*cos(theta)*project(180)
    for(let i=0;i<24;i++){
     const u=i*7.5,k=project(u),x=u*cos(theta)*k
     const dx=(u+7.5)*cos(theta)*project(u+7.5)-x
     mask(side*(x+dx/2),0,dx+1,393*k,()=>{
      if(side<0)photo(-span/2,0,span+2,394*k)
      else box(span/2,0,span+2,394*k,ink)
      box(side*(x+dx/2),0,dx+1,394*k,'rgba(0,0,0,'+(.34*(1-i/24))+')')
     })
    }
    if(side>0)pose(span/2,0,PI/2,()=>type(upper,0,0,min(94,span*.76),accent,375))
   }
   box(0,0,2,394,accent)
  })
  type(artist,0,-311,43,ink);break
 }
 case 'bus':
  grade('#141829','#040507')
  for(let i=-4;i<=4;i++)box(0,i*52,536,49,'#272325')
  for(let i=-3;i<=3;i++)type(i===0?upper:artist,0,i*52,32,i===0?accent:'#847765',476,'Courier New')
  box(0,52*(phase%7-3),521,3,accent);tag(call,0,-298);break
 case 'blue':
  full();pose(-26,-53,-.16+.025*drift,()=>{
   box(0,0,382,456,white);photo(0,-27,348,360,1.08)
   type(headline,0,186,27,ink,338,'Courier New')
   box(-4,-219,147,38,'#cab491de')
  });break
 case 'drop':
  for(let i=1;i<=9;i++){
   const r=30+((i*60+80*t)%540)
   pose(0,-45,.785+drift*.08,()=>{c.strokeStyle=i%3?accent:white;c.lineWidth=i%3?2:10;c.strokeRect(-r,-r,r*2,r*2)})
  }
  box(0,-45,536,123,ink);type(upper,0,-40,92*kick);break
 case 'badge':
  fill('#3a1c33')
  pose(0,-50,.15*sin(t*2),()=>{
   box(0,-365,46,350,accent);box(0,0,382,489,white);box(0,-206,77,14,ink)
   photo(0,-35,300,228);type(artist,0,117,39,ink,340)
   for(let i=-30;i<=30;i++)box(i*5,181,1+abs(i%4),42,ink)
  });break
 case 'moon':
  grade('#15152e','#494276')
  ring(0,-83,201,accent);ring(78*drift,-110,177,'#24203e')
  for(let i=0;i<25;i++)box(sin(i+t)*16,106+i*5,220+90*sin(i*4+t),2,accent)
  type(headline,0,-35,54,white,500,'Georgia',400);break
 case 'slide':
  fill('#bc4933')
  for(let i=-1;i<=1;i++)pose(i*411+22*drift,-45,i*.09,()=>{
   box(0,0,392,420,'#f8eeda');photo(0,-20,350,316,1+.08*abs(i))
   type(i===0?headline:artist,0,168,24,ink,330,'Courier New')
  });break
 case 'fax':
  fill('#061916')
  for(let i=0;i<11;i++)mask(0,-190+i*32,570,32,()=>type(upper,pulse*45*sin(i*9),-25,222,accent))
  box(0,320*(t%1)-190,W,4,white);type(call,0,165,24,white,455,'Courier New');break
 case 'seal':
  fill('#221911')
  for(let i=0;i<64;i++)pose(0,-50,i*tau/64+t*.08,()=>box(0,-194,2,i%4?14:42,accent))
  ring(0,-50,163,accent,1);type(headline,0,-60,54,accent,300,'Georgia',400)
  type(artist,0,12,19,white,255,'Arial');break
 case 'stack':
  fill(white)
  for(let i=-2;i<=2;i++)type(upper,(-1)**i*distance*70,-42+i*107,108,i===phase%5-2?accent:ink)
  break
 case 'room':
  grade('#10191c','#2b4845')
  for(let i=-2;i<=2;i++)pose(i*98,-56,0,()=>mask(0,0,89,411,()=>photo(-i*98,0,524,441,1.1,17*drift)))
  type(headline,0,199,38,white,470,'Georgia');break
 case 'hinge':
  grade('#534138',ink)
  pose(0,-40,-.08,()=>{
   photo(100,0,240,340)
   const fold=.66+.22*drift
   pose(-130*fold-20,0,0,()=>{box(0,0,260,340,accent);type(upper,0,0,49,ink,230)},fold,1)
   box(-20,0,7,340,ink)
  });break
 case 'train':
  grade('#936698','#ffa576');skyline(62,35)
  for(let i=0;i<8;i++)box(0,92+i*14,W,10,ink)
  box(0,350,W,296,'#241e32')
  for(let i=0;i<3;i++)box((i*475+t*260)%1425-712,0,27,H,ink)
  tag(upper,0,-170,394,white);break
 case 'proof':
  for(let i=-1;i<=1;i++){
   const y=i*207-44
   photo(0,y,435,193,1.1+.16*(i+1),i*11*drift)
   if(phase%3!==i+1)box(0,y,435,193,'#08060aca')
   type('0'+(i+1),-247,y,20,accent)
  }
  pose(239,-43,PI/2,()=>type(upper,0,0,30,white,465));break
 case 'steps':
  full()
  for(let i=0;i<5;i++){
   const x=-90+i*43,y=95-i*75
   box(x,y,318,78,phase%5===i?accent:ink)
   type(upper,x,y,55,phase%5===i?ink:white,284)
  }break
 case 'case':
  grade('#9699ad','#292537')
  pose(0,-41,-.14,()=>{
   for(let j=14;j>=0;j--)box(j,j,407,380,j%2?'#676b7d':white)
   photo(15,0,362,365);box(-180,0,35,376,ink)
   mask(0,0,404,380,()=>pose(360*drift,0,.42,()=>box(0,0,55,720,'#ffffff55')))
  },.84+.1*drift,1)
  type(upper,0,197,29);break
 case 'silk':
  fill('#241620')
  for(let i=0;i<35;i++){
   c.strokeStyle=accent;c.globalAlpha=.23;c.lineWidth=1+i/17;c.beginPath()
   c.moveTo(-W/2,-280+i*5);c.bezierCurveTo(200,-400+90*drift,-225,320,W/2,42+i*5);c.stroke()
  }
  c.globalAlpha=1;type(headline,0,-38,61,white,495,'Georgia',400);break
 case 'echo':
  for(let i=12;i>=0;i--){
   c.globalAlpha=1-i/14
   type(upper,i*8*drift,-140+i*20,78,i===0?white:accent,415)
  }
  c.globalAlpha=1;break
 case 'arc':
  fill('#351433')
  for(let i=22;i>=0;i--)ring(0,66,25+i*20+10*sin(t+i*.26),[accent,'#faba4b','#48225e','#ee512a'][i%4])
  box(0,H/4+67,W,H/2,'#351433')
  type(headline,0,120,58,white,510,'Georgia');break
 case 'card':
  fill('#1f3b46')
  pose(0,-36,-.06,()=>{
   box(0,0,517,347,white)
   for(let i=-7;i<=7;i++)for(const side of [-1,1])pose(i*33,side*162,.4,()=>box(0,0,21,13,i%2?accent:'#25438b'))
   photo(-114,0,234,263);type(headline,116,-4,36,ink,196,'Georgia')
   type(artist,116,53,19,ink,190,'Courier New')
   pose(170,-90-distance*50,-.21,()=>{ring(0,0,48,accent,3);type(call,0,0,17,accent,89)})
  });break
 case 'strip':
  pose(0,-39,.16,()=>{
   for(let j=-1;j<=1;j++)photo(j*426-80*drift,0,409,270,1.2+.18*j)
   perforations(-157);perforations(157)
  })
  type(upper,0,192,47,accent);break
 case 'fly':
  fill('#474342')
  for(let i=0;i<4;i++)pose(32*(i-2),-43,(i-3)*.22-.08*drift,()=>{
   box(0,0,366,469,i%2?accent:white)
   photo(0,-41,319,318);type(upper,0,166,48,ink,316)
  });break
 case 'xray':
  full()
  mask(0,198*drift,600,153,()=>{
   c.globalCompositeOperation='difference';fill(white)
  })
  for(let i=-2;i<=2;i++)ring(0,-18,156+i*18,accent,2)
  tag(artist,0,-24,382,ink,accent);break
 case 'doors':
  photo(0,-30,W,H,kick)
  for(const side of [-1,1]){
   const edge=(1-enter)*225+44
   box(side*(W/2-edge/2),0,edge,H,'#481427')
   box(side*(W/2-edge),0,4,H,accent)
  }
  box(0,124,468,119,ink);type(headline,0,127,49,accent,430,'Georgia');break
 case 'track':
  fill('#1f2c25')
  photo(-149,-212,175,175,kick)
  type(upper,93,-211,46,white,255)
  for(let i=0;i<4;i++){
   const y=-58+i*68
   const line=p.lines?.[i]
   const active=line?line===cue:i===phase%4
   box(0,y,486,62,active?accent:ink)
   type('0'+(i+1),-206,y,25,active?ink:white)
   type(line?.text||[artist,headline,call,p.date||artist][i],21,y,24,active?ink:white,372,'Arial')
  }break
 case 'blinds':
  full()
  pose(0,0,-.28,()=>{
   for(let i=-30;i<=30;i++)box(0,i*48+18*drift,W+H,19+8*sin(t*.6),'#110b21a6')
  })
  type(headline,0,2,59,white,510,'Georgia',400);break
 case 'dusk':
  grade('#562c6a',accent);ring(116,-101,132,'#ffdc9f')
  for(let i=0;i<6;i++)box(112,-116+i*19,280,7,'#ef9f91')
  skyline(285,12);box(0,287+H/4,W,H/2,ink)
  for(const side of [-1,1])box(side*227,60,9,441,ink)
  box(0,-147,468,9,ink);tag(upper,0,-239,382);break
 case 'dial':
  fill('#342823');box(0,-52,530,315,'#b3a288')
  box(0,-108,492,119,ink)
  for(let i=-20;i<=20;i++)box(i*11,-115,2,i%4?21:46,white)
  box(182*drift,-111,4,88,accent)
  for(const side of [-1,1]){ring(side*181,30,53,ink);ring(side*181,30,45,'#594439')}
  type(headline,0,32,27,ink,236,'Courier New');break
 case 'weld':
  for(let i=-6;i<=6;i++)pose(i*73,-61,.25,()=>box(0,0,48,218+190*abs(sin(i+t))+74*pulse,i%3?accent:white))
  pose(0,-51,-.08,()=>{box(0,0,W*1.5,97,ink);type(upper,0,0,69*kick)})
  break
 case 'rift':
  for(let i=0;i<18;i++){
   const dx=65*sin(i*6+phase)*pulse
   mask(0,-279+i*28,600,28,()=>photo(dx,-41,643,544,1.18))
  }
  for(const side of [-1,1])mask(0,side*55-44,552,110,()=>type(upper,side*(21+24*drift),-44,103,side===1?accent:white,452))
  break
 case 'scroll':
  full();grade('#0001','#000e')
  mask(0,-48,520,460,()=>{
   const credits=[artist,headline,call,p.date,...(p.lines||[]).map(l=>l.text)].filter(Boolean)
   for(let i=0;i<credits.length;i++)type(credits[i],0,((i*112+260-t*65)%(credits.length*112)+credits.length*112)%(credits.length*112)-210,i===0?54:34,i===0?accent:white,466,'Georgia')
  });break
 case 'orchid':
  fill('#352339')
  for(let i=0;i<12;i++)pose(0,-56,i*PI/6+t*.17,()=>{
   c.beginPath();c.ellipse(0,-108,42+7*drift,121,0,0,tau);c.fillStyle=i%2?accent:'#bb689a';c.fill()
  })
  ring(0,-56,99,ink);type(headline,0,-56,33,white,179,'Georgia');break
 case 'prism':
  for(let i=0;i<8;i++)pose(0,-47,i*PI/4+.09*t,()=>{
   c.beginPath();c.moveTo(0,0);c.lineTo(-108,-248);c.lineTo(108,-248);c.closePath();c.clip()
   photo(0,-127,296,316,1.3,28*drift)
  })
  tag(upper,0,-47,375);break
 case 'street':
  full()
  pose(0,0,-.47,()=>{
   for(let i=-6;i<=6;i++)box(0,i*96+(t*80)%96,365,55,'#fffeeab0')
  })
  pose(0,-43,.16,()=>tag(upper,0,0,494,ink,accent));break
 case 'wave':
  fill('#3a1731')
  for(let i=-15;i<=15;i++)for(let j=-10;j<=10;j++){
   const x=i*25+22*sin(t+j*.5),y=j*25-35+20*cos(i*.4+t)
   box(x,y,26,26,(i+j)%2?accent:'#523292')
  }
  type(upper,0,-36,71*kick,ink);break
 case 'key':
  grade('#13312c','#08161b')
  pose(0,-45,.19*drift,()=>{
   ring(0,-178,123,accent);ring(0,53,123,accent);box(0,-62,246,235,accent)
   ring(0,-247,18,ink);ring(0,-247,43,white,3)
   type(artist,0,-123,21,ink,213,'Georgia')
   type(headline,0,-55,46,ink,215,'Georgia');type(call,0,58,19,ink,184)
  });break
 case 'timer':
  full();fill('#16142288')
  for(const side of [-1,1]){
   const digit=String(Math.ceil(duration-t)).padStart(2,'0')[side===-1?0:1]
   pose(side*115,-63,0,()=>{
    box(0,0,218,267,ink);type(digit,0,9,213,accent)
    box(0,0,218,5,'#38353d')
   },1,side===1?1-.26*Math.exp(-(t%1)*9):1)
  }
  type(upper,0,146,34);break
 case 'player':
  grade('#39413f',ink)
  for(let i=2;i>=0;i--)pose(0,-80-i*38,.07*i*drift,()=>{
   const width=481-i*37
   box(0,0,width,222,i===0?white:i===1?accent:'#667875')
   photo(-width/2+106,0,174,174,kick)
   type(headline,89,-34,33,ink,223,'Arial');type(artist,89,14,19,ink,220,'Arial')
   box(89,59,201,4,ink);ring(-11+200*t/duration,59,8,accent)
  })
  tag(call,0,129,247);break
 case 'scope':
  full()
  c.beginPath();c.rect(-W/2,-H/2,W,H);c.arc(40*drift,-48,201+12*pulse,0,tau)
  c.fillStyle='#080818e8';c.fill('evenodd')
  box(40*drift,-48,44,1,white);box(40*drift,-48,1,44,white)
  type(upper,0,-296,24,accent,389,'Courier New');break
 case 'punch':
  fill(accent)
  pose(0,-30,-.05,()=>{
   box(0,0,491,390,'#fffaeb')
   for(let i=-7;i<=7;i++)for(let j=-3;j<=3;j++)if(abs(j)>1)ring(i*30,j*49,(i+j+phase)%4?5:11,ink)
   type(upper,0,0,75,ink,453)
  });break
 case 'city':
  grade('#25144c','#f79d87');skyline(214,13);skyline(350,45)
  box(0,H/4+345,W,H/2,ink)
  pose(-133,-119,-.045,()=>{
   box(0,0,157,395,ink)
   pose(0,0,-PI/2,()=>type(upper,0,0,63,accent,344))
   box(-69,0,3,368,accent)
  })
  break
 }
 c.restore()
 // Keep captions separate from the cover artwork. Follow imported word cues when present.
 const closing=t>=duration-min(1.4,duration*.2)
 const caption=cue?.text||(['proof','xray','scope','orchid'].includes(key)?headline:'')
 const bold=['torn','steps','street','fly','stack','drop','weld','punch','echo','wave'].includes(key)
 const editorial=['moon','seal','letter','blue','room','card','silk','orchid','key','doors'].includes(key)
 const machine=['bus','tape','count','rift','fax','timer','scope','dial','proof'].includes(key)
 if(caption){
  const words=caption.trim().split(/\s+/)
  const progress=cue?(time-cue.start)/max(.01,cue.end-cue.start):0
  const current=cue?.wordTimes?.length===words.length
   ?cue.wordTimes.findLastIndex(at=>at<=time):floor(progress*words.length)
  const group=bold?4:7
  const first=max(0,floor(current/group)*group)
  const line=words.slice(first,first+group)
  const fontSize=min(54,(bold?46:36)*size)*(1+min(.05,pulse*.033))
  const age=cue?time-cue.start:local
  const slide=Math.exp(-age*10)
  const y=max(-338,min(323,lyricY+((p.textY??70)-70)*8))+2*drift
  const font=face||(editorial?'Georgia':machine?'Courier New':bold?'Impact':'Arial')
  const text=line.join(' ')
  const weight=editorial?400:700
  c.font=weight+' '+fontSize+'px '+font+', Arial, sans-serif'
  const width=max(1,c.measureText(text).width)
  const fit=min(1,lyricWidth/width)
  const offset=(lyricWidth-width*fit)/2
  const x=p.align==='left'?-offset:p.align==='right'?offset:0
  const highlight=p.highlight!=='Line'&&cue&&current>=0
  pose(x+(machine?24*slide:0),y+(machine?0:16*slide),bold?-.035:0,()=>{
   if(bold)box(0,0,width*fit+36,fontSize+20,accent)
   else if(machine||key==='fold')box(0,0,width*fit+32,fontSize+20,ink)
   else {c.shadowColor=ink;c.shadowBlur=10*base;c.shadowOffsetY=2*base}
   const color=bold?ink:(p.ink||lyricColor)
   type(text,0,0,fontSize,color,lyricWidth,font,weight)
   if(highlight){
    const column=current-first
    const before=column?line.slice(0,column).join(' ')+' ':''
    const left=(c.measureText(before).width-width/2)*fit
    const span=c.measureText(line[column]).width*fit
    if(machine)box(left+span/2,fontSize*.54,span,3,accent)
    else mask(left+span/2,0,span,fontSize*1.6,()=>type(text,0,0,fontSize,bold?white:accent,lyricWidth,font,weight))
   }
  })
 }
 if(artist&&artist!==headline&&!['fold','badge','track','key','player','scroll','letter','vinyl','card','bus'].includes(key)){
  c.shadowColor=ink;c.shadowBlur=5*base
  type(artist.toUpperCase(),0,-366,21,white,426,machine?'Courier New':'Arial')
  c.shadowBlur=0
 }
 if(call&&!['gate','play','torn','bus','fax','track','key','player','letter','card','scroll'].includes(key)){
  if(closing)tag(call,0,371,318,accent)
  else {
   c.shadowBlur=4*base;c.shadowColor=ink
   type(call.toUpperCase(),0,365,22,key==='fold'?ink:white,407,editorial?'Georgia':'Arial')
   c.shadowBlur=0
  }
 }
 const transitionTime=min((p.transitionMs||240)/1000,(scene.next-scene.at)*.45)
 if(index&&local<transitionTime){
  const amount=1-local/transitionTime
  const transition=scene.clip?.transition||p.transition
  if(transition==='wipe')box(-W/2+W*amount/2,0,W*amount,H,accent)
  else if(transition==='flash'){c.globalAlpha=.42*amount;fill(white)}
  else if(transition==='dissolve'){c.globalAlpha=.5*amount;fill(ink)}
 }
 c.restore()
 return pulse
}
