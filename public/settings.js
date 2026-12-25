import {account,refresh} from './account.js'
import {fields,preferences,savePreference,profile,saveProfile,applyMotion} from './preferences.js'
import {clearLyricCache} from './lyrics.js'

const pages=['Profile','Editor','Export','Appearance','Plan & usage','Storage','Help & support','Account & security']
const descriptions=['Your identity in this browser.','Defaults for new music projects. Templates can override these choices.','Resolution applies to new projects. Frame rate and quality apply to your next MP4.','NextTrim uses a dark theme. Choose how much interface motion you see.','Your current plan and available exports.','Manage data on this device.','Learn the editor or contact us.','Manage how you sign in to NextTrim.']
const button=(action,label,style='')=>'<button class="'+style+'" data-account="'+action+'">'+label+'</button>'
const login=button('login','Log in','accent')
const row=(title,note,control)=>'<div class="prefRow"><div><strong>'+title+'</strong><p>'+note+'</p></div>'+control+'</div>'
export function mountSettings(root){
 const user=account()
 root.innerHTML='<h1>Settings</h1><div class="prefLayout"><nav aria-label="Settings categories">'+pages.map((title,i)=>'<button data-pref="'+i+'">'+title+'</button>').join('')+'</nav><section class="prefPanel" aria-labelledby="prefTitle"></section></div>'
 const panel=root.querySelector('.prefPanel')
 const nav=root.querySelector('nav')
 nav.onclick=e=>{
  const b=e.target.closest('[data-pref]')
  if(!b)return
  show(+b.dataset.pref)
  if(matchMedia('(max-width:760px)').matches)root.scrollIntoView({block:'start'})
 }
 async function show(i){
  for(const b of nav.children)b.setAttribute('aria-current',String(+b.dataset.pref===i))
  panel.innerHTML='<h2 id="prefTitle">'+pages[i]+'</h2><p>'+descriptions[i]+'</p><div class="prefBody"></div><div role="status"></div>'
  const body=panel.querySelector('.prefBody'),notice=panel.querySelector('[role=status]')
  const persist=fn=>{
   try{fn();notice.textContent='Saved on this device.';return true}
   catch{notice.textContent='Could not save. Check browser storage and try again.';return false}
  }
  if(i===0){
   const current=profile(user)
   body.innerHTML='<div class="prefPhoto"><div></div><button>Choose photo</button><input hidden type="file" accept="image/jpeg,image/png,image/webp"><button>Remove</button></div><form><label>Display name<input type="text" placeholder="Your name" autocomplete="nickname" maxlength="48"></label><button class="accent">Save name</button></form>'+row('Email address','',user?button('dashboard','Manage account'):login)
   const [avatar,pick,file,remove]=body.querySelector('.prefPhoto').children
   const name=body.querySelector('form input')
   name.value=current.name
   body.querySelector('.prefRow p').textContent=user?.email||'Guest · Sign in to manage your account.'
   function paint(){
    const data=profile(user)
    avatar.textContent=(data.name||user?.email||'G')[0].toUpperCase()
    remove.hidden=!data.photo
    if(data.photo){
     const img=new Image()
     img.alt='Profile picture';img.src=data.photo;avatar.replaceChildren(img)
    }
   }
   paint()
   function update(patch){
    if(persist(()=>saveProfile(user,{...profile(user),...patch})))paint()
   }
   body.querySelector('form').onsubmit=e=>{e.preventDefault();name.value=name.value.trim();update({name:name.value})}
   pick.onclick=()=>file.click()
   remove.onclick=()=>update({photo:''})
   file.onchange=async()=>{
    const f=file.files[0]
    file.value=''
    if(!f)return
    if(f.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){
     notice.textContent='Choose a JPG, PNG or WebP up to 5 MB.';return
    }
    try{
     const img=await createImageBitmap(f)
     const canvas=document.createElement('canvas'),side=Math.min(img.width,img.height)
     canvas.width=canvas.height=160
     canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,160,160)
     img.close()
     if(body.isConnected)update({photo:canvas.toDataURL('image/jpeg',.85)})
    }catch{notice.textContent='Could not read this photo.'}
   }
  }else if(i===1||i===2){
   const prefs=preferences(user)
   for(const key of i===1?['ratio','mode','delay','preview','lyricStyle']:['resolution','fps','quality']){
    const [title,values]=fields[key],label=document.createElement('label'),select=document.createElement('select')
    for(const [value,text] of Object.entries(values)){
     if(key==='resolution'&&value==='1080'&&user?.plan!=='creator')continue
     select.add(new Option(text,value))
    }
    select.value=prefs[key]
    select.onchange=()=>{
     if(!persist(()=>savePreference(user,key,select.value)))select.value=preferences(user)[key]
    }
    label.append(title,select);body.append(label)
   }
   const note=document.createElement('p')
   note.textContent=i===1?'Timeline edits still save automatically. Preview quality does not change your export.':'1080p requires Creator. You can also change resolution in Studio.'
   body.append(note)
  }else if(i===3){
   body.innerHTML='<label>Reduce motion<input type="checkbox"></label><p>Limits transitions and automatic previews. Your system’s reduced motion setting still takes priority.</p>'
   const check=body.querySelector('input')
   check.checked=document.documentElement.classList.contains('ntReduce')
   check.onchange=()=>{
    if(!persist(()=>{localStorage.setItem('nexttrim.reduceMotion',check.checked?'1':'0');applyMotion()}))check.checked=!check.checked
   }
  }else if(i===4){
   notice.textContent='Checking your plan…'
   try{await refresh();notice.textContent=''}catch{notice.textContent='Unable to load your balance. Reopen this tab to retry.';return}
   if(!body.isConnected)return
   const a=account(),paid=a?.plan==='creator'
   body.innerHTML=a?row(paid?'Creator':'Free',a.remaining+' exports remaining',button('pricing',paid?'View plan':'Upgrade to Creator','accent'))+
    row('AI credits','No separate AI credit wallet is available on this account.','')+
    row('Payment history','Review purchases and payment status.',button('history','View purchases')):
    row('Guest','Sign in to see your export balance and purchases.',login)+row('Plans','Compare Free and Creator.',button('pricing','View plans'))
  }else if(i===5){
   body.innerHTML=row('Site storage','Checking usage…','')+row('Temporary lyrics cache','Only cached search results are cleared. Your projects and media stay here.','<button>Clear cache</button>')+row('Saved projects','Open, rename or delete projects.','<button data-go="projects">My Projects</button>')
   async function usage(){
    const text=body.querySelector('p')
    try{
     const {usage,quota}=await navigator.storage.estimate()
     text.textContent='About '+(usage/1048576).toFixed(1)+' MB used · '+(quota/1073741824).toFixed(1)+' GB browser quota'
    }catch{text.textContent='This browser does not report usage.'}
   }
   body.querySelector('button').onclick=()=>{
    try{clearLyricCache();notice.textContent='Lyrics cache cleared.';usage()}catch{notice.textContent='Browser storage is unavailable.'}
   }
   usage()
  }else if(i===6){
   body.innerHTML=row('Studio Tour','Walk through the editor in six steps.','<button class="accent" data-go="studio" data-tour>Restart Studio Tour</button>')+row('Help & support','Account, payment and export questions.',button('support','Get help'))+row('Report a problem','Tell us what happened and which device you used.','<a href="mailto:garvchopra0810@gmail.com?subject=NextTrim%20issue">Email support ↗</a>')
  }else{
   body.innerHTML=user?row('Password','Request a reset link by email.',button('forgot','Reset password'))+row('Sign out','End your current session.',button('logout','Sign out'))+row('Delete account','Permanently removes access to saved projects. Password and confirmation required.',button('delete','Delete account','danger')):row('Guest','Sign in to manage your account security.',login)
  }
 }
 show(0)
}