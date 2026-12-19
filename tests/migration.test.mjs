import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readdirSync,rmSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validateRenderStorage} from '../accounts.mjs'

const dir=mkdtempSync(join(tmpdir(),'nexttrim-migration-')),file=join(dir,'accounts.sqlite')
try{
 const db=new DatabaseSync(file)
 db.exec(`CREATE TABLE profiles(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE);
 CREATE TABLE payments(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,email TEXT NOT NULL,utr TEXT NOT NULL UNIQUE,amount INTEGER NOT NULL,submitted INTEGER NOT NULL,status TEXT NOT NULL,screenshot BLOB NOT NULL,mime TEXT NOT NULL,decided INTEGER,reviewer TEXT,reason TEXT);
 CREATE TABLE credit_grants(payment_id TEXT PRIMARY KEY REFERENCES payments(id),user_id TEXT NOT NULL,credits INTEGER NOT NULL,created INTEGER NOT NULL);
 INSERT INTO profiles VALUES('local-user','test@example.org');
 INSERT INTO payments VALUES('local-payment','local-user','test@example.org','LOCALUTR123',199,100,'approved',X'89504E47','image/png',101,'admin','local fixture');
 INSERT INTO credit_grants VALUES('local-payment','local-user',60,101);`)
 db.close()
 const env={...process.env,NODE_ENV:'test',SUPABASE_DB_URL:'',RENDER_EXTERNAL_HOSTNAME:'',NEXTTRIM_DATA_DIR:dir,NEXTTRIM_ORIGIN:'http://127.0.0.1:4391',NEXTTRIM_LOCAL_MAIL:'1'}
 for(let i=0;i<2;i++)execFileSync(process.execPath,['migrate.mjs'],{env,stdio:'pipe'})
 const migrated=new DatabaseSync(file,{readOnly:true})
 assert.equal(migrated.prepare('SELECT count(*) n FROM profiles').get().n,1)
 assert.equal(migrated.prepare('SELECT credits FROM credit_grants').get().credits,60)
 const payment=migrated.prepare('SELECT status,hex(screenshot) screenshot,checkout_id FROM payments').get()
 assert.equal(payment.status,'approved');assert.equal(payment.screenshot,'89504E47');assert.equal(payment.checkout_id,null)
 assert.equal(migrated.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 migrated.close()
 const backups=readdirSync(dir).filter(x=>x.endsWith('.bak'));assert.equal(backups.length,2)
 for(const backup of backups){const copy=new DatabaseSync(join(dir,backup),{readOnly:true});assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(copy.prepare('SELECT count(*) n FROM payments').get().n,1);copy.close()}
 assert.throws(()=>validateRenderStorage(dir,'/', ''),/persistent disk/)
 assert.throws(()=>validateRenderStorage(dir,undefined, ''),/persistent disk/)
 const mount=process.platform==='win32'?dir.replace(/^[A-Za-z]:/,'').replaceAll('\\','/'):dir
 const mountPath=realpathSync(dir).replaceAll(' ','\\040')
 const info=type=>`25 20 1:2 / ${mountPath} rw - ${type} device rw`
 validateRenderStorage(dir,mount,info('ext4'))
 assert.throws(()=>validateRenderStorage(dir,mount,info('tmpfs')),/not a suitable mounted disk/)
 assert.throws(()=>validateRenderStorage(dir,mount,info('overlay')),/not a suitable mounted disk/)
 assert.throws(()=>validateRenderStorage(dir,mount,''),/not a suitable mounted disk/)
 console.log('Legacy migration, repeat migration, backups and storage guard checks passed.')
}finally{rmSync(dir,{recursive:true,force:true})}
