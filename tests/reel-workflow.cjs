const {login,dir}=require('./login.cjs')
const {chromium}=require('playwright')
const {DatabaseSync}=require('node:sqlite')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const out=path.resolve(process.env.REVIEW_DIR||'screenshots')
const talk=path.resolve(process.env.VOICE_TEST_FILE||'public/demo.wav')
const port=4787,origin='http://127.0.0.1:'+port
Object.assign(process.env,{PROMOCUT_PORT:String(port),NEXTTRIM_MAX_SECONDS:'60',RAZORPAY_MODE:'off',SMTP_FROM:'',SMTP_URL:'',NEXTTRIM_PAYMENTS_LIVE:'0'})
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+talk]})
 const p=await browser.newPage({viewport:{width:1440,height:960}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,350))})
 p.on('console',m=>{if(m.type()==='error'&&!/401|403/.test(m.text()))console.log('Console',m.text().slice(0,200))})
 p.setDefaultNavigationTimeout(90000);p.setDefaultTimeout(30000)
 const wait=ms=>p.waitForTimeout(ms)
 const click=async s=>{await p.locator(s).first().click();await wait(200)}
 const $=s=>p.locator(s)
 const adjust=async(s,n)=>{await $(s).first().evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},n);await wait(220)}
 const seek=async n=>{await adjust('#position',n);assert(Math.abs(await p.evaluate(()=>document.querySelector('.stage audio').currentTime)-n)<.12)}
 const snap=name=>p.screenshot({path:path.join(out,name+'.jpg'),quality:90})
 const titles=()=>$('#track .jump').evaluateAll(els=>els.map(el=>el.title))
 const choose=async(selector,files)=>{
  const [dialog]=await Promise.all([p.waitForEvent('filechooser'),click(selector)])
  await dialog.setFiles(files)
 }
 const cdp=await p.context().newCDPSession(p)
 let frames=[],recording=false,windowRendering=false
 const captureDir=path.join(out,'final-capture')
 async function capture(){
  if(!process.env.CAPTURE)return
  fs.mkdirSync(captureDir,{recursive:true})
  cdp.on('Page.screencastFrame',({data,sessionId,metadata})=>{
   cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   if(!recording||metadata.timestamp-frames.at(-1)?.t<(windowRendering?1.5:.18))return
   const file='frame'+frames.length+'.jpg'
   fs.writeFileSync(path.join(captureDir,file),Buffer.from(data,'base64'))
   frames.push({file,t:metadata.timestamp})
  })
  recording=true
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:74,maxWidth:1440,maxHeight:960})
 }
 try{
  await p.goto(origin);await login(p)
  const account=async()=> (await (await p.request.get(origin+'/account')).json()).account
  const db=new DatabaseSync(dir+'/accounts.sqlite')
  db.prepare("INSERT INTO memberships VALUES(?,'creator',?,?)").run((await account()).id,Date.now()-1000,Date.now()+900000)
  db.close()
  await p.reload({waitUntil:"domcontentloaded"})
  await click('header [data-go=projects]')
  await capture()
  await click('[data-go=create]:visible')
  await p.setInputFiles('#audio','public/demo.wav')
  await p.waitForSelector('#quick:enabled')
  await p.fill('#artist','Sora Vale');await p.fill('#title','Last train home')
  await p.selectOption('#duration',{label:'Full track · 32.0 s'})
  await p.setInputFiles('#starterClips',['public/cuts/170.mp4','public/cuts/30.mp4'])
  await p.setInputFiles('#starterClips','public/cuts/portrait/1034.mp4')
  assert.equal(await $('#clipList>div').count(),3)
  await snap('reel-start')
  await click('#quick')
  await p.waitForSelector('#track .jump')
  assert.equal(await $('#ratio').inputValue(),'9:16')
  const initial=await titles()
  assert.equal(initial.length,3)
  await click('[data-tool=uploads]')
  await choose('.importZone',['public/cuts/116.mp4','public/cuts/32.mp4','public/cuts/17.webp'])
  await p.waitForFunction(()=>document.querySelectorAll('#track .jump').length===6)
  assert.deepEqual((await titles()).slice(0,3),initial)
  console.log('PASS mixed append',await titles())
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('#track canvas')).every(cv=>cv.getContext('2d').getImageData(25,25,1,1).data[3]===255))
  await wait(450)
  await snap('reel-import')
  await click('#track [data-scene="3"] .jump');await click('#context #deleteClip')
  assert.equal((await titles()).length,5)
  await click('#undo');assert.equal((await titles()).length,6)
  await click('#redo');assert.equal((await titles()).length,5)
  await click('#undo')
  await click('#track [data-scene="5"] .jump');await click('#deleteScene')
  await click('#track [data-scene="2"] .jump');await click('button:text-is("Duplicate")')
  assert.equal((await titles()).length,6)
  await click('#undo')
  await click('#track [data-scene="4"] .jump')
  await choose('button:text-is("Replace clip")','public/cuts/17.mp4')
  await p.waitForSelector('#track .jump[title^="17.mp4"]')
  await $('#track [data-scene="4"] .jump').dragTo($('#track [data-scene="1"] .jump'))
  await p.waitForSelector('#track [data-scene="1"] .jump[title^="17.mp4"]')
  for(const i of [0,1]){
   await click('#track [data-scene="'+i+'"] .jump')
   await p.fill('[aria-label="Clip duration"]',String(3.4+i*.4))
   await p.keyboard.press('Tab')
   await wait(280)
  }
  console.log('PASS reorder, delete, undo, redo, duplicate, replace, trim',await titles())
  await click('#fitClips')
  for(const t of [2,8]){
   await seek(t);await click('#split')
  }
  assert.equal((await titles()).length,7)
  for(const [i,fx] of [[1,'flash'],[3,'wipe']]){
   await click('#track [data-scene="'+i+'"] .jump');await click('#track [data-scene="'+i+'"] .clipJoin')
   await click('.joinChoices button:text-is("'+fx+'")')
  }
  console.log('PASS split and transitions',await titles())
  await click('#play')
  const permissions=state=>cdp.send('Browser.setPermission',{permission:{name:'microphone'},setting:state,origin,browserContextId:contextId})
  const contextId=(await cdp.send('Target.getTargetInfo')).targetInfo.browserContextId
  await permissions('denied')
  await click('#recordVoice')
  await p.waitForFunction(()=>document.querySelector('aside').textContent.includes('Microphone blocked'))
  assert(await $('#preview').isVisible())
  await p.context().grantPermissions(['microphone'],{origin})
  await seek(1)
  const begin=async()=>{await click('#recordVoice');await p.waitForSelector('#voicePause:visible')}
  await begin();await wait(450);await click('#voiceCancel')
  assert.equal(await $('[data-role=voice]').count(),0)
  console.log('PASS denied mic and cancelled take')
  await adjust('#mix-volume',18)
  for(const [i,t] of [2,17].entries()){
   await seek(t);await begin()
   await wait(1800)
   if(!i){
    await click('#voicePause')
    assert(await p.evaluate(()=>document.querySelector('.stage audio').paused))
    await wait(500)
    await click('#voicePause')
    await wait(400)
    await snap('reel-recording')
   }
   await wait(4400);await click('#voiceStop')
   await p.waitForSelector('#voiceAdd:visible')
   const duration=await $('.voiceBar audio').evaluate(async a=>{await a.play();return a.duration})
   assert(duration>4&&duration<16)
   await wait(500)
   await click('#voiceAdd')
   await p.waitForFunction(n=>document.querySelectorAll('#lanes [data-role=voice] canvas').length===n,i+1)
   await adjust('#layers [aria-label="Track volume"]',93)
   console.log('PASS voice take',i+1,duration,await $('#lanes [data-role=voice]').evaluateAll(l=>l.map(x=>x.style.cssText)))
  }
  const voice=$('#lanes [data-role=voice] span').last()
  await voice.scrollIntoViewIfNeeded()
  const move=async(from,to)=>{
   const r=await voice.boundingBox()
   await p.mouse.move(r.x+from*r.width,r.y+15);await p.mouse.down()
   await p.mouse.move(r.x+to*r.width,r.y+15,{steps:8});await p.mouse.up();await wait(320)
  }
  await move(.52,.62)
  await move(.99,.91)
  await snap('reel-tracks')
  await click('#layers [data-layer-action=remove]')
  assert.equal(await $('#lanes [data-role=voice]').count(),1)
  await click('#layers button:has-text("Undo layer")')
  assert.equal(await $('#lanes [data-role=voice]').count(),2)
  console.log('PASS voice move trim delete undo')
  await seek(0)
  await click('#layers button:has-text("Text")')
  await p.fill('#layers [data-layer-key=text]','LAST TRAIN HOME')
  await adjust('#layers [data-layer-key=end]',2)
  await seek(28)
  await p.setInputFiles('#batch','public/cuts/170.webp')
  await p.waitForSelector('#lanes [data-kind=image]')
  await adjust('#layers [data-layer-key=size]',30)
  const box=await $('#preview').boundingBox()
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await p.mouse.down();await p.mouse.move(box.x+box.width/2,box.y+box.height*.28,{steps:8});await p.mouse.up()

  await click('#studioLyrics')
  await p.fill('.lyricSheet textarea','[00:02.00]The city is quiet\n[00:04.00]Tomorrow we start again\n[00:06.00]The train is waiting\n[00:08.00]At the station\n[00:12.00]Last train home\n[00:17.60]The city is quiet\n[00:19.60]Tomorrow we start again\n[00:21.60]The train is waiting\n[00:24.20]At the station\n[00:28.00]Last train home')
  await click('#useLines')
  await p.waitForSelector('#lyricLane button')
  const before=await titles()
  assert.equal(before.length,7)
  console.log('PASS text, overlay and captions',await $('#lyricLane button').count())
  await seek(7);await click('#play');await wait(550);await click('#track [data-scene="3"] .jump')
  assert(await p.evaluate(()=>document.querySelector('.stage audio').paused))
  await seek(5);await snap('reel-studio')
  await p.setViewportSize({width:390,height:844})
  await wait(500)
  await snap('reel-phone')
  console.log('phone',await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]))
  await p.setViewportSize({width:1440,height:960})
  await click('#save');await p.waitForSelector('aside:has-text("Saved to My Projects")',{timeout:90000});await p.reload({waitUntil:'domcontentloaded'})
  await click('header [data-go=projects]')
  await click('.project button:text-is("Open")')
  await p.waitForSelector('#track .jump')
  assert.deepEqual(await titles(),before)
  assert.equal(await $('#lanes [data-role=voice] canvas').count(),2)
  assert.equal(await $('#lanes [data-kind=image]').count(),1)
  assert.equal(await $('#lanes [data-kind=text]').count(),1)
  assert.equal(await $('#lyricLane button').count(),10)
  assert.equal(+await $('#mix-volume').inputValue(),18)
  await seek(0);await wait(450);await snap('reel-restored')
  console.log('PASS saved and reloaded')
  const play=async (selector,action)=>{
   await p.evaluate(selector=>{
    const e=document.querySelector(selector)
    window.readings=[0]
    e.addEventListener('timeupdate',()=>{if(Math.floor(e.currentTime)!==readings.at(-1))readings.push(Math.floor(e.currentTime))})
   },selector)
   await action()
   await p.waitForFunction(()=>window.readings.includes(31),null,{timeout:85000})
   await wait(1350)
   const readings=await p.evaluate(()=>window.readings)
   console.log('Playback clock',selector,readings)
   assert(readings.includes(0)&&readings.includes(31))
  }
  await play('.stage audio',()=>click('#play'))
  await click('#export')
  await p.selectOption('#resolution','1080')
  await click('#confirmExport')
  for(let i=0;i<2;i++){
   if(!await $('.ntDecision[open]').count())break
   await click('.ntDecision[open] [type=submit]')
  }
  windowRendering=true;console.log('Rendering 1080 × 1920')
  await p.waitForSelector('.campaign video',{timeout:1000000})
  windowRendering=false
  const video=$('.campaign video').first()
  await p.waitForFunction(()=>document.querySelector('.campaign video').readyState>=2)
  const meta=await video.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration])
  assert.equal(meta[0],1080);assert.equal(meta[1],1920);assert(Math.abs(meta[2]-32)<.1)
  console.log('PASS export',meta)
  const [dl]=await Promise.all([p.waitForEvent('download'),click('.cutActions a[download]')])
  await dl.saveAs(path.join(out,'Reel-Final.mp4'))
  await play('.campaign video',()=>video.evaluate(v=>{v.currentTime=0;return v.play()}))
  assert.equal((await account()).remaining,59)
  console.log('PASS MP4 playback, download and one local credit')
  assert.deepEqual(errors,[])
 }catch(e){
  console.log('FAIL',e.message.slice(0,500));await snap('failure').catch(()=>{})
  console.log('State:',await p.evaluate(()=>[document.querySelector('.voiceBar')?.innerText,document.querySelector('dialog[open]')?.innerText.slice(0,240),document.querySelector('aside')?.innerText,document.querySelector('#timeline')?.innerText.slice(0,220)]).catch(()=>null))
  throw e
 }finally{
  if(recording){
   recording=false
   await cdp.send('Page.stopScreencast').catch(()=>{})
   fs.writeFileSync(path.join(captureDir,'frames.txt'),frames.map((f,i)=>"file '"+f.file+"'\nduration "+((frames[i+1]?.t??f.t+1)-f.t).toFixed(3)).join('\n'))
  }
  await browser.close()
 }
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
