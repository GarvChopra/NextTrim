// A resonant surface. The three bands change the aperture, folds and ridges.
const vertex=`
precision highp float;
attribute vec2 uv;
uniform vec4 sound;
uniform vec2 gaze;
varying vec3 normal,position;
varying vec2 phase;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 surface(vec2 p){
 float u=p.x,v=p.y,t=sound.x;
 float twist=2.*u+.6*sin(t*.48)+.25*cos(2.*u+t)+sound.z*.24;
 vec2 tube=turn(twist)*vec2(.465*cos(v),.31*sin(v));
 float radius=.78+.10*cos(3.*u+t*.49)+.08*sin(2.*u-t*.38);
 tube*=1.+.11*cos(4.*u+t)+sound.y*.19;
 float r=radius+tube.x;
 vec3 q=vec3(r*cos(u),r*sin(u),.25*sin(3.*u+t*.49)+tube.y+.13*sin(2.*u-t*.4));
 q.yz=turn(.61+gaze.y+.20*sin(.37*t))*q.yz;
 q.xz=turn(-.31+gaze.x+.26*sin(.42*t))*q.xz;
 q.xy=turn(.52+.15*sin(.29*t))*q.xy;
 return q;
}
void main(){
 vec3 pt=surface(uv);
 vec3 du=surface(uv+vec2(.003,0))-surface(uv-vec2(.003,0));
 vec3 dv=surface(uv+vec2(0,.003))-surface(uv-vec2(0,.003));
 normal=normalize(cross(du,dv));
 position=pt;
 phase=uv;
 gl_Position=vec4(pt.xy*.69,-pt.z*.35,1.-.12*pt.z);
}`
const fragment=`
precision highp float;
varying vec3 normal,position;
varying vec2 phase;
uniform vec4 sound;
float band(float f,float w){return exp(-abs(f)*w);}
void main(){
 vec3 eye=normalize(vec3(-position.xy,6.-position.z));
 vec3 n=normalize(normal);
 if(dot(n,eye)<0.)n=-n;
 float lines=phase.x*192.+sin(phase.y*2.)*1.6;
 vec3 tangent=normalize(vec3(-sin(phase.x),cos(phase.x),.24));
 n=normalize(n+tangent*sin(lines)*(.018+.035*sound.w));
 vec3 r=reflect(-eye,n);
 float rim=pow(1.-max(0.,dot(n,eye)),2.);
 float a=r.y+.27*r.x-.21*r.z;
 float s=r.x+.24*r.z;
 vec3 blue=vec3(.085,.23,.85),ice=vec3(.66,.86,1.);
 vec3 color=vec3(.021,.025,.05);
 color+=blue*(.68*band(a+.35,4.)+.52*band(s+.67,6.));
 color+=vec3(.42,.27,.85)*band(a-.34,6.);
 color+=ice*(.87*band(a-.58,10.)+.78*band(s+.39,15.)+.9*band(a+.74,19.));
 color+=vec3(.96,.93,1.)*(band(a-.62,65.)+.8*band(s+.35,62.));
 color+=vec3(.98,.47,.28)*band(r.x-.79,12.)*smoothstep(-.5,.5,-position.y);
 color+=vec3(.34,.58,1.)*rim;
 color*=.94+.06*cos(lines);
 color*=smoothstep(-1.35,.33,position.z)*.82+.22;
 gl_FragColor=vec4(pow(color,vec3(.82)),1.);
}`

function instrument(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!gl)return
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source);gl.compileShader(shader)
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return}
 gl.useProgram(program)
 const vertices=[],faces=[],m=320,n=84
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
  vertices.push(i/m*2*Math.PI,j/n*2*Math.PI)
  const k=i*(n+1)+j
  if(i<m&&j<n)faces.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 const buffers=[]
 for(const [target,data] of [[gl.ARRAY_BUFFER,new Float32Array(vertices)],[gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces)]]){
  const buffer=gl.createBuffer();buffers.push(buffer)
  gl.bindBuffer(target,buffer);gl.bufferData(target,data,gl.STATIC_DRAW)
 }
 const attr=gl.getAttribLocation(program,'uv')
 gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
 gl.enable(gl.DEPTH_TEST)
 const time=gl.getUniformLocation(program,'sound'),gaze=gl.getUniformLocation(program,'gaze')
 return {
  draw(t,b,m,h,x,y){
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform4f(time,t,b,m,h);gl.uniform2f(gaze,x,y)
   gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0)
  },
  dispose(){for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program)}
 }
}

