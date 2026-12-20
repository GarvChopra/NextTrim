// Resolve cancellation (including Escape) without running the pending action.
export function ask(title,message,action,initial){
 if(document.querySelector('.ntDecision'))return Promise.resolve(null)
 const dialog=document.createElement('dialog')
 dialog.className='ntDecision'
 dialog.setAttribute('aria-labelledby','ntTitle')
 dialog.setAttribute('aria-describedby','ntMessage')
 dialog.innerHTML=`<form novalidate>
  <h2 id="ntTitle"></h2><p id="ntMessage"></p>
  <input aria-labelledby="ntTitle" autocomplete="off">
  <div><button type="button" data-cancel>Cancel</button><button type="submit"></button></div>
 </form>`
 const form=dialog.firstElementChild,input=form.querySelector('input')
 const cancel=form.querySelector('[data-cancel]'),submit=form.querySelector('[type=submit]')
 form.querySelector('h2').textContent=title
 form.querySelector('p').textContent=message
 submit.textContent=action
 input.hidden=initial===undefined
 if(!input.hidden){
  input.value=initial
  input.oninput=()=>{submit.disabled=!input.value.trim()}
  input.oninput()
 }
 return new Promise(resolve=>{
  let result=null
  cancel.onclick=()=>dialog.close()
  form.onsubmit=e=>{
   e.preventDefault()
   if(submit.disabled)return
   result=input.hidden?true:input.value.trim()
   dialog.close()
  }
  dialog.onclose=()=>{dialog.remove();resolve(result)}
  document.body.append(dialog)
  dialog.showModal()
  if(input.hidden)cancel.focus()
  else{input.focus();input.select()}
 })
}
