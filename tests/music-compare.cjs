const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
for(const id of process.argv.slice(2)){
 const art=['Tide','Type','Press'].includes(id)
 const base='screenshots/'+(art?'art-':'music-')+id
 for(const t of [2,8,art||id==='road'?19.4:29.4]){
  const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','info','-ss',String(t),'-i',base+'.mp4','-i',base+'-'+t+'.png','-filter_complex','[0:v]scale=450:800,format=yuv420p,setpts=PTS-STARTPTS[a];[1:v]format=yuv420p[b];[a][b]ssim=shortest=1','-frames:v','1','-an','-f','null','-'],{stdio:['ignore','pipe','pipe']})
  const score=Number(result.stderr.toString().match(/All:([0-9.]+)/)?.[1])
  console.log(id,t,score)
  assert.ok(score>.9)
 }
}
