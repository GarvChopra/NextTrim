import {accounts} from './accounts.mjs'
import {backup, DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
if(existsSync('.env'))process.loadEnvFile('.env')
const file=join(process.env.NEXTTRIM_DATA_DIR||join(process.cwd(),'.nexttrim'),'accounts.sqlite')
if(!process.env.SUPABASE_DB_URL&&existsSync(file)){
 const old=new DatabaseSync(file,{readOnly:true})
 const snapshot=file+'.'+Date.now()+'.bak'
 await backup(old,snapshot)
 old.close()
 const copy=new DatabaseSync(snapshot,{readOnly:true})
 if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup verification failed')
 copy.close()
 console.log('Verified pre-migration snapshot')
}
const ledger=await accounts(process.cwd(),Number(process.env.PROMOCUT_PORT||process.env.PORT||4180))
await ledger.close()
console.log('Account schema ready')
