// Run against a temporary local account. No live credentials or external services.
const {login,dir}=require('./login.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
Object.assign(process.env,{PROMOCUT_PORT:process.env.PORT_QA||'4593',RAZORPAY_MODE:'off',SMTP_URL:'',SMTP_FROM:'',NEXTTRIM_PAYMENTS_LIVE:'0'})
const out=process.env.REVIEW_DIR||dir
;(async()=>{
 await import('../server.mjs')
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('console',msg=>{if(msg.text().startsWith('Preview t-promo-'))console.log(msg.text())})
 p.on('pageerror',e=>errors.push(e.message))
 const origin='http://127.0.0.1:'+process.env.PROMOCUT_PORT
 await p.goto(origin)
 await login(p)
 const get=async()=> (await (await p.request.get(origin+'/account')).json()).account
 const db=new (require('node:sqlite').DatabaseSync)(dir+'/accounts.sqlite')
 const free=await get()
 db.prepare("INSERT INTO memberships VALUES(?,'creator',?,?)").run(free.id,Date.now()-1000,Date.now()+3600000)
 db.close()
 const user=await get()
 assert.equal(user.remaining,60)
 const data=await p.evaluate(async()=>{
  const {verseDemo}=await import('/verse.js')
  const {promos:collection}=await import('/promos.js')
  const {analyze}=await import('/engine.js')
  const {draw}=await import('/motion.js')
  const {creatorAsset}=await import('/creator-assets.js')
  const song=await (await fetch('/demo.wav')).blob()
  const analysis=await analyze(song)
  const cover=new Image()
  cover.src='/cover.jpg'
  await cover.decode()
  const cv=document.createElement('canvas')
  cv.getContext('2d',{willReadFrequently:true})
  window.run=async(i,encode)=>{
   const entry=collection[i],project={...entry.options,start:0,length:6,analysis,title:'Afterglow',artist:'Sora Vale',cta:'Out now',intensity:70,layers:[],lines:verseDemo(6)}
   if(creatorAsset(entry.id)!==entry.premium)throw Error('Wrong tier')
   function shot(t,over={}){draw(cv,{...project,...over},t,{cover});return cv.toDataURL()}
   if(!encode){
    cv.width=450;cv.height=800
    const start=performance.now()
    for(let frame=0;frame<60;frame++)draw(cv,project,frame/30,{cover})
    const mean=(performance.now()-start)/60
    console.log('Preview',entry.id,mean.toFixed(2))

    for(const [w,h] of [[270,480],[480,270],[360,360]]){
     cv.width=w;cv.height=h
     const ref=shot(2.6)
     if(ref===shot(2.6,{title:'Different',artist:'Different'}))throw Error(entry.title+' metadata update failed '+w)
     if(ref===shot(2.6,{lines:[]})||ref===shot(2.9)||ref===shot(2.6,{font:'Courier New',textScale:120}))throw Error(entry.title+' motion or controls')
     const line=project.lines.find(l=>l.start<=2.6&&2.6<l.end)
     const words=line.text.split(' ')
     const timed=words.map((_,j)=>2.25+j*.18)
     const early=shot(2.6,{lines:[{...line,wordTimes:timed}]})
     const late=shot(2.6,{lines:[{...line,wordTimes:timed.map(value=>value+.25)}]})
     if(early===late)throw Error(entry.title+' word sync')
     if(ref===shot(2.6,{analysis:{...analysis,beats:[2.6]}})&&ref===shot(2.6,{analysis:{...analysis,beats:[]}}))throw Error(entry.title+' beat sync')
     if(ref!==shot(2.6))throw Error('Non-deterministic preview')
    }
    cv.width=540;cv.height=720;draw(cv,project,2.65,{cover})
    return cv.toDataURL('image/webp',.93).split(',')[1]
   }
   async function post(url,body){
    const res=await fetch(url,{method:'POST',body})
    if(!res.ok)throw Error(url+' '+res.status+' '+await res.text())
    return url.startsWith('/finish')?res.blob():res.json()
   }
   cv.width=360;cv.height=640
   const {id:ticket}=await post('/queue?request='+crypto.randomUUID()+'&resolution=360&features=basic&assets='+entry.id)
   await post('/queue?id='+ticket)
   const {id}=await post('/begin?start=0&length=6&width=360&height=640&ticket='+ticket,song)
   const start=performance.now()
   for(let j=0;j<180;j+=15){
    const frames=[]
    for(let k=j;k<j+15;k++){

     draw(cv,project,k/30,{cover})
     frames.push(await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.93)))
    }
    await post('/frame?id='+id,new Blob(frames))
   }
   const ms=performance.now()-start
   const blob=await post('/finish?id='+id)
   const file=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(blob)})
   return {file,ms:Math.round(ms)}
  }
  return collection
 })
 assert.equal(data.length,50)
 for(const row of data){
  const poster=await p.evaluate(i=>window.run(i,false),data.indexOf(row))
  const bytes=Buffer.from(poster,'base64')
  assert.equal(bytes.toString('ascii',8,12),'WEBP')
  if(process.env.PRINT_PROMOS)fs.writeFileSync(out+'/'+row.id+'.webp',bytes)
 }
 const first=Number(process.env.FIRST_PROMO||0)
 const batch=data.slice(first,first+Number(process.env.PROMO_COUNT||data.length))
 for(const [i,row] of batch.entries()){
  if(process.env.PROMO_PREVIEWS)continue
  if(i&&i%15===0)await new Promise(resolve=>setTimeout(resolve,61000))
  const {file,ms}=await p.evaluate(i=>window.run(i,true),first+i)
  const path=out+'/'+row.id+'.mp4'
  fs.writeFileSync(path,Buffer.from(file,'base64'))
  const probe=JSON.parse(require('node:child_process').execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type,nb_frames,width,height,duration','-of','json',path]))
  assert(probe.streams.some(s=>s.codec_type==='audio'&&Math.abs(Number(s.duration)-6)<.08))
  assert(probe.streams.some(s=>s.nb_frames==='180'&&s.width===360&&s.height===640))
  console.log('PASS',row.title,ms+'ms')
 }
 if(process.env.PROMO_PREVIEWS)return console.log('PASS 50 previews')
 assert.equal((await get()).remaining,user.remaining-batch.length)
 assert.deepEqual(errors,[])
 console.log('PASS',batch.length,'exports')
 }finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
