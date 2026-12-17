import {light as lightPass} from './light.js'
// Deterministic, time-based backgrounds. All geometry is generated locally.
export const reels=[
 ['Solar tide','Nature','Warm','#ff9264','#542752'],
 ['Blue hour','Landscapes','Reflective','#a3d9ff','#283868'],
 ['Polar sea','Nature','Dreamy','#62fbea','#062e4d'],
 ['Night express','Urban','Nocturnal','#f99c5c','#623052'],
 ['Signal towers','Urban','Bold','#f94591','#353996'],
 ['Quiet windows','Lo-fi','Reflective','#ffe3ae','#553758'],
 ['Prism corridor','Motion graphics','Energetic','#62e1ff','#38259d'],
 ['Infinity gate','Space','Dreamy','#e49cff','#573687'],
 ['Velocity','Motion graphics','Bold','#ff532f','#6c1c38'],
 ['Silk spectrum','Abstract motion','Tender','#ffaac9','#9f4946'],
 ['Magnetic field','Abstract motion','Dreamy','#69dbff','#143bb8'],
 ['Chroma waves','Abstract motion','Energetic','#c9ff96','#146760'],
 ['House lights','Live stage','Bold','#ffe7a9','#894466'],
 ['Laser show','Live stage','Energetic','#47fddb','#1350b5'],
 ['Dust & velvet','Live stage','Warm','#ffa07c','#981635'],
 ['Paper lanterns','Atmosphere','Romantic','#ff9144','#87284d'],
 ['Deep space','Space','Nocturnal','#76ccff','#302668'],
 ['Firefly garden','Nature','Tender','#eaff90','#175342']
]
const tau=2*Math.PI,noise=i=>Math.abs(Math.sin(i*433.581)*3127)%1
export function reel(c,id,t,w,h,e=.25){
 const n=reels.findIndex(r=>r[0]===id)
 if(n<0)return
 if(n===10&&lightPass(c,w,h,t,e))return
 const [,,,light,sky]=reels[n],variant=n%3
 c.save()
 c.scale(w,h)
 const bg=c.createLinearGradient(0,0,0,1)
 bg.addColorStop(0,'#060719');bg.addColorStop(.52,sky);bg.addColorStop(1,'#050512')
 c.fillStyle=bg;c.fillRect(0,0,1,1)
 function halo(x,y,r,opacity){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,light);g.addColorStop(1,light+'00')
  c.fillStyle=g;c.globalAlpha=opacity;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
 }
 function disc(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,r*w/h,0,0,tau);c.fill()
 }
 halo(.5+.23*Math.sin(.36*t),.46,.65,.28+.15*e)
 if(n<3){
  const x=.57+.13*Math.cos(.24*t)
  halo(x,.42,.35,.75)
  disc(x,.43,.13*Math.min(1,h/w),light)
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(0,.62)
   for(let i=0;i<=100;i++){
    const u=i*.01,q=u*8+t*(j+1)*.07+j*8
    c.lineTo(u,.47+.035*j+.045*Math.sin(q)+.026*Math.cos(q*2.3)+.01*Math.sin(8*q))
   }
   c.lineTo(1,.62);c.fillStyle=['#38254d80','#211c3ac0','#14162b','#080e23'][j];c.fill()
  }
  c.fillStyle='#090e20';c.fillRect(0,.61,1,.4)
  for(let j=0;j<260;j++){
   const y=(noise(j)+t*.08)%1
   c.fillStyle=light;c.globalAlpha=(1-y)*(.08+.62*noise(j+4))
   c.fillRect(x+(noise(j+7)-.5)*(.13+y*.6)+.04*Math.sin(j+3*t),.61+.39*y,.06*y+.009,.001+.004*y)
  }
 }else if(n<6){
  for(let k=0;k<3;k++)for(let j=0;j<17;j++){
   const x=(j*.09+2-(t*(k+1)*.039)%1.53)%1.53-.2,y=.7-noise(j+17*k)*.57+.095*k
   c.fillStyle=['#13183799','#11132be0','#080a18'][k];c.fillRect(x,y,.087,1)
   c.fillStyle=light
   for(let i=0;i<24;i++)if(noise(i+42*j+k)>.55)c.fillRect(x+.01+i%4*.018,y+.015+Math.floor(i/4)*.028,.007,.006)
  }
  if(variant!==1){
   c.fillStyle='#070816';c.fillRect(0,.81,1,.2)
   for(let i=0;i<4;i++)c.fillRect(((i*.45+t*.72)%1.8)-.3,0,.035,1)
   for(let i=0;i<35;i++)halo(noise(i),noise(i+29),.004+noise(i+8)*.015,.38)
  }
 }else if(n<9){
  c.translate(.5+.06*Math.sin(t),.48);c.scale(1,w/h)
  c.globalCompositeOperation='lighter'
  for(let i=0;i<38;i++){
   const f=(i/38+t*(variant===2?.47:.14))%1,r=.02+f**3*1.7
   c.rotate(.008+variant*.025)
   c.strokeStyle=light;c.globalAlpha=.14+.48*f;c.lineWidth=.001+e*.003*f
   if(!variant)c.strokeRect(-r,-r,2*r,2*r)
   else if(variant===1){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
   else for(let j=0;j<12;j++){c.rotate(tau/12);c.beginPath();c.moveTo(r,0);c.lineTo(r*1.19,0);c.stroke()}
  }
 }else if(n<12){
  c.globalCompositeOperation='lighter';c.strokeStyle=light
  for(let j=0;j<50;j++){
   c.beginPath()
   for(let i=0;i<=80;i++){
    const x=i/80,phase=x*(4+variant*3)+t+j*.048
    c.lineTo(x,.36+j*.006+(.11+e*.09)*Math.sin(phase)+.095*Math.cos(phase*1.5+j*.018+t))
   }
   c.lineWidth=.0015;c.globalAlpha=.12+Math.sin(j*.15)**4*.4;c.stroke()
  }
 }else if(n<15){
  c.globalCompositeOperation='screen'
  for(let i=0;i<8;i++){
   const x=i/7,b=x+.48*Math.sin(t*1.4+i*.55)
   halo(x,.15,.15,.7)
   c.beginPath();c.moveTo(x,.15);c.lineTo(b-.14,.95);c.lineTo(b+.14,.95)
   c.fillStyle=light;c.globalAlpha=.06+e*.13;c.fill();c.globalAlpha=1
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<86;i++)disc(noise(i),.86+noise(i+34)*.16-.025*e,.045,'#070715')
 }else{
  c.globalCompositeOperation='screen'
  for(let i=0;i<95;i++){
   const z=noise(i+10),x=noise(i)+.05*Math.cos(t+z*5),y=1.1-((noise(i+3)+t*(.02+z*.06))%1.25),r=.004+z**5*.036
   halo(x,y,r*2,.75);disc(x,y,r*.27,light)
   if(!variant){c.fillStyle='#ff954670';c.fillRect(x-r*.4,y-r*.6,r*.8,r*1.1)}
  }
 }
 c.restore()
}
export const modes=['Hybrid montage','Atmospheric anime','Cinematic abstract','Animated cover','Lyric focus','Music visualizer','Promo trailer']
export function interpret(text,p){
 const patch={}
 if(/anime/i.test(text))Object.assign(patch,{style:'Anime Cinematic',mode:'Atmospheric anime'})
 else if(/cinematic|trailer/i.test(text))Object.assign(patch,{mode:'Promo trailer',style:'Cinematic'})
 if(/rain|monsoon/i.test(text))Object.assign(patch,{atmosphere:'Rain',setting:'rain'})
 if(/nostalgi|emotional|melanchol/i.test(text))Object.assign(patch,{anime:'Melancholic',font:'Georgia',grade:'Midnight'})
 if(/warm|golden/i.test(text))patch.grade='Sunset'
 if(/typography|bold|kinetic/i.test(text))Object.assign(patch,{font:'Impact',lyricStyle:'Kinetic'})
 if(/slow|gentle/i.test(text))Object.assign(patch,{pace:'Slow',transitionMs:900,transition:'dissolve'})
 if(/energetic|faster|variety|chorus/i.test(text))Object.assign(patch,{pace:'Fast',intensity:92,transitionMs:185})
 if(/lyric/i.test(text)&&p.lines.length)patch.format='Lyric'
 return patch
}
