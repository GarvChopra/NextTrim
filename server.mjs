import {scores} from './film-scores.mjs'
import {creatorAsset,creatorSongs} from './public/creator-assets.js'
import {accounts,accountPlans,number} from './accounts.mjs'
import {renderIssues} from './identity.mjs'
import {copyFile,unlink} from 'node:fs/promises'
import http from 'node:http'
import {readFile, writeFile, mkdtemp, rm, stat, statfs} from 'node:fs/promises'
import {pipeline} from "node:stream/promises"
import {createWriteStream,createReadStream,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn,execFile} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {promisify} from 'node:util'
import {campaign,health,idea} from './providers.mjs'

const root=fileURLToPath(new URL('.',import.meta.url))
if(existsSync(join(root,'.env'))) process.loadEnvFile(join(root,'.env'))
const port=Number(process.env.PROMOCUT_PORT||process.env.PORT||4180)
const renderHost=process.env.RENDER_EXTERNAL_HOSTNAME
const issues=renderHost ? renderIssues(process.env) : []
const previewOnly=issues.length>0
const ledger=previewOnly ? null : await accounts(root,port)
if(previewOnly)console.warn('Preview only. Configuration issues: '+issues.join(', '))
const revision=/^[a-f0-9]{40}$/.test(process.env.RENDER_GIT_COMMIT||'') ? process.env.RENDER_GIT_COMMIT.slice(0,12) : undefined
const maxJobs=Math.min(2,number("MAX_JOBS",1)), maxLength=Math.min(600,number("MAX_SECONDS",600)), maxMB=Math.min(150,number("MAX_MB",150))
const allowedOrigins=new Map([
  ['nexttrim.in','https://nexttrim.in'],
  ['www.nexttrim.in','https://www.nexttrim.in'],
  ['127.0.0.1:'+port,'http://127.0.0.1:'+port],
  ['localhost:'+port,'http://localhost:'+port],
])
if(renderHost)allowedOrigins.set(renderHost,'https://'+renderHost)
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.mp4':'video/mp4','.wav':'audio/wav','.mp3':'audio/mpeg','.webm':'video/webm','.avif':'image/avif','.otf':'font/otf','.json':'application/json'}
function requireOK(condition,message,status=400){
  if(!condition) throw Object.assign(new Error(message),{status})
}
async function requireCreatorAI(req){
  requireOK(ledger,'Accounts are temporarily unavailable.',503)
  const user=await ledger.lookup(req)
  requireOK(user,'Sign in to use NextTrim AI.',401)
  requireOK((await ledger.status(user)).account.plan==='creator','NextTrim AI requires Creator.',403)
}
function studioPilot(req){
  return renderHost==='nexttrim.onrender.com'&&req.headers.host===renderHost&&!previewOnly&&!ledger.payment.live()
}
async function serve(req,res,path){
  const file=path==='/'?'index.html':decodeURIComponent(path.slice(1))
  if(/^(studio-(test|encode|mux)\.js|pilot-[01]\.mp4)$/i.test(file))requireOK(studioPilot(req),'Unavailable',404)
  const mime=types[extname(file)]
  requireOK(mime && /^[\w -][\w .\/-]*$/.test(file) && !file.includes('..'),'File unavailable',404)
  const target=join(root,'public',file)
  const fullSong=creatorSongs.some(id=>target.toLowerCase()===join(root,'public',id.startsWith('song')?'music':'',id+'.mp3').toLowerCase())
  if(['voice-worker.js','voice-cut.js'].some(name=>target.toLowerCase()===join(root,'public',name).toLowerCase())){
    res.setHeader('Cache-Control','private, no-store')
    await requireCreatorAI(req)
  }else if(fullSong){
    res.setHeader('Cache-Control','private, no-store')
    requireOK(ledger,'Account service unavailable.',503)
    const user=await ledger.lookup(req)
    requireOK(user,'Sign in to use this song.',401)
    requireOK((await ledger.status(user)).account.plan==='creator','Creator required.',403)
  }else if(!['.html','.js','.css'].includes(extname(file)))res.setHeader('Cache-Control','public, max-age=3600')
  const info=await stat(target).catch(()=>null)
  requireOK(info?.isFile(),'File unavailable',404)
  let start=0,end=info.size-1
  if(req.headers.range){
    const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
    requireOK(m, 'Invalid range',416)
    start=+m[1]
    end=Math.min(end,Number(m[2]||end))
    requireOK(start<=end,'Invalid range',416)
    res.statusCode=206
    res.setHeader('Content-Range',`bytes ${start}-${end}/${info.size}`)
  }
  res.setHeader('Accept-Ranges','bytes')
  res.setHeader('Content-Type',mime)
  res.setHeader('Content-Length',end-start+1)
  if(req.method==='HEAD')return res.end()
  const stream=createReadStream(target,{start,end})
  res.on('close',()=>stream.destroy())
  stream.on('error',()=>res.destroy()).pipe(res)
}

