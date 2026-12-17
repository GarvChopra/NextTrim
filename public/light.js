// Bounded offscreen pass for the Magnetic field backdrop. Canvas has a CPU fallback.
let pass
function setup(){
 const surface=document.createElement('canvas')
 const gl=surface.getContext('webgl',{alpha:false,antialias:false,depth:false})
 if(!gl)return null
 const program=gl.createProgram()
 function attach(type,src){
  const s=gl.createShader(type)
  gl.shaderSource(s,src)
  gl.compileShader(s)
  gl.attachShader(program,s)
  gl.deleteShader(s)
 }
 attach(gl.VERTEX_SHADER,`
 attribute vec2 point;
 varying vec2 pos;
 void main(){pos=point;gl_Position=vec4(point,0.,1.);}`)
 attach(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec2 pos;
 uniform float time,energy,aspect;
 void main(){
  vec2 p=pos*vec2(aspect,1.);
  float t=time*.47;
  vec3 color=vec3(.018,.024,.078);
  p.x+=sin(t*.7)*.25;
  for(int i=0;i<6;i++){
   float k=float(i)*.24;
   p+=.08*vec2(sin(p.y*3.+t+k),cos(p.x*3.-t*.7+k));
   float lane=p.y-.25*sin(p.x*2.2+t+k)-.1*cos(p.x*4.+k+t*1.3);
   float d=abs(lane+.12*sin(k+t));
   float glow=.015/(.014+d)+.14*exp(-4.*d);
   vec3 hue=mix(vec3(.3,.16,1.),vec3(.06,.92,1.),.5+.5*sin(k*3.+t));
   color+=hue*glow*(.47+energy*.75);
  }
  color*=1.-.37*min(1.,dot(pos,pos)*.6);
  gl_FragColor=vec4(color,1.);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const index=gl.getAttribLocation(program,'point')
 gl.enableVertexAttribArray(index)
 gl.vertexAttribPointer(index,2,gl.FLOAT,false,0,0)
 const uniforms=['time','energy','aspect'].map(name=>gl.getUniformLocation(program,name))
 return (c,w,h,t,e)=>{
  if(gl.isContextLost())return false
  const scale=Math.min(1,720/Math.max(c.canvas.width,c.canvas.height))
  const width=Math.round(c.canvas.width*scale),height=Math.round(c.canvas.height*scale)
  if(surface.width!==width||surface.height!==height){
   surface.width=width;surface.height=height
   gl.viewport(0,0,width,height)
  }
  gl.uniform1f(uniforms[0],t);gl.uniform1f(uniforms[1],e);gl.uniform1f(uniforms[2],w/h)
  gl.drawArrays(gl.TRIANGLES,0,3)
  c.drawImage(surface,0,0,w,h)
  return true
 }
}
export function light(c,w,h,t,e){
 if(pass===undefined){
  try{pass=setup()}catch{pass=null}
 }
 return pass?.(c,w,h,t,e)
}
