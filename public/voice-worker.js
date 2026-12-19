// Download the recognizer only when the user requests a transcript.
self.onmessage=async ({data:{samples,language}})=>{
 let ready=false
 try{
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  const recognize=await pipeline('automatic-speech-recognition','Xenova/whisper-base',{
   dtype:'q8',device:'wasm',
   progress_callback:p=>{
    if(p.status==='progress'&&p.file.endsWith('.onnx')&&p.total>0&&Number.isFinite(p.progress))
     postMessage({status:'Loading speech model · '+(p.file.includes('encoder')?'encoder':'decoder')+' · '+Math.floor(p.progress)+'%'})
   }
  })
  ready=true
  postMessage({status:'Extracting lyrics on your device…'})
  const result=await recognize(samples,{chunk_length_s:30,stride_length_s:5,language,return_timestamps:true,task:'transcribe'})
  postMessage({chunks:result.chunks||[]})
 }catch(error){
  console.warn('Speech recognition failed',error.message)
  postMessage({error:ready?'Could not process audio. Close other tabs and retry, or paste lyrics.':'Could not load the speech model. Check your connection and retry, or paste lyrics.'})
 }
}
