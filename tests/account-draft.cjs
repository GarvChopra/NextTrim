const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { readFile, rm } = require('node:fs/promises')
const { join } = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')
const { chromium } = require('playwright')
const { dir, login } = require('./login.cjs')

const port = process.env.NEXTTRIM_TEST_PORT || '4292'
const origin = 'http://127.0.0.1:' + port
process.env.PROMOCUT_PORT = port
process.env.BETTER_AUTH_SECRET = randomUUID() + randomUUID()
process.env.RAZORPAY_MODE = 'off'
process.env.NEXTTRIM_PAYMENTS_LIVE = '0'
const postgresURL = process.env.NEXTTRIM_TEST_POSTGRES_URL
if (postgresURL) {
 const target = URL.parse(postgresURL)
 assert.ok(target?.protocol === 'postgresql:' && target.hostname === '127.0.0.1' &&
  target.port && target.username === 'nexttrim_draft_test' &&
  target.pathname === '/nexttrim_draft_test' && !target.search && !target.hash,
 'Use a disposable loopback PostgreSQL database and role named nexttrim_draft_test')
 process.env.SUPABASE_DB_URL = postgresURL
}

let server
async function startServer() {
 server = spawn(process.execPath, ['server.mjs'], { stdio: 'inherit', windowsHide: true })
 await once(server, 'spawn')
 for (let attempt = 0; attempt < 100; attempt++) {
  if (server.exitCode !== null) throw Error('The test server stopped during startup')
  const health = await fetch(origin + '/health', { signal: AbortSignal.timeout(500) }).catch(() => null)
  if (health?.ok) return
  await delay(100)
 }
 throw Error('The test server did not become ready')
}

async function stopServer() {
 if (!server || server.exitCode !== null || server.signalCode !== null) return
 const stopped = once(server, 'exit')
 server.kill()
 await stopped
}

async function checkPostgresDraft(expected) {
 const { Client } = require('pg')
 const connection = new Client({ connectionString: postgresURL })
 await connection.connect()
 try {
  const { rows: [row] } = await connection.query(`
   SELECT current_database() AS database, count(*)::int AS copies,
    coalesce(max(octet_length(payload)),0) AS bytes
   FROM nexttrim.account_drafts
  `)
  assert.equal(row.database, 'nexttrim_draft_test')
  assert.equal(row.copies, expected)
  if (expected) assert.ok(row.bytes > audioFixture().buffer.length)
  console.log('PASS PostgreSQL row count:', row.copies, '| stored bytes:', row.bytes)
 } finally {
  await connection.end()
 }
}

function audioFixture() {
 const rate = 24000
 const samples = rate * 8
 const buffer = Buffer.alloc(44 + samples * 2)
 buffer.write('RIFF', 0)
 buffer.writeUInt32LE(buffer.length - 8, 4)
 buffer.write('WAVEfmt ', 8)
 buffer.writeUInt32LE(16, 16)
 buffer.writeUInt16LE(1, 20)
 buffer.writeUInt16LE(1, 22)
 buffer.writeUInt32LE(rate, 24)
 buffer.writeUInt32LE(rate * 2, 28)
 buffer.writeUInt16LE(2, 32)
 buffer.writeUInt16LE(16, 34)
 buffer.write('data', 36)
 buffer.writeUInt32LE(samples * 2, 40)
 return { name: 'test-silence.wav', mimeType: 'audio/wav', buffer }
}

