// Run the checkout locally without the normal accounts database or external email.
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
process.loadEnvFile('.env')
const env=process.env
if(env.RAZORPAY_MODE!=='test'||!env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')||!env.RAZORPAY_KEY_SECRET||!env.RAZORPAY_WEBHOOK_SECRET)
 throw Error('Fill the local Razorpay Test Mode credentials first.')
const dir=mkdtempSync(join(tmpdir(),'nexttrim-test-checkout-'))
Object.assign(env,{NODE_ENV:'test',NEXTTRIM_PAYMENTS_LIVE:'0',SUPABASE_DB_URL:'',NEXTTRIM_DATA_DIR:dir,
 RENDER_EXTERNAL_HOSTNAME:'',NEXTTRIM_ORIGIN:'http://127.0.0.1:4386',PROMOCUT_PORT:'4386',
 NEXTTRIM_LOCAL_MAIL:'1',SMTP_URL:'',SMTP_FROM:'',BETTER_AUTH_SECRET:randomBytes(32).toString('hex'),
 GOOGLE_CLIENT_ID:'',GOOGLE_CLIENT_SECRET:''})
console.log('Local test account mail folder',join(dir,'mail'))
await import('../server.mjs')
