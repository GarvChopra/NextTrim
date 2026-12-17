import {parseBlob} from './metadata.bundle.js'
self.onmessage=async({data:file})=>{
 const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
 const id=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 try{
  const {common}=await parseBlob(file,{skipCovers:true,skipPostHeaders:false})
  const {title,artist,album,genre,language,lyrics}=common
  self.postMessage({id,title,artist,album,genre:genre?.[0],language,lyrics})
 }catch{self.postMessage({id})}
}
