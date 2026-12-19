import {reels,reel} from './reels.js'
import {tidal} from './tidal.js'
export const editions=[
 {id:'Tide',title:'Liquid horizon',art:'mist',format:'Cinematic',color:'#e55b56',genre:'Surreal'},
 {id:'Type',title:'Type pressure',art:'fire',format:'Lyric',color:'#ff4219',genre:'Typography'},
 {id:'Press',title:'Record press',art:'cover',format:'Release',color:'#eb401d',genre:'Editorial'}
]
export function editionOptions(item){
 return {arrangement:item.id,format:item.format,color:item.color,ink:'#fff4d8',style:'Cinematic',mode:'Hybrid montage',intro:'Automatic',font:'Auto',pace:item.id==='Type'?'Fast':'Balanced',intensity:70,particles:'Off',texture:'Off',atmosphere:'Off',camera:'',transition:'',depth:100,warp:65,textScale:100}
}
const buffers=new WeakMap()
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>1-(1-clamp(x))**4
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const TAU=2*Math.PI
function signals(a,time){
 const k=Math.floor(time*50)
 return [0,1,2].map(j=>{
  let sum=0
  for(let d=0;d<6;d++)sum+=(a.frequencies?.[k-d]?.[j]??a.energy[k-d]??0)*(6-d)
  return Math.min(1,sum/21*[1.7,1.85,5][j])
 })
}
export function editionFrame(c,p,shots,index,time,images,plate){
 const W=c.canvas.width,H=c.canvas.height,U=Math.min(W,H),X=W/2,Y=H/2
 const a=p.analysis,t=Math.max(0,time-p.start),phase=clamp(t/p.length)
 const shot=shots[index],clip=shot.clip,local=time-shot.at,span=shot.next-shot.at
 const u=clamp(local/span),k=clip.curve==='Linear'?u:clip.curve==='Ease out'?ease(u):smooth(u)
 const last=index===shots.length-1
 const gain=(p.intensity??70)/100,delta=(p.beatOffset||0)/1000
 const beat=a.beats.findLastIndex(b=>b+delta<=time)
 const beatAge=beat<0?99:time-a.beats[beat]-delta
 const bands=signals(a,time).map(n=>n*gain),[bass,mid,treble]=bands
 const kick=Math.exp(-beatAge*9)*(.13+bass+.36*mid)*gain
 const scale=(p.textScale||100)/100
 const A=p.color||'#ff471e',B='#141415',P=p.ink||'#fff4dc'
 const title=p.hideTitle?'':p.title||'',artist=p.artist||''
 let selectedPlate=plate
 if((clip.visual||p.fixBackdrop)&&reels.some(r=>r[0]===shot.visual)){
  let surface=buffers.get(c.canvas)
  if(!surface){
   surface=document.createElement('canvas')
   surface.width=W;surface.height=H;buffers.set(c.canvas,surface)
  }
  if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H}
  reel(surface.getContext('2d'),shot.visual,t,W,H,bands[0])
  selectedPlate=surface
 }
 const img=(!clip.ignoreImage&&images['scene'+(clip.image??shot.source)])||images['clip:'+shot.visual]||((clip.visual||p.fixBackdrop)&&selectedPlate)
 const cover=images.cover||images.artistImage||images.background||plate
 const camera=clip.camera||p.camera
 const lock=camera==='locked'
 const z0=clip.zoomFrom??(camera==='pull'?120:100),z1=clip.zoomTo??(camera==='pull'?100:115)
 const zoom=(z0+(z1-z0)*(lock?0:k))/100
 const focus=clip.focus!=null?clip.focus/100:camera==='left'?1-k:camera==='right'?k:.5
 const face=p.font==='Auto'||!p.font?'Impact':p.font
 c.save();c.setTransform(1,0,0,1,0,0);c.textBaseline='middle';c.textAlign='center'
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 function mask(x,y,w,h,fn){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();fn();c.restore()}
 function photo(source,x,y,w,h,z=1,fx=.5){
  const iw=source?.videoWidth||source?.naturalWidth||source?.width,ih=source?.videoHeight||source?.naturalHeight||source?.height
  if(!iw||!ih||w<1||h<1)return
  const crop=Math.min(iw/w,ih/h)/Math.max(1,z)
  c.drawImage(source,(iw-w*crop)*fx,(ih-h*crop)*.5,w*crop,h*crop,x,y,w,h)
 }
 function type(value,x,y,width,height,color,font=face,stretch=true,outline=false){
  if(!value||height<=0||width<=0)return
  c.save()
  c.font='100px '+font+', Arial, sans-serif'
  const m=c.measureText(value),h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||100
  const sy=height/h,sx=Math.min(width/Math.max(1,m.width),sy*(value.length<3?1.65:3.5))
  c.translate(x,y);c.scale(stretch?sx:Math.min(sx,sy),stretch?sy:Math.min(sx,sy))
  const base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  if(value===title&&c.canvas.titleAreas)c.canvas.titleAreas.push({inverse:c.getTransform().inverse(),left:-m.width/2,right:m.width/2,top:-h/2,bottom:h/2})
  if(outline){c.strokeStyle=color;c.lineWidth=1.25;c.strokeText(value,0,base)}
  else{c.fillStyle=color;c.fillText(value,0,base)}
  c.restore()
 }
 function label(value,x,y,width,color,size=.022){
  c.save();c.font='bold '+U*size+'px Arial';c.letterSpacing=U*.003+'px';c.fillStyle=color
  c.fillText(String(value).toUpperCase(),x,y,width);c.restore()
 }
 const count=String(index+1).padStart(2,'0')
 rect(0,0,W,H,B)
 if(p.arrangement==='Tide'){
  const tint=(/^#[0-9a-f]{6}$/i.test(A)?A:'#dc675b').slice(1).match(/../g).map(x=>parseInt(x,16)/255)
  const view=(p.depth??100)/100*(.98+.035*kick)*(clip.zoomFrom!=null||clip.zoomTo!=null||camera?zoom:1)
  const ok=tidal(c,W,H,{phase,t:t*(.41+gain*.58),bands,tint,view,shape:(p.warp??65)*.014})
  if(!ok){
   const grad=c.createLinearGradient(0,0,0,H)
   grad.addColorStop(0,B);grad.addColorStop(.52,A);grad.addColorStop(1,'#101739')
   rect(0,0,W,H,grad)
   for(let n=0;n<96;n++){
    const v=n/95,angle=v*TAU+t*.32
    c.beginPath();c.ellipse(X+Math.sin(angle)*U*.13,Y+U*(v-.5)*.4,U*(.24+.08*bass),U*(.08+.06*mid),angle,0,TAU)
    c.strokeStyle=n%6?P+'88':A;c.lineWidth=U*.002;c.stroke()
   }
  }
  if(img||images.footage||images.background){
   c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.56
   photo(img||images.footage||images.background,0,0,W,H,zoom,focus);c.restore()
  }
  const visibility=Math.max(1-smooth((t-1.9)/.8),smooth((t-p.length+3.5)/.9))
  if(visibility>0){
   c.save();c.globalAlpha=visibility
   c.shadowBlur=.024*U;c.shadowColor='#110923'
   type(title,X,H*.754,W*.79,U*.088*scale,P,p.font==='Auto'?'Georgia':face,false)
   label(artist,X,H*.845,W*.8,P);c.restore()
  }
 }else if(p.arrangement==='Type'){
  const cue=p.lines.find(r=>r.start<=time&&time<r.end)
  const words=(clip.phrase||cue?.text||p.overlay||title).toUpperCase().trim().split(/\s+/u)
  const start=cue?.start??shot.at,end=cue?.end??shot.next
  const times=!clip.phrase&&cue?.wordTimes?.length===words.length?cue.wordTimes:words.map((_,n)=>start+n*(end-start)/words.length)
  const hot=Math.max(0,times.findLastIndex(b=>b<=time))
  const word=words[hot],age=time-times[hot],arrive=ease(age/.165)
  const seq=cue?p.lines.indexOf(cue):index
  const mode=clip.typeLayout??(cue?seq%4:(index+1)%4)
  const bg=[P,B,A,B][mode],ink=[B,P,B,P][mode],color=mode===2?P:A
  rect(0,0,W,H,bg)
  const center=H*.487
  const v=.12*H
  const textAt=(str,x,y,w,h,col,outline)=>type(str,x,y,w,h*scale,col,str==='I'?'Georgia':face,true,outline)
  mask(0,v,W,H-2*v,()=>{
   if(mode===0){
    const offset=hot%2?1:-1
    for(let j=-2;j<=2;j++){
     const line=words[(hot+j+words.length*3)%words.length]
     const height=(j===0?.228:.137)*H
     const y=center+Math.sign(j)*(.2+(.15*(Math.abs(j)-1)))*H
     const x=X+(1-arrive)*W*.26*offset*(j%2?1:-1)
     textAt(line,x,y,W*(j===0?.94:1.12),height,j?ink:color,j!==0)
    }
   }else if(mode===1){
    const r=U*(.39+.09*kick+.04*bass)
    circle(X,center,r,color)
    for(let i=0;i<10;i++){
     const y=v+i*(H-2*v)/10,h=(H-2*v)/10
     const dx=(i%2?1:-1)*W*((1-ease(age/.135))*.36+treble*.012)
     mask(0,y,W,h+.7,()=>textAt(word,X+dx,center,W*.92,H*(.47+.1*mid),ink))
    }
   }else if(mode===2){
    c.save();c.translate(X,center);c.rotate(-.18+.1*(1-arrive))
    for(let j=-4;j<=4;j++){
     const stride=W*.81
     const drift=((time-start)*.25%1)*stride*(j%2?1:-1)
     for(let i=-2;i<=2;i++)textAt(word,i*stride+drift,j*.132*H,stride*.96,H*(.115+.009*kick),j===0?color:ink)
    }
    c.restore()
   }else{
    const total=Math.min(words.length,4),first=Math.min(Math.floor(hot/4)*4,words.length-total)
    let y=v
    for(let j=first;j<first+total;j++){

     const size=total===1?H-2*v:j===hot?(H-2*v)*(.52+.09*kick):(H-2*v)*(.48-.09*kick)/(total-1)
     textAt(words[j],X,y+size*.5,W*.91,size*.87,j===hot?color:ink)
     y+=size
    }
   }
  })
  if(img||images.background||images.footage){
   c.save();c.globalCompositeOperation='overlay';c.globalAlpha=.47
   photo(img||images.background||images.footage,0,0,W,H,zoom,focus);c.restore()
  }
  label(artist,X,H*.065,W*.87,ink)
  label(title,X,H*.905,W*.85,ink)
  rect(0,v-.015*H,W,H*.002,ink);rect(0,H-v+.006*H,W,H*.002,ink)
 }else{
  const paper=P,margin=W*.059,inside=W-2*margin
  const section=clip.printLayout??(last?4:index===0?0:index===shots.length-2?5:1+(index-1)%3)
  const dark=section===1||section===4||section===5
  const bg=dark?B:section===3?A:paper,ink=dark?paper:B
  const picture=img||images.footage||images.background||cover
  rect(0,0,W,H,bg)
  const enter=ease(local/Math.min(.56,span*.45))
  const top=H*.109,bottom=H*.86,h=bottom-top
  label(artist,margin+inside*.29,H*.064,inside*.58,ink,.024)
  label('N° '+count,W-margin-U*.064,H*.064,U*.13,ink,.024)
  rect(margin,H*.089,inside,U*.002,ink)
  mask(margin,top,inside,h,()=>{
   if(section===0||section===4){
    const sz=Math.min(inside*.76,h*.64)
    const y=top+h*.60
    type(title,X,top+h*.113,inside*.99,h*.196*Math.min(1.08,scale),ink,'Georgia')
    c.save();c.translate(X,y+(1-enter)*h*.29);c.rotate((1-enter)*-.29+(last?-.067:.045)*k)
    const radius=sz*.476
    c.save();c.translate(sz*.22*enter,0)
    circle(0,0,radius,dark?'#363439':B)
    for(let j=0;j<45;j++){
     c.beginPath();c.arc(0,0,radius*(.28+j*.0158),0,TAU)
     c.lineWidth=1;c.strokeStyle='#ffffff24';c.stroke()
    }
    c.rotate(t*.85);c.beginPath();c.arc(0,0,radius*.64,0,.21)
    c.strokeStyle='#ffffff30';c.lineWidth=radius*.68;c.stroke();c.restore()
    c.shadowBlur=U*.027;c.shadowColor='#0008'
    photo(cover,-sz*.62,-sz*.5,sz,sz,1+.038*bass);c.restore()
   }else if(section===5){
    // Opening the aperture exposes a second plane behind the moving cover.
    const r=U*(.12+.56*k+.025*kick)
    const cx=X+(k-.5)*inside*.28,cy=top+h*.48
    photo(cover,margin,top,inside,h,1.65-.41*k,1-k)
    rect(margin,top,inside,h,'#100d1dbc')
    c.save()
    c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip()
    photo(picture,margin,top,inside,h,1.28-.24*k,focus)
    c.restore()
    c.strokeStyle=paper;c.lineWidth=U*.003
    c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke()
    c.save();c.translate(cx,cy);c.rotate(-.49+.94*k)
    for(let j=0;j<36;j++){
     c.rotate(TAU/36)
     rect(r+.01*U,0,(j%3?.008:.027)*U,.003*U,paper)
    }
    c.restore()
   }else if(section===1){
    for(let j=0;j<3;j++){
     const w=inside/3
     mask(margin+j*w,top,w-3,h,()=>photo(picture,margin,top+Math.pow(1-ease(local/.44-j*.16),2)*h,inside,h,zoom+.08*j,focus))
    }
    rect(margin,top+h*.655,inside,h*.213,B)
    type(clip.phrase||(index>3?artist:title),X,top+h*.758,inside*.95,h*.16,paper,face)
   }else if(section===2){
    const r=Math.min(inside*.48,h*.453)
    c.save();c.beginPath();c.arc(X,top+h*.48,r*enter,0,TAU);c.clip()
    photo(picture,X-r,top+h*.48-r,2*r,2*r,zoom+.035*kick,focus);c.restore()
    const phrase=(clip.phrase||p.overlay||title).toUpperCase()
    rect(margin,top+h*.39,inside,h*.18,B)
    type(phrase,X,top+h*.48,inside*.91,.103*H,paper,face)
   }else{
    photo(picture,margin,top,inside,h*.59,zoom,focus)
    type(clip.phrase||artist,X+(1-enter)*W,top+h*.719,inside,h*.211,B,face)
    type(title,X-(1-enter)*W,top+h*.919,inside,h*.141,B,'Georgia')
   }
  })
  rect(margin,H*.881,inside,U*.002,ink)
  label(last?p.cta:p.overlay||title,X,H*.91,inside,ink,.026)
 }
 const transition=clip.transition||p.transition
 if(index&&transition){
  const q=1-ease(local/Math.min(span*.4,(p.transitionMs||300)/1000))
  if(transition==='wipe')rect(0,0,W*q,H,A)
  if(transition==='flash'||transition==='dissolve'){
   c.globalAlpha=q*(transition==='flash'?.23:1)
   rect(0,0,W,H,transition==='flash'?P:B)
  }
 }
 if(t>p.length-.32){c.globalAlpha=smooth((t-p.length+.32)/.32);rect(0,0,W,H,'#050509')}
 c.restore()
}
