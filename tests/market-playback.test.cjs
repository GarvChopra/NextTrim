const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.PROMOCUT_PORT='4297'
process.env.FREE_ACCOUNT_CONFIRMED='false'
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:850},hasTouch:width===390})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto('http://127.0.0.1:4297/')
   await page.locator('header [data-go=market]').evaluate(b=>b.click())
   const play=async(id,selector='listen')=>{
    const el=page.locator('[data-'+selector+'="'+id+'"]')
    await (width===390?el.tap():el.click())
   }
   async function check(id,title,artist,art){
    await page.waitForFunction(id=>{
     const audio=document.querySelector('#mini audio')
     return audio.currentSrc.endsWith('/'+id+'.mp3')&&!audio.paused&&audio.currentTime>0
    },id,{timeout:4000}).catch(()=>assert.fail(JSON.stringify({id,errors})))
    assert.equal(await page.textContent('#mini strong',{timeout:1000}),title)
    assert.ok((await page.textContent('#mini')).includes(artist))
    assert.equal(await page.getAttribute('#mini img','src'),'/'+art+'.jpg')
   }
   await play('auld')
   await page.waitForFunction(()=>document.querySelector('#mini audio').currentTime>0)
   await play('dawn')
   await check('dawn','Dawn','NextTrim Originals','dawn')
   await play('rush','wave')
   await check('rush','Rush','NextTrim Originals','fire')
   await page.waitForFunction(()=>document.querySelector('#mini audio').currentTime>5,null,{timeout:2500})
   await play('dawn')
   await play('auld')
   await check('auld','Auld Lang Syne','Bautsch','ridge')
   await page.click('#mini button')
   assert.ok(await page.isHidden('#mini'))
   assert.deepEqual(errors,[])
   console.log('PASS track changes, seek, artist and artwork',width)
   await page.close()
  }
 }finally{await browser.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
