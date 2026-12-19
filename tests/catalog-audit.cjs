const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
process.env.FREE_ACCOUNT_CONFIRMED='false'
process.env.PROMOCUT_PORT='4351'
;(async()=>{
 await import('../server.mjs')
 const b=await chromium.launch({channel:process.env.TEST_BROWSER||'chrome'})
 try{
 const page=await b.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(12000)
 await page.goto('http://127.0.0.1:4351')
 await page.click('header [data-go=market]')
 await page.waitForSelector('[data-listen]')
 const data=await page.evaluate(async()=> (await import('/library.js')).data)
 const credits=fs.readFileSync('docs/MUSIC.md','utf8')
 for(const tab of Object.keys(data)){
  await page.click('[data-tab='+tab+']')
  const items=data[tab]
  const ids=items.map(x=>x.id)
  assert.equal(new Set(ids).size,items.length)
  assert.equal(await page.locator('#lib-list .lib-item').count(),items.length)
  const filters=await page.locator('[data-group]').allTextContents()
  for(const f of filters){
   await page.click('[data-group="'+f+'"]')
   assert.ok(await page.locator('#lib-list .lib-item').count(),f)
  }
  await page.click('[data-group=All]')
  for(const item of items){
   if(item.source)assert.ok(item.credit&&credits.includes('['+item.title+']('+item.source+') by '+item.artist+' · '+item.src),item.id)
   if(item.src)assert.ok(fs.existsSync('public/'+item.src),item.src)
   if(item.art&&!item.fx)assert.ok(fs.existsSync('public/'+item.art+'.jpg'),item.art)
   if(tab==='music'){
    await page.locator('[data-listen="'+item.id+'"]').evaluate(el=>el.click())
    await page.waitForFunction(src=>{
     const a=document.querySelector('#mini audio')
     return a.currentSrc.endsWith('/'+src)&&a.currentTime>0&&!a.paused
    },item.src)
    const d=await page.locator('#mini audio').evaluate(a=>a.duration)
    if(Math.abs(d-item.duration)>1)errors.push([item.src,item.duration,d])
    assert.equal(await page.textContent('#mini strong'),item.title)
    continue
   }
   await page.locator('[data-preview="'+item.id+'"]').evaluate(el=>el.click())
   await page.waitForSelector('.lib-modal[open] .lib-media')
   if(item.video)await page.waitForFunction(()=>document.querySelector('.lib-media video')?.currentTime>0)
   else if(item.src)await page.locator('.lib-media img').evaluate(img=>img.decode())
   else{
    const cv=page.locator('.lib-media canvas')
    if(item.options){
     const [w,h]=(item.options.ratio||'9:16').split(':').map(Number)
     assert.equal(await cv.evaluate(c=>c.width/c.height),w/h,item.title)
    }
    const first=await cv.evaluate(c=>c.toDataURL())
    await page.waitForFunction(prev=>document.querySelector('.lib-media canvas').toDataURL()!==prev,first,{timeout:4000}).catch(()=>errors.push('Static preview '+item.title))
   }
   await page.locator('.lib-close').evaluate(el=>el.click())
  }
  console.log('Checked',tab,items.length,'filters',filters.length)
 }
 // Real import path, including a marketplace preset and a particle overlay.
 await page.click('[data-tab=music]')
 await page.click('[data-use=auld]')
 await page.click('#quick')
 await page.waitForSelector('#mixer')
 await page.click('.studioHome')
 await page.click('header [data-go=market]')
 await page.click('[data-tab=visuals]')
 await page.click('[data-use=fx-Embers]')
 await page.waitForSelector('#mixer')
 assert.equal(await page.getAttribute('[data-mix=particles][data-value=Embers]','aria-pressed'),'true')
 await page.click('.studioHome')
 await page.click('header [data-go=market]')
 await page.click('[data-tab=templates]')
 await page.click('[data-use=t-11]')
 await page.waitForSelector('#mixer')
 assert.equal(await page.inputValue('#ratio'),'16:9')
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().then(()=>process.exit(),e=>{console.error(e);process.exit(1)})
