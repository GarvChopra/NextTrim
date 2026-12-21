const {login}=require('./login.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'));const host='http://127.0.0.1:4183'
const shots='screenshots', samples='samples'
for (const dir of [shots,samples]) fs.mkdirSync(dir,{recursive:true})
let failures=0
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  async function phase(name,fn){
   const context=await browser.newContext({viewport:{width:1440,height:920},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']})
   const p=await context.newPage()
   p.setDefaultTimeout(12000)
   p.on('pageerror',e=>{console.error('PAGE ERROR',e);failures++})
   p.on('console',m=>{if(m.type()==='error')console.error('Console',m.text())})
   const shot=async (id,fullPage=true)=>{
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)})
    await p.mouse.move(1,1)
    await p.waitForTimeout(350)
    await p.screenshot({path:shots+'/'+id+'.png',fullPage})
    console.log('Saved',id,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))
   }
   try{
    await p.goto(host)
    await p.waitForSelector('#hero')
    await fn(p,shot)
    console.log('PASS',name)
   }catch(e){
    failures++;console.error('FAIL',name,e,await p.locator('body').innerText().catch(()=>''));await shot('failed-'+name).catch(()=>{})
   }finally{await context.close()}
  }
  if(!process.argv.includes('--render-only')){
   await phase('home',async(p,shot)=>{
    await p.waitForTimeout(1100)
    await shot('desktop',false)
    assert.equal(await p.locator('#story,#finale,.pin-spacer').count(),0)
    await p.evaluate(()=>window.scrollTo({top:document.querySelector('#hero').offsetHeight,behavior:'instant'}))
    assert.ok(Math.abs((await p.locator('#showcase').boundingBox()).y)<2)
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    await p.waitForFunction(()=>document.querySelector('#hero video').currentTime>.2)
    const initial=await p.textContent('#timer')
    await p.click('#sound')
    await p.waitForFunction(x=>document.querySelector('#timer').textContent!==x,initial)
    await p.click('#sound')
    console.log('Hero video and sound timer advanced')
    await p.setViewportSize({width:390,height:844})
    await shot('mobile',false)
   })
   await phase('upload',async(p,shot)=>{
    await p.click('header [data-go=create]')
    await p.setInputFiles('#audio',{name:'bad.wav',mimeType:'audio/wav',buffer:Buffer.from('not audio')})
    await p.waitForSelector('aside:not(:empty)')
    console.log('Invalid file message',await p.textContent('aside'))
    const baseline=await p.textContent('#info')
    await p.setInputFiles('#audio','public/demo.wav')
    await p.waitForFunction(x=>{const t=document.querySelector('#info').textContent;return t!==x&&/32|0:3/.test(t)},baseline)
    console.log('Analyzed',await p.textContent('#info'))
    await p.setInputFiles('#cover','public/cover.jpg')
    for(const id of ['lyrics','title','artist']){
     await p.locator('#'+id).evaluate(el=>{for(let parent=el.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true})
     await p.fill('#'+id,({lyrics:'Meet me at the last light\nWhere the river turns to gold\nसपनों की राहों में\nWe are coming home',title:'Last Light',artist:'Sora Vale'})[id])
    }
    await p.waitForTimeout(500)
    await shot('upload')
    await p.click('#next')
    await p.waitForSelector('#open')
    await shot('direction')
    await p.click('#open')
    await p.click('#timing')
   await p.click('#allLines');await p.click('#preciseLyrics')
   await p.locator('.oneLine summary').nth(0).click()
    const input=p.locator('dialog .timing input[type=number]').first()
    await input.fill('0.25');await input.press('Tab')
    await p.click('#lyricsDone')
    await p.click('#timing')
   await p.click('#allLines');await p.click('#preciseLyrics')
   await p.locator('.oneLine summary').nth(0).click()
    assert.equal(Number(await input.inputValue()),.25)
    console.log('Timing persisted')
    await p.click('#lyricsDone')
    await p.click('#results')
    await p.locator('.copy').first().click()
    const copied=await p.evaluate(()=>navigator.clipboard.readText())
    assert.ok(copied.includes('Last Light'))
    console.log('Verified clipboard contains title')
   })
  }
  if(!process.argv.includes('--skip-render'))await phase('render',async(p,shot)=>{
   await p.click('footer [data-go=demo]')
   await login(p)
   await p.click('#export')
   await p.selectOption('#resolution','360')
   await shot('editor')
   await require('./decisions.cjs')(p)
   await p.click('#all')
   const links=p.locator('a[download]')
   const interval=setInterval(async()=>console.log('Render',await p.evaluate(()=>[document.querySelector('progress')?.position,document.querySelector('aside')?.textContent,document.body.innerText.slice(-160)]).catch(()=>'')),10000)
   try{await links.nth(2).waitFor({state:"attached",timeout:300000})}finally{clearInterval(interval)}
   await p.waitForFunction(()=>document.querySelector('.cutPlayer:not([hidden]) video').readyState>=1);await shot('results')
   for(const [i,link] of (await links.all()).entries()){
    await p.locator("[data-tabcut]").nth(i).click()
    const [file]=await Promise.all([p.waitForEvent('download'),link.click()])
    const target=path.join(samples,path.basename(file.suggestedFilename()))
    await file.saveAs(target)
    const metadata=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,duration','-of','json',target],{encoding:'utf8'}))
    console.log(target,metadata.streams)
    assert.ok(metadata.streams.some(s=>s.codec_name==='h264'&&s.avg_frame_rate==='30/1'&&s.duration>=14.9))
    assert.ok(metadata.streams.some(s=>s.codec_name==='aac'&&s.duration>=14.9))
   }
  })
 }finally{await browser.close()}
 if(failures)process.exitCode=1
}
process.env.PROMOCUT_PORT='4183';import('../server.mjs').then(run).finally(()=>setTimeout(()=>process.exit(process.exitCode||0),500)).catch(e=>{console.error(e);process.exitCode=1})



