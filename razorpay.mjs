import {createHmac,timingSafeEqual,randomUUID} from 'node:crypto'

const ensure=(ok,message,status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_]{6,80}$/.test(v)
export function verifySignature(message,signature,secret){
 if(!secret||typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return false
 return timingSafeEqual(createHmac('sha256',secret).update(message).digest(),Buffer.from(signature,'hex'))
}
export async function razorpay(store,{env=process.env,fetcher=fetch}={}){
 const {one,all,run,transaction}=store
 await store.exec(`CREATE TABLE IF NOT EXISTS razorpay_orders(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,email TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount=19900),currency TEXT NOT NULL CHECK(currency='INR'),mode TEXT NOT NULL CHECK(mode IN ('test','live')),created BIGINT NOT NULL,policy TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',payment_id TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS razorpay_grants(order_id TEXT PRIMARY KEY REFERENCES razorpay_orders(id),payment_id TEXT NOT NULL UNIQUE,user_id TEXT NOT NULL,credits INTEGER NOT NULL CHECK(credits=60),created BIGINT NOT NULL);
 CREATE TABLE IF NOT EXISTS razorpay_events(id TEXT PRIMARY KEY,order_id TEXT NOT NULL,action TEXT NOT NULL,created BIGINT NOT NULL);`)
 if(store.postgres)await store.exec('ALTER TABLE razorpay_orders ENABLE ROW LEVEL SECURITY; ALTER TABLE razorpay_grants ENABLE ROW LEVEL SECURITY; ALTER TABLE razorpay_events ENABLE ROW LEVEL SECURITY;')
 const mode=()=>env.RAZORPAY_MODE||'test'
 const isolated=()=>!env.RENDER_EXTERNAL_HOSTNAME&&env.NODE_ENV!=='production'&&(!env.SUPABASE_DB_URL||/^postgres(?:ql)?:\/\/[^/]+@127\.0\.0\.1:\d+\/nt_test_[a-z0-9]+$/.test(env.SUPABASE_DB_URL))
 const enabled=()=>(mode()!=='test'||isolated())&&['test','live'].includes(mode())&&env.RAZORPAY_KEY_ID?.startsWith('rzp_'+mode()+'_')&&!!env.RAZORPAY_KEY_SECRET&&!!env.RAZORPAY_WEBHOOK_SECRET&&(mode()!=='live'||env.NEXTTRIM_PAYMENTS_LIVE==='1'&&env.NEXTTRIM_PERSISTENCE_VERIFIED==='1'&&env.NEXTTRIM_MERCHANT_VERIFIED==='1')
 const signed=user=>ensure(user,'Sign in to continue.',401)
 async function api(path,payload){
  ensure(enabled(),'Payment setup is incomplete. Please try again later.',503)
  const response=await fetcher('https://api.razorpay.com/v1/'+path,{method:payload?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'},...(payload?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(15000)})
  ensure(response.ok,'Payment provider is temporarily unavailable. Check payment history before retrying.',502)
  return response.json()
 }
 async function create(user,input){
  signed(user);ensure(input?.accepted===true,'Acknowledge the refund policy before payment.')
  // Tests are isolated from the public production ledger.
  ensure(mode()!=='test'||isolated(),'Test checkout requires an isolated test environment.',503)
  const order=await api('orders',{amount:19900,currency:'INR',receipt:randomUUID(),notes:{product:'NextTrim Creator 60 exports'}})
  ensure(id(order.id)&&order.amount===19900&&order.currency==='INR','Invalid payment provider order.',502)
  await run('INSERT INTO razorpay_orders(id,user_id,email,amount,currency,mode,created,policy) VALUES(?,?,?,?,?,?,?,?)',order.id,user.id,user.email,19900,'INR',mode(),Date.now(),'refund-v1')
  return {id:order.id,key:env.RAZORPAY_KEY_ID,amount:19900,currency:'INR',mode:mode()}
 }
 async function settle(orderId,paymentId,eventId,requireCapture=false){
  const order=await one('SELECT * FROM razorpay_orders WHERE id=?',orderId)
  ensure(order&&order.mode===mode(),'Payment order unavailable.',404)
  const payment=await api('payments/'+encodeURIComponent(paymentId))
  ensure(payment.id===paymentId&&payment.order_id===order.id&&payment.amount===order.amount&&payment.currency===order.currency,'Payment details do not match the order.')
  const status=payment.status==='captured'&&payment.captured===true?'paid':payment.status==='failed'?'failed':'pending'
  if(requireCapture)ensure(status==='paid','Capture is not confirmed. Check payment history again later.',409)
  return transaction(async()=>{
   const current=await one('SELECT * FROM razorpay_orders WHERE id=?',order.id)
   if(eventId&&await one('SELECT 1 FROM razorpay_events WHERE id=?',eventId))return {status:current.status}
   if(current.status!=='paid'){
    if(status==='paid'){
     await run('INSERT INTO razorpay_grants(order_id,payment_id,user_id,credits,created) VALUES(?,?,?,60,?) ON CONFLICT(order_id) DO NOTHING',order.id,paymentId,order.user_id,Date.now())
     await run("UPDATE razorpay_orders SET status='paid',payment_id=? WHERE id=?",paymentId,order.id)
    }else await run('UPDATE razorpay_orders SET status=? WHERE id=?',status,order.id)
   }
   await run('INSERT INTO razorpay_events VALUES(?,?,?,?) ON CONFLICT DO NOTHING',eventId||randomUUID(),order.id,status,Date.now())
   return {status:current.status==='paid'?'paid':status}
  })
 }
 async function verify(user,input){
  signed(user)
  ensure(id(input?.razorpay_order_id)&&id(input?.razorpay_payment_id),'Invalid payment reference.')
  const order=await one('SELECT * FROM razorpay_orders WHERE id=? AND user_id=?',input.razorpay_order_id,user.id)
  ensure(order,'Payment order unavailable.',404)
  ensure(verifySignature(order.id+'|'+input.razorpay_payment_id,input.razorpay_signature,env.RAZORPAY_KEY_SECRET),'Payment signature invalid.',403)
  return settle(order.id,input.razorpay_payment_id)
 }
 async function webhook(raw,signature,eventId){
  ensure(verifySignature(raw,signature,env.RAZORPAY_WEBHOOK_SECRET),'Webhook signature invalid.',403)
  ensure(typeof eventId==='string'&&eventId.length>0&&eventId.length<=200,'Missing webhook event ID.')
  let event;try{event=JSON.parse(raw.toString('utf8'))}catch{ensure(false,'Invalid webhook.')}
  if(!['payment.captured','payment.failed','order.paid'].includes(event.event))return {received:true}
  const payment=event.payload?.payment?.entity
  ensure(id(payment?.id)&&id(payment?.order_id),'Invalid webhook payment.')
  if(!await one('SELECT 1 FROM razorpay_orders WHERE id=?',payment.order_id))return {received:true}
  await settle(payment.order_id,payment.id,eventId)
  return {received:true}
 }
 async function cancel(user,input){
  signed(user)
  ensure(id(input?.id),'Invalid order.')
  await run("UPDATE razorpay_orders SET status='cancelled' WHERE id=? AND user_id=? AND status='pending'",input.id,user.id)
  return {received:true}
 }
 // A lost order response leaves no checkout callback. Only the owner may
 // request closure, and elapsed time alone never establishes non-payment.
 async function reconcile(user,input){
  signed(user)
  ensure(id(input?.id)&&input.closeIfUnpaid===true,'Confirm the abandoned checkout first.')
  const order=await one('SELECT * FROM razorpay_orders WHERE id=? AND user_id=? AND mode=?',input.id,user.id,mode())
  ensure(order,'Payment order unavailable.',404)
  if(order.status!=='pending')return {status:order.status}
  const activity=()=>one('SELECT count(*) AS n FROM razorpay_events WHERE order_id=?',order.id)
  const before=await activity()
  const path='orders/'+encodeURIComponent(order.id)
  const [remote,list]=await Promise.all([api(path),api(path+'/payments')])
  const matches=item=>item?.amount===order.amount&&item.currency===order.currency
  const items=list?.items
  ensure(remote?.id===order.id&&matches(remote)&&list?.entity==='collection'&&
   Array.isArray(items)&&items.length===list.count&&items.length===remote.attempts&&
   items.every(p=>matches(p)&&p.order_id===order.id&&id(p.id))&&
   new Set(items.map(p=>p.id)).size===items.length,
   'Payment details are incomplete. Leave this checkout pending and check again later.',409)
  const captures=items.filter(p=>p.status==='captured'&&p.captured===true)
  if(remote.status==='paid'&&remote.amount_paid===order.amount&&remote.amount_due===0&&captures.length===1){
   return settle(order.id,captures[0].id,undefined,true)
  }
  const unpaid=remote.amount_paid===0&&remote.amount_due===order.amount&&
   (items.length===0?remote.status==='created':
    remote.status==='attempted'&&items.every(p=>p.status==='failed'&&p.captured===false))
  if(!unpaid)return {status:'pending'}
  ensure(Date.now()-order.created>=30*60000,'Please wait 30 minutes after starting checkout before closing it.',409)
  return transaction(async()=>{
   // An authorization can arrive during the provider reads while the status
   // still says pending. Never close from the now stale snapshot.
   if((await activity()).n!==before.n||(!items.length&&before.n>0))
    return one('SELECT status FROM razorpay_orders WHERE id=?',order.id)
   const {changes}=await run("UPDATE razorpay_orders SET status='cancelled' WHERE id=? AND user_id=? AND mode=? AND status='pending'",order.id,user.id,order.mode)
   if(changes)await run('INSERT INTO razorpay_events VALUES(?,?,?,?)',randomUUID(),order.id,'closed_unpaid',Date.now())
   return one('SELECT status FROM razorpay_orders WHERE id=?',order.id)
  })
 }
 async function history(user){
  signed(user)
  const rows=await all(`SELECT id,amount/100 AS amount,created AS submitted,status,payment_id AS utr,mode FROM razorpay_orders WHERE user_id=?
   ORDER BY CASE WHEN status='pending' AND mode=? THEN 0 ELSE 1 END,created DESC LIMIT 100`,user.id,mode())
  return rows.map(row=>({...row,canReconcile:Boolean(enabled()&&row.mode===mode()&&row.status==='pending')}))
 }
 return {create,cancel,verify,webhook,reconcile,history,enabled:()=>Boolean(enabled())}
}
