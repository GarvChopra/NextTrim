// Original illustrated lyric sheets. Geometry and highlighting use absolute song time.
const palettes=[
 ['Emerald Pines','Calm','#39c891','#b3ed99','#093d31','#ffffff','Georgia'],
 ['Moon Ferry','Nocturnal','#0b1945','#4769a0','#ccdafe','#ffdb89','Georgia'],
 ['Alpine Air','Bright','#acd8e3','#fff1cf','#103650','#a4321a','Arial'],
 ['Tangerine Bay','Warm','#f58061','#ffdc91','#4d182b','#fffdeb','Georgia'],
 ['Ink Garden','Quiet','#d8d5b7','#f7efd5','#283a36','#963831','Georgia'],
 ['Night Windows','Electric','#16142b','#703352','#f6dbe9','#7affde','Impact'],
 ['Pressed Flowers','Tender','#fff6dc','#f8e6c4','#3f362b','#993f19','Courier New'],
 ['Sakura Letter','Romantic','#efacc6','#ffe0c2','#492646','#8f1049','Georgia']
]
export const verseTemplates=palettes.map(([title,mood,,,,color],i)=>{
 const id='t-verse-'+i
 return {id,title,mood,genre:'Lyrics only',tags:'lyrics only karaoke scenic synced',options:{marketTemplate:id,design:null,arrangement:null,format:'Lyric',style:'Minimal editorial',font:'Auto',textScale:100,color,setting:'automatic',fixBackdrop:false}}
})
export function verseDemo(length){
 const words=['Take the long way home','Past the sleeping town','Where the river turns','And the hills roll down','Keep the window open','Let the morning in','We can take our time','We can start again']
 return words.map((text,i)=>({text,start:i*length/words.length,end:(i+1)*length/words.length}))
}
export function verseFrame(c,p,time){
 const n=Number(p.marketTemplate.slice(8)),[, ,top,bottom,ink,accent,face]=palettes[n]
 const {width:w,height:h}=c.canvas,s=Math.min(w,h),t=time-p.start
 const {sin,cos,PI}=Math,rand=i=>{const f=sin(i*152.07+73)*734.416;return f-Math.floor(f)}
 const box=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 const oval=(x,y,rx,ry,color,angle=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*PI);c.fill()}
 function poly(color,...pts){
  c.fillStyle=color;c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fill()
 }
 function stroke(color,width,x,y,X,Y){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 const sky=c.createLinearGradient(0,0,0,h)
 sky.addColorStop(0,top);sky.addColorStop(1,bottom)
 c.save();box(0,0,w,h,sky)
 function hill(base,color,i){
  const points=[0,h]
  for(let j=0;j<=64;j++){
   const x=j/64
   points.push(w*x,h*(base+.043*sin(x*6+i+t*.06)+.015*sin(17*x+i)+.005*rand(j+i)))
  }
  poly(color,...points,w,h)
 }
 function stars(){
  for(let i=1;i<58;i++){const radius=(.0015+.001*sin(i+t*2))*s;oval(rand(i)*w,rand(i+65)*h*.72,radius,radius,'#ffefd999')}
 }
 function ripples(base,color){
  for(let j=0;j<70;j++)box(w*rand(j)+sin(t+j)*s*.02,h*(base+rand(j+51)*(1-base)),s*(.01+.1*rand(j+77)),s*.002,color)
 }
 if(n===0){
  oval(w*.74,h*.15,s*.085,s*.085,'#eaffbb66')
  for(let k=0;k<3;k++)hill(.76+k*.072,['#60bb86','#22846c','#126050'][k],2+k*3)
  for(let j=0;j<40;j++){
   const x=w*j/39,d=h*(.04+.12*rand(j)+.13*Math.abs(2*j/39-1)**4)
   const color=j%2?'#07392e':'#0a493b'
   box(x,h-d,d*.02,d,color)
   for(let k=1;k<10;k++){
    const y=h-d+k*d*.096,r=d*(.034+k*.016)
    poly(color,x-r,y,x+sin(t+j)*k*.2,y-d*.2,x+r,y,x,y-d*.04)
   }
  }
  stars()
 }else if(n===1){
  stars()
  oval(w*.5,h*.125,s*.089,s*.089,'#ffde9999')
  oval(w*.5,h*.125,s*.072,s*.072,'#ffedbe')
  hill(.8,'#263960',3);hill(.84,'#152c52',5)
  box(0,h*.85,w,h*.15,'#264675');ripples(.85,'#cfe5ff44')
  const x=w*(.32+.15*sin(t*.19)),y=h*.92+sin(t*2)*s*.005
  poly('#101831',x,y,x+s*.22,y,x+s*.19,y+s*.03,x+s*.03,y+s*.03)
  poly('#f7d49b',x+s*.1,y-3,x+s*.1,y-s*.119,x+s*.016,y-3)
  poly('#f4a886',x+s*.11,y-3,x+s*.11,y-s*.093,x+s*.18,y-3)
 }else if(n===2){
  for(let i=0;i<7;i++)oval((rand(i)*w+t*s*.01)%(w+s*.32)-s*.16,h*(.06+rand(i+7)*.1),s*.18,s*.018,'#ffffff66')
  for(let i=0;i<9;i++){
   const x=w*(i/8),y=h*(.74+rand(i)*.14),r=w*.19
   poly('#577e91',x-r,h,x,y,x+r,h)
   poly('#284d67',x-r,h,x,y,x-r*.13,h)
   poly('#f9ffff',x-r*.37,y+(h-y)*.37,x,y,x+r*.42,y+(h-y)*.42,x+r*.04,y+(h-y)*.21,x-r*.11,y+(h-y)*.36,x-r*.17,y+(h-y)*.23)
  }
  hill(.95,'#173b52',7)
 }else if(n===3){
  oval(w*.72,h*.8,s*.19,s*.19,'#fff2b3')
  box(0,h*.82,w,h*.18,'#e77857');ripples(.82,'#ffe79d99')
  for(let i=0;i<5;i++)hill(.92+i*.026,i%2?'#71314a':'#9f4249',i+1)
  for(let i=0;i<5;i++){
   const x=w*(.14+i*.053+.05*sin(t*.42)),y=h*(.13-.04*sin(i))+s*.006*cos(t*2+i)
   for(const dir of [-1,1])stroke(ink,s*.003,x,y,x+dir*s*.016,y-s*(.01+.007*sin(t*4+i)))
  }
 }else if(n===4||n===7){
  const blossom=n===7
  hill(.84,ink+'22',5);hill(.92,ink+'36',9)
  for(const dir of [1,-1]){
   c.save()
   if(dir<0){c.translate(w,h);c.rotate(PI)}
   for(let i=0;i<14;i++){
    const x=s*i*.031,y=h*(.14-i*.009+.02*sin(.4*i))+s*.005*sin(t+i)
    const X=x+s*.031,Y=h*(.14-(i+1)*.009+.02*sin(.4*(i+1)))+s*.005*sin(t+i+1)
    stroke(ink,s*(.015-i*.0009),x,y,X,Y)
    const xx=x+s*.043,yy=y+s*(i%2?.041:-.056)
    stroke(ink,s*.003,x,y,xx,yy)
    if(blossom){
     for(let j=0;j<5;j++)oval(xx+s*.012*cos(j*1.257),yy+s*.012*sin(j*1.257),s*.015,s*.009,i%2?'#fff0eb':'#dc658f',j*1.257)
     oval(xx,yy,s*.005,s*.005,'#e49044')
    }else oval(xx,yy,s*.042,s*.008,i%2?'#446455':'#789072',.6*sin(t*.6+i))
   }
   c.restore()
  }
  if(blossom)for(let i=0;i<26;i++)oval(rand(i)*w+s*.04*sin(i+t),h*((rand(i+20)+t*.046)%1),s*.01,s*.004,'#fff9eeab',i+t)
  else oval(w*.76,h*.84,s*.08,s*.08,'#be543dcc')
 }else if(n===5){
  stars()
  for(let j=0;j<24;j++){
   const x=j*w/24,y=h*(.79+.15*rand(j))
   box(x,y,w/24+1,h,'#18172e')
   for(let k=0;k<9;k++)box(x+w*.008,y+k*s*.025+s*.012,w*.018,s*.009,sin(k+j+t*.75)>0?'#ffb884':'#634166')
  }
  const x=(t*.115%1.5-.5)*w
  box(0,h*.938,w,s*.01,ink)
  for(let i=0;i<6;i++){
   box(x+i*w*.084,h*.91,w*.081,h*.027,'#ee7185')
   for(let j=0;j<4;j++)box(x+i*w*.084+w*(.004+j*.02),h*.914,w*.014,h*.012,'#fff1b9')
  }
 }else{
  for(let i=1;i<32;i++)box(0,h*i/32,w,s*.0015,'#88a9ac55')
  box(w*.083,0,s*.002,h,'#db766d88')
  for(let i=0;i<16;i++){
   const x=rand(i)*w,y=h*(.84+.14*rand(i+3)),xx=x+s*.018*sin(t+i)
   stroke('#829059',s*.004,x,h,xx,y)
   for(let k=0;k<8;k++)oval(xx+s*.019*sin(k*PI/4),y+s*.019*cos(k*PI/4),s*.016,s*.008,i%2?'#fffdf6':'#e28c67',PI/2-k*PI/4)
   oval(xx,y,s*.011,s*.011,'#d79a31')
  }
 }
 const lines=p.lines.filter(l=>l.start<p.start+p.length&&l.end>p.start&&l.text.trim())
 const current=lines.findIndex(l=>time>=l.start&&time<l.end)
 const focus=current<0?Math.max(0,lines.findLastIndex(l=>l.start<=time)):current
 const size=s*(n===5?.071:n===6?.042:.05)*(p.textScale||100)/100
 const step=size*(n===6?1.75:1.48)
 const max=Math.max(1,Math.floor(h*.54/step)),count=Math.min(max,lines.length)
 const first=Math.min(lines.length-count,Math.max(0,focus-Math.floor(count/2)))
 const family=p.font&&p.font!=='Auto'?p.font:face
 const left=n===5||n===6,right=n===7
 c.textBaseline='middle';c.textAlign=left?'left':right?'right':'center'
 const x=left?w*.12:right?w*.89:w*.5,limit=Math.min(w*.79,s*1.55)
 for(let j=0;j<count;j++){
  const i=j+first,line=lines[i],active=i===current
  const enter=active?Math.max(0,1-(time-line.start)/.24)**3:0
  const y=h*.478+(j-(count-1)/2)*step+enter*size*.2
  const text=n===5?line.text.toUpperCase():line.text
  c.font=(n===7?'italic ':'')+(active?'700 ':'400 ')+size+'px '+family
  const wide=Math.min(c.measureText(text).width,limit)
  if(active){
   const l=left?x:right?x-wide:x-wide/2
   if(n===0||n===3)box(l-size*.27,y-size*.65,wide+size*.54,size*1.3,ink+'cd')
   if(n===6)box(l-size*.18,y-size*.45,(wide+size*.36)*(1-enter),size*.9,'#f1c34588')
   if(n===2||n===7)box(l,y+size*.63,wide*(1-enter),size*.046,p.color||accent)
   if(n===5)box(l-size*.46,y-size*.45,size*.13,size*.9,accent)
  }
  c.fillStyle=active?p.color||accent:ink
  c.globalAlpha=active||n===0?1:.76
  c.fillText(text,x,y,limit)
  c.globalAlpha=1
 }
 c.restore()
}