export function sculpture(canvas,song,freeze){
 const room=canvas.closest('#opening')
 const cinema=new URLSearchParams(location.search).get('hero')==='cinema'
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let paused=reduce.matches,visible=false,frame=0,previous=0,t=1.1,x=0,y=0,dx=0,dy=0
 let context,analyser,bins
 const bands=[0,0,0]
 const audio=new Audio()
 audio.preload='none';audio.src='/demo.wav';audio.loop=true
 const video=room.querySelector('video')
 const art=cinema?null:instrument(canvas)
 if(cinema){
  room.classList.add('cinematic')
  video.src='/showcase/horizon-loop.mp4'
  song.hidden=true
 }else if(!art){
  room.classList.add('stillArt')
  freeze.hidden=true
 }
 function draw(now){
  if(!visible||!art||!room.isConnected)return
  if(now-previous>=32||paused){
   if(!paused)t+=Math.min(.05,(now-previous)/1000)
   previous=now
   if(analyser&&!audio.paused)analyser.getByteFrequencyData(bins)
   for(let i=0;i<3;i++){
    let energy=0
    const lo=[1,6,44][i],hi=[6,44,145][i]
    if(!audio.paused&&bins)for(let j=lo;j<hi;j++)energy+=bins[j]/((hi-lo)*255)
    bands[i]+=(energy-bands[i])*.29
   }
   x+=(dx-x)*.08;y+=(dy-y)*.08
   art.draw(t,...bands,x,y)
  }
  if(!paused)frame=requestAnimationFrame(draw)
 }
 function sync(){
  cancelAnimationFrame(frame)
  freeze.textContent=paused?'▶':'Ⅱ'
  freeze.ariaLabel=paused?'Resume motion':'Pause motion'
  if(!visible||document.hidden){audio.pause();video.pause();return}
  if(cinema){if(paused)video.pause();else video.play().catch(()=>{})}
  else draw(performance.now()+34)
 }
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>.035;sync()},{threshold:[0,.04]})
 io.observe(room)
 const resize=new ResizeObserver(()=>{
  const side=Math.min(1320,Math.round(canvas.clientWidth*Math.min(1.5,devicePixelRatio)))
  if(canvas.width!==side){canvas.width=canvas.height=side;sync()}
 })
 if(art)resize.observe(canvas)
 room.onpointermove=e=>{
  if(e.pointerType!=='mouse'||paused)return
  dx=(e.clientX/innerWidth-.5)*.56;dy=(e.clientY/innerHeight-.5)*.45
 }
 room.onpointerleave=()=>{dx=dy=0}
 freeze.onclick=()=>{paused=!paused;sync()}
 audio.onpause=()=>song.setAttribute('aria-pressed','false')
 song.onclick=async()=>{
  if(!audio.paused)return audio.pause()
  try{
   if(!context){
    context=new AudioContext()
    analyser=context.createAnalyser();analyser.fftSize=512
    bins=new Uint8Array(analyser.frequencyBinCount)
    context.createMediaElementSource(audio).connect(analyser);analyser.connect(context.destination)
   }
   await context.resume();await audio.play()
   if(!visible||!room.isConnected){audio.pause();return}
   song.setAttribute('aria-pressed','true')
  }catch{song.textContent='Retry sound'}
 }
 const media=e=>{if(e.target.tagName==='VIDEO'&&!e.target.muted)audio.pause()}
 const motion=()=>{paused=reduce.matches;sync()}
 reduce.addEventListener('change',motion)
 document.addEventListener('play',media,true)
 document.addEventListener('visibilitychange',sync)
 return ()=>{
  visible=false;sync();resize.disconnect();io.disconnect();art?.dispose();context?.close()
  reduce.removeEventListener('change',motion)
  document.removeEventListener('play',media,true);document.removeEventListener('visibilitychange',sync)
 }
}
