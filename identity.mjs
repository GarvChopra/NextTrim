import {betterAuth} from 'better-auth'
import {getMigrations} from 'better-auth/db/migration'
import {fromNodeHeaders,toNodeHandler} from 'better-auth/node'
import {randomBytes,randomUUID,createHmac} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import nodemailer from 'nodemailer'

export function smtpConfig(env){
 const url=env.SMTP_URL?.trim()
 const from=env.SMTP_FROM?.trim()
 if(!url || !from || !/^smtps?:\/\//i.test(url) || /[\r\n]/.test(url+from) ||
    /^SMTP_FROM\s*=/i.test(from) || !from.includes('@'))return null
 try{
  if(!new URL(url).hostname)return null
  return {url,from}
 }catch{return null}
}

export async function identity(db,dir,port,erase){
 const env=process.env
 const production=!!env.RENDER_EXTERNAL_HOSTNAME||env.NODE_ENV==='production'
 const baseURL=env.NEXTTRIM_ORIGIN||'http://127.0.0.1:'+port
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
