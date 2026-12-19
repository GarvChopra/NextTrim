import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {smtpConfig,renderIssues} from '../identity.mjs'

test('Render reports only the failing settings and accepts quoted values',()=>{
 const env={SUPABASE_DB_URL:'configured',NEXTTRIM_ORIGIN:' "https://nexttrim.in/" ',
  BETTER_AUTH_SECRET:crypto.randomUUID(),SMTP_URL:'"smtps://resend:example@smtp.resend.com:2465"',
  SMTP_FROM:' "NextTrim <sender@example.org>" '}
 assert.deepEqual(renderIssues(env),[])
 assert.equal(smtpConfig(env).from,'NextTrim <sender@example.org>')
 assert.deepEqual(renderIssues({...env,SMTP_FROM:'',BETTER_AUTH_SECRET:'short'}),['BETTER_AUTH_SECRET too short','SMTP_FROM missing'])
})

test('Render accepts separate SMTP values and rejects pasted assignments',()=>{
 const url='smtps://resend:example@smtp.resend.com:2465'
 const from='NextTrim <noreply@example.org>'
 assert.deepEqual(smtpConfig({SMTP_URL:url,SMTP_FROM:from}),{url,from})
 assert.equal(smtpConfig({SMTP_URL:'SMTP_URL='+url,SMTP_FROM:from}),null)
 assert.equal(smtpConfig({SMTP_URL:url+'\nSMTP_FROM='+from,SMTP_FROM:from}),null)
 assert.equal(smtpConfig({SMTP_URL:url,SMTP_FROM:'SMTP_FROM='+from}),null)
})

test('malformed mail settings start preview without logging the credential',{timeout:20000},async t=>{
 const marker=crypto.randomUUID()
 const server=spawn(process.execPath,['server.mjs'],{windowsHide:true,env:{
  ...process.env,NODE_ENV:'production',PROMOCUT_PORT:'4489',RENDER_EXTERNAL_HOSTNAME:'preview.onrender.com',
  SUPABASE_DB_URL:'invalid',NEXTTRIM_ORIGIN:'https://nexttrim.in',BETTER_AUTH_SECRET:crypto.randomUUID(),
  SMTP_URL:'SMTP_URL=smtps://resend:'+marker+'@smtp.resend.com:2465\nSMTP_FROM=sender@example.org',
  SMTP_FROM:'sender@example.org'
 }})
 t.after(()=>server.kill())
 let logs=''
 server.stderr.on('data',chunk=>logs+=chunk)
 for await(const line of createInterface({input:server.stdout})){
  logs+=line
  if(line.includes('listening'))break
 }
 assert.equal((await (await fetch('http://127.0.0.1:4489/health')).json()).previewOnly,true)
 assert.ok(!logs.includes(marker))
 assert.match(logs,/Configuration issues: SMTP_URL invalid format/)
})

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
