// Download the recognizer only when the user requests a transcript.
let recognizer
self.onmessage=async ({data:{samples,language,wordTiming}})=>{
 let ready=false,restoreEncoder
 try{
  const {pipeline,env,Tensor}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  // The base model frequently translates Hindi even in transcribe mode.
  // Use the multilingual small model for Auto and Hindi. Keep the lighter
  // English option for devices with limited memory or bandwidth.
  const model=language==='en'?'Xenova/whisper-base':'Xenova/whisper-small'
  const progressByFile=new Map()
  recognizer??=await pipeline('automatic-speech-recognition',model,{
   dtype:'q8',device:'wasm',
   progress_callback:p=>{
    if(p.status!=='progress'||!p.file.endsWith('.onnx')||!Number.isFinite(p.progress))return
    const percent=Math.floor(p.progress)
    if(progressByFile.get(p.file)===percent)return
    progressByFile.set(p.file,percent)
    postMessage({status:'Loading speech model · '+(p.file.includes('encoder')?'encoder':'decoder')+' · '+percent+'%'})
   }
  })
  const recognize=recognizer
  ready=true
  const automatic=!language||language==='auto'
  if(automatic){
   postMessage({status:'Listening for English or Hindi…'})
   // The pinned Transformers.js version normally builds the encoder output
   // inside generate(). Use that same output for Whisper's language token
   // and the transcript, including the first chunk of a longer recording.
   const model=recognize.model
   const prepare=model._prepare_encoder_decoder_kwargs_for_generation.bind(model)
   const {decoder_start_token_id,lang_to_id}=model.generation_config
   let detected
   restoreEncoder=()=>{delete model._prepare_encoder_decoder_kwargs_for_generation}
   model._prepare_encoder_decoder_kwargs_for_generation=async args=>{
    const inputs=await prepare(args)
    if(!detected){
     const decoder_input_ids=new Tensor('int64',BigInt64Array.of(BigInt(decoder_start_token_id)),[1,1])
     const {logits}=await model({encoder_outputs:inputs.encoder_outputs,decoder_input_ids})
     const score=code=>logits.data[lang_to_id['<|'+code+'|>']]
     const hindi=Math.max(score('hi'),score('ur')),english=score('en')
     if(!Number.isFinite(hindi)||!Number.isFinite(english))throw Error('Could not identify speech')
     detected=hindi>english?'hi':'en'
     language=detected
     postMessage({status:'Transcribing '+(detected==='hi'?'Hindi':'English')+' on your device…'})
    }
    // Whisper prepares a fresh [start, language, task, ...] per chunk.
    inputs.decoder_input_ids[1]=lang_to_id['<|'+detected+'|>']
    return inputs
   }
  }else{
   postMessage({status:'Transcribing '+(language==='hi'?'Hindi':'English')+' on your device…'})
  }
  const options={chunk_length_s:30,stride_length_s:5,language:automatic?'en':language,return_timestamps:true,task:'transcribe'}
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
 }finally{restoreEncoder?.()}
}
