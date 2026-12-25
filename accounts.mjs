import {openDatabase} from './database.mjs'
import {tmpdir} from 'node:os'
import {identity} from './identity.mjs'
import {payments} from './payments.mjs'
import {mkdirSync,existsSync,unlinkSync,readFileSync,realpathSync} from 'node:fs'
import {join,resolve,relative,isAbsolute} from 'node:path'

const ensure=(ok,message,status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
export const number=(key,fallback,min=1)=>{
 const v=Number(process.env['NEXTTRIM_'+key]??fallback)
 ensure(Number.isSafeInteger(v)&&v>=min&&v<=100000,'Invalid plan configuration for '+key)
 return v
}
// A configured pathname alone says nothing about durability on Render.
export function validateRenderStorage(dir,mount,mountinfo){
 ensure(typeof mount==='string'&&mount.startsWith('/')&&mount!=='/','Configure NEXTTRIM_STORAGE_MOUNT as a mounted persistent disk.')
 let actual,root
 try{actual=realpathSync(dir);root=realpathSync(mount)}catch{throw Error('Persistent data directory or mount is unavailable.')}
 const rel=relative(root,actual)
 ensure(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('../'),'NEXTTRIM_DATA_DIR must be within NEXTTRIM_STORAGE_MOUNT.')
 const lines=mountinfo.split('\n').map(line=>line.split(' '))
 const entry=lines.find(parts=>parts[4]?.replace(/\\([0-7]{3})/g,(_,oct)=>String.fromCharCode(parseInt(oct,8)))===root)
 const separator=entry?.indexOf('-')??-1
 ensure(entry&&separator>0&&!['tmpfs','ramfs','overlay'].includes(entry[separator+1]),'Configured storage is not a suitable mounted disk; Render Free has no persistent disks.')
}
export function accountPlans(){
 return [
  {id:'free',name:'Free',price:0,limit:10,resolution:720,clean:number('CLEAN_EXPORTS',2,0)},
  {id:'creator',name:'Creator',price:199,limit:60,resolution:1080},
 ]
}
export async function accounts(root,port){
 const plans=accountPlans()
 ensure(plans[0].clean<=plans[0].limit,'Invalid clean export limit')
 const remote=Boolean(process.env.SUPABASE_DB_URL)
 const defaultDir=remote ? join(tmpdir(),'nexttrim-cache') : join(process.cwd(),'.nexttrim')
 const dir=resolve(process.env.NEXTTRIM_DATA_DIR || defaultDir)
 const rel=relative(join(root,'public'),dir)
 ensure(isAbsolute(rel)||/^\.\.[\\/]/.test(rel),'Database must be outside the public directory')
 if(!remote&&process.env.RENDER_EXTERNAL_HOSTNAME&&!process.env.NEXTTRIM_DATA_DIR)throw Error('Configure a persistent NextTrim data directory before deploying.')
 mkdirSync(dir,{recursive:true,mode:0o700})
 if(!remote&&process.env.RENDER_EXTERNAL_HOSTNAME)validateRenderStorage(dir,process.env.NEXTTRIM_STORAGE_MOUNT,readFileSync('/proc/self/mountinfo','utf8'))
 const store=await openDatabase(join(dir,'accounts.sqlite'))
 const {db,one,all,run,transaction:tx}=store
 const serial=remote?'BIGSERIAL':'INTEGER'
 const draftLimit=16*1024*1024
 await store.exec(`
 CREATE TABLE IF NOT EXISTS previous_usage(identity TEXT PRIMARY KEY,used INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS account_drafts(
   user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
   version TEXT NOT NULL, content_type TEXT NOT NULL,
   payload ${remote?'BYTEA':'BLOB'} NOT NULL CHECK(length(payload)<=${draftLimit})
 );
 CREATE TABLE IF NOT EXISTS adjustments(id ${serial} PRIMARY KEY,admin TEXT NOT NULL,"user" TEXT NOT NULL,delta INTEGER NOT NULL,reason TEXT NOT NULL,at BIGINT NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id ${serial} PRIMARY KEY,job TEXT NOT NULL,action TEXT NOT NULL,at BIGINT NOT NULL);
 CREATE TABLE IF NOT EXISTS memberships("user" TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,plan TEXT NOT NULL CHECK(plan IN ('creator')),starts BIGINT NOT NULL,ends BIGINT NOT NULL CHECK(ends>starts));
 CREATE TABLE IF NOT EXISTS exports("user" TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,request TEXT NOT NULL,job TEXT UNIQUE NOT NULL,period TEXT NOT NULL,plan TEXT NOT NULL,marked INTEGER NOT NULL,created BIGINT NOT NULL,finished BIGINT,cached INTEGER NOT NULL DEFAULT 1,PRIMARY KEY("user",request));
 CREATE INDEX IF NOT EXISTS counter ON exports("user",period);
 CREATE UNIQUE INDEX IF NOT EXISTS one_active ON exports("user") WHERE finished IS NULL;`)
 const payment=await payments(store)
 // These indexes follow the payment migrations so older databases upgrade in place.
 await store.exec(`
 CREATE INDEX IF NOT EXISTS grants_by_user ON credit_grants(user_id);
 CREATE INDEX IF NOT EXISTS razorpay_grants_by_user ON razorpay_grants(user_id);
 CREATE INDEX IF NOT EXISTS payments_by_user_recent ON payments(user_id,submitted DESC);
 CREATE INDEX IF NOT EXISTS razorpay_orders_by_user_recent ON razorpay_orders(user_id,created DESC);
 CREATE INDEX IF NOT EXISTS user_adjustments ON adjustments("user");
 CREATE INDEX IF NOT EXISTS recent_exports ON exports("user",finished DESC) WHERE finished IS NOT NULL;
 CREATE INDEX IF NOT EXISTS cached_exports_expiry ON exports(finished) WHERE cached=1;`)
 // Only remember successful profile initialization. Recheck the session on every request,
 // including each frame upload, and read permissions and credit balances from the database.
 const initialized=new Set()
 const auth=await identity(db,dir,port,async (id,checkOnly)=>{
  ensure(!await one('SELECT 1 FROM exports WHERE "user"=? AND finished IS NULL',id),'Wait for your export.',409)
  ensure(!await one("SELECT 1 FROM payments WHERE user_id=? AND status='pending'",id),'Wait for payment verification before deleting your account.',409)
  ensure(!await one("SELECT 1 FROM razorpay_orders WHERE user_id=? AND status='pending'",id),'Wait for payment confirmation before deleting your account.',409)
  const paid=(await one("SELECT coalesce(sum(credits),0) n FROM all_credit_grants WHERE user_id=?",id)).n
  const spent=(await one(`SELECT count(*) n FROM exports WHERE "user"=? AND period='creator-credits'`,id)).n
  ensure(paid<=spent,'Use your Creator credits before deleting your account.',409)
  if(checkOnly)return
  for(const row of await all('SELECT job FROM exports WHERE "user"=? AND cached=1',id)){
   if(existsSync(file(row.job)))unlinkSync(file(row.job))
  }
  await tx(async()=>{
   const user=await one('SELECT email FROM profiles WHERE id=?',id)
   if(!user)return
   const {n}=await one(`SELECT count(finished) n FROM exports WHERE "user"=? AND period='lifetime'`,id)
   if(n)await run('INSERT INTO previous_usage VALUES(?,?) ON CONFLICT(identity) DO UPDATE SET used=previous_usage.used+excluded.used',auth.fingerprint(user.email),n)
   await run('DELETE FROM profiles WHERE id=?',id)
  })
  initialized.delete(id)
 })
 async function lookup(req){
  const u=await auth.lookup(req)
  if(u&&!initialized.has(u.id)){
   await run('INSERT INTO profiles VALUES(?,?) ON CONFLICT DO NOTHING',u.id,u.email)
   if(initialized.size>=2048)initialized.delete(initialized.values().next().value)
   initialized.add(u.id)
  }
  return u
 }
 const config={plans,google:auth.google,mail:auth.mail,paymentLive:payment.live(),
   accountDraftBytes:process.env.NEXTTRIM_ACCOUNT_DRAFTS==='1'?draftLimit:0}
 const draft={
  limit:config.accountDraftBytes,
  metadata:user=>one('SELECT version FROM account_drafts WHERE user_id=?',user.id),
  open:user=>one('SELECT version,content_type,payload FROM account_drafts WHERE user_id=?',user.id),
  async save(user,version,contentType,payload){
   const {changes}=await run('INSERT INTO account_drafts VALUES(?,?,?,?) ON CONFLICT(user_id) DO NOTHING',user.id,version,contentType,payload)
   ensure(changes,'An account copy already exists. Open or remove it in My Projects.',409)
  },
  async remove(user,version){
   const {changes}=await run('DELETE FROM account_drafts WHERE user_id=? AND version=?',user.id,version)
   ensure(changes,'The account copy changed. Refresh My Projects and try again.',409)
  }
 }
 async function status(user,history=false){
  if(!user)return {...config,account:null}
  const now=Date.now()
  // Resolve the current entitlement and its usage from one consistent snapshot.
  // Reserved exports reduce availability but only finished exports exhaust paid credit.
  const balance=await one(`
   WITH entitlements AS (
    SELECT
     (SELECT coalesce(sum(credits),0) FROM all_credit_grants WHERE user_id=?) AS credits,
     (SELECT count(finished) FROM exports WHERE "user"=? AND period='creator-credits') AS spent
   ), active AS (
    SELECT credits,m.ends,CASE WHEN credits>spent THEN 'creator-credits'
     WHEN starts IS NOT NULL THEN 'cycle:'||CAST(starts AS TEXT)
     ELSE 'lifetime' END AS period FROM entitlements
    LEFT JOIN memberships m ON m."user"=? AND m.starts<=? AND m.ends>?
   )
   SELECT active.period,active.credits,active.ends,
    coalesce((SELECT used FROM previous_usage WHERE identity=?),0) AS previous,
    (SELECT coalesce(sum(delta),0) FROM adjustments WHERE "user"=?) AS bonus,
    count(e.finished) AS used,count(e.job)-count(e.finished) AS reserved
   FROM active LEFT JOIN exports e ON e."user"=? AND e.period=active.period
   GROUP BY active.period,active.credits,active.ends`,user.id,user.id,user.id,now,now,auth.fingerprint(user.email),user.id,user.id)
  const {period,credits,reserved}=balance
  const free=period==='lifetime',paid=period==='creator-credits'
  const plan=free?plans[0]:plans[1]
  const used=balance.used+(free?balance.previous:0)
  const allowance=paid?credits:plan.limit+(free?balance.bonus:0)
  const recent=history?await all('SELECT job,finished,marked,plan FROM exports WHERE "user"=? AND finished IS NOT NULL ORDER BY finished DESC LIMIT 30',user.id):[]
  return {...config,account:{...user,recent,plan:plan.id,period,ends:paid?null:balance.ends,used,reserved,remaining:Math.max(0,allowance-used-reserved),marked:free&&used>=plan.clean}}
 }
 async function admin(user,change){
  ensure(user?.admin,'Access denied.',403)
  if(change)await tx(async()=>{
   const {email,delta,reason}=change
   ensure(typeof email==='string'&&Number.isSafeInteger(delta)&&delta!==0&&Math.abs(delta)<=100&&typeof reason==='string'&&reason.trim().length>=4&&reason.length<=200,'Provide an email, adjustment and reason.')
   const target=await one('SELECT id,email FROM profiles WHERE email=?',email.trim().toLowerCase())
   ensure(target,'Verified profile unavailable.',404)
   ensure((await status(target)).account.remaining+delta>=0,'Insufficient credits.')
   await run('INSERT INTO adjustments(admin,"user",delta,reason,at) VALUES(?,?,?,?,?)',user.id,target.id,delta,reason.trim(),Date.now())
  })
  return {users:(await one('SELECT count(*) n FROM "user"')).n,creator:(await one(`
   SELECT count(*) n FROM (
    SELECT "user" FROM memberships WHERE starts<=? AND ends>?
    UNION
    SELECT user_id FROM all_credit_grants g GROUP BY user_id
    HAVING sum(credits) > (SELECT count(finished) FROM exports WHERE "user"=g.user_id AND period='creator-credits')
   ) active_creators`,Date.now(),Date.now())).n,exports:(await one('SELECT count(finished) n FROM exports')).n,released:(await one("SELECT count(*) n FROM events WHERE action='release'")).n}
 }
 const file=job=>join(dir,'output-'+job+'.mp4')
 async function check(user,request,resolution,features){
  ensure(user,'Sign in to export.',401)
  ensure(/^[a-f0-9-]{36}$/.test(request||''),'An export request ID is required.')
  const prior=await one('SELECT * FROM exports WHERE "user"=? AND request=?',user.id,request)
  if(prior?.finished){
   ensure(Date.now()-prior.finished<1200000&&existsSync(file(prior.job)),'Already exported. Start a new export if you need another copy.',409)
   return {replay:prior.job}
  }
  const {account:a}=await status(user)
  const plan=plans.find(p=>p.id===a.plan)
  ensure(!a.reserved,'An export is already running for this account.',409)
  ensure(a.remaining>0,'No exports remaining. You can keep editing and previewing.',402)
  ensure(resolution<=plan.resolution,'Choose 720p or lower on Free.',403)
  ensure(typeof features==='string'&&/^(basic|premium)$/.test(features),'Choose a valid export type.')
  ensure(features==='basic'||plan.id!=='free','This edit requires a Creator plan.',403)
  return a
 }
 async function reserve(j,user,ticket){
  await tx(async()=>{
   const a=await check(user,ticket.request,Math.min(j.width,j.height),ticket.features)
   ensure(!a.replay,'Already exported.',409)
   await run('INSERT INTO exports("user",request,job,period,plan,marked,created,finished) VALUES(?,?,?,?,?,?,?,NULL)',user.id,ticket.request,j.id,a.period,a.plan,+a.marked,Date.now())
   j.marked=a.marked
  })
 }
 async function release(job){await tx(async()=>{
  if((await run('DELETE FROM exports WHERE job=? AND finished IS NULL',job)).changes)await run("INSERT INTO events(job,action,at) VALUES(?,'release',?)",job,Date.now())
 })}
 async function complete(job){
  ensure((await run('UPDATE exports SET finished=? WHERE job=? AND finished IS NULL',Date.now(),job)).changes,'Export cancelled.',409)
 }
 async function recovery(user,job){
  const item=await one('SELECT job FROM exports WHERE "user"=? AND job=? AND finished>?',user.id,job,Date.now()-1200000)
  ensure(item&&existsSync(file(item.job)),'Saved download expired.',404)
  return file(item.job)
 }
 async function cleanup(){
  const now=Date.now()

  for(const {job} of await all('SELECT job FROM exports WHERE finished IS NULL AND created<?',now-16*60000)){
   try{unlinkSync(file(job))}catch(e){if(e.code!=='ENOENT')continue}
   await release(job)
  }
  for(const entry of await all('SELECT job FROM exports WHERE finished<=? AND cached=1 LIMIT 100',now-1200000)){
   try{unlinkSync(file(entry.job))}catch(e){if(e.code!=='ENOENT')continue}
   await run('UPDATE exports SET cached=0 WHERE job=?',entry.job)
  }
 }

 await cleanup()
 const timer=setInterval(()=>cleanup().catch(()=>console.warn('Export cleanup failed')),60000).unref()
 return {db,close(){clearInterval(timer);return store.close()},admin,lookup,status,auth,check,reserve,release,complete,recovery,file,payment,draft}
}
