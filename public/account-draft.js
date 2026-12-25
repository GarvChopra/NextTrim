import {vault} from './vault.js'

async function request(method,user,options={}){
 const response=await fetch('/account/draft',{
  method,cache:'no-store',body:options.body,
  headers:{...options.headers,'X-NextTrim-Account':user.id},
  signal:AbortSignal.timeout(60000)
 })
 if(method==='HEAD'&&response.status===404)return null
 if(!response.ok){
  const problem=await response.json().catch(()=>null)
  throw Error(problem?.error||'Could not access the account copy. Try again.')
 }
 return response
}

export async function saveAccountDraft(user,project,limit){
 const cipher=await vault(user)
 const row=await cipher.seal({...project,exports:{},pendingExport:null},limit)
 const form=new FormData()
 const encryptedPart=({iv,bytes})=>new Blob([iv,bytes])
 form.set('id',row.id)
 form.set('draft',encryptedPart(row.data))
 for(const part of row.media)form.append('media',encryptedPart(part))
 const encoded=new Response(form)
 const body=await encoded.blob()
 if(body.size>limit)throw Error('This draft exceeds the 16 MB account copy limit.')
 await request('POST',user,{body,headers:{'Content-Type':encoded.headers.get('Content-Type')}})
}

export async function accountDraftVersion(user){
 const response=await request('HEAD',user)
 return response?.headers.get('ETag')||null
}

export async function openAccountDraft(user){
 const response=await request('GET',user)
 const form=await response.formData()
 async function encryptedPart(part){
  if(!(part instanceof Blob)||part.size<28)throw Error('This account copy could not be read.')
  const bytes=await part.arrayBuffer()
  return {iv:bytes.slice(0,12),bytes:bytes.slice(12)}
 }
 const id=form.get('id')
 if(typeof id!=='string')throw Error('This account copy could not be read.')
 const row={id,data:await encryptedPart(form.get('draft')),media:await Promise.all(form.getAll('media').map(encryptedPart))}
 const project=await (await vault(user)).open(row)
 return {...project,id:crypto.randomUUID(),updated:Date.now()}
}

export async function removeAccountDraft(user,version){
 await request('DELETE',user,{headers:{'If-Match':version}})
}
