import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {accounts} from '../accounts.mjs'
import {openDatabase} from '../database.mjs'
import {razorpay} from '../razorpay.mjs'
const env=process.env
assert(env.NODE_ENV==='test'&&env.RAZORPAY_MODE==='test'&&env.NEXTTRIM_PAYMENTS_LIVE==='0'&&env.RAZORPAY_KEY_ID==='rzp_test_mockonly'&&new URL(env.SUPABASE_DB_URL).hostname==='127.0.0.1')
const target=new URL(env.SUPABASE_DB_URL)
assert.equal(target.pathname,'/nt_test_l5qa')
assert.equal(target.username,'nt_test_l5qa')
assert.equal(target.port,'57365')
assert(!target.search&&!target.hash&&!env.RENDER_EXTERNAL_HOSTNAME)
globalThis.fetch=async()=>{throw Error('network forbidden')}
const store=await openDatabase(),ledger=await accounts(process.cwd(),4398)
const user=id=>({id,email:id+'@example.org'})
const owner=user('owner'),other=user('other')
async function balance(u,plan,n){
 const a=(await ledger.status(u)).account
 assert.equal(a.plan,plan);assert.equal(a.remaining,n)
}
try{
 const legacy=await store.one("SELECT checkout_id,status,encode(screenshot,'hex') AS image FROM payments WHERE id='old'")
 assert.deepEqual(legacy,{checkout_id:null,status:'approved',image:'89504e47'})
 await balance(user('legacy'),'creator',60)
 assert.equal((await ledger.payment.history(user('legacy'))).length,1)
 if(process.argv[2]==='before'){
 await balance(owner,'free',10)
 let num=0,status='authorized'
 const fetcher=async(url,opts)=>{
 if(url.endsWith('/orders')){
 const input=JSON.parse(opts.body)
 assert.equal(input.amount,19900);assert.equal(input.currency,'INR')
 return Response.json({...input,id:'order_mock'+(++num)})}
 const id=url.split('/').pop()
 return Response.json({id,order_id:id.replace('pay_','order_'),status,amount:19900,currency:'INR',captured:status==='captured'})
 }
 const g=await razorpay(store,{env,fetcher})
 const sign=(msg,key)=>createHmac('sha256',key).update(msg).digest('hex')
 const create=async u=>{const order=await g.create(u,{accepted:true});assert.equal(order.mode,'test');return order.id}
 await assert.rejects(g.create(owner,{accepted:false}),/Acknowledge/)
 const id=await create(owner),pid=id.replace('order_','pay_')
 const verify={razorpay_order_id:id,razorpay_payment_id:pid,razorpay_signature:sign(id+'|'+pid,env.RAZORPAY_KEY_SECRET)}
 await assert.rejects(g.verify(other,verify),/unavailable/)
 assert.equal((await g.verify(owner,verify)).status,'pending')
 await balance(owner,'free',10)
 status='failed';assert.equal((await g.verify(owner,verify)).status,'failed')
 await balance(owner,'free',10)
 const cancelled=await create(owner);await g.cancel(owner,{id:cancelled});await balance(owner,'free',10)
 const abandoned=await create(other)
 assert.equal((await g.history(other))[0].status,'pending')
 const hook=async(order,eventId)=>{
 const raw=Buffer.from(JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:order.replace('order_','pay_'),order_id:order}}}}))
 return g.webhook(raw,sign(raw,env.RAZORPAY_WEBHOOK_SECRET),eventId)}
 status='captured'
 await Promise.all([g.verify(owner,verify),hook(id,'same-event'),hook(id,'same-event'),g.verify(owner,verify)])
 await balance(owner,'creator',60);await balance(other,'free',10)
 assert.equal((await g.history(other)).some(x=>x.id===id),false)
 await hook(cancelled,'webhook-only');await hook(cancelled,'webhook-only')
 await balance(owner,'creator',120)
 console.log('PASS migration twice, legacy attachment, acknowledgement, pending/failed/cancelled zero, callback and webhook race, replay, late capture, isolation')
 }
 await balance(owner,'creator',120);await balance(other,'free',10)
 assert.deepEqual(await store.one('SELECT count(*) AS n,sum(credits) AS total FROM razorpay_grants'),{n:2,total:120})
 const [abandoned]=await ledger.payment.history(other)
 if(process.argv[2]==='before'){
  assert.equal(abandoned.status,'pending')
  assert.equal(abandoned.canReconcile,true)
  await store.run('UPDATE razorpay_orders SET created=? WHERE id=?',Date.now()-3600000,abandoned.id)
  await store.exec(`INSERT INTO razorpay_orders(id,user_id,email,amount,currency,mode,created,policy,status)
   SELECT 'order_history_'||n,'other','other@example.org',19900,'INR','test',created+n,'refund-v1','failed'
   FROM razorpay_orders CROSS JOIN generate_series(1,105) n WHERE user_id='other' AND status='pending'`)
  const history=await ledger.payment.history(other)
  assert.equal(history.length,100)
  assert.equal(history[0].id,abandoned.id)
  assert.equal(history[0].canReconcile,true)
  const mock=await razorpay(store,{env,fetcher:async url=>Response.json(url.endsWith('/payments')?
   {entity:'collection',count:0,items:[]}:
   {id:abandoned.id,amount:19900,currency:'INR',status:'created',amount_paid:0,amount_due:19900,attempts:0})})
  const check=()=>mock.reconcile(other,{id:abandoned.id,closeIfUnpaid:true})
  const results=await Promise.all([check(),check()])
  assert.ok(results.every(r=>r.status==='cancelled'))
 }else assert.equal((await store.one("SELECT count(*) AS n FROM razorpay_orders WHERE user_id=? AND status='cancelled'",other.id)).n,1)
 assert.equal((await store.one("SELECT count(*) AS n FROM razorpay_events WHERE action='closed_unpaid'")).n,1)
 assert.equal((await store.one("SELECT count(*) AS n FROM razorpay_orders WHERE user_id=? AND status='pending'",other.id)).n,0)
 await balance(other,'free',10)
 console.log(process.argv[2], 'two 60-credit grants, abandoned checkout closed once, no pending deletion blocker')
}finally{await store.close();await ledger.close()}
