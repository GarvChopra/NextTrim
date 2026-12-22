const {dir,login}=require('./login.cjs')
const {chromium}=require('playwright')
const {DatabaseSync}=require('node:sqlite')
const assert=require('node:assert/strict')
const origin='http://127.0.0.1:4763'
Object.assign(process.env,{PROMOCUT_PORT:'4763',GROQ_API_KEY:'test-fixture',FREE_ONLY:'true',FREE_ACCOUNT_CONFIRMED:'true',NEXTTRIM_FAST_CAPTIONS:'1'})
const network=globalThis.fetch
let calls=0
globalThis.fetch=async(url,options)=>{
 if(url!=='https://api.groq.com/openai/v1/audio/transcriptions')return network(url,options)
 const data=options.body
 assert.equal(data.get('model'),'whisper-large-v3-turbo')
 const pcm=Buffer.from(await data.get('file').arrayBuffer())
 assert.equal(pcm.toString('ascii',0,4),'RIFF')
 assert.equal(pcm.length,15*16000*2+44)
 calls++
 return Response.json({language:'hindi',segments:[{start:0,end:1.2,text:'आज हम edit करेंगे'}],words:[{start:0,end:1.2,word:'आज'}]})
}
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.goto(origin)
  const route='/fast-transcript?language=auto&timing=segment'
  const send=(headers={})=>page.request.post(origin+route,{headers:{origin,...headers},data:Buffer.alloc(640)})
  assert.equal((await send()).status(),401)
  await login(page)
  assert.equal((await send()).status(),403)
  const id=(await (await page.request.get(origin+'/account')).json()).account.id
  const db=new DatabaseSync(dir+'/accounts.sqlite')
  db.prepare("INSERT INTO memberships VALUES(?,'creator',?,?)").run(id,Date.now()-1000,Date.now()+900000)
  db.close()
  assert.equal((await send()).status(),400)
  await page.reload()
  await page.click('.projectIntro [data-go=create]')
  await page.setInputFiles('#audio','public/demo.wav')
  await page.waitForSelector('#quick:enabled')
  await page.fill('#artist','Test artist')
  await page.fill('#title','Test track')
  await page.selectOption('#duration','15')
  await page.click('#quick')
  await page.click('#studioLyrics')
  const checkbox=page.locator('.lyricSheet [data-fast-captions]')
  assert.equal(await checkbox.isChecked(),false)
  await checkbox.check()
  await page.click('#extractClip')
  await page.waitForFunction(()=>document.querySelector('.lyricSheet textarea').value.includes('aaj hum edit karenge'))
  assert.equal(calls,1)
  await page.click('#useLines')
  await page.waitForSelector('#lyricLane button:has-text("aaj hum")')
  console.log('PASS consent, Creator access, selected PCM, multipart, Hindi segment conversion and applying captions (stub provider)')
 }finally{await browser.close()}
})().then(()=>process.exit(0),error=>{console.error(error);process.exit(1)})
