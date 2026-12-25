import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHmac} from 'node:crypto'
import {sqliteStore} from '../database.mjs'
import {razorpay} from '../razorpay.mjs'
import {payments} from '../payments.mjs'
const sign=(value,key='secret')=>createHmac('sha256',key).update(value).digest('hex')
test('verified captured payment, ownership, tampering, webhook replay and legacy preservation',async()=>{
 const db=new DatabaseSync(':memory:'),store=sqliteStore(db)
 const env={RAZORPAY_KEY_ID:'rzp_test_example',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'webhook'}
 let status='captured',amount=19900,calls=0
 const fetcher=async(url,options)=>{
  calls++
  if(url.endsWith('/orders')){
   assert.equal(JSON.parse(options.body).amount,19900)
   return {ok:true,json:async()=>({id:'order_example',amount:19900,currency:'INR'})}
  }
  return {ok:true,json:async()=>({id:'pay_example',order_id:'order_example',amount,currency:'INR',status,captured:status==='captured'})}
 }
 await payments(store)
 await store.run("INSERT INTO payments(id,user_id,email,utr,amount,submitted,status,screenshot,mime) VALUES('legacy','owner','a@example.org','old-utr',199,1,'approved',?,'image/png')",Buffer.from('old'))
 await store.run("INSERT INTO credit_grants VALUES('legacy','owner',60,1)")
 const gateway=await razorpay(store,{env,fetcher}),user={id:'owner',email:'a@example.org'}
 await assert.rejects(gateway.create(null,{accepted:true}),/Sign in/)
 await assert.rejects(gateway.create(user,{accepted:false}),/Acknowledge/)
 await gateway.create(user,{accepted:true,amount:1})
 await gateway.cancel({id:'other'},{id:'order_example'})
 assert.equal((await gateway.history(user))[0].status,'pending')
 await gateway.cancel(user,{id:'order_example'})
 assert.equal((await gateway.history(user))[0].status,'cancelled')
 const input={razorpay_order_id:'order_example',razorpay_payment_id:'pay_example',razorpay_signature:sign('order_example|pay_example')}
 await assert.rejects(gateway.verify({id:'attacker'},input),/unavailable/)
 await assert.rejects(gateway.verify(user,{...input,razorpay_signature:'0'.repeat(64)}),/signature/)
 amount=1;await assert.rejects(gateway.verify(user,input),/match/);amount=19900
 status='authorized';assert.equal((await gateway.verify(user,input)).status,'pending')
 assert.equal((await store.one('SELECT count(*) n FROM razorpay_grants')).n,0)
 status='failed';assert.equal((await gateway.verify(user,input)).status,'failed')
 status='captured';assert.equal((await gateway.verify(user,input)).status,'paid')
 await Promise.all(Array.from({length:12},()=>gateway.verify(user,input)))
 const raw=Buffer.from(JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_example',order_id:'order_example'}}}}))
 await assert.rejects(gateway.webhook(raw,'0'.repeat(64),'event1'),/signature/)
 await gateway.webhook(raw,sign(raw,'webhook'),'event1')
 await gateway.webhook(raw,sign(raw,'webhook'),'event1')
 status='failed';assert.equal((await gateway.verify(user,input)).status,'paid')
 assert.equal((await store.one('SELECT sum(credits) n FROM all_credit_grants WHERE user_id=?','owner')).n,120)
 assert.equal((await store.one('SELECT count(*) n FROM razorpay_grants')).n,1)
 assert.equal((await gateway.history({id:'attacker'})).length,0)
 assert.equal(Buffer.from((await store.one("SELECT screenshot FROM payments WHERE id='legacy'")).screenshot).toString(),'old')
 assert.ok(calls>0)
 db.close()
})
test('live activation and test isolation gates',async()=>{
 const db=new DatabaseSync(':memory:');const env={RAZORPAY_MODE:'live',RAZORPAY_KEY_ID:'rzp_live_example',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'webhook'}
 const g=await razorpay(sqliteStore(db),{env})
 assert.equal(g.enabled(),false)
 Object.assign(env,{NEXTTRIM_PAYMENTS_LIVE:'1',NEXTTRIM_PERSISTENCE_VERIFIED:'1',NEXTTRIM_MERCHANT_VERIFIED:'1'})
 assert.equal(g.enabled(),true)
 env.RAZORPAY_MODE='test';env.RAZORPAY_KEY_ID='rzp_test_example';env.NODE_ENV='production'
 await assert.rejects(g.create({id:'owner'},{accepted:true}),/isolated/)
 env.NODE_ENV='test';env.SUPABASE_DB_URL='postgresql://remote.invalid/postgres'
 assert.equal(g.enabled(),false)
 db.close()
})

test('abandoned checkout requires the owner and conclusive provider evidence',async t=>{
 const db=new DatabaseSync(':memory:'),store=sqliteStore(db)
 t.after(()=>db.close())
 const env={RAZORPAY_MODE:'test',RAZORPAY_KEY_ID:'rzp_test_example',RAZORPAY_KEY_SECRET:'secret',RAZORPAY_WEBHOOK_SECRET:'webhook'}
 const user={id:'qa',email:'qa@example.org'},order={id:'order_mock',amount:19900,currency:'INR',status:'created',amount_paid:0,amount_due:19900,attempts:0}
 const payment={id:'pay_mock',order_id:order.id,amount:19900,currency:'INR',status:'authorized',captured:false}
 let items=[],offline=false,calls=0,race,stale=false
 const g=await razorpay(store,{env,fetcher:async url=>{
  calls++
  if(offline)return new Response('',{status:503})
  if(url.endsWith('/payments')){
   if(race)await race()
   return Response.json({entity:'collection',count:items.length,items})
  }
  if(url.endsWith('/payments/pay_mock'))return Response.json(stale?{...payment,status:'failed',captured:false}:payment)
  assert.ok(url.endsWith('/orders')||url.endsWith('/orders/order_mock'))
  return Response.json(order)
 }})
 await g.create(user,{accepted:true})
 const input={id:order.id,closeIfUnpaid:true}
 const check=()=>g.reconcile(user,input)
 const state=async()=> (await g.history(user))[0].status
 const captured=async()=>{
  const raw=Buffer.from(JSON.stringify({event:'payment.captured',payload:{payment:{entity:payment}}}))
  await g.webhook(raw,sign(raw,'webhook'),'late-event')
 }
 await assert.rejects(g.reconcile(null,input),/Sign in/)
 await assert.rejects(g.reconcile({id:'other'},input),/unavailable/)
 await assert.rejects(g.reconcile(user,{id:order.id}),/Confirm/)
 assert.equal(calls,1)
 await assert.rejects(check(),/30 minutes/)
 await store.run('UPDATE razorpay_orders SET created=?',Date.now()-3600000)
 offline=true;await assert.rejects(check(),/unavailable/);offline=false
 order.attempts=1
 await assert.rejects(check(),/incomplete/)
 items=[{...payment,order_id:'order_other'}]
 await assert.rejects(check(),/incomplete/)
 items=[payment];order.status='attempted'
 assert.equal((await check()).status,'pending')
 assert.equal(await state(),'pending')
 assert.equal((await store.one('SELECT count(*) n FROM razorpay_grants')).n,0)
 payment.status='failed'
 assert.equal((await check()).status,'cancelled')
 assert.equal((await check()).status,'cancelled')
 payment.status='captured';payment.captured=true
 await captured();await captured()
 assert.equal((await check()).status,'paid')
 assert.equal((await store.one('SELECT sum(credits) n FROM razorpay_grants')).n,60)
 // Independent fixtures for a missing webhook and a stale unpaid snapshot.
 for(const scenario of ['missing','race','authorization']){
  await store.exec('DELETE FROM razorpay_events; DELETE FROM razorpay_grants; DELETE FROM razorpay_orders')
  await g.create(user,{accepted:true})
  await store.run('UPDATE razorpay_orders SET created=?',Date.now()-3600000)
  if(scenario==='missing'){
   Object.assign(order,{status:'paid',amount_paid:19900,amount_due:0})
   stale=true;await assert.rejects(check(),/not confirmed/);stale=false
   assert.equal(await state(),'pending')
  }else{
   Object.assign(order,{status:'created',attempts:0,amount_paid:0,amount_due:19900})
   items=[];race=captured
   if(scenario==='authorization'){
    payment.status='authorized';payment.captured=false
    race=async()=>g.verify(user,{razorpay_order_id:order.id,razorpay_payment_id:payment.id,razorpay_signature:sign(order.id+'|'+payment.id)})
    assert.equal((await check()).status,'pending')
    race=null
    assert.equal((await check()).status,'pending')
    assert.equal((await store.one('SELECT count(*) n FROM razorpay_grants')).n,0)
    payment.status='captured';payment.captured=true
    await captured()
   }
  }
  assert.equal((await check()).status,'paid')
  await captured()
  assert.equal((await store.one('SELECT sum(credits) n FROM razorpay_grants')).n,60)
 }
})
