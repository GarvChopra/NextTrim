const box=document.createElement('dialog')
box.id='accountPanel'
box.setAttribute('aria-labelledby','acTitle')
document.body.append(box)
const sessions=new BroadcastChannel('nexttrim-session')
sessions.onmessage=()=>refresh().catch(()=>{})
window.addEventListener('pageshow',e=>{if(e.persisted)refresh().catch(()=>{})})
const params=new URLSearchParams(location.search)
let reset=params.get('token'),data,mode,checkoutId
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(target,text,cls='')=>`<button type="button" class="${cls}" data-account="${target}">${text}</button>`
async function request(url,payload){
 const r=await fetch(url,payload===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 const result=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(r.status===429?'Too many requests. Please wait.':result.error&&typeof result.error==='string'?result.error:r.status===403?'Verify your email or request a new link.':'Could not complete this request. Check your details and try again.')
 return result
}
export const account=()=>data?.account
export function counters(){
 for(const el of document.querySelectorAll('[data-account="home"]')){
  const a=account()
  el.textContent=a?(el.closest('header')?'Account':(a.plan==='free'?'Free':'Creator')+' · '+a.remaining+' left'):'Log in'
  el.title=a?a.remaining+' exports remaining'+(a.marked?' · NextTrim watermark':''):'Sign in or register'
 }
}
let revision=0
export async function refresh(){
 const current=++revision
 const next=await request('/account')
 if(current!==revision)throw Error('Account changed. Please retry.')
 if(account()&&account().id!==next.account?.id){
  document.body.replaceChildren()
  location.replace('/')
  throw Error('Session changed')
 }
 const signedIn=data?.account===null&&next.account
 data=next
 counters()
 if(signedIn)window.dispatchEvent(new Event('nt-login'))
}
export const ready=refresh().catch(()=>{})
const refundPolicy='Successful purchases of export credits are final and non-refundable, whether used or unused, including accidental purchases and changes of mind, except where legally required. If payment is deducted but the transaction fails and purchased credits cannot be delivered, an eligible refund will be initiated within 5–7 business days after verification. Statutory consumer rights remain unaffected. Contact garvchopra0810@gmail.com.'
const docs={
 privacy:['Privacy','We use account and sign-in details to operate NextTrim, and payment references and screenshots to review payments. Signed-in projects are encrypted in this browser; guest drafts are shared on this device. Exports send frames and audio to the server. Completed downloads are available for 20 minutes. Payment history, transaction IDs, screenshots and review records are retained after account deletion. A pseudonymous email fingerprint and lifetime usage count remain to prevent repeat free allowances. Clear local site data to erase drafts. For privacy questions or requests, contact garvchopra0810@gmail.com. Retention periods and other legal details are pending review.'],
 terms:['Terms','Use only media you have permission to edit and publish. Check attribution requirements before sharing. Back up your own files before clearing browser data.'],
 cancellation:['Subscriptions & cancellation','Subscriptions are unavailable. No renewals are scheduled. Cancellation terms require confirmation before release.'],
 refunds:['Refund Policy',refundPolicy],
 support:['Support','For a failed download, check Recent exports. For login trouble, use Reset password. Contact garvchopra0810@gmail.com for payment, refund, privacy and other support.']
}
function screen(title,body,message=''){
 box.innerHTML=`<div class="acTop"><strong>NextTrim <span>/ Account</span></strong>${button('close','Close ×')}</div><h2 id="acTitle">${title}</h2><p role="status">${esc(message)}</p>${body}`
 if(!box.open)box.showModal()
 box.scrollTop=0
 box.querySelector('input')?.focus()
}
const input=(name,label,type='text',attrs='')=>`<label>${label}<input type="${type}" name="${name}" required ${attrs}></label>`
function form(label,fields){return `<form>${fields}<button class="primary" type="submit">${label}</button></form>`}
export async function panel(target='home',message=''){
 await ready
 const a=account()
 mode=target==='home'?(a?'dashboard':'login'):target
 box.dataset.view=mode
 if(mode==='close')return box.close()
 if(!data)return screen('Account unavailable',button('retry','Try again'))
 if(data.previewOnly && mode!=='pricing' && !Object.hasOwn(docs,mode)){
  return screen('Studio preview','<p>You can edit and preview projects on this device. Sign-in, payments and exports are temporarily unavailable.</p>'+button('close','Keep editing','primary'))
 }
 if(docs[mode])return screen(docs[mode][0],'<p>Draft for review</p><p>'+docs[mode][1]+'</p>'+button('pricing','Back to plans'))
 if(mode==='pricing'){
  const [f,c]=data.plans
  return screen('Choose your plan',`<div class="acPlans"><section><small>FREE</small><h3>₹0</h3><b>${f.limit} lifetime exports</b><p>First ${f.clean} watermark-free<br>Small watermark after that<br>${f.resolution}p · Basic styles<br>Unlimited previews</p>${button(a?'close':'signup',a?'Keep editing':'Start free','outline')}</section>
  <section><small>CREATOR</small><h3>₹${c.price}</h3><b>${c.limit} exports</b><p>${c.resolution}p · No watermark<br>All creative styles<br>Advanced motion<br>Custom branding</p>${data.paymentLive?button(a?'checkout':'login',a?'Upgrade':'Log in to upgrade','primary'):'<button disabled>Checkout unavailable</button>'}</section></div><p>${data.paymentLive?'One payment for 60 export credits.':'Payments are unavailable while merchant verification is pending.'}</p><h4>Refund policy</h4><p>${refundPolicy}</p><div class="acLinks">${Object.keys(docs).map(k=>button(k,docs[k][0])).join('')}</div>`,message)
 }
 if(mode==='checkout'){
  if(!a)return panel('login','Log in before upgrading.')
  if(!data.paymentLive)return screen('Checkout unavailable','<p>Payment collection is disabled while merchant verification is pending.</p>'+button('pricing','Back to plans'))
  return screen('Upgrade to Creator',`<p>Pay exactly <strong>₹199</strong> with UPI. Your 60 exports are added after manual verification.</p><h4>Refund policy</h4><p>${refundPolicy}</p>${form('Continue to payment','<label class="acConsent"><input type="checkbox" name="policy" required> I have read and acknowledge the refund policy.</label>')}${button('history','Payment history')}${button('pricing','Back')}`,message)
 }
 if(mode==='pay'&&a&&checkoutId&&data.paymentLive){
  return screen('Pay ₹199',`<p>Pay exactly ₹199. Your 60 exports are added after manual verification.</p><h4>Refund policy</h4><p>${refundPolicy}</p><img class="acQr" src="/account/payments/qr?checkout=${encodeURIComponent(checkoutId)}" alt="Merchant UPI QR code"><p>After paying, enter your transaction ID and attach the payment screenshot. Do not submit the same transaction twice.</p>${form('Submit for verification',input('utr','UTR / transaction ID','text','minlength="6" maxlength="40"')+input('screenshot','Payment screenshot (PNG or JPEG, up to 2 MB)','file','accept="image/png,image/jpeg"'))}${button('history','Payment history')}${button('pricing','Back')}`,message)
 }
 if(mode==='history'&&a){
  const payments=await request('/account/payments')
  return screen('Payment history',payments.map(p=>`<section class="acPayment"><b>${p.status==='pending'?'Payment verification pending':p.status==='approved'?'Payment approved':'Payment rejected'}</b><p>₹${p.amount} · ${esc(p.utr)}<br>Submitted ${new Date(p.submitted).toLocaleString()}${p.decided?'<br>Reviewed '+new Date(p.decided).toLocaleString():''}${p.reason?'<br>'+esc(p.reason):''}</p></section>`).join('')||'<p>No payments submitted.</p>',message)
 }
 if(mode==='dashboard'&&a){
  const paymentHistory=await request('/account/payments')
  const latest=paymentHistory[0]
  return screen(a.plan==='free'?'Free plan':'Creator plan',`<p>${esc(a.email)}</p><h3>${a.remaining} exports left</h3><p>${a.used} used · ${a.reserved} in progress · ${a.marked?'Watermark on':'Watermark off'}<br>${a.ends?'Access ends '+new Date(a.ends).toLocaleDateString():'Lifetime allowance · No renewal'}</p>
  <div class="acLinks">${button('pricing','View plans','primary')}${button('projects','My projects')}${button('logout','Log out')}</div>
  <h4>Recent exports</h4>${a.recent.map(x=>`<div class="acTop">${new Date(x.finished).toLocaleString()} · ${x.marked?'Marked':'Clean'} ${Date.now()-x.finished<1200000?button('file/'+x.job,'Download ↓'):'Expired'}</div>`).join('')||'<p>No exports yet.</p>'}
  <h4>Billing</h4>${latest?`<p role="status">${latest.status==='pending'?'Payment verification pending':latest.status==='approved'?'Your payment was approved.':'Your payment was rejected.'}</p>`:''}${button('history','Payment history')}${button('forgot','Reset password')}${button('delete','Delete account')}${a.admin?button('admin','Administration'):''}`,message)
 }
 if(mode==='admin'&&a?.admin){
  const m=await request('/account/admin')
  return screen('Administration',`<p>${m.users} registered · ${m.users-m.creator} free · ${m.creator} Creator<br>${m.exports} exported · ${m.released} cancelled or failed<br>${m.running} rendering · ${m.waiting} queued</p>`+button('payments-admin','Payment verification')+form('Adjust lifetime credits',input('email','Verified email','email')+input('delta','Credits (+ or −)','number','min=-100 max=100')+input('reason','Reason','text','minlength=4 maxlength=200'))+button('home','Back'),message)
 }
 if(mode==='payments-admin'&&a?.admin){
  const payments=await request('/account/payments/admin')
  return screen('Payment verification','<p>Verify the actual bank receipt independently before approving. A screenshot or transaction ID alone is not proof of payment.</p>'+payments.map(p=>`<section class="acPayment"><b>${esc(p.email)} · ₹${p.amount} · ${esc(p.status)}</b><p>UTR: ${esc(p.utr)}<br>Submitted ${new Date(p.submitted).toLocaleString()}${p.reason?'<br>'+esc(p.reason):''}</p><a href="/account/payments/screenshot?id=${encodeURIComponent(p.id)}">Download screenshot</a>${p.status==='pending'?button('approve/'+p.id,'Approve')+button('reject/'+p.id,'Reject'):''}</section>`).join('')+button('admin','Back'),message)
 }
 const title={login:'Log in',signup:'Create account',forgot:'Reset password',resend:'Resend verification',reset:'Set new password',delete:'Delete account'}[mode]
 if(!title)return
 const password=input('password',mode==='reset'?'New password':'Password','password','minlength="12" maxlength="128" placeholder="12 characters minimum" autocomplete="'+(['signup','reset'].includes(mode)?'new-password':'current-password')+'"')
 const fields=(['delete','reset'].includes(mode)?'':input('email','Email','email','autocomplete=email maxlength=254'))+(['resend','forgot'].includes(mode)?'':password)
 screen(title,(mode==='delete'?'<p>Deletion removes your account and the key to your saved projects. Download your work first. Payment history and evidence are retained, and your lifetime allowance will not reset. Pending payments or unused Creator credits prevent deletion.</p>':'')+form(title,fields)+
  (mode==='login'?button('signup','Create account')+button('forgot','Forgot password?')+button('resend','Resend verification'):button(a?'home':'login','Back to '+(a?'account':'login')))+
  (data.google&&['login','signup'].includes(mode)?button('google','Continue with Google'):'')+
  (!data.mail?'<p>Email delivery is unavailable.</p>':''),message)
}
function error(e){box.querySelector('[role=status]').textContent=e.message}
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-account]')?.dataset.account
 if(!t)return
 e.preventDefault()
 try{
  if(t==='retry'){await refresh();return panel()}
  if(t==='projects'){box.close();return document.querySelector('header [data-go=projects]').click()}
  if(t==='logout'){await request('/api/auth/sign-out',{});sessions.postMessage('end');return location.replace('/')}
  if(t==='google'){const r=await request('/api/auth/sign-in/social',{provider:'google',callbackURL:location.origin});return location.assign(r.url)}
  if(t.startsWith('approve/')||t.startsWith('reject/')){
   const [action,id]=t.split('/'),reason=prompt('Enter a reason visible to the customer (at least 4 characters):')
   if(reason===null)return
   await request('/account/payments/decide',{action,id,reason});return panel('payments-admin','Decision recorded.')
  }
  if(t.startsWith('file/')){
   const r=await fetch('/recover?id='+t.slice(5),{method:'POST'})
   if(!r.ok)throw Error('Download unavailable. Check My projects on the original device.')
   const link=document.createElement('a')
   link.href=URL.createObjectURL(await r.blob());link.download='NextTrim.mp4';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);return
  }
  if(t==='home'||t==='pricing')await refresh().catch(()=>{})
  await panel(t)
 }catch(err){if(box.open)error(err);else screen('Account unavailable',button('retry','Try again'))}
})
box.onsubmit=async e=>{
 e.preventDefault()
 const submit=e.target.querySelector('button')
 if(submit.disabled)return
 submit.disabled=true
 const {email,password,reason,delta}=Object.fromEntries(new FormData(e.target))
 const auth=(path,obj)=>request('/api/auth/'+path,obj)
 const callbackURL=location.origin+'/?verified=1'
 try{
  if(mode==='checkout'){
   if(!e.target.elements.policy.checked)throw Error('Acknowledge the refund policy before payment.')
   checkoutId=(await request('/account/payments/acknowledge',{accepted:true})).id
   return panel('pay')
  }
  if(mode==='pay'){
   const file=e.target.elements.screenshot.files[0]
   if(!file||file.size>2*1024*1024)throw Error('Choose a screenshot under 2 MB.')
   const screenshot=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read screenshot.'));reader.readAsDataURL(file)})
   await request('/account/payments/submit',{utr:e.target.elements.utr.value,screenshot,checkout:checkoutId})
   checkoutId=null
   return panel('history','Payment verification pending.')
  }
  if(mode==='admin'){await request('/account/adjust',{email,delta:Number(delta),reason});await refresh();return panel('admin','Adjustment recorded.')}
  if(mode==='delete'){if(!confirm('Permanently delete your NextTrim account?'))return;await auth('delete-user',{password});sessions.postMessage('end');return location.replace('/')}
  if(mode==='login'){
   await auth('sign-in/email',{email,password})
   await refresh()
   if(!account())throw Error('Verify your email and sign in again.')
   sessions.postMessage('change')
   return box.close()
  }
  if(mode==='reset'){await auth('reset-password',{token:reset,newPassword:password});reset=null;return panel('login','Password changed. Log in again.')}
  if(mode==='signup')await auth('sign-up/email',{name:'Creator',email,password,callbackURL})
  if(mode==='resend')await auth('send-verification-email',{email,callbackURL})
  if(mode==='forgot')await auth('request-password-reset',{email,redirectTo:location.origin+'/?reset=1'})
  panel('login','If eligible, check your email for a link. Keep this tab open to continue editing.')
 }catch(err){error(err)}finally{submit.disabled=false}
}
if(params.has('reset')||params.has('verified')||params.has('error')){
 history.replaceState(null,'','/')
 panel(reset?'reset':'login',params.has('error')?'Link unavailable. Request a new link.':params.has('verified')?'Log in to continue.':'')
}else if(location.hash==='#pricing')panel('pricing')