async function run() {
 let browser
 try {
  await startServer()
  browser = await chromium.launch({ channel: process.env.NEXTTRIM_BROWSER || 'chrome' })
  const profile = await browser.newContext({ acceptDownloads: true })
  const page = await profile.newPage()
  await page.goto(origin)
  const email = randomUUID() + '@example.org'
  const {password}=await login(page,email)
  await page.waitForSelector('.projectIntro')
  await page.getByRole('button', { name: 'New project' }).click()
  await page.locator('#audio').setInputFiles(audioFixture())
  await page.waitForSelector('#excerpt:visible')
  await page.selectOption('#duration', '8')
  await page.fill('#title', 'Saved test draft')
  await page.fill('#artist', 'Test artist')
  await page.click('#quick')
  await page.waitForSelector('#preview')
  await page.click('#save')
  await page.waitForSelector('aside:has-text("Saved to My Projects")')
  let lookups=0
  await page.route('https://lrclib.net/**',route=>{
   lookups++
   return route.fulfill({headers:{'access-control-allow-origin':'*'},json:[]})
  })
  await page.click('[data-tool=text]')
  await page.click('#browserTools button:has-text("Edit song & lyrics")')
  await page.waitForSelector('#lyrics')
  assert.equal(await page.isChecked('#allowLookup'),false)
  assert.equal(lookups,0)
  await page.click('summary:has-text("Find or transcribe lyrics")')
  await page.click('#findLyrics')
  await page.waitForSelector('#findLyrics:enabled')
  assert.equal(lookups,1)
  console.log('PASS automatic online lyrics off and manual search available')
  await page.evaluate(()=>{
   for(const type of ['groq1','voice4','browser3'])localStorage.setItem('nexttrim.lyric.'+type+'.fixture','private sample')
   localStorage.setItem('nexttrim.lyric.search.fixture','public sample')
  })
  await page.reload()
  await page.waitForSelector('header [data-go=projects]')
  await page.waitForFunction(()=>!localStorage.getItem('nexttrim.lyric.groq1.fixture'))
  assert.deepEqual(await page.evaluate(()=>['groq1','voice4','browser3','search'].map(
   type=>localStorage.getItem('nexttrim.lyric.'+type+'.fixture'))),[null,null,null,'public sample'])
  await page.click('header [data-go=projects]')
  await page.locator('.project').filter({ hasText: 'Saved test draft' }).getByRole('button', { name: 'Open', exact: true }).click()
  await page.waitForSelector('#preview')
  console.log('PASS private cache cleanup, public cache retention and device draft reopen')

  let outsider
  if(process.env.NEXTTRIM_ACCOUNT_DRAFTS==='1'){
   outsider=await verifyAccountCopy(browser,page,email,password)
  }
  if(process.env.NEXTTRIM_TEST_CANCEL==='1')await verifyCancellation(page)

  await page.click('#export')
  await page.selectOption('#resolution', '360')
  await page.click('#confirmExport')
  await page.waitForSelector('.campaign video', { timeout: 100000 })
  const [download] = await Promise.all([
   page.waitForEvent('download'),
   page.locator('a[download$=".mp4"]').first().click()
  ])
  const video = join(dir, 'baseline.mp4')
  await download.saveAs(video)
  const bytes = await readFile(video)
  assert.equal(bytes.subarray(4, 8).toString(), 'ftyp')
  assert.ok(bytes.length > 1024)
  assert.equal((await (await page.request.get(origin + '/account')).json()).account.remaining, 9)
  console.log('PASS 360p MP4 download and one export credit spent')
  await verifySharedBrowser(page,outsider)
 } finally {
  await browser?.close()
  await stopServer()
  await rm(dir, { recursive: true, force: true, maxRetries: 3 }).catch(() => {})
 }
}

