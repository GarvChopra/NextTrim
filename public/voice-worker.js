// Download the recognizer only when the user requests a transcript.
self.onmessage=async ({data:{samples,language,wordTiming}})=>{
 let ready=false
 try{
  const {pipeline,env,Tensor}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  // The base model frequently translates Hindi even in transcribe mode.
  // Use the multilingual small model for Auto and Hindi. Keep the lighter
  // English option for devices with limited memory or bandwidth.
  const model=language==='en'?'Xenova/whisper-base':'Xenova/whisper-small'
  const recognize=await pipeline('automatic-speech-recognition',model,{
   dtype:'q8',device:'wasm',
   progress_callback:p=>{
    if(p.status==='progress'&&p.file.endsWith('.onnx')&&p.total>0&&Number.isFinite(p.progress))
     postMessage({status:'Loading speech model · '+(p.file.includes('encoder')?'encoder':'decoder')+' · '+Math.floor(p.progress)+'%'})
   }
  })
  ready=true
  if(!language||language==='auto'){
   postMessage({status:'Detecting speech language…'})
   // Transformers.js 3.7 defaults to English when language is omitted.
   // Score the first decoder token before forcing a transcription language.
   const {decoder_start_token_id,lang_to_id}=recognize.model.generation_config
   const {input_features}=await recognize.processor(samples.subarray(0,30*16000))
   const decoder_input_ids=new Tensor('int64',BigInt64Array.of(BigInt(decoder_start_token_id)),[1,1])
   const {logits}=await recognize.model({input_features,decoder_input_ids})
   const score=code=>logits.data[lang_to_id['<|'+code+'|>']]
   // Conversational Hindi is also often identified as Urdu.
   const hindi=Math.max(score('hi'),score('ur')),english=score('en')
   if(!Number.isFinite(hindi)||!Number.isFinite(english)){
    postMessage({error:'Choose Hinglish, Hindi or English and try again.'})
    return
   }
   language=hindi>english?'hi':'en'
  }
  postMessage({status:'Transcribing '+(language==='hi'?'Hindi':'English')+' on your device…'})
  const options={chunk_length_s:30,stride_length_s:5,language,return_timestamps:true,task:'transcribe'}
  if(wordTiming){
   try{
    const words=await recognize(samples,{...options,return_timestamps:'word'})
    if(words.chunks?.length&&words.chunks.every(w=>Number.isFinite(w.timestamp?.[0]))){
     postMessage({language,chunks:words.chunks,wordTiming:true})
     return
    }
   }catch{ /* Some decoders only provide segment timing. */ }
  }
  const result=await recognize(samples,options)
  postMessage({language,chunks:result.chunks||[]})
 }catch(error){
  console.warn('Speech recognition failed',error.message)
  postMessage({error:ready?'Could not process audio. Close other tabs and retry, or paste lyrics.':'Could not load the speech model. Check your connection and retry, or paste lyrics.'})
 }
}
