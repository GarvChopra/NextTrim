const {chromium}=require('playwright')
const fs=require('fs')
fs.mkdirSync('screenshots',{recursive:true})
process.env.FREE_ACCOUNT_CONFIRMED='false'
process.env.PROMOCUT_PORT='4284'
;(async()=>{
await import('../server.mjs')
const b=await chromium.launch({channel:'chrome'})
for(const [seconds,px] of [[15,720],[15,1080],[30,720],[30,1080]]){
 const p=await b.newPage({viewport:{width:1440,height:920}})
 p.on('pageerror',e=>console.error(e.message))
 await p.goto('http://127.0.0.1:4284')
 await p.click('footer [data-go=demo]')
 await p.click('#export')
 await p.selectOption('#resolution',String(px));await p.keyboard.press('Escape')
 await p.click('#trimSong')
 await p.selectOption('#length',String(seconds))
 await p.click('#moreOptions summary')
 await p.selectOption('#style','Anime Cinematic')
 await p.click('.inspectActions button:has-text("Format & style")')
 await p.click('[data-f=Lyric]')
 await p.click('#typography summary')
 await p.fill('#overlay','SORA VALE')
 await p.evaluate(()=>scrollTo(0,0))
 await p.click('[data-tool=layers]')
 await p.click('#layers button:has-text("Text")')
 for(const [k,f] of [['audio','arc.mp3'],['image','moon.jpg'],['video','dust.mp4']]){
 const [chooser]=await Promise.all([p.waitForEvent('filechooser'),p.click('#layers button:has-text("+ '+k+'")')])
 await chooser.setFiles('public/'+f)
 await p.waitForSelector('.layerRows button:has-text("'+f+'")')
 }
 await p.evaluate(()=>{scrollTo(0,0);performance.setResourceTimingBufferSize(4000)})
 await p.waitForTimeout(300)
 if(px===720)await p.screenshot({path:'screenshots/studioAfter.jpg',fullPage:true})
 const start=Date.now(),cpu=process.cpuUsage()
 let peak=0
 const timer=setInterval(()=>peak=Math.max(peak,process.memoryUsage().rss),200)
 await p.click('#export');await p.click('#confirmExport')
 await p.waitForSelector('.campaign video',{timeout:300000})
 clearInterval(timer)
 const stats={seconds,px,elapsed:(Date.now()-start)/1000,cpu:process.cpuUsage(cpu),rss:Math.round(peak/1048576)}
 console.log(stats);fs.appendFileSync('screenshots/multi.txt',JSON.stringify(stats)+'\n')
 await p.close()
}
await b.close();process.exit()
})().catch(e=>{console.error(e);process.exit(1)})
