import {privacyChoice} from './analytics.js'
import {listedCreatorCount,creatorSongs} from './creator-assets.js'
import {ask} from './decision.js'
const box=document.createElement('dialog')
box.id='accountPanel'
box.setAttribute('aria-labelledby','acTitle')
document.body.append(box)
const sessions=new BroadcastChannel('nexttrim-session')
sessions.onmessage=()=>refresh().catch(()=>{})
window.addEventListener('pageshow',e=>{if(e.persisted)refresh().catch(()=>{})})
const params=new URLSearchParams(location.search)
const pendingOrders=new Map()
function purchaseHistory(id){
 if(!pendingOrders.has(id))pendingOrders.set(id,request("/account/payments").finally(()=>pendingOrders.delete(id)))
 return pendingOrders.get(id)
}
let reset=params.get('token'),data,mode
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(target,text,cls='')=>`<button type="button" class="${cls}" data-account="${target}">${text}</button>`
async function request(url,payload){
 const r=await fetch(url,payload===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 const result=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(r.status===429?'Too many requests. Please wait.':result.error&&typeof result.error==='string'?result.error:r.status===403?'Verify your email or request a new link.':'Could not complete this request. Check your details and try again.')
 return result
}
export const fastCaptionChoice=()=>data?.fastCaptions&&account()?.plan==='creator'?'<label><input type="checkbox" data-fast-captions> Fast captions · Send selected audio to Groq</label>':''
export const account=()=>data?.account
export const accountDraftBytes=()=>account()?data?.accountDraftBytes||0:0
export function counters(){
 for(const el of document.querySelectorAll('[data-account="home"]')){
  const a=account()
  el.textContent=a?(el.closest('header')?'Account':(a.plan==='free'?'Free':'Creator')+' · '+a.remaining+' left'):'Log in'
  el.title=a?a.remaining+' exports remaining'+(a.marked?' · NextTrim watermark':''):'Sign in or register'
 }
}
let revision=0,inflight
export function refresh(){
 return inflight??=loadAccount().finally(()=>{inflight=null})
}
async function loadAccount(){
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
export const studioPilot=()=>data?.paymentLive===false&&(location.hostname==='nexttrim.onrender.com'||location.pathname==='/studio-test')
export const maxSeconds=()=>data?.maxSeconds??600
export async function allowAI(){
 try{await refresh()}catch{
  await panel('pricing','Could not verify Creator access. Try again shortly.')
  return false
 }
 if(account()?.plan==='creator')return true
 await panel('pricing','NextTrim AI is included with Creator. Your edit is still here.')
 return false
}
export const ready=refresh().catch(()=>{})
const refundPolicy='Successful purchases of export credits are final and non-refundable, whether used or unused, including accidental purchases and changes of mind, except where legally required. If payment is deducted but the transaction fails and purchased credits cannot be delivered, an eligible refund will be initiated within 5–7 business days after verification. Statutory consumer rights remain unaffected. Contact garvchopra0810@gmail.com.'
const docs={
 privacy:['Privacy','We use account and sign-in details to operate NextTrim, and payment references to confirm purchases through Razorpay. Historical manual payment screenshots remain private. Signed-in projects are encrypted in this browser; guest drafts are shared on this device. Exports send frames and audio to the server. Completed downloads are available for 20 minutes. Payment history, transaction IDs, screenshots and review records are retained after account deletion. A pseudonymous email fingerprint and lifetime usage count remain to prevent repeat free allowances. Clear local site data to erase drafts. If you allow optional analytics, Google Analytics uses cookies to help us count visits and page views. If you select Fast captions, the selected audio is sent to Groq for transcription. You can change your analytics choice below. For privacy questions or requests, contact garvchopra0810@gmail.com.'],
 terms:['Terms','Use only media you have permission to edit and publish. Check attribution requirements before sharing. Back up your own files before clearing browser data.'],
 cancellation:['Cancellations','Creator is a one-time credit pack. There is no automatic renewal to cancel.'],
 refunds:['Refund Policy',refundPolicy],
 support:['Support','For a failed download, check Recent exports. For login trouble, use Reset password. Contact garvchopra0810@gmail.com for payment, refund, privacy and other support.']
}
// Back dismisses account overlays. Forward never repeats a checkout or form submission.
box.addEventListener('close',()=>{
 if(!box.open&&history.state?.panel)history.back()
})
function screen(title,body,message=''){
 if(!box.open&&history.state?.nt&&!history.state.panel&&['pricing','dashboard','login','history'].includes(mode)){
  history.pushState({...history.state,panel:mode},'')
 }
 box.innerHTML=`<div class="acTop"><strong>NextTrim <span>/ Account</span></strong>${button('close','Close ×')}</div><h2 id="acTitle">${title}</h2><p role="status">${esc(message)}</p>${body}`
 if(!box.open)box.showModal()
 box.scrollTop=0
 box.querySelector('input:not([type=checkbox])')?.focus({preventScroll:true})
}
const input=(name,label,type='text',attrs='')=>`<label>${label}<input type="${type}" name="${name}" required ${attrs}></label>`
function form(label,fields){return `<form>${fields}<button class="primary" type="submit">${label}</button></form>`}
export async function panel(target='home',message=''){
 await ready
 if(target==='checkout'&&account()){
  try{await refresh()}catch{
   return screen('Checkout unavailable','<p>Could not check purchase availability. Please try again.</p>'+button('history','Payment history'))
  }
 }
 const a=account()
 mode=target==='home'?(a?'dashboard':'login'):target
 box.dataset.view=mode
 if(mode==='close')return box.close()
 if(!data)return screen('Account unavailable',button('retry','Try again'))
 if(data.previewOnly && mode!=='pricing' && !Object.hasOwn(docs,mode)){
  return screen('Studio preview','<p>You can edit and preview projects on this device. Sign-in, payments and exports are temporarily unavailable.</p>'+button('close','Keep editing','primary'))
 }
 if(docs[mode]){
  const drafts=mode==='privacy'&&data?.accountDraftBytes
   ?'<p>If you save an account copy, your encrypted draft and source media are stored with your account. To delete the copy, use My Projects. Copies opened on a device can also be deleted from that device.</p>':''
  screen(docs[mode][0],'<p>'+docs[mode][1]+'</p>'+drafts+button('pricing','Back to plans'))
  if(mode==='privacy')privacyChoice(box)
  return
 }
 if(mode==='checkout'&&a?.plan==='creator')mode=box.dataset.view='pricing'
 if(mode==='pricing'){
  const [f,c]=data.plans
  const creatorLabel=user=>'Current plan · '+user.remaining+' exports left'
  screen('Choose your plan',`<div class="acPlans"><section><small>FREE</small><h3>₹0</h3><b>${f.limit} lifetime exports</b><p>First ${f.clean} watermark-free<br>Small watermark after that<br>${f.resolution}p · Basic styles<br>Unlimited previews</p>${button(a?'close':'signup',a?'Keep editing':'Start free','outline')}</section>
  <section><small>CREATOR</small><h3>₹${c.price}</h3><b>${c.limit} exports</b><p>${c.resolution}p · No watermark<br>All creative styles<br>Advanced motion<br>Custom branding<br>${listedCreatorCount} premium templates · ${creatorSongs.length} premium songs<br>NextTrim AI included</p>${a?.plan==='creator'?button('dashboard',creatorLabel(a),'primary'):button(a?'checkout':'login',a?'Buy Creator':'Log in to purchase','primary')}</section></div>
  <p>Creator is a one-time purchase · No recurring charges.</p>
  <section class="acPlanAI"><b>NextTrim AI · Creator only</b>
   <ul><li>AI Director for edit suggestions</li><li>Video concepts and scene planning</li><li>Titles, descriptions and hashtags</li><li>Lyric extraction from audio</li></ul>
  </section><h4>Refund policy</h4><p>${refundPolicy}</p><div class="acLinks">${Object.keys(docs).map(k=>button(k,docs[k][0])).join('')}</div>`,message)
  // Paint the known plans immediately. A late response must never reopen a closed dialog.
  if(a){
   const action=box.querySelector('.acPlans section:last-child button')
   refresh().then(()=>{
    if(!box.open||!action.isConnected)return
    const current=account()
    if(!current)return
    const paid=current.plan==='creator'
    action.dataset.account=paid?'dashboard':'checkout'
    action.textContent=paid?creatorLabel(current):'Buy Creator'
   }).catch(()=>{
    if(box.open&&action.isConnected)box.querySelector('[role=status]').textContent='Could not update your balance. Showing the last available plan.'
   })
  }
  return
 }
 if((mode==='history'||mode==='dashboard')&&a){
  const paid=a.plan==='creator',total=a.remaining+a.used+a.reserved
  const nav='<nav class="acTabs">'+button('dashboard','Overview',mode==='dashboard'?'acOn':'')+button('history','Purchases',mode==='history'?'acOn':'')+button('projects','My projects ↗')+'</nav>'
  const balance=`<section class="balance"><div><small>${paid?'CREATOR':'FREE'} PLAN</small><h3>${a.remaining} <span>exports left</span></h3></div>${button('pricing',paid?'View plan':'Upgrade · ₹199 ↗','primary')}
   <meter min="0" max="${total||1}" value="${a.remaining}" aria-label="Exports left"></meter>
   <span>${a.used} used · ${a.reserved} in progress</span><span>${a.ends?'Ends '+new Date(a.ends).toLocaleDateString():'No auto-renewal'}</span></section>`
  const recent=a.recent.map(x=>`<div class="acLine"><div>MP4 · ${x.marked?'Watermarked':'Clean'}<p>${new Date(x.finished).toLocaleString()}</p></div>${Date.now()-x.finished<1200000?button('file/'+x.job,'Download ↓'):'Expired'}</div>`).join('')
  const settings='<details class="acSettings"><summary>Account settings</summary>'+button('forgot','Reset password')+button('logout','Log out')+button('delete','Delete account')+(a.admin?button('admin','Administration'):'')+'</details>'
  screen('My account',`<div class="acIdentity"><b>${esc(a.email[0].toUpperCase())}</b><div>${esc(a.email)}<p>${paid?'Creator':'Free'} · ${a.marked?'Watermarked':'Watermark-free'} exports</p></div></div>${nav}${mode==='dashboard'?balance+'<h4>Recent exports</h4>'+(recent||'<p>Your completed videos will appear here.</p>')+settings:'<div class="acLine"><h4>Payment history</h4>'+button('history','Refresh')+'</div>'}<div id="acOrders" aria-live="polite">Loading purchases…</div>`,message)
  const orders=box.querySelector('#acOrders'),full=mode==='history'
  try{
   const payments=await purchaseHistory(a.id)
   if(!orders.isConnected||!box.open||a.id!==account()?.id)return
   orders.innerHTML=(full?'':'<div class="acLine"><h4>'+(payments[0]?.canReconcile?'Pending checkout':'Latest purchase')+'</h4>'+button('history','Payment history ↗')+'</div>')+(payments.slice(0,full?100:1).map(p=>`<section class="acPayment"><div class="acLine"><b>Creator · ₹${p.amount}</b><strong>${({cancelled:'Checkout closed',pending:'Payment confirmation pending',paid:'Payment successful',approved:'Payment approved',failed:'Payment failed',rejected:'Payment rejected'})[p.status]||'Pending'}</strong></div><p>${new Date(p.submitted).toLocaleString()} · ${esc(p.utr||p.id)}${p.reason?'<br>'+esc(p.reason):''}</p></section>`).join('')||'<p>No purchases yet.</p>')

   if(full&&data.paymentLive===true)orders.querySelectorAll('.acPayment').forEach((row,index)=>{
    const payment=payments[index]
    if(!payment?.canReconcile||payment.status!=='pending')return
    const check=document.createElement('button')
    check.type='button'
    check.textContent='Check abandoned checkout'
    row.append(check)
    check.onclick=async()=>{
     if(!await ask('Check this checkout?', 'Close any open checkout tabs first. We’ll check for a payment and apply confirmed credits. If the order is unpaid and at least 30 minutes old, we’ll close this checkout in NextTrim.','Check and close if unpaid'))return
     if(!check.isConnected||account()?.id!==a.id)return
     check.disabled=true
     try{
      const result=await request('/account/payments/reconcile',{id:payment.id,closeIfUnpaid:true})
      await refresh()
      sessions.postMessage('credits')
      if(check.isConnected&&box.open)await panel('history',result.status==='paid'?'Payment confirmed. Your balance is up to date.':result.status==='cancelled'?'Unpaid checkout closed.':'Payment status is unresolved. Check again before paying.')
     }catch(err){
      if(check.isConnected){check.disabled=false;error(err)}
     }
    }
   })
  }catch{if(orders.isConnected)orders.innerHTML='Could not load purchases. '+button(full?'history':'dashboard','Retry')}
  return
 }

 if(mode==='admin'&&a?.admin){
  const m=await request('/account/admin')
  return screen('Administration',`<p>${m.users} registered · ${m.users-m.creator} free · ${m.creator} Creator<br>${m.exports} exported · ${m.released} cancelled or failed<br>${m.running} rendering · ${m.waiting} queued</p>`+form('Adjust lifetime credits',input('email','Verified email','email')+input('delta','Credits (+ or −)','number','min=-100 max=100')+input('reason','Reason','text','minlength=4 maxlength=200'))+button('home','Back'),message)
 }
 if(mode==='checkout'){
  if(!a)return panel('login','Sign in before purchasing.')
  if(data.paymentLive!==true)return screen('Checkout unavailable','<p>Purchases are disabled. Your current credits are unchanged.</p>'+button('history','Payment history'))
  return screen('Creator · ₹199', '<p>60 exports · One-time purchase</p><p>'+refundPolicy+'</p>'+form('Pay ₹199 securely','<label><input type="checkbox" name="accepted" required> I acknowledge the refund policy.</label>')+button('history','Payment history'),message)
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
  if(t==='history')refresh().catch(()=>{})
  if(t==='retry'){await refresh();return panel()}
  if(t==='projects'){box.close();return document.querySelector('header [data-go=projects]').click()}
  if(t==='logout'){
   await request('/api/auth/sign-out',{})
   sessions.postMessage('end')
   // A same-URL replacement can restore the signed-in dashboard over the guest login form.
   history.replaceState(null,'','/')
   return location.replace('/')
  }
  if(t==='google'){const r=await request('/api/auth/sign-in/social',{provider:'google',callbackURL:location.origin+'/#projects'});return location.assign(r.url)}
  if(t.startsWith('file/')){
   const r=await fetch('/recover?id='+t.slice(5),{method:'POST'})
   if(!r.ok)throw Error('Download unavailable. Check My projects on the original device.')
   const link=document.createElement('a')
   link.href=URL.createObjectURL(await r.blob());link.download='NextTrim.mp4';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);return
  }
  if(!data)screen('Loading…','')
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
  if(mode==='checkout'){await startCheckout(e.target);return}
  if(mode==='admin'){await request('/account/adjust',{email,delta:Number(delta),reason});await refresh();return panel('admin','Adjustment recorded.')}
  if(mode==='delete'){if(!await ask('Delete account?','Permanently delete your NextTrim account?','Delete account'))return;await auth('delete-user',{password});sessions.postMessage('end');return location.replace('/')}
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

let razorpayLoader
function loadRazorpay(){
 if(window.Razorpay)return Promise.resolve()
 if(!razorpayLoader)razorpayLoader=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js'
  script.onload=()=>window.Razorpay?resolve():reject(Error('Checkout could not load.'))
  script.onerror=()=>{script.remove();razorpayLoader=null;reject(Error('Checkout could not load. Please try again.'))}
  document.head.append(script)
 })
 return razorpayLoader
}
async function startCheckout(form){
 if(data?.paymentLive!==true)throw Error('Purchases are disabled.')
 if(!form.elements.accepted.checked)throw Error('Acknowledge the refund policy.')
 await loadRazorpay()
 const order=await request('/account/payments/order',{accepted:true})
 let verifying=false,closing
 function closeCheckout(message){
  if(verifying)return
  return closing??=request('/account/payments/cancel',{id:order.id}).then(
   ()=>message,()=> 'Could not confirm checkout closure. Check payment history before retrying.'
  ).then(status=>{if(!verifying)return panel('history',status)}).catch(error)
 }
 const options={key:order.key,order_id:order.id,amount:order.amount,currency:order.currency,name:'NextTrim',description:'Creator · 60 exports',theme:{color:'#ff4b35'},
  handler:async result=>{
   verifying=true
   try{
    const verified=await request('/account/payments/verify',result)
    await refresh();sessions.postMessage('credits')
    await panel('history',verified.status==='paid'?'Payment confirmed. 60 export credits added.':'Payment confirmation pending. Check payment history shortly.')
   }catch{await panel('history','Confirmation is pending. Check payment history before paying again.')}
  },
  modal:{ondismiss:()=>closeCheckout('Checkout closed. Check payment history before retrying.')}
 }
 // Razorpay handles retries inside its own dialog.
 box.close()
 try{new window.Razorpay(options).open()}
 catch{await closeCheckout('Checkout could not open. Check payment history before retrying.')}
}
