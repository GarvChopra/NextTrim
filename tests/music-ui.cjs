// Only browser actions create the videos. The timing sheets are entered as ordinary enhanced LRC.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
process.env.PROMOCUT_PORT='4378'
process.env.FREE_ACCOUNT_CONFIRMED='false'
// Private, user-editable review inputs stay outside the distributed application.
const file='../screenshots/music-fixtures.cjs'
const tracks=fs.existsSync(require('path').resolve(__dirname,file))?require(file):[
 {id:'road',song:'1035128',length:20,art:'dawn',images:['mist','dawn'],accent:'#ffdf93',lyrics:'[00:00]A new morning\n[00:08]Over the mountains\n[00:17]'},
 {id:'air',song:'1057411',length:30,art:'neon',images:['moon','neon','rain'],accent:'#86f7ff',lyrics:'[00:00]City lights\n[00:12]After midnight\n[00:27]'},
 {id:'promo',song:'1057411',length:30,art:'fire',images:['fire','stage','eclipse'],accent:'#ff9468'}
]
;(async()=>{
 fs.mkdirSync('screenshots',{recursive:true})
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 for(const track of tracks){
  const {id,song,length,art,images,accent,lyrics}=track
  if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  p.setDefaultTimeout(8500)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await require('./decisions.cjs')(p)
  const click=s=>p.locator(s).first().click()
  const base='screenshots/music-'+id
  const format=lyrics?'Lyric':'Release'
  await p.goto('http://127.0.0.1:4378')
  await click('header [data-go=market]')
  await click('[data-use=song'+song+']')
  await p.selectOption('[aria-label="Excerpt duration"]',String(length))
  await p.fill('#startAt','0')
  await click('[data-start='+format+']')
  await p.fill('#lyrics',lyrics||tracks[1].lyrics)
  await click('summary:has-text("Artwork & footage")')
  await p.setInputFiles('#cover','public/'+art+'.jpg')
  await p.waitForSelector('#cover[title]',{state:'attached'})
  await click('#quick')
  await p.waitForSelector('.edit.scored')
  console.log(id,'opened')
  await p.fill('#endCard','Listen now')
  await click('#editText')
  await p.fill('#color',accent)
  if(!lyrics)await p.fill('#overlay','OUT NOW')
  await click('#trimSong')
  await p.fill('#mix-fadeIn','0.12')
  await p.fill('#mix-fadeOut','0.85')
  await p.fill('#mix-volume','92')
  await click('#cutTiming button:has-text("Align cuts")')
  const scenes=p.locator('#track .jump')
  console.log(id,await scenes.allTextContents())
  for(let i=0;i<await scenes.count();i++){
   await scenes.nth(i).click()
   await p.waitForSelector('#context[data-index="'+i+'"]:visible')
   const [picker]=await Promise.all([p.waitForEvent('filechooser'),click('#replace')])
   await picker.setFiles('public/'+images[i%images.length]+'.jpg')
   await p.waitForFunction(()=>document.querySelector('aside').textContent.includes('Scene image updated'))
   await p.waitForTimeout(160)
  }
  await click('[data-tool=text]')
  await p.waitForSelector('button:has-text("Edit title")')
  await p.fill('#position','1')
  await click('#play')
  await p.waitForTimeout(700)
  await click('#play')
  assert.ok(Number(await p.inputValue('#position'))>1.2)
  for(const t of [2,8,length-0.6]){
   await p.fill('#position',String(t))
   await p.waitForTimeout(350)
   const png=await p.locator('#preview').evaluate(c=>c.toDataURL())
   fs.writeFileSync(base+'-'+t+'.png',Buffer.from(png.split(',')[1],'base64'))
  }
  await p.fill('#position','3')
  await p.waitForTimeout(350)
  await p.screenshot({path:base+'.jpg',quality:90})
  await click('#export')
  await p.selectOption('#resolution','720');await p.keyboard.press('Escape')
  await click('#export');await click('#confirmExport')
  console.log('encoding',id)
  await p.waitForSelector('.campaign video',{timeout:180000})
  const [download]=await Promise.all([p.waitForEvent('download'),click('a[download]')])
  const path=base+'.mp4'
  await download.saveAs(path)
  const playback=await browser.newPage()
  await playback.goto(pathToFileURL(path).href)
  const duration=await playback.locator('video').evaluate(async v=>{v.muted=true;await v.play();return v.duration})
  await playback.waitForFunction(()=>document.querySelector('video').currentTime>.6)
  assert.ok(Math.abs(duration-length)<.1)
  const pcm=f=>new Float32Array(Uint8Array.from(execFileSync('ffmpeg',['-loglevel','error','-ss','1','-i',f,'-t',String(length-2),'-ar','8000','-ac','1','-f','f32le','-'])).buffer)
  const a=pcm('public/music/song'+song+'.mp3'),b=pcm(path)
  let aa=0,ab=0,bb=0
  for(let j=0;j<Math.min(a.length,b.length);j++){aa+=a[j]*a[j];ab+=a[j]*b[j];bb+=b[j]*b[j]}
  const similarity=ab/Math.sqrt(aa*bb)
  console.log(id,'played',duration,'audio',similarity,'errors',errors)
  assert.ok(similarity>.92)
  assert.deepEqual(errors,[])
  await playback.close();await p.close()
 }
 await browser.close();process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
