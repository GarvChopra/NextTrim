// Sparse luminance samples for hard-cut candidates and a rough horizontal focus.
export async function seek(video,time){
 if(!video.seeking&&Math.abs(video.currentTime-time)<.0005)return
 await new Promise((resolve,reject)=>{
  const finish=()=>{clearTimeout(timer);video.onseeked=video.onerror=null}
  const timer=setTimeout(()=>{finish();reject(Error('Footage seek timed out'))},8000)
  video.onseeked=()=>{finish();resolve()}
  video.onerror=()=>{finish();reject(Error('Footage cannot be decoded'))}
  video.currentTime=time
 })
}
export async function inspect(video){
 if(!Number.isFinite(video.duration)||video.duration<.25)throw Error('Invalid duration')
 const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
 let prev,shots=[]
 const count=Math.min(42,Math.ceil(video.duration*2))
 for(let i=0;i<count;i++){
  const time=i*video.duration/count
  await seek(video,time)
  c.drawImage(video,0,0,32,18)
  const px=c.getImageData(0,0,32,18).data
  let diff=0,weight=0,total=0,luma=0
  for(let j=0;j<px.length;j+=4){
   const x=j/4%32
   const contrast=x?Math.abs(px[j+1]-px[j-3]):0
   luma+=px[j+1];weight+=contrast*x;total+=contrast
   if(prev)diff+=Math.abs(prev[j+1]-px[j+1])
  }
  if(luma>576*10&&video.duration-time>=Math.min(2,video.duration))
   shots.push({time,change:diff/576,focus:total?weight/total/31:.5})
  prev=px
 }
 return shots.sort((a,b)=>b.change-a.change).filter((s,i,list)=>list.slice(0,i).every(other=>Math.abs(other.time-s.time)>1.8)).slice(0,9)
}
export function sourceTime(video,p,time){
 const {beats,energy}=p.analysis,shots=p.shots||[]
 const t=Math.max(0,time-p.start)
 let last=p.start,index=0
 for(const b of beats){
  if(b>time)break
  if(b-last>=2.5&&((energy[Math.round(b*50)]||0)>.62||b-last>=4)){
   last=b;index++
  }
 }
 const shot=shots[index%shots.length]
 video.focusX=shot?.focus??.5
 return shot?(shot.time+time-last)%video.duration:t%video.duration
}
