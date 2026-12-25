import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'

test('payment HTTP authentication, disabled legacy endpoints and webhook rejection',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'nt-razorpay-')),origin='http://127.0.0.1:4387'
 const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,NODE_ENV:'test',RENDER_EXTERNAL_HOSTNAME:'',SUPABASE_DB_URL:'',NEXTTRIM_DATA_DIR:dir,NEXTTRIM_ORIGIN:origin,PROMOCUT_PORT:'4387',NEXTTRIM_LOCAL_MAIL:'1',SMTP_URL:'',SMTP_FROM:'',BETTER_AUTH_SECRET:'local-test-secret-with-at-least-32-characters',RAZORPAY_KEY_ID:'',RAZORPAY_KEY_SECRET:'',RAZORPAY_WEBHOOK_SECRET:''},stdio:'ignore'})
 try{
  let ready=false
  for(let i=0;i<150;i++){try{if((await fetch(origin+'/health')).ok){ready=true;break}}catch{}await sleep(100)}
  assert.ok(ready,'server started')
  for(const path of ['/account/payments/order','/account/payments/verify','/account/payments/reconcile','/account/payments/submit','/account/payments/decide']){
   const response=await fetch(origin+path,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:'{}'})
   assert.equal(response.status,401)
  }
  const response=await fetch(origin+'/webhooks/razorpay',{method:'POST',body:'{}'})
  assert.equal(response.status,403)
  const config=await (await fetch(origin+'/account')).json()
  assert.equal(config.plans[0].limit,10)
  assert.equal(config.plans[1].limit,60)
  assert.equal(config.plans[1].price,199)
 }finally{
  const closed=new Promise(resolve=>server.once('exit',resolve));server.kill();await closed
  rmSync(dir,{recursive:true,force:true})
 }
})
