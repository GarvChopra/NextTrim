// Beat and cue positions are absolute seconds. Time-series features use 20 ms windows.
const clamp=x=>Math.max(0,Math.min(1,x)),rate=50
const round=x=>+x.toFixed(4)
function pulse(onsets){
 // Suppress persistent hiss by comparing flux to the surrounding local floor.
 const env=onsets.map((v,i)=>{
  let sum=0
  for(let j=Math.max(0,i-5);j<=Math.min(onsets.length-1,i+5);j++)sum+=onsets[j]
  return Math.max(0,v-sum/11)
 })
 const power=env.reduce((s,v)=>s+v*v,0)
 if(power<1e-8||env.length<60)return {beats:[],bpm:0,beatConfidence:0}
 const ac=[1]
 for(let gap=1;gap<=150;gap++){
  let s=0
  for(let i=gap;i<env.length;i++)s+=env[i]*env[i-gap]
  ac.push(s/power)
 }
 // Search fractional periods to avoid drift on tracks between integer frame rates.
 const corr=x=>{
  const j=Math.floor(x),u=x-j
  const near=k=>ac[k]+.42*(ac[k-1]+ac[k+1])
  return near(j)*(1-u)+near(j+1)*u
 }
 let best=0,period=25
 for(let k=160;k<=480;k++){
  const l=k/10,score=corr(l)+.42*corr(2*l)+.24*corr(3*l)
  if(score>best){best=score;period=l}
 }
 const beatConfidence=round(clamp((best-.08)/1.25))
 if(beatConfidence<.055)return {beats:[],bpm:0,beatConfidence}
 let phase=0,weight=0
 for(let start=0;start<period;start++){
  let sum=0
  for(let t=start;t<Math.min(env.length,rate*32);t+=period){
   let i=Math.round(t);sum+=(env[i]||0)+.46*((env[i-1]||0)+(env[i+1]||0))
  }
  if(sum>weight){phase=start;weight=sum}
 }
 const beats=[]
 for(let t=phase;t<env.length;t+=period){
  let j=Math.round(t),max=0
  for(let i=Math.max(0,j-3);i<=Math.min(env.length-1,Math.round(t)+3);i++){
   const val=env[i]/(1+.32*(i-t)**2)
   if(val>max){max=val;j=i}
  }
  if(j<env.length)beats.push(j/rate)
  if(max>Math.sqrt(power/env.length)*.45)t+=.28*(j-t)
 }
 return {beats,bpm:Math.round(60*rate/period),beatConfidence}
}

function structure(data,voicing){
 const {duration,bpm,energy,frequencies,onsets,beats}=data
 // Compare short beat-aligned phrases. Their signatures retain rhythmic ordering.
 function stats(start,end){
  let rms=0,bass=0,mid=0,high=0,voice=0,flux=0
  let i=Math.round(start*rate),stop=Math.min(energy.length,Math.round(end*rate)),n=Math.max(1,stop-i)
  for(;i<stop;i++){
   rms+=energy[i];bass+=frequencies[i][0];mid+=frequencies[i][1];high+=frequencies[i][2]
   voice+=voicing[i];flux+=onsets[i]
  }
  const total=bass+mid+high+1e-7
  return [rms/n,bass/total,mid/total,high/total,flux/n,voice/n]
 }
 const tempo=clamp((bpm-65)/105)
 const measure=bpm?240/bpm:2
 const step=duration<40?measure:2*measure
 const anchors=[0]
 for(let t=step;t<duration-step*.52;t+=step){
  const near=beats.find(s=>s>=t-measure/8)
  anchors.push(near&&Math.abs(near-t)<measure/8?near:t)
 }
 anchors.push(duration)
 const blocks=anchors.slice(0,-1).map((start,k)=>{
  const end=anchors[k+1],shape=[]
  for(let i=0;i<8;i++)shape.push(...stats(start+(end-start)*i/8,start+(end-start)*(i+1)/8).slice(0,5))
  const [energy,bass,mid,high,flux,voice]=stats(start,end)
  const brightness=clamp(high*2+mid*.45)
  const intensity=energy<.01?0:clamp(.72*energy+.27*tempo+1.85*flux+.32*high)
  // This estimates sustained pitch in the central speech band. Melodic instruments
  // can trigger it too. No stem separation or transcription is implied.
  const vocals=energy<.02?'uncertain':voice>.42&&mid>.32?'voice-like':voice<.045?'instrumental-leaning':'uncertain'
  return {start:round(start),end:round(end),energy:round(energy),brightness:round(brightness),intensity:round(intensity),vocals,shape,repeat:0}
 })
 const average=key=>round(blocks.reduce((a,s)=>a+s[key]*(s.end-s.start),0)/duration)
 const intensity=average('intensity'),avg=average('energy')
 for(let i=0;i<blocks.length;i++){
  const b=blocks[i]
  for(let j=Math.max(0,i-72);j<=i-3;j++){
   const prev=blocks[j]
   let d=0
   for(let k=0;k<b.shape.length;k++)d+=Math.abs(b.shape[k]-prev.shape[k])
   const repeat=Math.min(prev.energy,b.energy)<.015?0:round(clamp(1-d/b.shape.length*4.5))
   prev.repeat=Math.max(prev.repeat,repeat);b.repeat=Math.max(b.repeat,repeat)
  }
 }
 const transitions=[]
 let chorus=null,chorusScore=0
 const sections=blocks.map(({shape,...s},i)=>{
  const p=blocks[i-1]
  const jump=p?s.energy-p.energy:0
  const change=p?Math.abs(jump)+Math.abs(s.brightness-p.brightness)+Math.abs(s.intensity-p.intensity):0
  if(change>.105)transitions.push(s.start)
  s.role=s.energy<.015?'quiet':!i?'intro':jump>.046?'lift':jump<-.06?'break':s.energy>avg*1.1?'peak':s.intensity>intensity?'drive':'sustain'
  if(s.repeat>.79&&s.energy>avg*1.075&&s.energy>.12&&duration>20){
   s.role='possible chorus'
   const score=s.repeat*s.energy
   if(score>chorusScore){chorus=s.start;chorusScore=score}
  }
  return s
 })
 function candidates(seconds){
  const length=Math.min(seconds,duration),ranked=[]
  const sorted=[...new Set([0,...beats,...anchors])].sort((a,b)=>a-b)
  for(const start of sorted){
   if(start+length>duration)break
   const end=start+length
   let score=0
   for(const s of sections){
    if(s.start>=end)break
    const overlap=Math.max(0,Math.min(s.end,end)-Math.max(s.start,start))
    score+=overlap/length*(.45*s.energy+.28*s.intensity+.17*s.repeat+.1*Number(s.role==='possible chorus'))
   }
   const [e,,,,f]=stats(start,end)
   ranked.push({start,end:round(end),score:round(clamp(.65*score+.3*e+f))})
  }
  const top=[]
  for(const item of ranked.sort((a,b)=>b.score-a.score)){
   if(top.every(x=>Math.abs(x.start-item.start)>seconds/2))top.push(item)
   if(top.length===3)break
  }
  return top
 }
 const highlights=candidates(15)
 return {intensity,sections,transitions,chorus,highlights,start:highlights[0].start,start30:candidates(30)[0].start}
}

