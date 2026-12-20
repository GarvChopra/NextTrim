// Run against a temporary local account. No live credentials or external services.
const {login,dir}=require('./login.cjs')
const {chromium}=require('playwright'),{DatabaseSync}=require('node:sqlite')
const fs=require('node:fs'),assert=require('node:assert/strict')
Object.assign(process.env,{PROMOCUT_PORT:process.env.PORT_QA||'4482',RAZORPAY_MODE:'off',SMTP_URL:'',SMTP_FROM:'',NEXTTRIM_PAYMENTS_LIVE:'0'})
const out=process.env.REVIEW_DIR||dir
;(async()=>{
 await import('../server.mjs')
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.error(e.message))
 const origin='http://127.0.0.1:'+process.env.PROMOCUT_PORT
 await p.goto(origin)
 await login(p)
 const get=async()=> (await (await p.request.get(origin+'/account')).json()).account
 const user=await get()
 const data=await p.evaluate(async()=>{
  const {collection}=await import('/collection.js'),{draw}=await import('/motion.js'),{analyze}=await import('/engine.js')
  const {prepareFilm,cutAt,loadFilm}=await import('/cinema.js')
  const song=await (await fetch('/demo.wav')).blob(),analysis=await analyze(song)
  const cv=document.createElement('canvas')
  const replacement=document.createElement('video')
  replacement.muted=true
  await new Promise((ok,fail)=>{replacement.onloadeddata=ok;replacement.onerror=fail;replacement.src='/cuts/524.mp4'})
  window.run=async(i,encode)=>{
   const entry=collection[i],project={...entry.options,start:0,length:6,analysis,title:entry.title,artist:'NEXTTRIM',layers:[],lines:[entry.title,'Silver on the water','Where we used to go'].map((text,j)=>({text,start:j*2,end:j*2+2}))}
   const score=await loadFilm(entry.id)
   await prepareFilm(project,1.25)
   function shot(t,over={}){draw(cv,{...project,...over},t);return cv.toDataURL()}
   if(!encode){
    const tests={}
    for(const [w,h] of [[180,320],[320,180],[240,240]]){
     cv.width=w;cv.height=h
     const ref=shot(1.25)
     tests[w+'lyric']=ref!==shot(1.25,{lines:[{text:'After the rain',start:0,end:2}]})
     if(w===180){
      await prepareFilm(project,.43)
      tests.motion=ref!==shot(.43)
      await prepareFilm(project,1.25)
      const images={footage:replacement}
      project.shots=[{time:2.1}]
      await prepareFilm(project,1.25,images)
      draw(cv,project,1.25,images)
      tests.replacement=ref!==cv.toDataURL()
      delete project.shots
      const speeds=[50,175].map(tempoScale=>cutAt({...project,tempoScale},0,score).duration)
      tests.speed=speeds[0]!==speeds[1]
      tests.word=shot(1.25,{lines:[{start:0,end:2,text:'early late',wordTimes:[0,1]}]})!==shot(1.25,{lines:[{start:0,end:2,text:'early late',wordTimes:[0,1.8]}]})
     }
     tests[w+'seek']=ref===shot(1.25)
     tests[w+'music']=cutAt(project,3,score).n!==cutAt({...project,analysis:{beats:[],bpm:40}},3,score).n||cutAt(project,3,score).duration!==cutAt({...project,analysis:{beats:[],bpm:40}},3,score).duration
     for(const k of ['font','artScale','textScale'])tests[w+k]=ref!==shot(1.25,{[k]:k==='font'?'Arial':132})
    }
    cv.width=480;cv.height=360;draw(cv,project,1.25)
    return {webp:cv.toDataURL('image/webp',.9).split(',')[1],failed:Object.keys(tests).filter(k=>!tests[k])}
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
     await prepareFilm(project,k/30)
     draw(cv,project,k/30)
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
 assert.equal(data.filter(d=>d.premium).length,35)
 assert.equal(data.length,60)
 for(const row of data)assert.equal((await p.request.get(origin+'/film-score?id='+row.id)).status(),row.premium?403:200)
 const upgrade=()=>{
   const db=new DatabaseSync(dir+'/accounts.sqlite')
   db.prepare("INSERT INTO memberships VALUES(?,'creator',?,?)").run(user.id,Date.now()-1000,Date.now()+900000)
   db.close()
 }
 upgrade()
 const report=[]
 for(const [i,e] of data.entries()){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(i)))continue
  const {webp,failed}=await p.evaluate(i=>window.run(i,false),i)
  if(failed.length)console.warn(i,failed)
  if(process.env.PRINTS)fs.writeFileSync('public/prints/'+e.id+'.webp',Buffer.from(webp,'base64'))
  report.push({id:e.id,title:e.title,group:e.genre,tier:e.premium?'Creator':'Free',failed})
 }
 fs.writeFileSync(out+'/checks'+process.env.PROMOCUT_PORT+'.json',JSON.stringify(report))
 if(!process.env.ENCODE){assert.deepEqual(report.filter(r=>r.failed.length),[]);return}
 let last=0
 for(const row of report){
  const i=Number(row.id.slice(3))

  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(i)))continue
  await new Promise(ok=>setTimeout(ok,Math.max(0,3950-(Date.now()-last))))
  last=Date.now()
  const initial=(await get()).remaining
  const {file,ms}=await p.evaluate(i=>window.run(i,true),i)
  const buf=Buffer.from(file,'base64')
  fs.writeFileSync(out+'/'+row.id+'.mp4',buf)
  Object.assign(row,{ms,bytes:buf.length,initial,remaining:(await get()).remaining})
  console.log(row.id,ms,buf.length,initial,row.remaining)
  fs.writeFileSync(out+'/proof'+process.env.PROMOCUT_PORT+'.json',JSON.stringify(report))
  assert.equal(initial-1,row.remaining)
 }
 assert.deepEqual(report.filter(r=>r.failed.length),[])
 }finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
