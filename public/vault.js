// Encrypt account drafts and media independently, leaving legacy guest records readable.
const encoder=new TextEncoder()
export async function vault(a){
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(a.storageKey),v=>v.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt'])
 const options=(iv,id)=>({name:'AES-GCM',iv,additionalData:encoder.encode(a.id+'/'+id)})
 async function encrypt(value,id){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  return {iv,bytes:await crypto.subtle.encrypt(options(iv,id),key,value)}
 }
 const decrypt=({iv,bytes},id)=>crypto.subtle.decrypt(options(iv,id),key,bytes)
 return {
  async seal(project,maxBytes=Infinity){
   const id=project.id,parts=[]
   const json=JSON.stringify(project,(_,x)=>{
    if(x instanceof Blob||ArrayBuffer.isView(x)||x instanceof ArrayBuffer){
     parts.push(x)
     return {ntPart:parts.length-1,type:x.type,name:x.name,kind:x.constructor.name}
    }
    return x
   })
   const metadata=encoder.encode(json)
   if(maxBytes!==Infinity&&parts.reduce((size,part)=>size+(part instanceof Blob?part.size:part.byteLength),metadata.length)>maxBytes)
    throw Error('This draft exceeds the 16 MB account copy limit.')
   const media=[]
   for(const v of parts)media.push(await encrypt(v instanceof Blob?await v.arrayBuffer():v,id+'/'+media.length))
   return {id,owner:a.id,media,data:await encrypt(metadata,id)}
  },
  async open(row){
   const json=new TextDecoder().decode(await decrypt(row.data,row.id)),media=[]
   for(const v of row.media)media.push(await decrypt(v,row.id+'/'+media.length))
   return JSON.parse(json,(_,x)=>{
    if(!Number.isInteger(x?.ntPart))return x
    const bytes=media[x.ntPart]
    if(x.kind==='File')return new File([bytes],x.name,{type:x.type})
    if(x.kind==='Blob')return new Blob([bytes],{type:x.type})
    if(x.kind==='ArrayBuffer')return bytes
    const Type={Float32Array,Float64Array,Uint8Array,Uint8ClampedArray,Uint16Array,Uint32Array,Int32Array,Int16Array,Int8Array}[x.kind]
    return new Type(bytes)
   })
  }
 }
}
