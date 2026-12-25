const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path')
if(fs.existsSync('.env')||!fs.existsSync('migrate.mjs'))throw Error('Run from a clean NextTrim checkout without .env')
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nt-l5-pg-'))
const pg=path.join(process.env.NEXTTRIM_PG_BIN||'C:/Program Files/PostgreSQL/18/bin'),role='nt_test_l5qa',pwd=crypto.randomUUID()
const targets=[{dir:tmp+'/target',port:57365}]
const url=t=>'postgresql://'+role+':'+pwd+'@127.0.0.1:'+t.port+'/'+role
function pgcmd(cmd,args){
 const out=cp.spawnSync(path.join(pg,cmd+(process.platform==='win32'?'.exe':'')),args,{windowsHide:true,stdio:cmd==="pg_ctl"?"ignore":"pipe",encoding:'utf8',timeout:45000,env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:os.tmpdir(),TMP:os.tmpdir(),PGPASSWORD:pwd,PGCONNECT_TIMEOUT:'4'}})
 if(out.status!==0)throw Error(cmd+' failed '+(out.stderr||'').replaceAll(pwd,'***').slice(-350))
 return (out.stdout||'').trim()
}
function conn(t){return ['-h','127.0.0.1','-p',String(t.port),'-U',role,'-w']}
function sql(t,q){return pgcmd('psql',[...conn(t),'-XAt','-d',role,'-v','ON_ERROR_STOP=1','-c',q])}
function verify(t){
 const location=sql(t,'show data_directory')
 if(path.resolve(location)!==path.resolve(t.dir)||sql(t,'show listen_addresses')!=='127.0.0.1')throw Error('target mismatch')
 return sql(t,'select system_identifier from pg_control_system()')
}
function init(){
 fs.writeFileSync(tmp+'/pw',pwd)
 for(const t of targets){
  pgcmd('initdb',['-D',t.dir,'-U',role,'-A','scram-sha-256','--pwfile='+tmp+'/pw','--locale=C','-E','UTF8'])
  pgcmd('pg_ctl',['-D',t.dir,'-l',t.dir+'/log','-o','-h 127.0.0.1 -p '+t.port,'-w','start']);t.active=true
  pgcmd('createdb',[...conn(t),role])
  t.identity=verify(t)
 }
 fs.unlinkSync(tmp+'/pw')
}
function cleanup(){
 for(const t of targets)if(t.active){pgcmd('pg_ctl',['-D',t.dir,'-m','fast','-w','stop']);t.active=false}
 if(path.dirname(tmp)===os.tmpdir()&&path.basename(tmp).startsWith('nt-l5-pg-'))fs.rmSync(tmp,{recursive:true,force:true,maxRetries:4})
}
process.on('exit',cleanup)
init()

const t=targets[0]
const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,TEMP:tmp,TMP:tmp,USERPROFILE:tmp,NODE_ENV:'test',NEXTTRIM_LOCAL_MAIL:'1',NEXTTRIM_DATA_DIR:tmp+'/studio',BETTER_AUTH_SECRET:crypto.randomUUID(),SUPABASE_DB_URL:url(t),RAZORPAY_MODE:'test',NEXTTRIM_PAYMENTS_LIVE:'0',RAZORPAY_KEY_ID:'rzp_test_mockonly',RAZORPAY_KEY_SECRET:crypto.randomUUID(),RAZORPAY_WEBHOOK_SECRET:crypto.randomUUID()}
function run(...args){
 if(verify(t)!==t.identity)throw Error('identity mismatch')
 const result=cp.spawnSync(process.execPath,args,{env,stdio:'inherit',windowsHide:true,timeout:60000})
 if(result.status!==0)throw Error('test failed')
}
if(fs.existsSync('.env')||sql(t,"select count(*) from pg_namespace where nspname='nexttrim'")!=='0')throw Error('target check')
sql(t,`CREATE SCHEMA nexttrim; SET search_path=nexttrim;
CREATE TABLE profiles(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE);
CREATE TABLE payments(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,email TEXT NOT NULL,utr TEXT NOT NULL UNIQUE,amount INTEGER NOT NULL,submitted BIGINT NOT NULL,status TEXT NOT NULL,screenshot BYTEA NOT NULL,mime TEXT NOT NULL,decided BIGINT,reviewer TEXT,reason TEXT);
CREATE TABLE credit_grants(payment_id TEXT PRIMARY KEY REFERENCES payments(id),user_id TEXT NOT NULL,credits INTEGER NOT NULL,created BIGINT NOT NULL);
INSERT INTO profiles VALUES('legacy','legacy@example.org'),('owner','owner@example.org'),('other','other@example.org');
INSERT INTO payments VALUES('old','legacy','legacy@example.org','testref',199,1,'approved',decode('89504e47','hex'),'image/png',2,'qa',NULL);
INSERT INTO credit_grants VALUES('old','legacy',60,2);`)
run('migrate.mjs');run('migrate.mjs')
run('tests/payment-ledger-fixture.mjs','before')
pgcmd('pg_ctl',['-D',t.dir,'-l',t.dir+'/log','-m','fast','-w','restart'])
run('tests/payment-ledger-fixture.mjs','after')
