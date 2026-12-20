const {login,dir}=require('./login.cjs')
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
process.env.PROMOCUT_PORT='4481'
;(async()=>{
 await import('../server.mjs')
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1366,height:840}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  const origin='http://127.0.0.1:4481'
  await p.goto(origin)
  await login(p)
  await p.click('.projectIntro [data-go=create]')
  await p.fill('#artist','Test')
  await p.fill('#title','Studio track')
  await p.setInputFiles('#audio','public/demo.wav')
  await p.click('#quick')
  await p.click('[data-tool=styles]')
  const db=new DatabaseSync(dir+'/accounts.sqlite')
  const user=(await (await p.request.get(origin+'/account')).json()).account
  db.prepare("INSERT INTO memberships VALUES(?,'creator',?,?)").run(user.id,Date.now()-1000,Date.now()+900000)
  let refreshed=false,checks=0
  await p.route('**/account',async r=>{await delay(1200);refreshed=true;await r.continue()})
  const elapsed=async(selector,ready)=>p.evaluate(async ([s,ready])=>{
   const start=performance.now()
   if(s.includes('data-template')){
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
    proto.drawImage=function(source,...args){
     const result=draw.call(this,source,...args)
     if(this.canvas.id==='preview'&&document.querySelector('.artDials')?.getClientRects().length){
      window.firstFilmDraw=Math.round(performance.now()-start)
      proto.drawImage=draw
     }
     return result
    }
   }
   document.querySelector(s).click()
   while(!document.querySelector(ready)?.getClientRects().length){
    if(performance.now()-start>6000)throw Error(ready)
    await new Promise(requestAnimationFrame)
   }
   return Math.round(performance.now()-start)
  },[selector,ready])
  const price=await elapsed('header [data-account=pricing]','#accountPanel[open] .acPlans')
  const cached=!refreshed
  console.log('Pricing ms',price)
  await p.waitForSelector('.acPlans [data-account=dashboard]')
  await p.click('#accountPanel [data-account=close]')
  await p.waitForFunction(()=>!history.state.panel)
  await p.route('**/account/creator-asset?*',async r=>{checks++;await delay(350);await r.continue()})
  await p.route('**/film-score?*',async r=>{checks++;await delay(r.request().url().endsWith('nt-0')?900:350);await r.continue()})
  await p.route('**/type/*.ttf',async r=>{await delay(350);await r.continue()})
  const tile=id=>'#browserTools [data-template="nt-'+id+'"]'
  const posters=await p.locator('#browserTools .lookTile video[poster]').count()
  console.log('Studio poster loads',posters)
  assert(posters<60)
  const film=await elapsed(tile(4),'.artDials')
  console.log('Creator template controls ms',film,'access + score requests',checks)
  await p.waitForFunction(()=>window.firstFilmDraw)
  console.log('First Studio film draw ms',await p.evaluate(()=>window.firstFilmDraw))
  assert(cached)
  assert.equal(checks,1)
  await p.locator(tile(0)).click()
  assert.equal(await p.locator(tile(0)).getAttribute('aria-busy'),'true')
  await p.locator(tile(1)).click()
  await p.waitForSelector(tile(1)+'[aria-pressed=true]')
  await delay(1000)
  assert.equal(await p.locator(tile(1)).getAttribute('aria-pressed'),'true')
  db.prepare('DELETE FROM memberships WHERE "user"=?').run(user.id)
  db.close()
  await p.locator(tile(4)).click()
  await p.waitForSelector('#accountPanel[open] .acPlans [data-account=checkout]')
  assert.equal(await p.locator(tile(1)).getAttribute('aria-pressed'),'true')
  assert.deepEqual(errors,[])
  console.log('PASS quick switches and revoked access')
 }finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
