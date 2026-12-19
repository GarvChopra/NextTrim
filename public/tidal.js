// Original signed-distance scene. All animation is sampled from the audio clock.
let pass
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform vec3 bands, tint;
uniform float t,phase,aspect,drive,view,shape;
const float pi=3.141593;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float land(vec2 p){return .5*noise(p)+.25*noise(p*2.15)+.125*noise(p*4.6)+.065*noise(p*9.5)+.03*noise(p*18.);}
float morph;
float field(vec3 p){
 p.xz*=rot(.41*t);p.xy*=rot(.3*t+.4*sin(phase*6.28));
 p.yz*=rot(p.x*shape+.28*sin(t*.53));
 float ring=length(vec2(length(p.xy)-.71,p.z))-.245;
 float ball=length(p)-.79;
 float folds=sin(5.*p.x+t)*sin(4.*p.y-t*.53)*cos(p.z*5.+t*.7);
 float body=mix(ball,ring,morph)+(.085+.075*bands.y)*folds-.08*bands.x;
 vec3 orbit=vec3(1.08*cos(t*.8),1.03*sin(t*.8),.14);
 float small=min(length(p-orbit)-.137,length(p+orbit)-.095);
 float k=.31,h=clamp(.5+.5*(small-body)/k,0.,1.);
 return mix(small,body,h)-k*h*(1.-h);
}
vec3 sky(vec3 v){
 float f=clamp(v.y*.94+.22,0.,1.);
 vec3 col=mix(vec3(1.,.76,.52),tint,smoothstep(.0,.41,f));
 col=mix(col,vec3(.06,.047,.17),smoothstep(.2,.9,f));
 return col;
}
vec3 world(vec3 v){
 float f=sin(phase*6.28);
 vec3 col=sky(v);
 vec2 q=v.xy/(.45+abs(v.z));
 vec2 sun=q-vec2(.175*f,.17);
 float r=length(sun)+.009*bands.z;
 col=mix(col,vec3(1.,.91,.68),1.-smoothstep(.176,.179,r));
 col+=vec3(.15,.065,.02)*exp(-7.*r);
 for(int i=0;i<4;i++){
  float n=float(i);
  float mountain=land(vec2(q.x*(4.+n*1.3)+n*7.+t*(.025+.01*n),n*3.+.04*t));
  float h=mountain*.20-.086-.028*n+.11*abs(q.x);
  vec3 ridge=mix(tint*.65,vec3(.036,.035,.12),.24+n*.24);
  col=mix(col,ridge,(1.-smoothstep(h-.001,h+.001,q.y))*.91);
 }
 return col;
}
void main(){
 vec2 p=uv*vec2(max(aspect,1.),max(1./aspect,1.));
 float roll=.125*sin(phase*6.283);
 p*=rot(roll);
 float surge=smoothstep(.15,.49,phase)*(1.-smoothstep(.55,.91,phase));
 morph=smoothstep(.02,.39,phase)*(1.-smoothstep(.67,.97,phase));
 vec3 ro=vec3(0.,.15,4.35-1.64*surge-.2*bands.x);
 vec3 rd=normalize(vec3(p*.49+vec2(.05*sin(.32*t),-.055-.14*surge),-view));
 vec3 col;
 if(rd.y<-.172){
  float z=-.95/rd.y;
  vec2 lake=rd.xz*z;
  float wave=land(lake*vec2(4.,19.)+vec2(.17*t,t*.9));
  vec3 refl=normalize(vec3(rd.x+.055*wave,-rd.y-.35+.13*(wave-.5),rd.z));
  col=world(refl)*(.32+.42*wave);
  float ghost=length(vec2(lake.x*.6+wave*.43-.23,(z-2.9)*.52));
  col=mix(col,vec3(.095,.041,.16)+tint*.21*wave,(1.-smoothstep(.3,.68,ghost))*.79);
  col+=tint*smoothstep(.68,.81,wave)*(.55+bands.z)*exp(-abs(lake.x)*1.3);
 }else col=world(rd);
 float dist=0.;
 for(int j=0;j<72;j++){
  vec3 at=ro+dist*rd;
  float d=field(at);
  if(d<.0018){
   vec2 e=vec2(.002,0.);
   vec3 normal=normalize(vec3(field(at+e.xyy)-d,field(at+e.yxy)-d,field(at+e.yyx)-d));
   vec3 v=reflect(rd,normal);
   float rim=pow(1.-max(0.,dot(-rd,normal)),3.);
   float band=v.y+.13*sin(v.x*6.+t)+.07*sin(v.z*9.+t);
   vec3 metal=mix(vec3(.033,.021,.11),tint,.35+.35*sin(band*7.+t*.4));
   metal=mix(metal,sky(v),smoothstep(-.26,.13,band));
   metal+=vec3(1.,.93,.85)*(.83*exp(-abs(band+.32)*37.)+.47*exp(-abs(band-.59)*22.));
   metal+=vec3(.28,.61,1.)*smoothstep(.89,.99,cos(21.*band+v.x*6.))*.42;
   metal=mix(metal,vec3(.87,.94,1.),rim*.94);
   col=metal;break;
  }
  dist+=d*.56;
  if(dist>6.)break;
 }
 col*=1.-.13*dot(uv,uv);
 col+=(hash(gl_FragCoord.xy+floor(t*24.))-.5)*.036;
 pixel=vec4(col,1.);
}`
function create(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
 if(!gl)return null
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type)
  gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(uv,0.,1.);}`)
 shader(gl.FRAGMENT_SHADER,fragment)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=Object.fromEntries(['aspect','t','phase','view','drive','shape','bands','tint'].map(n=>[n,gl.getUniformLocation(program,n)]))
 return (c,w,h,values)=>{
  if(gl.isContextLost())return false
  const k=Math.min(1,1080/Math.max(c.canvas.width,c.canvas.height))
  const W=Math.round(c.canvas.width*k),H=Math.round(c.canvas.height*k)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  for(const [key,v] of Object.entries({...values,aspect:w/h})){
   if(Array.isArray(v))gl.uniform3fv(loc[key],v)
   else gl.uniform1f(loc[key],v)
  }
  gl.drawArrays(gl.TRIANGLES,0,3)
  c.drawImage(canvas,0,0,w,h)
  return true
 }
}
export function tidal(c,w,h,values){
 if(pass===undefined){
  try{pass=create()}catch{pass=null}
 }
 return pass?.(c,w,h,values)
}
