import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {accounts} from '../accounts.mjs'

test('profile initialization, account isolation and entitlement selection across restarts',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'nexttrim-ledger-'))
 const env={NEXTTRIM_DATA_DIR:dir,NEXTTRIM_ORIGIN:'',NEXTTRIM_LOCAL_MAIL:'1',RENDER_EXTERNAL_HOSTNAME:'',
  NODE_ENV:'test',SUPABASE_DB_URL:'',SMTP_URL:'',SMTP_FROM:'',RAZORPAY_MODE:'off',NEXTTRIM_PAYMENTS_LIVE:'0',
  NEXTTRIM_CLEAN_EXPORTS:'2',BETTER_AUTH_SECRET:randomUUID()}
 const old={...process.env}
 Object.assign(process.env,env)
 let ledger
 t.after(async()=>{
  await ledger?.close()
  for(const k of Object.keys(env))if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k]
  rmSync(dir,{recursive:true,force:true})
 })
 ledger=await accounts(process.cwd(),4688)
 const u={id:'artist',email:'one@example.org'},other={id:'second',email:'two@example.org'}
 const {db}=ledger
 db.exec(`CREATE TEMP TABLE attempts(id TEXT);
  CREATE TEMP TRIGGER log_profile BEFORE INSERT ON profiles BEGIN INSERT INTO attempts VALUES(new.id); END;`)
 // Spy on session resolution separately from the profile write.
 let lookups=0
 ledger.auth.lookup=async req=>{lookups++;return req.user}
 for(let i=0;i<20;i++)assert.equal(await ledger.lookup({user:u}),u)
 assert.equal(await ledger.lookup({user:null}),null)
 assert.equal(lookups,21)
 assert.equal(db.prepare('SELECT count(*) n FROM attempts').get().n,1)
 await ledger.lookup({user:other})
 const current=async (user=u)=>(await ledger.status(user,true)).account
 const reserve=async id=>ledger.reserve({id,width:720,height:720},u,{request:randomUUID(),features:'basic'})
 assert.equal((await current()).remaining,10)
 db.prepare('INSERT INTO previous_usage VALUES(?,2)').run(ledger.auth.fingerprint(u.email))
 db.prepare('INSERT INTO adjustments(admin,"user",delta,reason,at) VALUES(?,?,?,?,?)').run('ops',u.id,3,'fixture',Date.now())
 assert.equal((await current()).remaining,11)
 assert.equal((await current()).marked,true)
 await reserve('draft')
 assert.equal((await current()).reserved,1)
 assert.equal((await current()).remaining,10)
 await ledger.release('draft')
 const starts=Date.now()-1000,ends=starts+600000
 db.prepare('INSERT INTO memberships VALUES(?,?,?,?)').run(u.id,'creator',starts,ends)
 assert.equal((await current()).period,'cycle:'+starts)
 assert.equal((await current()).ends,ends)
 await reserve('cycle')
 await ledger.complete('cycle')
 assert.equal((await current()).remaining,59)
 db.exec(`INSERT INTO payments(id,user_id,email,utr,amount,submitted,status,screenshot,mime)
 VALUES('legacy','artist','one@example.org','fixture',199,1,'approved',X'00','none');
 INSERT INTO credit_grants VALUES('legacy','artist',60,1);
 INSERT INTO razorpay_orders(id,user_id,email,amount,currency,mode,created,policy,status)
 VALUES('fixture','artist','one@example.org',19900,'INR','test',1,'policy','paid');
 INSERT INTO razorpay_grants VALUES('fixture','fixture','artist',60,1);`)
 assert.equal((await current()).remaining,120)
 assert.equal((await current()).ends,null)
 const insert=db.prepare(`INSERT INTO exports("user",request,job,period,plan,marked,created,finished)
  VALUES('artist',?,?,'creator-credits','creator',0,?,?)`)
 for(let i=0;i<119;i++)insert.run('r'+i,'j'+i,i,Date.now()+i)
 await reserve('last')
 assert.equal((await current()).remaining,0)
 assert.equal((await current()).period,'creator-credits')
 await ledger.complete('last')
 assert.equal((await current()).remaining,59)
 assert.equal((await current()).recent.length,30)
 assert.equal((await current(other)).remaining,10)
 assert.equal((await current(other)).recent.length,0)
 db.exec('DELETE FROM memberships')
 await ledger.close()
 ledger=await accounts(process.cwd(),4688)
 assert.equal((await current()).remaining,11)
 assert.equal((await current()).period,'lifetime')
 assert.equal(ledger.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
})
