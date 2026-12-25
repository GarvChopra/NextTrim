const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const root='http://127.0.0.1:4399'
async function run(){
 const browser=await chromium.launch({channel:process.env.NEXTTRIM_BROWSER||'msedge'})
 try{
  for(const scenario of ['disabled','offline','constructor','open','dismiss','cancel-error','verified','abandoned','uncertain','recovered']){
   const recovery=['abandoned','uncertain','recovered'].includes(scenario)
   let reconciled=0,status='pending'
   const page=await browser.newPage({serviceWorkers:'block'})
   page.setDefaultTimeout(8000)
   let orders=0,cancels=0,checks=0,external=0,verified=0
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url()),p=url.pathname
    if(url.origin!==root){external++;return route.abort()}
    if(p==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'})
    if(/^\/[\w.-]+\.js$/.test(p))return route.fulfill({path:path.join(__dirname,'../public',p.slice(1)),contentType:'text/javascript'})
    if(p==='/account'){
     checks++
     if(scenario==='offline'&&checks>1)return route.abort()
     return route.fulfill({json:{account:{id:'qa',email:'qa@example.org',plan:'free',remaining:10,used:0,reserved:0,recent:[]},paymentLive:scenario!=='disabled'}})
    }
    if(p==='/account/payments')return route.fulfill({json:recovery?[{id:'order_mock',amount:199,status,submitted:Date.now()-3600000,canReconcile:status==='pending'}]:[]})
    if(p==='/account/payments/reconcile'){
     assert.deepEqual(req.postDataJSON(),{id:'order_mock',closeIfUnpaid:true})
     reconciled++
     status=scenario==='abandoned'?'cancelled':scenario==='recovered'?'paid':'pending'
     return route.fulfill({json:{status}})
    }
    if(p==='/account/payments/order'){
     orders++
     return route.fulfill({json:{id:'order_mock',key:'rzp_test_mockonly',amount:19900,currency:'INR',mode:'test'}})
    }
    if(p==='/account/payments/cancel'){
     cancels++
     assert.deepEqual(req.postDataJSON(),{id:'order_mock'})
     return route.fulfill({status:scenario==='cancel-error'?503:200,json:{}})
    }
    if(p==='/account/payments/verify'){verified++;return route.fulfill({json:{status:'paid'}})}
    return route.abort()
   })
   await page.goto(root)
   await page.evaluate(async scenario=>{
    if(!['disabled','offline'].includes(scenario)){
     window.Razorpay=class{
      constructor(options){
       if(scenario==='constructor')throw Error('simulated constructor failure')
       this.options=options
      }
      open(){
       if(scenario==='open')throw Error('simulated open failure')
       if(scenario==='verified')this.options.handler({})
       this.options.modal.ondismiss()
       this.options.modal.ondismiss()
      }
     }
    }
    const {ready,panel}=await import('/account.js')
    await ready
    await panel(['abandoned','uncertain','recovered'].includes(scenario)?'history':'checkout')
   },scenario)
   if(recovery){
    const check=page.getByRole('button',{name:'Check abandoned checkout'})
    await check.click()
    await page.click('.ntDecision [data-cancel]')
    await page.locator('.ntDecision').waitFor({state:'detached'})
    assert.equal(reconciled,0)
    await check.click()
    await page.click('.ntDecision [type=submit]')
    const message=scenario==='abandoned'?'Unpaid checkout closed':scenario==='recovered'?'Payment confirmed':'Payment status is unresolved'
    await page.locator('[role=status]').filter({hasText:message}).waitFor()
    await page.locator('.acPayment').waitFor()
    assert.equal(await check.count(),scenario==='uncertain'?1:0)
    assert.equal(reconciled,1)
    assert.equal(orders+cancels+verified,0)
   }else if(['disabled','offline'].includes(scenario)){
    await page.getByText('Checkout unavailable').waitFor()
    assert.equal(await page.locator('form').count(),0)
    assert.equal(orders,0)
   }else{
    await page.check('[name=accepted]')
    await page.click('[type=submit]')
    const message=scenario==='verified'?'Payment confirmed':scenario==='cancel-error'?'Could not confirm checkout closure':scenario==='dismiss'?'Checkout closed':'Checkout could not open'
    await page.locator('[role=status]').filter({hasText:message}).waitFor()
    assert.equal(orders,1)
    assert.equal(cancels,scenario==='verified'?0:1)
    assert.equal(verified,scenario==='verified'?1:0)
   }
   assert.equal(external,0)
   assert.deepEqual(errors,[])
   await page.close()
   console.log('PASS simulated checkout',scenario)
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
