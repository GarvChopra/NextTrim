const assert=require('node:assert/strict')

// Exercise the real Quick Create entry point with the homepage stylesheet loaded.
async function checkStudio(browser,base,save=async()=>{}){
 for(const [ratio,length] of [['9:16',15],['1:1',20],['16:9',32]]){
  const p=await browser.newPage({viewport:{width:1366,height:768}})
  try{
   await p.goto(base)
   assert(await p.isVisible('#editStage .panelSwitch'))
   await p.click('.heroActions [data-go=create]')
   await p.setInputFiles('#audio','public/demo.wav')
   await p.waitForSelector('#quick:enabled')
   await p.fill('#artist','Studio QA')
   await p.fill('#title','White keys')
   await p.selectOption('#duration',String(length))
   await p.selectOption('#quickRatio',ratio)
   await p.click('#quick')
   await p.waitForSelector('.cutDesk #preview')
   assert.equal(await p.inputValue('#ratio'),ratio)
   assert.equal(Number(await p.inputValue('#length')),length)
   for(const [width,height] of [[1366,768],[1536,864],[1920,1080],[390,844],[360,740]]){
    await p.setViewportSize({width,height})
    const mobile=width<=950
    const tabs=p.locator('.cutDesk .panelSwitch')
    await tabs.waitFor({state:mobile?'visible':'hidden'})
    await p.waitForTimeout(350)
    await save(p,ratio.replace(':','-')+'-'+width)
    const metrics=await p.evaluate(()=>{
     const desk=document.querySelector('.cutDesk')
     const box=e=>e.getBoundingClientRect().toJSON()
     const [left,preview,right]=Array.from(desk.querySelectorAll(':scope > .panel'),box)
     return {left,preview,right,canvas:box(document.querySelector('#preview')),timeline:box(document.querySelector('#timeline')),exportButton:box(document.querySelector('#export')),width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}
    })
    const {left,preview,right,canvas,timeline,exportButton}=metrics
    assert(metrics.width<=width && exportButton.right<=width && exportButton.width>0)
    assert(canvas.width>0 && canvas.height>0 && canvas.bottom<=preview.bottom+1)
    assert(timeline.top>=preview.bottom-1 && timeline.height>100)
    if(mobile){
     for(const label of ['Assets','Edit','Timeline'])await tabs.getByText(label,{exact:true}).click()
    }else{
     assert(metrics.height<=height && timeline.bottom<=height+1)
     assert(left.width>0 && right.width>0 && left.right<=preview.left && preview.right<=right.left)
     assert(left.top===preview.top && preview.top===right.top && right.right<=width)
    }
   }
  }finally{await p.close()}
 }
}
module.exports=checkStudio
if(require.main===module){
 require('./login.cjs')
 Object.assign(process.env,{PROMOCUT_PORT:'4539',RAZORPAY_MODE:'off',SMTP_URL:'',SMTP_FROM:'',NEXTTRIM_PAYMENTS_LIVE:'0'})
 ;(async()=>{
  await import('../server.mjs')
  const browser=await require('playwright').chromium.launch({channel:'chrome'})
  try{await checkStudio(browser,'http://127.0.0.1:4539')}finally{await browser.close()}
 })().then(()=>process.exit(0),err=>{console.error(err);process.exit(1)})
}