import {visitor as verified} from './verified.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {PassThrough} from 'node:stream'
import {setTimeout as delay} from 'node:timers/promises'
import {createInterface} from 'node:readline'

test('Export reservations, isolation, cancellation and overload',async t=>{
 const port=4289
 const root='http://127.0.0.1:'+port
 const child=spawn(process.execPath,['server.mjs'],{
  env:{...process.env,PROMOCUT_PORT:String(port),RENDER_EXTERNAL_HOSTNAME:'',FREE_ACCOUNT_CONFIRMED:'false'},
  windowsHide:true
 })
 t.after(()=>child.kill())
 const lines=createInterface({input:child.stdout})
 for await(const line of lines)if(line.includes('listening'))break
 const visitor=async()=>{
  const send=await verified(root)
  return async(path,body)=>{
   const reply=await send(path,body)
   if(reply.ok&&path.startsWith('/finish?'))return Buffer.from(await reply.arrayBuffer())
   return {status:reply.status,...await reply.json()}
  }
 }
 const a=await visitor(),b=await visitor()
 const first=await a('/queue'),second=await b('/queue')
 assert.equal((await a('/queue')).status,409)
 assert.equal((await b('/queue?id='+first.id)).status,404)
 assert.equal((await b('/queue?id='+second.id)).ahead,1)
 const begin='/begin?width=360&height=640&start=0&length=1&ticket='
 const audio=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','1.5','-f','wav','pipe:1'],{windowsHide:true})
 const jpeg=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc=size=360x640','-frames:v','1','-c:v','mjpeg','-f','image2pipe','-'],{windowsHide:true})
 const job=await a(begin+first.id,audio)
 assert.equal(job.status,200)
 assert.equal((await b('/cancel?id='+job.id)).status,404)
 assert.equal((await b('/queue?id='+second.id)).ahead,1)
 const upload=new PassThrough()
 const frame='/frame?id='+job.id
 const late=a(frame,upload)
 upload.write(jpeg.subarray(0,100))
 try{
  let probe
  for(let i=0;i<10;i++){
   await delay(50)
   probe=await a(frame,jpeg)
   if(probe.status!==200)break
  }
  assert.equal(probe.status,409,'first batch is still uploading')
  assert.equal((await a('/cancel?id='+job.id)).status,200)
 }finally{upload.end(jpeg.subarray(100))}
 assert.equal((await late).status,404,'cancelled batch should return expired')
 assert.equal((await b('/queue?id='+second.id)).ahead,0)
 assert.equal((await b('/queue?leave&id='+second.id)).status,200)
 const checkBalance=async used=>{
  const {account}=await a('/account')
  assert.deepEqual([account.remaining,account.used,account.reserved],[10-used,used,0])
 }
 await checkBalance(0)
 const retry=await a(begin+(await a('/queue')).id,audio)
 assert.equal(retry.status,200)
 assert.equal((await a(frame,jpeg)).status,404)
 assert.equal((await a('/frame?id='+retry.id,Buffer.concat(Array(30).fill(jpeg)))).status,200)
 const mp4=await a('/finish?id='+retry.id)
 assert.equal(mp4.subarray(4,8).toString(),'ftyp')
 await checkBalance(1)
 const clients=[a,b];while(clients.length<10)clients.push(await visitor())
 const replies=await Promise.all(clients.map(client=>client('/queue')))
 assert.equal(replies.filter(r=>r.status===200).length,8)
 assert.equal(replies.filter(r=>r.status===429).length,2)
})
