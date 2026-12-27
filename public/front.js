import {recordAnalyticsView} from './analytics.js'

import {account,ready,panel} from './account.js'
const $=s=>document.querySelector(s),menu=$('#profile')
let pending=false,queuedNavigation
function toggle(show){
 menu.hidden=!show
 for(const el of document.querySelectorAll('#person,#more'))el.setAttribute('aria-expanded',String(show))
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menu.hidden){toggle(false);$(account()?'#person':'#more').focus()}
})
import {landing} from './launch.js'
export {landing}
document.body.className='home'
$('main').innerHTML=$('#landing').innerHTML
const dispose=landing()
let visible={nt:'home',draft:null}
export function trackPage(state){
 visible=state
 recordAnalyticsView(state.nt)
 if(state.nt==='home')document.getElementById(state.anchor||'opening')?.scrollIntoView()
}
function jump(anchor){
 const state={nt:'home',draft:null,anchor}
 if(visible.anchor!==anchor)history.pushState(state,'',location.pathname)
 trackPage(state)
}
document.addEventListener('click',async e=>{
 if(e.target.closest('#person,#more'))return toggle(menu.hidden)
 toggle(false)
 const section=e.target.closest('[data-section]')?.dataset.section
 if(section&&$('#exhibit'))return jump(section)
 const b=e.target.closest('[data-go],[data-film],[data-sample]')
 if(!b)return
 if(pending){
  if(b.dataset.go)queuedNavigation=b
  return
 }
 if(b.dataset.go==='templates'&&$('#templates'))return jump('templates')
 if(b.dataset.go==='showcase'&&$('#showcase'))return jump('showcase')
 if(b.dataset.go==='home'&&$('#opening'))return jump()
 pending=true
 const timer=setTimeout(()=>{$('aside').textContent='Opening…'},180)
 try{
  await traversal
  const app=await import('./app.js')
  if(!b.isConnected)return
  if(b.dataset.go)await app.navigate(b)
  else await app.openFilm(b)
  if(!$('#opening'))dispose()
 }catch(err){console.error(err);$('aside').textContent='Could not open this view. Please retry.'}
 finally{
  pending=false
  clearTimeout(timer)
  if($('aside').textContent==='Opening…')$('aside').textContent=''
  const next=queuedNavigation
  queuedNavigation=null
  if(next&&next!==b&&next.isConnected)next.click()
 }
})
function dashboard(){
 if(!$('.home #opening')||!account())return
 // Successful sign-in navigates to Projects. Don't race the dialog's Back handler.
 if(history.state?.panel){
  const {panel:closed,...page}=history.state
  history.replaceState(page,'')
 }
 $('#links [data-go=projects]').click()
}
function syncHeader(){
 const user=account()
 document.documentElement.classList.toggle('signed',!!user)
 if(user)$('#person').textContent=user.email.slice(0,1).toUpperCase()
}
ready.then(syncHeader)
window.addEventListener('nt-login',()=>{syncHeader();dashboard()})
// Keep the landing page lightweight until an editor route needs restoring.
const initial=history.state
if(!initial?.nt){
 if(['#showcase','#templates','#about','#contact'].includes(location.hash))visible.anchor=location.hash.slice(1)
 history.replaceState(visible,'')
 recordAnalyticsView('home')
}
let traversal=Promise.resolve()
function revisit(state){
 traversal=traversal.then(async()=>{
  await ready
  toggle(false)
  const accountBox=$('#accountPanel')
  if(accountBox.open&&!state.panel)accountBox.close()
  if(state.nt==='home'&&visible.nt==='home')trackPage(state)
  else if(state.nt!==visible.nt||state.draft!==visible.draft||state.section!==visible.section){
   const app=await import('./app.js')
   if($('#opening')&&state.nt!=='home')dispose()
   await app.restoreView(state)
  }
  if(state.panel)await panel(state.panel)
 }).catch(error=>{
  console.error(error)
  $('aside').textContent='Could not reopen this page. Try My Projects.'
 })
}
window.addEventListener('popstate',e=>{if(e.state?.nt)revisit(e.state)})
if(location.pathname==='/studio-test'){
 document.querySelector('header')?.setAttribute('inert','')
 dispose()
 ready.then(()=>import('./app.js')).then(m=>m.studioTest()).catch(e=>{$('main').textContent='Studio test unavailable: '+e.message})
}else if(initial?.nt)revisit(initial)
else if(location.hash==='#projects')ready.then(dashboard)
