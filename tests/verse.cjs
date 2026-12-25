// Run against a temporary local account. No live credentials or external services.
const {login,dir}=require('./login.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
Object.assign(process.env,{PROMOCUT_PORT:process.env.PORT_QA||'4493',RAZORPAY_MODE:'off',SMTP_URL:'',SMTP_FROM:'',NEXTTRIM_PAYMENTS_LIVE:'0'})
const out=process.env.REVIEW_DIR||dir
;(async()=>{
 await import('../server.mjs')
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const origin='http://127.0.0.1:'+process.env.PROMOCUT_PORT
 await p.goto(origin)
 await login(p)
 const get=async()=> (await (await p.request.get(origin+'/account')).json()).account
 const user=await get()
 const data=await p.evaluate(async()=>{
  const {verseTemplates:collection,verseDemo}=await import('/verse.js')
  const {draw}=await import('/motion.js')
  const {creatorAsset}=await import('/creator-assets.js')
  const song=await (await fetch('/demo.wav')).blob()
  const cv=document.createElement('canvas')
  cv.getContext('2d',{willReadFrequently:true})
  window.run=async(i,encode)=>{
   const entry=collection[i],project={...entry.options,start:0,length:6,analysis:{},title:'Hidden song',artist:'Hidden artist',layers:[],lines:verseDemo(6)}
   if(creatorAsset(entry.id))throw Error('Expected a Free template')
   function shot(t,over={}){draw(cv,{...project,...over},t);return cv.toDataURL()}
   if(!encode){
    for(const [w,h] of [[270,480],[480,270],[360,360]]){
     cv.width=w;cv.height=h
     const ref=shot(2.6)
     if(ref!==shot(2.6,{title:'Different',artist:'Different'}))throw Error(entry.title+' visible song metadata '+w)
     if(ref===shot(2.6,{lines:[]})||ref===shot(2.9)||ref===shot(2.6,{font:'Courier New',textScale:120}))throw Error(entry.title+' motion or controls')
     if(ref!==shot(2.6))throw Error('Non-deterministic preview')
    }
    cv.width=540;cv.height=720;draw(cv,project,2.65)
    return cv.toDataURL('image/webp',.93).split(',')[1]
   }
   async function post(url,body){
    const res=await fetch(url,{method:'POST',body})
    if(!res.ok)throw Error(url+' '+res.status+' '+await res.text())
    return url.startsWith('/finish')?res.blob():res.json()
   }
   cv.width=360;cv.height=640
   const {id:ticket}=await post('/queue?request='+crypto.randomUUID()+'&resolution=360&features=basic&assets='+entry.id)
   await post('/queue?id='+ticket)
   const {id}=await post('/begin?start=0&length=6&width=360&height=640&ticket='+ticket,song)
   const start=performance.now()
   for(let j=0;j<180;j+=15){
    const frames=[]
    for(let k=j;k<j+15;k++){

     draw(cv,project,k/30)
     frames.push(await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.93)))
    }
    await post('/frame?id='+id,new Blob(frames))
   }
   const ms=performance.now()-start
   const blob=await post('/finish?id='+id)
   const file=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(blob)})
   return {file,ms:Math.round(ms)}
  }
  return collection
 })
 assert.equal(data.length,8)
 for(const row of data){
  const poster=await p.evaluate(i=>window.run(i,false),data.indexOf(row))
  const path='public/prints/'+row.id+'.webp'
  if(process.env.PRINT_VERSES)fs.writeFileSync(path,Buffer.from(poster,'base64'))
  assert(fs.existsSync(path))
 }
 for(const [i,row] of data.entries()){
  const {file,ms}=await p.evaluate(i=>window.run(i,true),i)
  const path=out+'/'+row.id+'.mp4'
  fs.writeFileSync(path,Buffer.from(file,'base64'))
  const probe=JSON.parse(require('node:child_process').execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type,nb_frames,width,height','-of','json',path]))
  assert(probe.streams.some(s=>s.codec_type==='audio'))
  assert(probe.streams.some(s=>s.nb_frames==='180'&&s.width===360&&s.height===640))
  console.log('PASS',row.title,ms+'ms')
 }
 assert.equal((await get()).remaining,user.remaining-8)
 await p.click('header [data-go=market]')
 await p.click('[data-tab=templates]')
 await p.click('[data-group="Lyrics only"]')
 assert.equal(await p.locator('.lib-item').count(),8)
 await p.click('[data-preview=t-verse-0]')
 await p.waitForSelector('.lib-media canvas')
 await p.click('.lib-modal [data-use=t-verse-0]')
 await p.fill('#title','Name test');await p.fill('#artist','Artist test')
 await p.setInputFiles('#audio','public/demo.wav')
 await p.selectOption('#duration',{label:'Full track · 32.0 s'})
 await p.selectOption('#quickRatio','16:9')
 await p.click('#quick')
 await p.click('#studioLyrics')
 assert.equal(await p.inputValue('.lyricScope select'),'full')
 await p.fill('.lyricSheet textarea','First line\nSecond line\nThird line')
 await p.click('#useLines')
 await p.click('[data-tool=styles]')
 await p.click('[data-facet="Lyrics only"]')
 assert.equal(await p.locator('#browserTools .lookTile').count(),8)
 for(const {id} of data){
  await p.click('[data-template="'+id+'"]')
  await p.waitForSelector('[data-template="'+id+'"][aria-pressed=true]')
  assert.equal(await p.locator('#lyricLane button').count(),3)
 }
 await p.click('[data-facet="Lyric films"]')
 const films=await p.locator('[data-template^="lyric-film-"]').all()
 assert.equal(films.length,20)
 for(const tile of films){
  await tile.click()
  await p.waitForSelector('[data-template="'+await tile.getAttribute('data-template')+'"][aria-pressed=true]')
  assert.equal(await p.inputValue('#ratio'),'16:9')
 }
 await p.evaluate(()=>document.querySelector('#timing').click())
 await p.click('#clearLyrics')
 await p.click('.ntDecision [type=submit]')
 await p.waitForFunction(()=>!document.querySelector('#lyricLane button'))
 await p.click('#undo')
 await p.waitForSelector('#lyricLane button')
 assert.equal(await p.locator('#lyricLane button').count(),3)
 const cue=p.locator('#lyricLane button').nth(1)
 const bounds=await cue.boundingBox()
 const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+40,y,{steps:6});await p.mouse.up()
 assert((await cue.boundingBox()).x>x-bounds.width/2+25)
 if(process.env.REVIEW_DIR)await p.screenshot({path:out+'/timeline.jpg',quality:88})
 assert.deepEqual(errors,[])
 console.log('PASS marketplace, Studio and eight Free exports')
 }finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
