require('./login.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.PROMOCUT_PORT='4399'
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 for(const width of [1440,390]){
  const p=await browser.newPage({viewport:{width,height:844}})
  const errors=[],media=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.resourceType()==='media')media.push(r.url())})
  p.setDefaultTimeout(15000)
  const home=()=>p.goto('http://127.0.0.1:4399/?test='+Math.random())
  await home()
  await p.waitForSelector('#opening')
  await p.waitForFunction(()=>document.querySelector('#opening video').currentTime>0)
  assert(media.every(src=>src.endsWith('/launch/nocturne.mp4')))
  assert(await p.evaluate(()=>{
   const hero=document.querySelector('#opening'),head=hero.querySelector('h1'),video=hero.querySelector('video')
   const r=head.getBoundingClientRect(),bounds=hero.getBoundingClientRect()
   return !video.controls&&video.muted&&video.loop&&video.clientWidth===hero.clientWidth&&
    Math.abs(r.left+r.width/2-bounds.left-bounds.width/2)<2&&head.scrollWidth<=head.clientWidth+1&&
    r.height<1.2*parseFloat(getComputedStyle(head).lineHeight)
  }))
  assert.equal(await p.locator('#opening h1').innerText(),'Your ideas in motion')
  assert.equal(await p.locator('#createPicker').count(),0)
  assert.ok(await p.locator('#links [data-go=market]').isVisible())
  await p.waitForTimeout(400)
  if(process.env.REVIEW_DIR)await p.screenshot({path:process.env.REVIEW_DIR+'/direct'+width+'.jpg',quality:94,fullPage:true})
  await p.click('#match')
  await p.waitForFunction(()=>document.querySelector('#film video').currentTime>.5)
  await p.click('#listen')
  await p.waitForFunction(()=>document.querySelector('#templates audio').currentTime>.3)
  await p.click('#letters')
  await p.waitForFunction(()=>document.querySelector('#type video').currentTime>.3)
  assert.ok(await p.locator('#templates audio').evaluate(a=>a.paused))
  for(const [btn,target] of [['#mast .primary','#artist'],['.heroActions [data-go=studio]','#preview'],['.heroActions [data-go=create]','#artist'],['footer [data-go=create]','#artist'],['.music .go','.songSetup h2:has-text("Music Visualizer")'],['.lyrics .go','.songSetup h2:has-text("Lyrics Video")'],['#creatorPlan','#accountPanel[open]'],['#mast [data-account=home]','#accountPanel[open]'],['#links [data-go=market]','#market']]){
   await home();await p.click(btn);await p.waitForSelector(target)
   if(target==='#market'){await p.click('#mast .primary');await p.waitForSelector('#artist')}
   console.log(width,btn)
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
 await browser.close()
 console.log('PASS')
})().then(()=>process.exit(),err=>{console.error(err);process.exit(1)})
