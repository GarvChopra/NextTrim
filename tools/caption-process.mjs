import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

let worker
let pending
// server.mjs admits one local job at a time. Cancelling discards its worker.
export function recognizeLocal(file,language,signal){
 signal.throwIfAborted()
 if(pending)throw Error('Local transcription busy.')
 if(!worker){
  const child=spawn(process.env.NEXTTRIM_CT2_PYTHON,['-u',fileURLToPath(new URL('caption-worker.py',import.meta.url))],{stdio:['pipe','pipe','ignore'],windowsHide:true})
  worker=child
  const fail=()=>{
   if(worker!==child)return
   worker=null
   pending?.reject(Error('Speech worker unavailable. Check Python and model configuration.'))
  }
  child.once('error',fail)
  child.once('exit',fail)
  child.stdin.on('error',fail)
  createInterface({input:child.stdout}).on('line',line=>{
   if(worker!==child||!pending)return
   try{
    const result=JSON.parse(line)
    if(result.error)throw Error(result.error)
    pending.resolve(result)
   }catch(error){pending.reject(error)}
  })
 }
 const child=worker
 return new Promise((resolve,reject)=>{
  const stop=()=>{worker=null;child.kill();finish(reject,Error('Transcription interrupted.'))}
  const timeout=setTimeout(stop,300000)
  const finish=(done,value)=>{pending=null;clearTimeout(timeout);signal.removeEventListener('abort',stop);done(value)}
  pending={resolve:value=>finish(resolve,value),reject:error=>finish(reject,error)}
  signal.addEventListener('abort',stop,{once:true})
  child.stdin.write(JSON.stringify({file,language})+'\n')
 })
}
