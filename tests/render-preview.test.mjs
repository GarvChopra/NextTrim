import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

test('Render without storage serves previews and blocks account operations', {timeout:30000}, async t=>{
 const dir=mkdtempSync(join(tmpdir(),'nt-preview-'))
 const server=spawn(process.execPath,[fileURLToPath(new URL('../server.mjs',import.meta.url))],{
  cwd:dir,windowsHide:true,env:{...process.env,NODE_ENV:'production',PROMOCUT_PORT:'4479',
   SUPABASE_DB_URL:'',RENDER_EXTERNAL_HOSTNAME:'preview.onrender.com',NEXTTRIM_DATA_DIR:'',
   NEXTTRIM_UPI_LIVE:'1',NEXTTRIM_MERCHANT_VERIFIED:'1',NEXTTRIM_PERSISTENCE_VERIFIED:'1'}
 })
 t.after(async()=>{
  if(server.exitCode===null){
   const exit=once(server,'exit')
   server.kill()
   await exit
  }
  rmSync(dir,{recursive:true,force:true})
 })
 for await(const line of createInterface({input:server.stdout}))if(line.includes('listening'))break
 const origin='http://127.0.0.1:4479'
 const get=path=>fetch(origin+path)
 assert.match(await (await get('/')).text(),/NextTrim/)
 assert.equal((await (await get('/health')).json()).previewOnly,true)
 const state=await (await get('/account')).json()
 assert.equal(state.paymentLive,false)
 assert.equal(state.account,null)
 assert.deepEqual(state.plans.map(p=>[p.price,p.limit]),[[0,10],[199,60]])
 for(const path of ['/account/admin','/account/payments/qr','/account/payments/screenshot','/api/auth/get-session']){
  assert.equal((await get(path)).status,503,path)
 }
 for(const path of ['/api/auth/sign-up/email','/account/payments/submit','/account/payments/decide','/queue','/begin','/finish','/recover']){
  assert.equal((await fetch(origin+path,{method:'POST',headers:{origin}})).status,503,path)
 }
 assert.deepEqual(readdirSync(dir),[])
})
