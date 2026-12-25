import {razorpay} from './razorpay.mjs'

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
 const gateway=await razorpay(store)
 await store.exec((postgres?'CREATE OR REPLACE VIEW':'CREATE VIEW IF NOT EXISTS')+' all_credit_grants AS SELECT payment_id,user_id,credits,created FROM credit_grants UNION ALL SELECT payment_id,user_id,credits,created FROM razorpay_grants')
 async function history(user){
  ensure(user,'Sign in to continue.',401)
  const legacy=await all('SELECT id,utr,amount,submitted,status,decided,reason FROM payments WHERE user_id=? ORDER BY submitted DESC LIMIT 100',user.id)
  return [...legacy,...await gateway.history(user)].sort((a,b)=>
   Number(!!b.canReconcile)-Number(!!a.canReconcile)||b.submitted-a.submitted).slice(0,100)
 }
 return {...gateway,live:gateway.enabled,history}
}