// Local-only recognition. Neither model nor executable is supplied by a request.
const voiceBin=process.env.NEXTTRIM_WHISPER_BIN
const voiceModel=process.env.NEXTTRIM_WHISPER_MODEL
const ct2Ready=!renderHost&&existsSync(process.env.NEXTTRIM_CT2_PYTHON||'')&&existsSync(join(process.env.NEXTTRIM_CT2_MODEL||'','model.bin'))&&!!process.env.NEXTTRIM_CT2_MODEL
const voiceReady=ct2Ready||!renderHost&&!!voiceBin&&!!voiceModel&&existsSync(voiceBin)&&existsSync(voiceModel)
let listening=false
function wavHeader(pcm){
  const wav=Buffer.alloc(44)
  wav.write('RIFF');wav.writeUInt32LE(pcm.length+36,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(16000,24);wav.writeUInt32LE(32000,28)
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
  wav.write('data',36);wav.writeUInt32LE(pcm.length,40)
  return wav
}
const fastCaptions=()=>process.env.NEXTTRIM_FAST_CAPTIONS==='1'&&process.env.FREE_ACCOUNT_CONFIRMED==='true'&&process.env.FREE_ONLY==='true'&&!!process.env.GROQ_API_KEY
let cloudJobs=0
async function cloudTranscript(req,res,q){
 requireOK(fastCaptions(),'Fast captions unavailable. Use on-device extraction.',503)
 requireOK(req.headers['x-caption-consent']==='groq','Consent required.')
 const language=q.get('language'),words=q.get('timing')==='word'
 requireOK(['auto','hi','en'].includes(language),'Invalid speech language.')
 requireOK(cloudJobs<3,'Fast captions busy. Retry shortly.',429)
 limit('speech:'+client(req),6,60000)
 limit('speech-total',60,3600000)
 const controller=new AbortController()
 const abort=()=>controller.abort()
 res.once('close',abort)
 cloudJobs++
 try{
  const pcm=await body(req,16000*2*300)
  requireOK(pcm.length>=320&&pcm.length%2===0,'Invalid clip.')
  const form=new FormData()
  form.set('file',new Blob([wavHeader(pcm),pcm],{type:'audio/wav'}),'clip.wav')
  form.set('model','whisper-large-v3-turbo')
  form.set('response_format','verbose_json')
  form.append('timestamp_granularities[]',words?'word':'segment')
  if(language!=='auto')form.set('language',language)
  const response=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{
   method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY},body:form,
   signal:AbortSignal.any([controller.signal,AbortSignal.timeout(90000)])
  })
  requireOK(response.ok,'Fast transcription unavailable. Retry or use on-device extraction.',response.status===429?429:503)
  const result=await response.json(),duration=pcm.length/32000
  const chunks=(words?result.words:result.segments)?.filter(row=>Number.isFinite(row.start)&&Number.isFinite(row.end)&&row.start>=0&&row.start<duration&&row.end>row.start&&typeof (words?row.word:row.text)==='string')
   .map(row=>({text:words?row.word:row.text,timestamp:[row.start,Math.min(duration,row.end)]}))||[]
  return {chunks,wordTiming:words,language:/^(hi|hindi)$/i.test(result.language)?'hi':result.language}
 }finally{cloudJobs--;res.off('close',abort)}
}
async function localTranscript(req,res,language='auto'){
 requireOK(['auto','en','hi'].includes(language),'Invalid speech language.',400)
 requireOK(voiceReady&&req.socket.remoteAddress==='127.0.0.1','Local transcription disabled.',404)
 requireOK(!listening&&!jobs.size,'Local processor is busy.',429)
 limit('transcript',4,60000)
 listening=true
 const controller=new AbortController()
 let dir
 const abort=()=>controller.abort()
 res.once('close',abort)
 try{
  const pcm=await body(req,16000*2*300)
  requireOK(pcm.length>=32000&&pcm.length%2===0,'Invalid audio length.',400)
  let peak=0
  for(let i=0;i<pcm.length;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)))
  if(peak<100)return {text:''}
  dir=await mkdtemp(join(tmpdir(),'nexttrim-speech-'))
  const file=join(dir,'voice.wav'),out=join(dir,'result')
  await writeFile(file,Buffer.concat([wavHeader(pcm),pcm]),{mode:0o600})
  if(ct2Ready){
   const {recognizeLocal}=await import('./tools/caption-process.mjs')
   return await recognizeLocal(file,language,controller.signal)
  }
  await promisify(execFile)(voiceBin,['-m',voiceModel,'-l',language,'-ng','-t','3','-ojf','-of',out,'-f',file],
    {timeout:300000,windowsHide:true,signal:controller.signal,maxBuffer:2097152})
  const raw=JSON.parse(await readFile(out+'.json','utf8'))
  if(!['en','hi'].includes(raw.result?.language))return {text:''}
  const stamp=ms=>'['+Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3)+']'
  const lines=[]
  for(const s of raw.transcription||[]){
   const text=s.text?.trim()||'',{from,to}=s.offsets
   const tokens=(s.tokens||[]).filter(t=>!t.text.startsWith('[_')&&Number.isFinite(t.p))
   const confidence=tokens.reduce((sum,t)=>sum+t.p,0)/Math.max(1,tokens.length)
   if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||to<=from||to>pcm.length/32+200)continue
   if(!/\p{L}/u.test(text)||confidence<.53||/(.{2,30})\1{3,}/iu.test(text)||/^\s*[\[(]|thank(s| you) for watching|subscribe|subtitles by|amara\.org/i.test(text))continue
   lines.push(stamp(from)+text,stamp(to))
  }
  return {text:lines.join('\n'),language:raw.result?.language}
 }finally{
  res.off('close',abort)
  if(dir)await rm(dir,{recursive:true,force:true,maxRetries:3}).catch(()=>{})
  listening=false
 }
}


