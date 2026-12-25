export const previewPage=`<div class="page autoedit" id=exhibit><section id=voiceStory><div class=storyLayout>
<div class=storyIntro><label>AutoEdit AI &middot; Preview</label><h2>From script to scene</h2>
<p>Bring your voiceover, script and clips. NextTrim matches each line to a shot you can fine-tune in Studio.</p><button class=go data-go=voice>Open Voiceover &middot; Creator</button></div>
<button id=film aria-label="Play or pause finished edit"><video playsinline preload=none poster="/launch/sentry0.webp" src="/launch/sentry.mp4"></video><span>▶ Finished edit</span></button>
<div class=storyCues><div class=storyToolbar><button class=go id=match>Play Sentry sample</button><div class=wave aria-hidden=true></div></div>
<div class=lines aria-label="Jump to a scene">
<button class=on><img alt="" loading=lazy src="/launch/sentry0.webp"><time>0:00</time>Imagine karo, Marvel ka ek aisa superhero,</button>
<button><img alt="" loading=lazy src="/launch/sentry2.webp"><time>0:03</time>jise duniya bhool gayi thi.</button>
<button><img alt="" loading=lazy src="/launch/sentry4.webp"><time>0:05</time>Aur jisne khud apni existence ki memories mitayi thi.</button>
</div></div></div></section></div>`

export function autoPreview(root){
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)]
 const film=$('#film video')
function playSample(t){
 if(t!==undefined)film.currentTime=t
 film.play().catch(()=>{})
}
$('#match').onclick=()=>film.paused?playSample(film.ended?0:undefined):film.pause()
$('#film').onclick=()=>film.paused?playSample():film.pause()
all('.lines button').forEach((b,i)=>b.onclick=()=>playSample([0,3.15,5.25][i]))
film.ontimeupdate=()=>{
 const i=film.currentTime<3.15?0:film.currentTime<5.25?1:2
 all('.lines button').forEach((e,j)=>e.classList.toggle('on',j===i))
 $('.wave').style.setProperty('--time',film.currentTime/(film.duration||9.165)*100+'%')
}
film.onplay=()=>{$('#film span').hidden=true;$('#match').textContent='Pause sample'}
film.onpause=()=>{$('#film span').hidden=false;$('#match').textContent=film.ended?'Replay sample':'Play Sentry sample'}
}