const analyses=new WeakMap()
export function analyze(blob){
 if(!analyses.has(blob)){
  const task=measure(blob).catch(error=>{analyses.delete(blob);throw error})
  analyses.set(blob,task)
 }
 return analyses.get(blob)
}
async function measure(blob){
 const ac=new AudioContext({sampleRate:24000})
 let pcm
 try{pcm=await ac.decodeAudioData(await blob.arrayBuffer())}
 finally{await ac.close()}
 const {duration,sampleRate}=pcm,left=pcm.getChannelData(0),right=pcm.getChannelData(pcm.numberOfChannels>1?1:0)
 if(!duration) throw Error('No playable audio found')
 const energy=[],onsets=[],waveform=[],frequencies=[],voicing=[]
 let bass=0,mid=0,max=1e-9,peak=1e-9,prev=[0,0,0]
 const hop=Math.round(sampleRate/rate),center=new Float32Array(Math.ceil(hop/5))
 for(let i=0;i<left.length;i+=hop){
  let lo=0,hi=0,md=0,e=0,p=0,side=0
  for(let j=i;j<Math.min(left.length,i+hop);j++){
   const v=(left[j]+right[j])*.5
   side+=(left[j]-right[j])**2*.25
   bass+=.045*(v-bass)
   mid+=.51*(v-mid)
   lo+=bass*bass; md+=(mid-bass)**2; hi+=(v-mid)**2
   e+=v*v;p=Math.max(p,Math.abs(left[j]),Math.abs(right[j]))
   if((j-i)%5===0)center[(j-i)/5]=mid-bass
  }
  let harmonic=0
  if(i+hop<=left.length&&md>e*.21&&side<e*.37){
   for(let lag=13;lag<=43;lag++){
    let xy=0,power=1e-10
    for(let j=lag;j<center.length;j++){
     const a=center[j],b=center[j-lag]
     xy+=a*b;power+=a*a+b*b
    }
    harmonic=Math.max(harmonic,2*xy/power)
   }
  }
  voicing.push(harmonic>.72?1:0)
  const f=[lo,md,hi].map(x=>Math.sqrt(x/hop))
  frequencies.push(f)
  onsets.push(f.reduce((a,v,j)=>a+Math.max(0,v-prev[j]),0))
  prev=f
  e=Math.sqrt((e+side)/hop)
  energy.push(e);waveform.push(p);max=Math.max(max,e);peak=Math.max(peak,p)
 }
 const norm=v=>round(clamp(v/max))
 const data={duration,...pulse(onsets),waveform:waveform.map(v=>round(v/peak)),energy:energy.map(norm),
  onsets:onsets.map(norm),frequencies:frequencies.map(row=>row.map(norm)),rate}
 return {...data,...structure(data,voicing)}
}


