// Run against a temporary local account. No live credentials or external services.
const {login,dir}=require('./login.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
Object.assign(process.env,{PROMOCUT_PORT:process.env.PORT_QA||'4681',RAZORPAY_MODE:'off',SMTP_URL:'',SMTP_FROM:'',NEXTTRIM_PAYMENTS_LIVE:'0'})
const out=process.env.REVIEW_DIR||dir
;(async()=>{
 await import('../server.mjs')
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('console',msg=>{if(msg.text().startsWith('Edit'))console.log(msg.text())})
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
 const files=await p.evaluate(async()=>{
  const {edits}=await import('/music-edits.js')
  const {draw}=await import('/motion.js')
  const {analyze}=await import('/engine.js')
  const {prepareFilm,loadFilm,filmPlan}=await import('/cinema.js')
  const music=['music/song1000101.mp3','auld.mp3','music/song1000091.mp3','music/song1360709.mp3']
  const titles=['Window Seat','Auld Lang Syne','Thin Air','3 for 3']
  const cues=[
   [[0,2.02,'I missed my train'],[2.02,4.4,'to stay with you'],[4.4,6.6,'One last morning'],[6.6,8.4,'through the glass'],[8.4,10,'then home']],
   [[.74,3.32,'Should auld acquaintance',[.74,1.40,2.04]],[3.32,5.8,'be forgot',[3.32,3.92]],[5.8,7.83,'and never brought',[5.8,6.21,7.24]],[7.83,10,'to mind',[7.83,8.38]]],
   [[0,2.72,'THIN AIR'],[3.1,5.05,'In the fog'],[5.05,7.32,'I hear you'],[7.32,10,'call my name']],
   []
  ]
  window.make=async i=>{
   const entry=edits[i]
   const song=await (await fetch('/'+music[i])).blob(),analysis=await analyze(song)
   const project={...entry.options,analysis,ratio:'9:16',start:0,length:10,artist:entry.by,title:titles[i],textY:70,cta:'Listen now',lines:cues[i].map(([start,end,text,wordTimes])=>({start,end,text,wordTimes}))}
   await loadFilm(entry.id)
   const cv=document.createElement('canvas')
   const ctx=cv.getContext('2d')
   for(const [w,h] of [[180,320],[240,240],[320,180]]){
    cv.width=w;cv.height=h
    const sample=async options=>{
     const data={...project,...options,ratio:w===h?'1:1':w<h?'9:16':'16:9'}
     await prepareFilm(data,1.24,{})
     draw(cv,data,1.24,{})
     return cv.toDataURL()
    }
    const base=await sample({})
    if(base!==await sample({})||base===await sample({font:'Courier New',textScale:70}))throw Error(entry.id+' customization '+w)
   }
   const shots=filmPlan(project)
   console.log('Edit',entry.id,analysis.bpm,shots.map(s=>s.footage+'@'+s.at.toFixed(2)).join(' '))
   if(shots.length<3||Math.abs(shots.at(-1).next-10)>.001)throw Error('Bad timing')
   async function post(url,body){
    const res=await fetch(url,{method:'POST',body})
    if(!res.ok)throw Error(url+' '+res.status+' '+await res.text())
    return url.startsWith('/finish')?res.blob():res.json()
   }
   cv.width=720;cv.height=1280
   const {id:ticket}=await post('/queue?request='+crypto.randomUUID()+'&resolution=720&features=basic&assets='+entry.id)
   await post('/queue?id='+ticket)
   const {id}=await post('/begin?start=0&length=10&width=720&height=1280&ticket='+ticket,song)
   const start=performance.now()
   for(let j=0;j<300;j+=15){
    const frames=[]
    for(let k=j;k<j+15;k++){

     await prepareFilm(project,k/30,{})
     draw(cv,project,k/30,{})
     frames.push(await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.93)))
    }
    await post('/frame?id='+id,new Blob(frames))
   }
   const ms=performance.now()-start
   const blob=await post('/finish?id='+id)
   const file=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(blob)})
   return {file,ms:Math.round(ms)}
  }
  return edits.map(row=>row.id)
 })
 let n=0
 for(const [i,key] of files.entries()){
  if(process.env.CUTS&&!process.env.CUTS.split(',').includes(key))continue
  const {file,ms}=await p.evaluate(index=>window.make(index),i)
  const path=out+'/'+key+'.mp4'
  fs.writeFileSync(path,Buffer.from(file,'base64'))
  const probe=JSON.parse(require('node:child_process').execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type,nb_frames,width,height,duration','-of','json',path]))
  assert(probe.streams.some(s=>s.codec_type==='audio'&&Math.abs(Number(s.duration)-10)<.08))
  assert(probe.streams.some(s=>s.nb_frames==='300'&&s.width===720&&s.height===1280))
  console.log('PASS',key,ms+'ms')
  n++
 }
 assert.equal((await get()).remaining,user.remaining-n)
 assert.deepEqual(errors,[])
 console.log('PASS',n,'exports')
 }finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
