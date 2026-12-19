import {betterAuth} from 'better-auth'
import {getMigrations} from 'better-auth/db/migration'
import {fromNodeHeaders,toNodeHandler} from 'better-auth/node'
import {randomBytes,randomUUID,createHmac} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import nodemailer from 'nodemailer'

function setting(value){
 return value?.trim().replace(/^(['"])(.*)\1$/, '$2').trim() || ''
}

export function smtpConfig(env,issues=[]){
 const url=setting(env.SMTP_URL)
 const from=setting(env.SMTP_FROM)
 const parsed=URL.parse(url)
 const validUrl=/^smtps?:\/\//i.test(url) && parsed?.hostname && !/[\r\n]/.test(url)
 const validFrom=from.includes('@') && !/^SMTP_FROM\s*=/i.test(from) && !/[\r\n]/.test(from)
 if(!validUrl)issues.push(url?'SMTP_URL invalid format':'SMTP_URL missing')
 if(!validFrom)issues.push(from?'SMTP_FROM invalid format':'SMTP_FROM missing')
 return validUrl && validFrom ? {url,from} : null
}

export function renderIssues(env){
 const issues=[]
 if(!env.SUPABASE_DB_URL?.trim() && !env.NEXTTRIM_DATA_DIR?.trim())issues.push('SUPABASE_DB_URL or NEXTTRIM_DATA_DIR missing')
 const origin=setting(env.NEXTTRIM_ORIGIN).replace(/\/+$/,'')
 const parsed=URL.parse(origin)
 if(parsed?.protocol!=='https:' || parsed.origin!==origin){
  issues.push(origin?'NEXTTRIM_ORIGIN must be an HTTPS origin':'NEXTTRIM_ORIGIN missing')
 }
 if(!env.BETTER_AUTH_SECRET)issues.push('BETTER_AUTH_SECRET missing')
 else if(env.BETTER_AUTH_SECRET.length<32)issues.push('BETTER_AUTH_SECRET too short')
 smtpConfig(env,issues)
 return issues
}

export async function identity(db,dir,port,erase){
 const env=process.env
 const production=!!env.RENDER_EXTERNAL_HOSTNAME||env.NODE_ENV==='production'
 const baseURL=setting(env.NEXTTRIM_ORIGIN).replace(/\/+$/,'')||'http://127.0.0.1:'+port
 const local=!production&&/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(baseURL)
 const outbox=local&&env.NEXTTRIM_LOCAL_MAIL==='1'
 const config=smtpConfig(env)
 let smtp
 if(config){
  try{smtp=nodemailer.createTransport(config.url)}
  catch{throw Error('Invalid SMTP configuration. Check SMTP_URL and SMTP_FROM separately.')}
 }
 const google=!!(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)
 if(!local&&(!(env.SUPABASE_DB_URL||env.NEXTTRIM_DATA_DIR)||!env.BETTER_AUTH_SECRET||!baseURL.startsWith('https://')||!smtp))throw Error('Configure persistent storage, HTTPS origin, SMTP and authentication secret.')
 const path=join(dir,'session.key')
 if(!env.BETTER_AUTH_SECRET&&!existsSync(path))writeFileSync(path,randomBytes(48).toString('hex'),{flag:'wx',mode:0o600})
 const secret=env.BETTER_AUTH_SECRET||readFileSync(path,'utf8')
 if(secret.length<32)throw Error('Invalid authentication secret')
 async function send({user,url},subject){
  if(outbox){
   mkdirSync(join(dir,'mail'),{recursive:true,mode:0o700})
   writeFileSync(join(dir,'mail',randomUUID()+'.json'),JSON.stringify({email:user.email,url,subject}),{mode:0o600})
  }else if(smtp)await smtp.sendMail({from:config.from,to:user.email,subject:'NextTrim · '+subject,text:subject+'\n'+url+'\nIgnore this if you did not request it.'})
  else throw Error('Mail unavailable')
 }
 const options={appName:'NextTrim',baseURL,database:db,secret,logger:{disabled:true},
  trustedOrigins:local?['http://127.0.0.1:'+port,'http://localhost:'+port]:[baseURL],
  session:{expiresIn:604800,updateAge:86400},
  rateLimit:{enabled:true,window:60,max:60},
  advanced:{useSecureCookies:!local,ipAddress:{ipAddressHeaders:['x-nt-client']}},
  emailAndPassword:{enabled:true,minPasswordLength:12,requireEmailVerification:true,revokeSessionsOnPasswordReset:true,
   sendResetPassword:data=>send(data,'Reset your password')},
  emailVerification:{sendOnSignUp:true,sendOnSignIn:false,expiresIn:1800,sendVerificationEmail:data=>send(data,'Verify your email')},
  socialProviders:google?{google:{clientId:env.GOOGLE_CLIENT_ID,clientSecret:env.GOOGLE_CLIENT_SECRET}}:{},
  user:{deleteUser:{enabled:true,beforeDelete:user=>erase(user.id,true),afterDelete:user=>erase(user.id,false)}}
 }
 const migrations=await getMigrations(options)
 await migrations.runMigrations()
 const auth=betterAuth(options)
 const lookup=async req=>{
  const session=await auth.api.getSession({headers:fromNodeHeaders(req.headers)})
  const u=session?.user
  if(!u?.emailVerified)return null
  return {id:u.id,email:u.email,admin:u.email.toLowerCase()===env.NEXTTRIM_ADMIN_EMAIL?.toLowerCase(),
   storageKey:createHmac('sha256',secret).update('projects/'+u.id).digest('base64')}
 }
 const fingerprint=email=>createHmac('sha256',secret).update('usage/'+email.toLowerCase()).digest('hex')
 return {fingerprint,lookup,handle:toNodeHandler(auth),google,mail:!!(smtp||outbox),baseURL,local}
}
