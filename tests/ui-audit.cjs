const {chromium}=require('playwright')
const assert=require('node:assert/strict')
process.env.PROMOCUT_PORT='4360'
process.env.FREE_ACCOUNT_CONFIRMED='false'
;(async()=>{
 await import('../server.mjs')
 const browser=await chromium.launch({channel:process.argv[2]||'chrome'})
 const p=await browser.newPage({viewport:{width:375,height:780},reducedMotion:'reduce',hasTouch:true})
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 p.on('request',r=>{if(/\/(ai|idea)$/.test(r.url()))errors.push('Unexpected external request')})
 const go=name=>p.locator('header [data-go='+name+']').click()
 const check=async page=>{
  const issues=await p.evaluate(()=>{
   const issues=[]
   if(document.documentElement.scrollWidth>innerWidth)issues.push('body overflow '+(document.documentElement.scrollWidth-innerWidth))
   for(const el of document.querySelectorAll('header button,.edit>.bar button,.edit>.bar input,.stage button,.stage audio,.create .primary,#ideas button')){
    const {x,y,width:w,height:h}=el.getBoundingClientRect()
    if(w===0||h===0||el.disabled||y<0||y+h>innerHeight)continue
    const over=document.elementFromPoint(x+w/2,y+h/2)
    if(!el.contains(over))issues.push((el.id||el.textContent||el.tagName)+' covered by '+(over?.id||over?.className||'outside'))
   }
   return issues
  })
  if(issues.length)errors.push([page,issues])
 }
 await p.goto('http://127.0.0.1:4360')
 await p.waitForSelector('footer [data-go=demo]')
 await check('home')
 await go('ideas')
 await p.click('#local')
 await p.waitForSelector('aside:has-text("Enter a topic")')
 await p.fill('#topic','Winter Sun')
 for(const kind of ['song','film']){
  await p.selectOption('#kind',kind)
  await p.click('#local')
  assert.match(await p.locator('#ideas textarea').nth(2).inputValue(),kind==='song'?/#Music/:/#Film/)
  await check('ideas')
 }
 await go('settings')
 await p.waitForSelector('.settings')
 assert.doesNotMatch(await p.locator('main').textContent(),/Gemini|Groq|OpenRouter/i)
 await go('projects')
 await p.click('.projects [data-go=create]')
 await check('create')
 await p.click('.create [data-go=demo]')
 await p.waitForSelector('#mixer')
 await p.click('#watchSample')
 await p.waitForSelector('dialog.stylePopup canvas')
 await p.keyboard.press('Escape')
 await p.click('#timing')
   await p.click('#allLines');await p.click('#preciseLyrics')
   await p.locator('.oneLine summary').nth(0).click()
 await p.waitForSelector('.wordCues')
 await p.keyboard.press('Escape')
 await p.click('#save')
 await p.waitForSelector('aside:has-text("Saved")')
 await p.click('.studioHome')
 await go('projects')
 await p.click('.project button:has-text("Duplicate")')
 await p.click('.project:has-text("copy") button:has-text("Open")')
 await p.waitForSelector('#mixer')
 await p.mouse.move(0,0)
 for(const [width,height] of [[320,640],[360,760],[390,844],[620,820],[768,1024],[950,820],[960,540],[1024,768],[1280,720],[1440,900]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>scrollTo(0,0))
  await p.waitForTimeout(180)
  await check('studio '+width)
  if(width>950)assert.ok(await p.locator('.cutDesk>.panel').first().evaluate(el=>el.clientWidth>=190),'asset panel collapsed at '+width)
  const dims=await p.locator('#preview').boundingBox()
  if(dims.height<110||dims.width<60)errors.push(['tiny preview',width,dims])
 }
 await browser.close()
 console.log('Tested',process.argv[2]||'chrome',JSON.stringify(errors))
 assert.deepEqual(errors,[])
 process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
