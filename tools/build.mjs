import {cpSync,mkdirSync,mkdtempSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
mkdirSync('build',{recursive:true})
const dest=mkdtempSync('build/review-')
for(const name of ['package.json','package-lock.json','accounts.mjs','database.mjs','supabase-root-2021.crt','payments.mjs','razorpay.mjs','identity.mjs','migrate.mjs','server.mjs','film-scores.mjs','providers.mjs','public']){
 cpSync(name,join(dest,name),{recursive:true})
}
mkdirSync(join(dest,'tools'),{recursive:true})
for(const name of ['caption-process.mjs','caption-worker.py'])cpSync(join('tools',name),join(dest,'tools',name))
for(const item of readdirSync(dest,{recursive:true})){
 if(/\.(m?js)$/.test(item))execFileSync(process.execPath,['--check',join(dest,item)],{stdio:'inherit'})
}
execFileSync(process.execPath,[process.env.npm_execpath,'ci','--omit=dev','--ignore-scripts','--no-audit','--no-fund'],{cwd:dest,stdio:'inherit'})
console.log('Review build',dest)
