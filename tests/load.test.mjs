import {visitor} from './verified.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {setTimeout as sleep} from 'node:timers/promises'

const jpg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc=size=360x640','-frames:v','1','-c:v','mjpeg','-f','image2pipe','-'],{windowsHide:true})
const frames=Buffer.concat(Array(30).fill(jpg))
const audio=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','1.5','-f','wav','pipe:1'],{windowsHide:true})
for(const count of [5,10,25,50])test('One-second export burst '+count,{timeout:150000},async t=>{
 const port=4300+count,root='http://127.0.0.1:'+port
 const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{...process.env,PROMOCUT_PORT:String(port),FREE_ACCOUNT_CONFIRMED:'false',RENDER_EXTERNAL_HOSTNAME:''}})
 t.after(()=>server.kill())
 for await(const line of createInterface({input:server.stdout}))if(line.includes('listening'))break
 const users=[]
 for(let i=0;i<Math.min(count,10);i++){
  if(i===5)await sleep(11000)
  users.push(await visitor(root))
 }
 const requests=Array.from({length:count},(_,i)=>users[i%users.length])
 const start=Date.now()
 const rejected={}
 const tickets=await Promise.all(requests.map(async post=>{
  const res=await post('/queue')
  const ticket=await res.json()
  if(res.status===429||res.status===409){
   const reason=res.status+' '+ticket.error
   rejected[reason]=(rejected[reason]||0)+1
   return null
  }
  assert.equal(res.status,200)
  return {post,id:ticket.id}
 }))
 const accepted=tickets.filter(Boolean)
 assert.equal(accepted.length,Math.min(count,8))
 const waits=[],times=[],browse=[]
 await Promise.all(accepted.map(async({post,id})=>{
  for(;;){
   const status=await (await post('/queue?id='+id)).json()
   if(status.ahead===0)break
   assert.ok(status.ahead>0)
   await sleep(50)
  }
  const begin=Date.now()
  waits.push(begin-start)
  const job=await (await post('/begin?width=360&height=640&start=0&length=1&ticket='+id,audio)).json()
  assert.ok(job.id)
  const res=await post('/frame?id='+job.id,frames)
  assert.ok(res.ok)
  await res.text()
  const end=post('/finish?id='+job.id)
  const probe=Date.now()
  assert.ok((await (await fetch(root)).text()).includes('NextTrim'))
  browse.push(Date.now()-probe)
  const result=await end
  assert.ok(result.ok)
  assert.ok((await result.arrayBuffer()).byteLength>1000)
  times.push(Date.now()-begin)
 }))
 console.log({users:users.length,count,completed:times.length,rejected,maxWaitMs:Math.max(...waits),maxRenderMs:Math.max(...times),maxHomeMs:Math.max(...browse)})
})