async function verifySharedBrowser(page,outsider){
 let calls=0
 await page.route(origin+'/fast-transcript?*',route=>route.fulfill({
  json:{language:'en',chunks:[{timestamp:[0,.8],text:'Synthetic caption '+(++calls)}]}
 }))
 const caption=()=>page.evaluate(async()=>{
  const {transcribe}=await import('/lyrics.js')
  const wav=new ArrayBuffer(44+32000),v=new DataView(wav)
  for(const [at,value] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']]){
   new Uint8Array(wav,at,value.length).set(new TextEncoder().encode(value))
  }
  for(const [at,value] of [[4,wav.byteLength-8],[16,16],[20,65537],[24,16000],[28,32000],[32,1048578],[40,32000]]){
   v.setUint32(at,value,true)
  }
  new Int16Array(wav,44,160).fill(3000)
  const song=new File([wav],'sample.wav',{type:'audio/wav'})
  const result=await transcribe({song,analysis:{duration:1},audioId:'shared-test'},
   new AbortController().signal,'en',()=>{},false,false,true)
  return {text:result.text,stored:Object.keys(localStorage).some(k=>k.startsWith('nexttrim.lyric.groq1.'))}
 })
 const first=await caption()
 assert.match(first.text,/Synthetic caption 1/)
 assert.equal(first.stored,false)
 await page.goto(origin)
 await page.click('header [data-go=projects]')
 await page.waitForSelector('.projectIntro')
 await page.click('header [data-account=home]')
 await page.click('#accountPanel .acSettings summary')
 await Promise.all([page.waitForEvent('load'),page.click('#accountPanel [data-account=logout]')])
 assert.equal((await (await page.request.get(origin+'/account')).json()).account,null)
 if(outsider){
  await page.waitForSelector('.home #opening')
  assert.equal(await page.evaluate(()=>history.state?.panel),undefined)
  const box=page.locator('#accountPanel')
  await page.click('header [data-account=home]')
  const signIn=async()=>{
   await box.locator('[name=email]').fill(outsider.email)
   await box.locator('[name=password]').fill(outsider.password)
   const [response]=await Promise.all([
    page.waitForResponse(r=>r.url()===origin+'/api/auth/sign-in/email',{timeout:10000}),
    box.locator('[type=submit]').click()
   ])
   return response.status()
  }
  let status=await signIn()
  if(status===429){await delay(11000);status=await signIn()}
  assert.equal(status,200)
  await box.waitFor({state:'hidden'})
 }else await login(page,randomUUID()+'@example.org')
 await page.waitForSelector('.projectIntro')
 const account=(await (await page.request.get(origin+'/account')).json()).account
 assert.ok(account)
 if(outsider)assert.equal(account.email,outsider.email)
 assert.equal(await page.locator('.project').count(),0)
 const second=await caption()
 assert.match(second.text,/Synthetic caption 2/)
 assert.equal(second.stored,false)
 assert.equal(calls,2)
 console.log('PASS same-profile logout and account switch with identical audio and mocked captions')
}

async function verifyCancellation(page){
 const balance=async()=>{const {remaining,used,reserved}=(await (await page.request.get(origin+'/account')).json()).account
  return [remaining,used,reserved]}
 const begin=async()=>{
  await page.click('#export')
  await page.selectOption('#resolution','360')
  await page.click('#confirmExport')
 }
 const box=page.locator('#exportStatus')
 for(const failure of ['502','accepted without release','credit check offline','transient 502','lost response','normal']){
  let job,calls=0,queues=0
  const count=req=>{if(req.url().startsWith(origin+'/queue?'))queues++}
  page.on('request',count)
  await page.route('**/cancel?*',async route=>{
   job=route.request().url()
   calls++
   if(failure==='normal'||(failure==='transient 502'&&calls===2))return route.continue()
   if(failure==='credit check offline'){
    await page.route(origin+'/account',read=>read.abort(),{times:1})
    return route.continue()
   }
   if(failure==='accepted without release')return route.fulfill({json:{ok:true}})
   if(failure==='lost response')await route.fetch()
   await route.fulfill({status:502,body:'Gateway error'})
  })
  const frame=page.waitForResponse(r=>r.url().startsWith(origin+'/frame?')&&r.ok())
  await begin()
  await frame
  await page.getByRole('button',{name:'Cancel export'}).click()
  await page.waitForSelector('#export:enabled')
  if(failure==='502'||failure==='accepted without release'){
   await box.getByText(/Cancellation pending/).waitFor()
   assert.equal(calls,failure==='502'?2:1)
   assert.deepEqual(await balance(),[9,0,1])
   const before=queues
   await begin()
   await box.getByText(/^An export credit/).waitFor()
   assert.equal(queues,before)
   assert.equal((await page.request.post(job,{headers:{Origin:origin}})).status(),200)
   await box.getByRole('button',{name:'Check credits'}).click()
   await box.waitFor({state:'hidden'})
  }else if(failure==='credit check offline'){
   await box.getByText(/Could not verify your credits/).waitFor()
   await box.getByRole('button',{name:'Check credits'}).click()
   await box.waitFor({state:'hidden'})
  }else{
   await page.waitForSelector('aside:has-text("Export cancelled")')
   assert.equal(calls,failure==='transient 502'?2:1)
  }
  assert.deepEqual(await balance(),[10,0,0])
  await page.unroute('**/cancel?*')
  page.off('request',count)
  console.log('PASS cancellation:',failure)
 }
}

