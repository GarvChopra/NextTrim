import {DatabaseSync} from 'node:sqlite'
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
 const dir=resolve(process.env.NEXTTRIM_DATA_DIR||join(process.cwd(),'.nexttrim'))
 const rel=relative(join(root,'public'),dir)
 ensure(isAbsolute(rel)||/^\.\.[\\/]/.test(rel),'Database must be outside the public directory')
 if(process.env.RENDER_EXTERNAL_HOSTNAME&&!process.env.NEXTTRIM_DATA_DIR)throw Error('Configure a persistent NextTrim data directory before deploying.')
 mkdirSync(dir,{recursive:true,mode:0o700})
 if(process.env.RENDER_EXTERNAL_HOSTNAME)validateRenderStorage(dir,process.env.NEXTTRIM_STORAGE_MOUNT,readFileSync('/proc/self/mountinfo','utf8'))
 const db=new DatabaseSync(join(dir,'accounts.sqlite'))
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS previous_usage(identity TEXT PRIMARY KEY,used INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS adjustments(id INTEGER PRIMARY KEY,admin TEXT NOT NULL,user TEXT NOT NULL,delta INTEGER NOT NULL,reason TEXT NOT NULL,at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,job TEXT NOT NULL,action TEXT NOT NULL,at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS memberships(user TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,plan TEXT NOT NULL CHECK(plan IN ('creator')),starts INTEGER NOT NULL,ends INTEGER NOT NULL CHECK(ends>starts));
 CREATE TABLE IF NOT EXISTS exports(user TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,request TEXT NOT NULL,job TEXT UNIQUE NOT NULL,period TEXT NOT NULL,plan TEXT NOT NULL,marked INTEGER NOT NULL,created INTEGER NOT NULL,finished INTEGER,cached INTEGER NOT NULL DEFAULT 1,PRIMARY KEY(user,request));
 CREATE INDEX IF NOT EXISTS counter ON exports(user,period);
 CREATE UNIQUE INDEX IF NOT EXISTS one_active ON exports(user) WHERE finished IS NULL;`)
 const one=(s,...args)=>db.prepare(s).get(...args)
 const run=(s,...args)=>db.prepare(s).run(...args)
 const payment=payments(db)
 function tx(fn){
  db.exec('BEGIN IMMEDIATE')
  try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}
 }
 const auth=await identity(db,dir,port,(id,checkOnly)=>{
  ensure(!one('SELECT 1 FROM exports WHERE user=? AND finished IS NULL',id),'Wait for your export.',409)
  ensure(!one("SELECT 1 FROM payments WHERE user_id=? AND status='pending'",id),'Wait for payment verification before deleting your account.',409)
  const paid=one("SELECT coalesce(sum(credits),0) n FROM credit_grants WHERE user_id=?",id).n
  const spent=one("SELECT count(*) n FROM exports WHERE user=? AND period='creator-credits'",id).n
  ensure(paid<=spent,'Use your Creator credits before deleting your account.',409)
  if(checkOnly)return
  for(const row of db.prepare('SELECT job FROM exports WHERE user=? AND cached=1').all(id)){
   if(existsSync(file(row.job)))unlinkSync(file(row.job))
  }
  tx(()=>{
   const user=one('SELECT email FROM profiles WHERE id=?',id)
   if(!user)return
   const {n}=one("SELECT count(finished) n FROM exports WHERE user=? AND period='lifetime'",id)
   if(n)run('INSERT INTO previous_usage VALUES(?,?) ON CONFLICT(identity) DO UPDATE SET used=used+excluded.used',auth.fingerprint(user.email),n)
   run('DELETE FROM profiles WHERE id=?',id)
  })
 })
 async function lookup(req){
  const u=await auth.lookup(req)
  if(u)run('INSERT OR IGNORE INTO profiles VALUES(?,?)',u.id,u.email)
  return u
 }
 const config={plans,google:auth.google,mail:auth.mail,paymentLive:payment.live()}
 function status(user,history=false){
  if(!user)return {...config,account:null}
  const now=Date.now()
  const grant=one('SELECT * FROM memberships WHERE user=? AND starts<=? AND ends>?',user.id,now,now)
  const credits=one('SELECT coalesce(sum(credits),0) n FROM credit_grants WHERE user_id=?',user.id).n
  const consumed=one("SELECT count(finished) n FROM exports WHERE user=? AND period='creator-credits'",user.id).n
  const hasCredits=credits>consumed
  const plan=plans.find(p=>p.id===(hasCredits?'creator':grant?.plan))||plans[0]
  const period=hasCredits?'creator-credits':grant?'cycle:'+grant.starts:'lifetime'
  const {used:current,reserved}=one('SELECT count(finished) used,count(*)-count(finished) reserved FROM exports WHERE user=? AND period=?',user.id,period)
  const used=current+((grant||hasCredits)?0:one('SELECT used FROM previous_usage WHERE identity=?',auth.fingerprint(user.email))?.used||0)
  const bonus=(grant||hasCredits)?0:one('SELECT coalesce(sum(delta),0) n FROM adjustments WHERE user=?',user.id).n
  const recent=history?db.prepare('SELECT job,finished,marked,plan FROM exports WHERE user=? AND finished IS NOT NULL ORDER BY finished DESC LIMIT 30').all(user.id):[]
  return {...config,account:{...user,recent,plan:plan.id,period,ends:hasCredits?null:grant?.ends??null,used,reserved,remaining:Math.max(0,(hasCredits?credits:plan.limit)+bonus-used-reserved),marked:!grant&&!hasCredits&&used>=plan.clean}}
 }
 function admin(user,change){
  ensure(user?.admin,'Access denied.',403)
  if(change)tx(()=>{
   const {email,delta,reason}=change
   ensure(typeof email==='string'&&Number.isSafeInteger(delta)&&delta!==0&&Math.abs(delta)<=100&&typeof reason==='string'&&reason.trim().length>=4&&reason.length<=200,'Provide an email, adjustment and reason.')
   const target=one('SELECT id,email FROM profiles WHERE email=?',email.trim().toLowerCase())
   ensure(target,'Verified profile unavailable.',404)
   ensure(status(target).account.remaining+delta>=0,'Insufficient credits.')
   run('INSERT INTO adjustments(admin,user,delta,reason,at) VALUES(?,?,?,?,?)',user.id,target.id,delta,reason.trim(),Date.now())
  })
  return {users:one('SELECT count(*) n FROM "user"').n,creator:one(`
   SELECT count(*) n FROM (
    SELECT user FROM memberships WHERE starts<=? AND ends>?
    UNION
    SELECT user_id FROM credit_grants g GROUP BY user_id
    HAVING sum(credits) > (SELECT count(finished) FROM exports WHERE user=g.user_id AND period='creator-credits')
   )`,Date.now(),Date.now()).n,exports:one('SELECT count(finished) n FROM exports').n,released:one("SELECT count(*) n FROM events WHERE action='release'").n}
 }
 const file=job=>join(dir,'output-'+job+'.mp4')
 function check(user,request,resolution,features){
  ensure(user,'Sign in to export.',401)
  ensure(/^[a-f0-9-]{36}$/.test(request||''),'An export request ID is required.')
  const prior=one('SELECT * FROM exports WHERE user=? AND request=?',user.id,request)
  if(prior?.finished){
   ensure(Date.now()-prior.finished<1200000&&existsSync(file(prior.job)),'Already exported. Start a new export if you need another copy.',409)
   return {replay:prior.job}
  }
  const {account:a}=status(user)
  const plan=plans.find(p=>p.id===a.plan)
  ensure(!a.reserved,'An export is already running for this account.',409)
  ensure(a.remaining>0,'No exports remaining. You can keep editing and previewing.',402)
  ensure(resolution<=plan.resolution,'Choose 720p or lower on Free.',403)
  ensure(typeof features==='string'&&/^(basic|premium)$/.test(features),'Choose a valid export type.')
  ensure(features==='basic'||plan.id!=='free','This edit requires a Creator plan.',403)
  return a
 }
 function reserve(j,user,ticket){
  tx(()=>{
   const a=check(user,ticket.request,Math.min(j.width,j.height),ticket.features)
   ensure(!a.replay,'Already exported.',409)
   run('INSERT INTO exports(user,request,job,period,plan,marked,created,finished) VALUES(?,?,?,?,?,?,?,NULL)',user.id,ticket.request,j.id,a.period,a.plan,+a.marked,Date.now())
   j.marked=a.marked
  })
 }
 function release(job){tx(()=>{
  if(run('DELETE FROM exports WHERE job=? AND finished IS NULL',job).changes)run("INSERT INTO events(job,action,at) VALUES(?,'release',?)",job,Date.now())
 })}
 function complete(job){
  ensure(run('UPDATE exports SET finished=? WHERE job=? AND finished IS NULL',Date.now(),job).changes,'Export cancelled.',409)
 }
 function recovery(user,job){
  const item=one('SELECT job FROM exports WHERE user=? AND job=? AND finished>?',user.id,job,Date.now()-1200000)
  ensure(item&&existsSync(file(item.job)),'Saved download expired.',404)
  return file(item.job)
 }
 function cleanup(){
  const now=Date.now()

  for(const {job} of db.prepare('SELECT job FROM exports WHERE finished IS NULL AND created<?').all(now-16*60000)){
   try{unlinkSync(file(job))}catch(e){if(e.code!=='ENOENT')continue}
   release(job)
  }
  for(const entry of db.prepare('SELECT job FROM exports WHERE finished<=? AND cached=1 LIMIT 100').all(now-1200000)){
   try{unlinkSync(file(entry.job))}catch(e){if(e.code!=='ENOENT')continue}
   run('UPDATE exports SET cached=0 WHERE job=?',entry.job)
  }
 }

 cleanup()
 setInterval(cleanup,60000).unref()
 return {db,admin,lookup,status,auth,check,reserve,release,complete,recovery,file,payment}
}
