import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'

const ensure=(v,message,status=400)=>{if(!v)throw Object.assign(Error(message),{status})}
export async function payments(store){
 const {one,run,all,transaction,postgres}=store
 const serial=postgres?'BIGSERIAL':'INTEGER'
 await store.exec(`CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, email TEXT NOT NULL, utr TEXT NOT NULL UNIQUE, amount INTEGER NOT NULL CHECK(amount=199), submitted BIGINT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')), screenshot ${postgres?'BYTEA':'BLOB'} NOT NULL, mime TEXT NOT NULL, decided BIGINT, reviewer TEXT, reason TEXT);
 CREATE UNIQUE INDEX IF NOT EXISTS payment_pending_user ON payments(user_id) WHERE status='pending';
 CREATE TABLE IF NOT EXISTS payment_events(id ${serial} PRIMARY KEY, payment_id TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, at BIGINT NOT NULL, detail TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS credit_grants(payment_id TEXT PRIMARY KEY REFERENCES payments(id), user_id TEXT NOT NULL, credits INTEGER NOT NULL CHECK(credits=60), created BIGINT NOT NULL);
 CREATE TABLE IF NOT EXISTS checkout_intents(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,policy TEXT NOT NULL,acknowledged BIGINT NOT NULL,used INTEGER NOT NULL DEFAULT 0);`)
 if(postgres)await store.exec('ALTER TABLE payments ADD COLUMN IF NOT EXISTS checkout_id TEXT')
 else if(!await store.one("SELECT 1 FROM pragma_table_info('payments') WHERE name='checkout_id'"))await store.exec('ALTER TABLE payments ADD COLUMN checkout_id TEXT')
 function readQR(){
  try{
   const path=process.env.NEXTTRIM_UPI_QR_FILE
   if(!path)return null
   const encoded=readFileSync(path,'utf8').trim()
   if(encoded.length>1400000||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return null
   const bytes=Buffer.from(encoded,'base64')
   return bytes.length>16&&bytes.length<=1024*1024&&bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?bytes:null
  }catch{return null}
 }
 const live=()=>process.env.NEXTTRIM_UPI_LIVE==='1'&&process.env.NEXTTRIM_MERCHANT_VERIFIED==='1'&&(process.env.NODE_ENV!=='production'&&!process.env.RENDER_EXTERNAL_HOSTNAME||process.env.NEXTTRIM_PERSISTENCE_VERIFIED==='1')&&!!readQR()
 const signed=user=>ensure(user,'Sign in to continue.',401)
 const admin=user=>{signed(user);ensure(user.admin,'Access denied.',403)}

 async function history(user){signed(user);return all('SELECT id,utr,amount,submitted,status,decided,reason FROM payments WHERE user_id=? ORDER BY submitted DESC LIMIT 100',user.id)}
 async function acknowledge(user,input){
  signed(user);ensure(live(),'Payment collection is disabled.',503);ensure(input?.accepted===true,'You must acknowledge the refund policy.')
  await run('DELETE FROM checkout_intents WHERE used=0 AND acknowledged<?',Date.now()-24*60*60000)
  const id=randomUUID();await run("INSERT INTO checkout_intents(id,user_id,policy,acknowledged) VALUES(?,?,'refund-v1',?)",id,user.id,Date.now());return {id}
 }
 async function intent(user,id){
  signed(user);ensure(typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id),'Acknowledge the refund policy first.',403)
  const row=await one('SELECT * FROM checkout_intents WHERE id=? AND user_id=? AND used=0 AND acknowledged>?',id,user.id,Date.now()-30*60000)
  ensure(row,'Checkout expired. Acknowledge the refund policy again.',403);return row
 }
 async function qr(user,id){ensure(live(),'Payment collection is disabled.',503);await intent(user,id);const bytes=readQR();ensure(bytes,'Payment QR unavailable.',503);return bytes}
 async function submit(user,input){
  signed(user);ensure(live(),'Payment collection is disabled.',503)
  await intent(user,input?.checkout)
  const utr=typeof input?.utr==='string'?input.utr.trim().toUpperCase().replace(/\s+/g,''):''
  ensure(/^[A-Z0-9]{6,40}$/.test(utr),'Enter a valid transaction ID (6–40 letters or numbers).')
  ensure(typeof input?.screenshot==='string'&&input.screenshot.length<=2800000,'Screenshot is required and must be under 2 MB.')
  const match=/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/.exec(input.screenshot)
  ensure(match,'Upload a PNG or JPEG screenshot.')
  const bytes=Buffer.from(match[2],'base64');ensure(bytes.length>16&&bytes.length<=2*1024*1024,'Screenshot must be under 2 MB.')
  const valid=match[1]==='image/png'?bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')):bytes[0]===255&&bytes[1]===216&&bytes[2]===255
  ensure(valid,'Invalid screenshot format.')
  return transaction(async()=>{
   ensure(!await one('SELECT 1 FROM payments WHERE utr=?',utr),'Transaction ID already submitted.',409)
   ensure(!await one("SELECT 1 FROM payments WHERE user_id=? AND status='pending'",user.id),'A payment is already awaiting verification.',409)
   await intent(user,input.checkout)
   const id=randomUUID(),at=Date.now()
   await run("INSERT INTO payments(id,user_id,email,utr,amount,submitted,status,screenshot,mime,checkout_id) VALUES(?,?,?,?,?,?,'pending',?,?,?)",id,user.id,user.email,utr,199,at,bytes,match[1],input.checkout)
   ensure((await run('UPDATE checkout_intents SET used=1 WHERE id=? AND used=0',input.checkout)).changes===1,'Checkout already submitted.',409)
   await run("INSERT INTO payment_events(payment_id,actor,action,at,detail) VALUES(?,?,'submitted',?,'')",id,user.id,at)
   return {id,status:'pending'}
  })
 }
 async function list(user){admin(user);return all('SELECT id,user_id,email,utr,amount,submitted,status,decided,reviewer,reason FROM payments ORDER BY submitted DESC LIMIT 200')}
 async function screenshot(user,id){admin(user);const row=await one('SELECT screenshot,mime FROM payments WHERE id=?',id);ensure(row,'Payment unavailable.',404);return row}
 async function decide(user,input){
  admin(user);ensure(input&&typeof input.id==='string'&&['approve','reject'].includes(input.action),'Invalid decision.')
  const reason=typeof input.reason==='string'?input.reason.trim():''
  ensure(reason.length>=4&&reason.length<=300,'Provide a decision reason (4–300 characters).')
  return transaction(async()=>{
   const p=await one('SELECT * FROM payments WHERE id=?',input.id);ensure(p,'Payment unavailable.',404);ensure(p.status==='pending','Payment already reviewed.',409)
   ensure(p.user_id!==user.id,'You cannot review your own payment.',403)
   const at=Date.now(),status=input.action==='approve'?'approved':'rejected'
   await run('UPDATE payments SET status=?,decided=?,reviewer=?,reason=? WHERE id=? AND status=\'pending\'',status,at,user.id,reason,p.id)
   if(status==='approved')await run('INSERT INTO credit_grants VALUES(?,?,60,?)',p.id,p.user_id,at)
   await run('INSERT INTO payment_events(payment_id,actor,action,at,detail) VALUES(?,?,?,?,?)',p.id,user.id,status,at,reason)
   return {status}
  })
 }
 return {live,qr,acknowledge,history,submit,list,screenshot,decide}
}
