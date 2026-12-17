const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.PROMOCUT_PORT='4296'
process.env.FREE_ACCOUNT_CONFIRMED='false'
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 for(const width of [1440,390]){
  const p=await browser.newPage({viewport:{width,height:850},hasTouch:width===390})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>console.log(e.message))
  await p.goto('http://127.0.0.1:4296/')
  await p.click('footer [data-go=demo]')
  const cv=p.locator('#preview')
  await cv.scrollIntoViewIfNeeded()
  await p.waitForFunction(()=>document.querySelector('#preview')?.titleAreas?.length)
  const tap=async()=>{
   const {x,y}=await cv.evaluate(c=>{
    const r=c.getBoundingClientRect(),k=Math.min(r.width/c.width,r.height/c.height)
    const q=c.titleAreas[0].inverse.inverse().transformPoint({x:0,y:0})
    return {x:r.left+r.width/2+(q.x-c.width/2)*k,y:r.top+r.height/2+(q.y-c.height/2)*k}
   })
   assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),'preview')
   if(width===390)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
  }
  const pixels=()=>cv.evaluate(c=>c.toDataURL())
  const before=await pixels()
  await tap()
  await p.fill('#editVideoTitle input','White Keys')
  await p.click('#editVideoTitle [type=submit]')
  await p.waitForTimeout(350)
  assert.equal(await p.inputValue('.projectName input'),'White Keys')
  assert.ok(before!==await pixels())
  await tap()
  assert.equal(await p.inputValue('#editVideoTitle input'),'White Keys')
  await p.click('#editVideoTitle [type=button]')
  await p.waitForFunction(()=>!document.querySelector('#preview').titleAreas.length)
  console.log('PASS edit, redraw, reopen and hide',width)
  await p.close()
 }
 await browser.close()
 process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
