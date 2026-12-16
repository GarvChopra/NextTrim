import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {readFile} from 'node:fs/promises'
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
  const response=await fetch(root)
  const cookie=response.headers.get('set-cookie').split(';')[0]
  await response.text()
  return async(path,body)=>{
   const reply=await fetch(root+path,{method:'POST',headers:{cookie},body})
   return {status:reply.status,...await reply.json()}
  }
 }
 const a=await visitor(),b=await visitor()
 const first=await a('/queue'),second=await b('/queue')
 assert.equal((await a('/queue')).status,409)
 assert.equal((await b('/queue?id='+first.id)).status,404)
 assert.equal((await b('/queue?id='+second.id)).ahead,1)
 const begin='/begin?width=360&height=640&start=0&length=1&ticket='
 const job=await a(begin+first.id,await readFile('public/demo.wav'))
 assert.equal(job.status,200)
 assert.equal((await b('/cancel?id='+job.id)).status,404)
 assert.equal((await b('/queue?id='+second.id)).ahead,1)
 assert.equal((await a('/cancel?id='+job.id)).status,200)
 assert.equal((await b('/queue?id='+second.id)).ahead,0)
 assert.equal((await b('/queue?leave&id='+second.id)).status,200)
 const clients=await Promise.all(Array.from({length:10},visitor))
 const replies=await Promise.all(clients.map(client=>client('/queue')))
 assert.equal(replies.filter(r=>r.status===200).length,8)
 assert.equal(replies.filter(r=>r.status===429).length,2)
})
