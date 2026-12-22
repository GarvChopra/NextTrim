const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {dir,login}=require('./login.cjs')
const {DatabaseSync}=require('node:sqlite')
process.env.PROMOCUT_PORT='4491'
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('requestfailed',r=>{if(/lrclib|huggingface|jsdelivr/.test(r.url()))console.log(new URL(r.url()).hostname,r.failure().errorText)})
 p.setDefaultTimeout(12000)
 await p.goto('http://127.0.0.1:4491')
 await login(p)
 const id=(await (await p.request.get('http://127.0.0.1:4491/account')).json()).account.id
 const db=new DatabaseSync(dir+'/accounts.sqlite')
 db.prepare("INSERT INTO memberships VALUES(?,'creator',?,?)").run(id,Date.now()-1000,Date.now()+900000)
 db.close()
 await p.click('.projectIntro [data-go=create]')
 await p.setInputFiles('#audio',process.env.LIVE_VOICE?'public/music/song1057411.mp3':'public/demo.wav')
 await p.waitForSelector('#quick:enabled')
 await p.fill('#artist','SIENNA SPIRO')
 await p.fill('#title','The end')
 await p.selectOption('#duration','15')
 await p.locator('#startAt').evaluate(s=>{s.value=5;s.dispatchEvent(new Event('input'))})
 await p.click('#quick')
 await p.click('#studioLyrics')
 if(process.env.LIVE_VOICE){
  await p.click('#extractClip')
  await p.waitForSelector('#stopSearch',{state:'hidden',timeout:120000})
  console.log('Real voice worker:',await p.innerText('.lyricSheet [role=status]'))
  assert.match(await p.innerText('.lyricSheet [role=status]'),/Clip extracted/)
  return
 }
 if(!process.env.LIVE_LYRICS)await p.route('https://lrclib.net/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:[
 {trackName:'The End Of The World',artistName:'SIENNA SPIRO',duration:171,id:12,syncedLyrics:'[01:46]Test cue'},
 {trackName:'The End Of The World',artistName:'SIENNA SPIRO',duration:170,id:13,syncedLyrics:'[01:47]Other cue'},
 {trackName:'The End Of The World (From “Avengers: Doomsday”)',artistName:'SIENNA SPIRO',duration:171,id:14,syncedLyrics:'[01:48]Test cue'}]}))
 await p.click('#searchLines')
 await p.waitForSelector('#stopSearch',{state:'hidden'})
 console.log(await p.innerText('.lyricSheet [role=status]'))
 assert(await p.locator('#songMatches button').count()>0)
 assert.match(await p.innerText('#songMatches'),/The End Of The World/i)
 assert(await p.locator('.lyricSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 if(process.env.LIVE_LYRICS){
  const matches=await p.evaluate(async()=>{
   const {lookup}=await import('/lyrics.js')
   const names=[['The end doomsday','Siena Spiro'],['The endd','SIENNA SPIRO'],['The end','Siena Spiro']]
   const rows=[];for(const [title,artist] of names){
    const result=await lookup({title,artist,duration:171},new AbortController().signal,true)
    rows.push([title,artist,result?.choices?.[0]?.title])
   }return rows
  })
  console.log(matches)
  for(const row of matches)assert.match(row[2]||'',/The End Of The World/i)
  console.log(await p.evaluate(async()=>{
   const {lookup,parse}=await import('/lyrics.js')
   const signal=new AbortController().signal
   const result=await lookup({title:'The end',artist:'SIENNA SPIRO',duration:171},signal,true)
   return result.choices.map(item=>[item.title,item.duration,parse(item.text,171).filter(l=>l.start<135.5&&l.end>105.5).length])
  }))
  return
 }
 await p.locator('#songMatches button').first().click()
 assert.match(await p.inputValue('.lyricSheet textarea'),/Test cue/)
 await p.fill('.lyricSheet textarea','')
 let workers=0
 await p.route('**/voice-worker.js',r=>{workers++;return r.fulfill({contentType:'application/javascript',body:"self.onmessage=e=>setTimeout(()=>postMessage({language:'hi',chunks:[{text:e.data.language+' sample '+e.data.samples.length+' आज हम edit करेंगे',timestamp:[1,4]}]}),700)"} )})
 await p.click('#extractClip')
 await p.click('.lyricSheet form button')
 await p.click('#studioLyrics')
 await p.click('#stopSearch')
 assert.equal(await p.innerText('.lyricSheet [role=status]'),'Stopped.')
 assert.equal(await p.inputValue('.lyricSheet textarea'),'')
 assert.equal(await p.inputValue('#clipLanguage'),'auto')
 for(const mode of ['auto','hinglish','en']){
  await p.selectOption('#clipLanguage',mode)
  const before=workers
  await p.click('#extractClip')
  if(mode==='auto'||mode==='hinglish'){
   await p.click('.lyricSheet form button')
   if(mode==='hinglish')await p.waitForFunction(()=>document.querySelector('aside')?.textContent.includes('Captions ready'))
   await p.click('#studioLyrics')
  }
  await p.waitForSelector('#stopSearch',{state:'hidden'})
  assert.equal(workers,mode==='hinglish'?before:before+1)
  const text=await p.inputValue('.lyricSheet textarea')
  const code=mode==='hinglish'?'hi':mode
  assert(text.startsWith('[0:6.000]'+code+' sample 240000 '))
  if(mode!=='en')assert(text.includes('aaj hum edit karenge'))
  await p.fill('.lyricSheet textarea','')
 }
 await p.selectOption('#clipLanguage','hi')
 await p.click('#extractClip')
 await p.waitForSelector('#stopSearch',{state:'hidden'})
 assert.match(await p.innerText('.lyricSheet [role=status]'),/Clip extracted/)
 assert.match(await p.inputValue('.lyricSheet textarea'),/\[0:6.000\]hi sample 240000 आज हम edit करेंगे/)
 await p.click('#useLines')
 await p.waitForSelector('#lyricLane button:has-text("hi sample")')
 const cue=p.locator('#lyricLane button').first()
 await cue.tap()
 assert.equal(await p.locator('dialog[open]').count(),0)
 const field=p.locator('.cueEdit input')
 await field.fill('A fresh line')
 await field.press('Enter')
 assert.equal(await cue.innerText(),'A fresh line')
 await p.click('.cueEdit [data-action=done]')
 await p.setViewportSize({width:1440,height:900})
 const drag=async (loc,dx)=>{
  await loc.scrollIntoViewIfNeeded()
  const rect=await loc.boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x+dx,y,{steps:5});await p.mouse.up()
 }
 const left=async()=>cue.evaluate(el=>parseFloat(el.style.left))
 const width=async()=>cue.evaluate(el=>parseFloat(el.style.width))
 const initial=await left(),size=await width()
 await drag(cue,50)
 assert(await left()>initial)
 await drag(cue.locator('[data-edge=end]'),-22)
 assert(await width()<size)
 await p.click('.cueEdit [data-action=undo]')
 assert(Math.abs(await width()-size)<.01)
 await drag(cue.locator('[data-edge=start]'),15)
 assert(await width()<size)
 const expected=await left()
 await p.click('.cueEdit [data-action=delete]')
 assert.equal(await cue.count(),0)
 await p.click('.cueEdit [data-action=undo]')
 assert.equal(await left(),expected)
 await p.click('.cueEdit [data-action=done]')
 await p.click('#timing')
 const sheetField=p.locator('.editableCue textarea:visible')
 assert.equal(await sheetField.count(),1)
 await sheetField.fill('A fresh line')
 await p.click('#preciseLyrics')
 assert.equal(await p.locator('.oneLine:visible').count(),1)
 assert.equal(await p.locator('.timing:visible').count(),0)
 await p.click('.oneLine summary')
 await p.waitForSelector('.wordCues button')
 await p.click('#lyricsDone')
 await p.click('#save')
 await p.waitForTimeout(600)
 await p.reload()
 await cue.waitFor()
 assert.equal(await cue.innerText(),'A fresh line')
 assert.equal(await left(),expected)
 console.log('PASS touch selection, inline edit, move, trim, undo, delete, expanded controls and reload')
 assert.deepEqual(errors,[])
 console.log('PASS mobile results, clip PCM length, language, offset and application')
 }finally{await browser.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
