import local from './login.cjs'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
export async function visitor(root){
 const email=crypto.randomUUID()+'@example.org',password=crypto.randomUUID()
 const call=async(path,payload,retries=0)=>{
  const response=await fetch(root+'/api/auth/'+path,{method:'POST',headers:{origin:root,'Content-Type':'application/json'},body:JSON.stringify(payload)})
  if(response.status===429&&retries<2){
   await sleep(11000)
   return call(path,payload,retries+1)
  }
  assert.equal(response.status,200)
  await response.text()
  return response
 }
 await call('sign-up/email',{email,password,name:'QA'})
 const verified=await fetch(local.mail(email,'Verify'))
 assert.ok(verified.ok)
 const signed=await call('sign-in/email',{email,password})
 const cookie=signed.headers.getSetCookie().map(v=>v.split(';')[0]).join('; ')
 return (path,body)=>fetch(root+(path==='/queue'?path+'?features=basic&resolution=360&request='+crypto.randomUUID():path),{method:path==='/account'?'GET':'POST',headers:{cookie,origin:root},body,duplex:'half'})
}