async function verifyAccountCopy(browser,page,email,password){
 const draftURL=origin+'/account/draft'
 const second=await browser.newContext()
 const otherPage=await second.newPage()
 assert.equal((await otherPage.request.get(draftURL)).status(),401)
 await otherPage.goto(origin)
 await otherPage.click('header [data-account=home]')
 const auth=otherPage.locator('#accountPanel')
 await auth.locator('[name=email]').fill(email)
 await auth.locator('[name=password]').fill(password)
 await auth.locator('[type=submit]').click()
 await otherPage.waitForSelector('.projectIntro')
 assert.equal(await otherPage.locator('.project').count(),0,'Fresh profile should start without local drafts')
 await otherPage.getByText('Use Save account copy in Studio', {exact:false}).waitFor()

 const saveCopy=async()=>{
  await page.click('#saveAccountDraft')
  await page.locator('.ntDecision').getByRole('button',{name:'Save account copy',exact:true}).click()
 }
 await saveCopy()
 await page.waitForSelector('aside:has-text("Account copy saved")')
 await saveCopy()
 await page.waitForSelector('aside:has-text("An account copy already exists")')

 const outsider=await browser.newPage()
 await outsider.goto(origin)
 const outsiderEmail=randomUUID()+'@example.org'
 const {password:outsiderPassword}=await login(outsider,outsiderEmail)
 assert.equal((await outsider.request.get(draftURL)).status(),404,'Another account must not see the saved copy')
 await outsider.close()

 if (postgresURL) {
  await checkPostgresDraft(1)
  await stopServer()
  await startServer()
 }

 await otherPage.reload()
 await otherPage.click('header [data-go=projects]')
 await otherPage.getByRole('button',{name:'Open as a new device draft'}).click()
 await otherPage.waitForSelector('#preview')
 assert.equal(await otherPage.locator('.projectName input').inputValue(),'Saved test draft')
 await otherPage.waitForFunction(()=>document.querySelector('.stage audio')?.duration>7.9)
 console.log('PASS account copy restores editable project and source audio in a separate profile')

 await otherPage.goBack()
 await otherPage.getByRole('button',{name:'Remove account copy',exact:true}).click()
 await otherPage.locator('.ntDecision').getByRole('button',{name:'Remove account copy',exact:true}).click()
 await otherPage.getByText('Use Save account copy in Studio',{exact:false}).waitFor()
 assert.equal(await otherPage.locator('.project').filter({hasText:'Saved test draft'}).count(),1)
 assert.equal((await page.request.head(draftURL)).status(),404)
 if (postgresURL) await checkPostgresDraft(0)
 await page.goBack()
 const original=page.locator('.project').filter({hasText:'Saved test draft'})
 await original.waitFor()
 assert.equal(await original.count(),1)
 await original.getByRole('button',{name:'Open',exact:true}).click()
 await page.waitForSelector('#preview')
 console.log('PASS existing local drafts survive removal of the account copy')
 return {email:outsiderEmail,password:outsiderPassword}
}

run().then(() => process.exit(0), error => {
 console.error(error)
 process.exit(1)
})
