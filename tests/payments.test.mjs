import {openDatabase,sqliteStore} from '../database.mjs'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {mkdtempSync,readdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {createRequire} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {payments} from '../payments.mjs'

// Isolated fixtures only: no funds move and no real transaction is represented.
const dir=mkdtempSync(join(tmpdir(),'nexttrim-payments-test-')),port=4379,origin=`http://127.0.0.1:${port}`
const source=process.env.NEXTTRIM_TEST_QR_IMAGE
if(!source)throw Error('Set NEXTTRIM_TEST_QR_IMAGE to the private local merchant PNG.')
const original=readFileSync(source),qrFile=join(dir,'qr.private')
writeFileSync(qrFile,original.toString('base64'),{mode:0o600})
process.env.SUPABASE_DB_URL=process.env.NEXTTRIM_TEST_POSTGRES||''
if(process.env.SUPABASE_DB_URL){
 const url=new URL(process.env.SUPABASE_DB_URL)
 assert.equal(url.hostname,'127.0.0.1')
 assert.match(url.pathname,/^\/nt_test_[a-z0-9]+$/)
 assert.equal(url.search,'')
 process.env.NODE_ENV='test'
}
let server
async function start(enabled){
 server=spawn(process.execPath,['server.mjs'],{cwd:process.cwd(),stdio:'pipe',env:{...process.env,NODE_ENV:'test',PROMOCUT_PORT:String(port),RENDER_EXTERNAL_HOSTNAME:'',NEXTTRIM_ORIGIN:origin,NEXTTRIM_DATA_DIR:dir,NEXTTRIM_LOCAL_MAIL:'1',NEXTTRIM_ADMIN_EMAIL:'admin@example.org',NEXTTRIM_UPI_QR_FILE:qrFile,NEXTTRIM_UPI_LIVE:enabled?'1':'0',NEXTTRIM_MERCHANT_VERIFIED:enabled?'1':'0'}})
 let log='';server.stderr.on('data',v=>log+=v);server.stdout.on('data',v=>log+=v)
 for(let n=0;n<150;n++){if(server.exitCode!==null)throw Error(log);try{if((await fetch(origin+'/health')).ok)return}catch{};await sleep(100)}
 throw Error('Server did not start: '+log)
}
async function stop(){if(server&&server.exitCode===null){server.kill();await new Promise(r=>server.once('exit',r))}}
async function req(path,{cookie='',body,method=body===undefined?'GET':'POST'}={}){
 const headers={origin};if(cookie)headers.cookie=cookie
 if(body!==undefined&&!Buffer.isBuffer(body)){headers['content-type']='application/json';body=JSON.stringify(body)}
 return fetch(origin+path,{method,headers,body,redirect:'manual'})
}
async function user(email){
 const password='Local-test-password-123!'
 let r=await req('/api/auth/sign-up/email',{body:{name:'Test',email,password,callbackURL:origin}});assert.equal(r.status,200,await r.text())
 const messages=readdirSync(join(dir,'mail')).map(f=>JSON.parse(readFileSync(join(dir,'mail',f))))
 const verification=messages.find(m=>m.email===email&&m.subject.includes('Verify'));assert.ok(verification)
 r=await fetch(verification.url,{redirect:'manual'});assert.ok([200,302].includes(r.status))
 r=await req('/api/auth/sign-in/email',{body:{email,password}});assert.equal(r.status,200,await r.text())
 return r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ')
}
const data=async r=>JSON.parse(await r.text())
const queue=()=>'/queue?resolution=360&features=basic&request='+crypto.randomUUID()
try{
 const guardDb=new DatabaseSync(':memory:')
 const gate=await payments(sqliteStore(guardDb))
 const originalEnv=process.env
 try {
  process.env={...originalEnv,NODE_ENV:'production',NEXTTRIM_UPI_LIVE:'1',NEXTTRIM_MERCHANT_VERIFIED:'1',NEXTTRIM_PERSISTENCE_VERIFIED:'0',NEXTTRIM_UPI_QR_FILE:qrFile}
  assert.equal(gate.live(),false)
  process.env.NEXTTRIM_PERSISTENCE_VERIFIED='1'
  assert.equal(gate.live(),true)
  process.env.NEXTTRIM_MERCHANT_VERIFIED='0'
  assert.equal(gate.live(),false)
 } finally {process.env=originalEnv;guardDb.close()}
 await start(false)
 const buyer=await user('buyer@example.org'),admin=await user('admin@example.org'),other=await user('other@example.org')
 assert.equal((await data(await req('/account',{cookie:buyer}))).account.remaining,10)
 assert.equal((await req('/account/payments/qr',{cookie:buyer})).status,503)
 assert.equal((await req('/account/payments/submit',{cookie:buyer,body:{}})).status,503)
 await stop();await start(true)
 assert.equal((await req('/account/payments/qr')).status,401)
 assert.equal((await req('/account/payments/qr',{cookie:buyer})).status,403)
 assert.equal((await req('/account/payments/acknowledge',{cookie:buyer,body:{accepted:false}})).status,400)
 const acknowledge=async cookie=>{const response=await req('/account/payments/acknowledge',{cookie,body:{accepted:true}});assert.equal(response.status,200);return (await data(response)).id}
 const checkout=await acknowledge(buyer)
 const qr=await req('/account/payments/qr?checkout='+checkout,{cookie:buyer});assert.equal(qr.status,200)
 assert.deepEqual(Buffer.from(await qr.arrayBuffer()),original)
 assert.equal((await req('/account/payments/qr?checkout='+checkout,{cookie:other})).status,403)
 const fixture='data:image/png;base64,'+original.toString('base64')
 const submit=async(cookie,utr)=>req('/account/payments/submit',{cookie,body:{utr,screenshot:fixture,checkout:cookie?await acknowledge(cookie):''}})
 assert.equal((await submit('', 'TESTLOCAL001')).status,401)
 assert.equal((await submit(buyer,'x')).status,400)
 assert.equal((await req('/account/payments/submit',{cookie:buyer,body:{utr:'TESTLOCAL999',checkout,screenshot:'data:image/png;base64,ZmFrZQ=='}})).status,400)
 const {chromium}=createRequire(import.meta.url)('playwright')
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const context=await browser.newContext({viewport:{width:390,height:844}})
 await context.addCookies(buyer.split('; ').map(v=>{const i=v.indexOf('=');return {name:v.slice(0,i),value:v.slice(i+1),url:origin}}))
 const page=await context.newPage();await page.goto(origin)
 await page.locator('header [data-account=pricing]').click()
 const box=page.locator('#accountPanel')
 await box.locator('[data-account=checkout]').click()
 assert.equal(await box.locator('.acQr').count(),0)
 await box.locator('[name=policy]').check();await box.locator('[type=submit]').click()
 await box.locator('.acQr').waitFor();assert.equal(await box.locator('.acQr').count(),1)
 assert.equal(await box.evaluate(el=>el.scrollWidth<=el.clientWidth),true)
 await box.locator('[name=utr]').fill('TESTLOCAL001')
 await box.locator('[name=screenshot]').setInputFiles(source)
 await box.locator('[type=submit]').click()
 await box.getByText('Payment verification pending.',{exact:true}).waitFor()
 let history=await data(await req('/account/payments',{cookie:buyer}));assert.equal(history[0].status,'pending');const id=history[0].id
 let r
 assert.deepEqual(await data(await req('/account/payments',{cookie:other})),[])
 assert.equal((await submit(other,'TESTLOCAL001')).status,409)
 assert.equal((await submit(buyer,'TESTLOCAL002')).status,409)
 assert.equal((await req('/account/payments/admin',{cookie:other})).status,403)
 assert.equal((await req('/account/payments/screenshot?id='+id,{cookie:other})).status,403)
 assert.equal((await req('/account/payments/screenshot?id='+id,{cookie:admin})).status,200)
 const cross=await fetch(origin+'/account/payments/decide',{method:'POST',headers:{cookie:admin,origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({id,action:'approve',reason:'Cross origin test'})})
 assert.equal(cross.status,403)
 let own=await submit(admin,'TESTLOCAL004');assert.equal(own.status,200);own=(await data(own)).id
 assert.equal((await req('/account/payments/decide',{cookie:admin,body:{id:own,action:'approve',reason:'Self review test'}})).status,403)
 const decision={id,action:'approve',reason:'Local isolated test'}
 assert.equal((await req('/account/payments/decide',{cookie:other,body:decision})).status,403)
 const pair=await Promise.all([req('/account/payments/decide',{cookie:admin,body:decision}),req('/account/payments/decide',{cookie:admin,body:decision})])
 assert.deepEqual(pair.map(x=>x.status).sort(),[200,409])
 assert.equal((await data(await req('/account',{cookie:buyer}))).account.remaining,60)
 assert.equal((await data(await req('/account/payments',{cookie:buyer})))[0].status,'approved')
 await box.locator('[data-account=close]').click();await page.locator('header [data-account=home]').click()
 await box.getByText('Your payment was approved.').waitFor()
 assert.equal((await data(await req('/account/admin',{cookie:admin}))).creator,1)
 await browser.close()
 r=await req(queue(),{cookie:buyer,body:{}});assert.equal(r.status,200);const ticket=(await data(r)).id
 const song=readFileSync('public/demo.wav')
 r=await req('/begin?width=360&height=640&length=1&start=0&ticket='+ticket,{cookie:buyer,body:song});if(r.status!==200)throw Error('Begin: '+await r.text());const job=(await data(r)).id
 assert.equal((await data(await req('/account',{cookie:buyer}))).account.remaining,59)
 const frame=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=black:s=360x640','-frames:v','1','-f','mjpeg','pipe:1'])
 for(let n=0;n<2;n++)assert.equal((await req('/frame?id='+job,{cookie:buyer,body:Buffer.concat(Array(15).fill(frame))})).status,200)
 r=await req('/finish?id='+job,{cookie:buyer,body:{}});assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength>100)
 assert.equal((await data(await req('/account',{cookie:buyer}))).account.remaining,59)
 r=await submit(other,'TESTLOCAL003');assert.equal(r.status,200);const rejected=(await data(r)).id
 assert.equal((await req('/account/payments/decide',{cookie:admin,body:{id:rejected,action:'reject',reason:'Local rejection test'}})).status,200)
 assert.equal((await data(await req('/account/payments',{cookie:other})))[0].status,'rejected')
 assert.equal((await data(await req('/account',{cookie:other}))).account.remaining,10)
 assert.equal((await submit(buyer,'TESTLOCAL003')).status,409)
 await stop()
 await start(false)
 assert.equal((await data(await req('/account',{cookie:buyer}))).account.remaining,59)
 assert.equal((await data(await req('/account/payments',{cookie:buyer})))[0].status,'approved')
 const evidence=await req('/account/payments/screenshot?id='+id,{cookie:admin})
 assert.deepEqual(Buffer.from(await evidence.arrayBuffer()),original)
 const store=await openDatabase(join(dir,'accounts.sqlite'))
 const {user_id:uid}=await store.one('SELECT user_id FROM payments WHERE id=?',id)
 for(let i=0;i<59;i++){
  await store.run(`INSERT INTO exports("user",request,job,period,plan,marked,created,finished,cached)
   VALUES(?,?,?,'creator-credits','creator',0,?,?,0)`,uid,crypto.randomUUID(),crypto.randomUUID(),Date.now(),Date.now())
 }
 await store.close()
 const exhausted=(await data(await req('/account',{cookie:buyer}))).account
 assert.equal((await data(await req('/account/admin',{cookie:admin}))).creator,0)
 assert.equal(exhausted.plan,'free');assert.equal(exhausted.remaining,10)
 assert.equal((await req('/queue?resolution=1080&features=premium&request='+crypto.randomUUID(),{cookie:buyer,body:{}})).status,403)
 console.log('Payment integration checks passed: isolated fixtures, no money moved.')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