async function body(req,limit){
  const parts=[]
  let bytes=0
  for await(const data of req){
    bytes+=data.length
    requireOK(bytes<=limit,'Upload exceeds size limit',413)
    parts.push(data)
  }
  return Buffer.concat(parts)
}
// Chrome canvas exports baseline JPEG. Check every frame before feeding the decoder.
function frameCount(data,job){
  let offset=0,count=0
  while(offset<data.length){
    requireOK(data[offset]===255 && data[offset+1]===216,'Invalid JPEG')
    offset+=2
    let sized=false
    while(offset<data.length){
      requireOK(data[offset]===255 && offset+4<=data.length,'Invalid JPEG header')
      const marker=data[offset+1]
      const size=data.readUInt16BE(offset+2)
      requireOK(size>=2 && offset+size+2<=data.length,'Invalid JPEG segment')
      if(marker===192 || marker===194){
        requireOK(!sized && size>=8 && data.readUInt16BE(offset+5)===job.height &&
          data.readUInt16BE(offset+7)===job.width,'Frame dimensions changed')
        sized=true
      }
      offset+=size+2
      if(marker===218)break
    }
    const end=data.indexOf(Buffer.from([255,217]),offset)
    requireOK(sized && end>=offset && ++count<=32,'Invalid frame batch')
    offset=end+2
  }
  return count
}
const jobs=new Map()
const maxWaiting=Math.min(32,number("MAX_QUEUE",8))
const waiting=new Map()
async function queue(req,q){
  const owner=req.user.id
  requireOK(owner,'Reload the studio to start a session.',403)
  const id=q.get('id')
  if(!id){
    limit('queue:'+client(req),20,60000)
    const request=q.get('request'),features=q.getAll('assets').some(list=>list.split(',').some(creatorAsset))?'premium':q.get('features')
    const state=await ledger.check(req.user,request,Number(q.get('resolution')),features)
    if(state.replay)return state
    const duplicate=[...waiting].find(([,v])=>v.owner===owner)
    requireOK(!duplicate&&![...jobs.values()].some(j=>j.owner===owner),'An export is already in progress in this browser.',409)
    requireOK(waiting.size<maxWaiting,'Export queue full. Retry shortly.',429)
    const key=randomUUID()
    waiting.set(key,{owner,request,features,updated:Date.now()})
    return {id:key}
  }
  const ticket=waiting.get(id)
  requireOK(ticket?.owner===owner,'Queue entry expired. Retry export.',404)
  if(q.has('leave')){
    waiting.delete(id)
    return {cancelled:true}
  }
  ticket.updated=Date.now()
  return {ahead:Math.max(0,[...waiting.keys()].indexOf(id)+jobs.size-maxJobs+1)}
}
setInterval(()=>{
  for(const [id,ticket] of waiting)if(Date.now()-ticket.updated>20000)waiting.delete(id)
},5000).unref()
function reportAI(){
  const {providers}=health()
  console.info('AI readiness',JSON.stringify(providers.map(({name,status})=>({name,status}))))
}
reportAI()
const visitors=new Map()
function client(req){
  const forwarded=renderHost && req.headers['x-forwarded-for']
  return forwarded ? forwarded.split(',').at(-1).trim() : req.socket.remoteAddress
}
function limit(key,max,windowMs){
  let bucket=visitors.get(key)
  if(!bucket || bucket.until<=Date.now()){
    requireOK(bucket||visitors.size<5000,'Service busy. Try again shortly.',503)
    bucket={until:Date.now()+windowMs,count:0}
    visitors.set(key,bucket)
  }
  requireOK(++bucket.count<=max,'Please wait before trying again.',429)
}
async function* boundedAudio(source){
  let bytes=0
  for await(const part of source){
    bytes+=part.length
    requireOK(bytes<=maxMB*1024**2,'Song exceeds '+maxMB+' MB',413)
    yield part
  }
}
async function dispose(j){
  jobs.delete(j.id)
  await ledger.release(j.id).catch(()=>console.warn('Pending export release deferred to cleanup'))
  j.controller.abort()
  if(j.proc && j.proc.exitCode===null) j.proc.kill()
  if(j.dir)await rm(j.dir,{recursive:true,force:true,maxRetries:5}).catch(()=>console.warn('Temporary file cleanup failed'))
}
setInterval(()=>{
  for(const [key,bucket] of visitors)if(bucket.until<Date.now())visitors.delete(key)
  for(const j of jobs.values()) if(Date.now()-j.updated>90000 || Date.now()-j.created>900000) void dispose(j)
},30000).unref()
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{
  await Promise.all([...jobs.values()].map(dispose))
  process.exit()
})

async function begin(req,q){
  const [start,length,width,height]=['start','length','width','height'].map(k=>Number(q.get(k)))
  requireOK(start>=0 && start<86400 && length>0 && length<=maxLength+.01,'Choose an excerpt of up to '+maxLength+' seconds')
  requireOK([360,720,1080].includes(Math.min(width,height)) && (width===height || Math.max(width,height)===Math.min(width,height)*16/9),'Choose a supported resolution')
  const ticket=q.get('ticket')
  requireOK(waiting.get(ticket)?.owner===req.user.id,'Reserve an export slot first.',403)
  requireOK([...waiting.keys()].indexOf(ticket)<maxJobs-jobs.size,'Waiting for an export slot.',409)
  requireOK(jobs.size<maxJobs,'The renderer is busy. Please retry shortly.',409)
  limit('export:'+client(req),16,60000)
  const slot=waiting.get(ticket)
  waiting.delete(ticket)
  const j={owner:req.user.id,id:randomUUID(),controller:new AbortController(),created:Date.now(),frames:0,width,height,length,bytes:0,updated:Date.now()}
  jobs.set(j.id,j)
  try{
    await ledger.reserve(j,req.user,slot)
    // JPEG batches are streamed. Reserve headroom for uploaded audio and encoded output.
    const disk=await statfs(tmpdir())
    requireOK(disk.bavail*disk.bsize>=384*1024**2,'Temporary storage is low. Retry later.',503)
    j.dir=await mkdtemp(join(tmpdir(),'nexttrim-'))
    const audio=join(j.dir,'audio.bin')
    j.output=join(j.dir,'render.mp4')
    requireOK(Number(req.headers['content-length']||0)<=maxMB*1024**2,'Song exceeds '+maxMB+' MB',413)
    await pipeline(req,boundedAudio,createWriteStream(audio,{flags:'wx'}),{signal:j.controller.signal})
    // Explicit demuxers prevent uploaded playlists from opening other files.
    const inputs=['-protocol_whitelist','file','-format_whitelist','mp3,wav,mov,ogg,flac,aac,matroska','-i',audio]
    const {stdout}=await promisify(execFile)('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name','-of','json',...inputs],{windowsHide:true,timeout:15000})
      .catch(()=>({stdout:'{}'}))
    requireOK(JSON.parse(stdout).streams?.length,'Cannot decode music. Try a WAV or MP3 file.')
    j.controller.signal.throwIfAborted()
    const size=Math.round(Math.min(width,height)*.022)
    const font=process.platform==='win32'?'C\\:/Windows/Fonts/arial.ttf':'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    const mark=j.marked?['-vf',"drawtext=fontfile='"+font+"':text='Made with NextTrim':fontsize="+size+":x=w-tw-"+size+":y=h-th-"+Math.ceil(size*.5)+":fontcolor=white@0.86:shadowcolor=black@0.85:shadowx=1:shadowy=1"]:[]
    const proc=j.proc=spawn('ffmpeg',['-v','error','-nostdin','-ss',String(start),...inputs,
      '-f','mjpeg','-framerate','30','-threads','2','-i','pipe:0','-map','1:v:0','-map','0:a:0','-map_metadata','-1',
      ...mark,'-t',String(length),'-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',
      '-r','30','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-af',q.get('customFade')==='1'?'anull':'afade=t=out:st='+Math.max(0,length-.35)+':d=0.35',
      '-movflags','+faststart',j.output],{windowsHide:true,stdio:['pipe','ignore','pipe']})
    proc.stderr.resume()
    proc.stdin.on('error',()=>{j.failed=true})
    j.done=new Promise(resolve=>{
      proc.once('error',()=>{j.failed=true;resolve(false)})
      proc.once('close',code=>{j.failed=code!==0;resolve(!j.failed)})
    })
    return {id:j.id}
  }catch(e){await dispose(j);throw e}
}
async function handleJob(req,res,path,q){
  const j=jobs.get(q.get('id'))
  requireOK(j&&j.owner===req.user.id,'Export expired. Start again.',404)
  if(path==='/cancel'){requireOK(!j.complete,'Export already completed.',409);await dispose(j);return {ok:true}}
  requireOK(!j.busy,'Submit frame batches sequentially',409)
  j.updated=Date.now()
  j.busy=true
  try{
    requireOK(!j.failed,'Encoder stopped. Check FFmpeg and your source files.')
    if(path==='/frame'){
      const data=await body(req,32*1024**2)
      // Cancellation can remove this job while the request body is in flight.
      const stillActive=()=>requireOK(jobs.get(j.id)===j,'Export expired. Start again.',404)
      stillActive()
      j.frames+=frameCount(data,j)
      requireOK(j.frames<=Math.round(j.length*30),'Too many frames')
      j.bytes+=data.length
      requireOK(j.bytes<=Math.max(1200,Math.ceil(j.length)*8)*1024**2 && data[0]===255 && data[1]===216 && data.at(-2)===255 && data.at(-1)===217,'Expected a batch of JPEG frames')
      try{
        await new Promise((resolve,reject)=>j.proc.stdin.write(data,err=>err?reject(err):resolve()))
      }finally{stillActive()}
      j.busy=false
      return {ok:true}
    }
    requireOK(j.frames===Math.round(j.length*30),'Incomplete export')
    j.proc.stdin.end()
    requireOK(await j.done,'Encoding failed. Check FFmpeg with libx264 and AAC support.')
    const {stdout}=await promisify(execFile)('ffprobe',['-v','error','-show_streams','-of','json',j.output],{timeout:10000,windowsHide:true})
    const [v,a]=JSON.parse(stdout).streams
    requireOK(v?.codec_name==='h264' && a?.codec_name==='aac' && v.width===j.width && v.height===j.height && v.r_frame_rate==='30/1' && [v,a].every(s=>Math.abs(+s.duration-j.length)<.12),'Export verification failed. Check the excerpt and frame count.')
    j.controller.signal.throwIfAborted()
    const output=ledger.file(j.id)
    try{
      await copyFile(j.output,output)
      j.controller.signal.throwIfAborted()
      await ledger.complete(j.id)
      j.complete=true
    }catch(e){await unlink(output).catch(()=>{});throw e}
    const info=await stat(j.output)
    res.setHeader('Content-Length',info.size)
    res.setHeader('Content-Type','video/mp4')
    await pipeline(createReadStream(j.output),res)
  }finally{if(j.busy&&jobs.get(j.id)===j) await dispose(j)}
}
http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Content-Type','application/json')
  try{
    const host=req.headers.host
    const origin=allowedOrigins.get(host)
    requireOK(origin,'Invalid host',403)
    const {pathname:path,searchParams:q}=new URL(req.url,origin)
    res.setHeader('Referrer-Policy','no-referrer')
    if(previewOnly){
      if(req.method==='GET' && path==='/account'){
        return res.end(JSON.stringify({previewOnly:true,account:null,plans:accountPlans(),google:false,mail:false,paymentLive:false}))
      }
      const protectedRoute=path.startsWith('/api/auth/') || path.startsWith('/account/') ||
        ['/account','/queue','/begin','/frame','/finish','/cancel','/recover'].includes(path)
      requireOK(!protectedRoute,'Studio preview only. Accounts, payments and exports are temporarily unavailable.',503)
    }
    if(path==='/film-score'&&req.method==='GET'){
      const id=q.get('id')
      requireOK(scores.has(id),'Unknown film.',404)
      if(creatorAsset(id)){
        const user=!previewOnly&&await ledger.lookup(req)
        requireOK(user,'Sign in to use this film.',401)
        requireOK((await ledger.status(user)).account.plan==='creator','Creator required.',403)
      }
      return res.end(JSON.stringify(scores.get(id)))
    }
    if(path==='/webhooks/razorpay'){
      requireOK(!previewOnly&&req.method==='POST','Webhook unavailable.',503)
      const raw=await body(req,262144)
      return res.end(JSON.stringify(await ledger.payment.webhook(raw,req.headers['x-razorpay-signature'],req.headers['x-razorpay-event-id'])))
    }
    if(path.startsWith('/api/auth/')){
      requireOK(ledger.auth.local||origin===ledger.auth.baseURL,'Use the account origin.',403)
      requireOK(['GET','POST'].includes(req.method)&& (req.method==='GET'||req.headers.origin===origin),'Open NextTrim to sign in.',403)
      requireOK(!req.headers['transfer-encoding']&&Number(req.headers['content-length']||0)<=16384,'Request too large.',413)
      req.headers['x-nt-client']=client(req)
      limit('auth:'+client(req),60,60000)
      if(path.includes('sign-up')||path.includes('request-password-reset')||path.includes('send-verification-email')){
        requireOK(ledger.auth.mail,'Email delivery is unavailable.',503)
        limit('mail:'+client(req),15,3600000)
      }
      return await ledger.auth.handle(req,res)
    }
    req.session=req.headers.cookie?.match(/(?:^|; *)nt_session=([a-f0-9-]{36})(?:;|$)/)?.[1]
    if(!req.session && (path==='/'||path==='/index.html')){
      res.setHeader('Set-Cookie','nt_session='+randomUUID()+'; Path=/; HttpOnly; SameSite=Strict'+(origin.startsWith('https:')?'; Secure':''))
    }
    if(path==='/account'||path.startsWith('/account/')||['/queue','/begin','/frame','/finish','/cancel','/recover'].includes(path)){
      req.user=await ledger.lookup(req)
      if(path==='/account'&&req.method==='GET')return res.end(JSON.stringify({...await ledger.status(req.user,true),fastCaptions:fastCaptions(),maxSeconds:maxLength}))
      if(path==='/account/admin'&&req.method==='GET')return res.end(JSON.stringify({...await ledger.admin(req.user),running:jobs.size,waiting:waiting.size}))
      requireOK(req.user,path==='/account/draft'?'Sign in to access account drafts.':'Sign in to export.',401)
      if(path==='/account/payments'&&req.method==='GET')return res.end(JSON.stringify(await ledger.payment.history(req.user)))

    }
    if(path==='/account/draft'){
      const {draft}=ledger,user=req.user
      res.setHeader('Cache-Control','private, no-store')
      requireOK(draft.limit,'Account copies are unavailable.',404)
      limit('account-draft:'+user.id,20,60000)
      if(req.method==='HEAD'||req.method==='GET'){
        const row=await (req.method==='HEAD'?draft.metadata(user):draft.open(user))
        requireOK(row,'No account copy has been saved yet.',404)
        res.setHeader('ETag','"'+row.version+'"')
        if(req.method==='HEAD')return res.end()
        res.setHeader('Content-Type',row.content_type)
        return res.end(row.payload)
      }
      requireOK(req.headers.origin===origin&&req.headers['sec-fetch-site']!=='cross-site'
        &&req.headers['x-nexttrim-account']===user.id,'Open NextTrim in the account that owns this draft.',403)
      if(req.method==='DELETE'){
        const version=/^"([a-f0-9-]{36})"$/.exec(req.headers['if-match']||'')?.[1]
        requireOK(version,'Refresh My Projects before removing the account copy.',412)
        await draft.remove(user,version)
        res.statusCode=204
        return res.end()
      }
      requireOK(req.method==='POST','Unsupported account draft operation.',405)
      requireOK(Number(req.headers['content-length']||0)<=draft.limit,'Account copies are limited to 16 MB.',413)
      const type=req.headers['content-type']
      requireOK(/^multipart\/form-data; boundary=[A-Za-z0-9_-]{1,70}$/.test(type||''),'Invalid account draft format.',415)
      const payload=await body(req,draft.limit)
      requireOK(payload.length,'Empty account draft.')
      await draft.save(user,randomUUID(),type,payload)
      res.statusCode=201
      return res.end(JSON.stringify({ok:true}))
    }
    if(path==='/fast-transcript'||path==='/local-transcript'||path==='/ai'||path==='/idea'){
      res.setHeader('Cache-Control','private, no-store')
      await requireCreatorAI(req)
    }
    if(path==='/local-transcript'&&req.method==='GET')return res.end(JSON.stringify({ready:voiceReady}))
    if(path==='/health' && ['HEAD','GET'].includes(req.method))return res.end(JSON.stringify({available:!health().offline,previewOnly,revision}))
    if(path==='/studio-test'&&req.method==='GET'){
      requireOK(studioPilot(req),'Unavailable',404)
      return await serve(req,res,'/')
    }
    if(['HEAD','GET'].includes(req.method))return await serve(req,res,path)
    requireOK(req.method==='POST' && (!req.headers.origin || req.headers.origin===origin) && req.headers['sec-fetch-site']!=='cross-site','Same-origin requests only',403)
    let result
    if(path==='/begin')limit('attempt:'+client(req),24,60000)
    if(['/account/payments/order','/account/payments/verify','/account/payments/cancel','/account/payments/reconcile'].includes(path)){
      requireOK(req.headers.origin===origin,'Same-origin requests only.',403)
      limit('payment:'+req.user.id,15,60000)
      let input
      try{input=JSON.parse(await body(req,4096))}catch(e){if(e.status)throw e;requireOK(false,'Invalid request.')}
      const action=path.endsWith('/order')?'create':path.split('/').at(-1)
      result=await ledger.payment[action](req.user,input)
    }else if(path==='/account/creator-asset'){
      requireOK(req.headers.origin===origin,'Same-origin requests only.',403)
      requireOK(creatorAsset(q.get('id')),'Unknown asset.',404)
      requireOK((await ledger.status(req.user)).account.plan==='creator','Creator required.',403)
      result={allowed:true}
    }else if(path==='/account/adjust'){
      requireOK(req.headers.origin===origin&&req.user.admin,'Access denied.',403)
      limit('admin:'+client(req),15,60000)
      let change
      try{change=JSON.parse(await body(req,2048))}catch{}
      requireOK(change,'Invalid request.')
      result=await ledger.admin(req.user,change)
    }else if(path==='/recover'){
      limit('recover:'+client(req),15,60000)
      const file=await ledger.recovery(req.user,q.get('id'))
      res.setHeader('Content-Type','video/mp4')
      return await pipeline(createReadStream(file),res)
    }else if(path==='/fast-transcript'){
      requireOK(req.headers.origin===origin,'Same-origin requests only.',403)
      result=await cloudTranscript(req,res,q)
    }else if(path==='/local-transcript')result=await localTranscript(req,res,q.get('language')??'auto')
    else if(path==='/queue')result=await queue(req,q)
    else if(path==='/begin')result=await begin(req,q)
    else if(['/frame','/finish','/cancel'].includes(path))result=await handleJob(req,res,path,q)
    else if(path==='/ai'||path==='/idea'){
      limit('ai:'+client(req),6,60000)
      const spend=()=>limit('total',60,3600000)
      const raw=await body(req,path==='/ai'?64000:8192)
      let input
      try{input=JSON.parse(raw.toString())}catch{requireOK(false,'Invalid JSON')}
      try{
        const response=await (path==='/ai'?campaign(input,spend):idea(input,spend))
        result={...response}
        delete result.provider
      }catch(error){
        if(error.status===503)reportAI()
        res.statusCode=error.status||500
        return res.end(JSON.stringify({error:'NextTrim AI could not complete this request.'}))
      }
    }
    else requireOK(false,'Unknown endpoint',404)
    if(!res.writableEnded)res.end(JSON.stringify(result))
  }catch(e){
    if(res.headersSent)return res.destroy()
    res.statusCode=e.status||500
    res.end(JSON.stringify({error:e.status?e.message:'Local request failed. Check the inputs and FFmpeg installation.'}))
  }
}).listen(port,renderHost?'0.0.0.0':'127.0.0.1',()=>console.log('NextTrim listening on port '+port))
