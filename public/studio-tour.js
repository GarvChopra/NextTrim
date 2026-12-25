// The guide may navigate the asset shelf. It never invokes an edit or export.
const seenKey='nexttrim.studioTour.v1'
let offered=false
const steps=[
 ['[data-tool=uploads]','Bring in your clips','Open Uploads → Add clips to pick several videos or photos. Use Layers for overlays. Change the main song above the preview.'],
 ['[data-tool=styles]','Choose a look and sound','Browse Templates and use Watch demo to preview a look. Choose a template to apply it. Open Music for tracks or Voice on the timeline to record.'],
 ['#studioLyrics','Sync lyrics and captions','Paste one line per row or import timed lyrics. For speech, use Extract if available. Correct the words, drag the purple blocks to sync, then use Text to style and animate them.'],
 ['#track','Make a cut','Move the playhead, then tap Split. Drag clips to reorder, trim their ends or select a clip to replace it. Use Effects and Transitions to finish the cut.'],
 ['#play','Preview your edit','Play your cut and check caption timing. In Export settings, choose vertical for Shorts, wide for YouTube or square. Use Undo and Redo to compare changes.'],
 ['#export','Ready to create','Save project keeps your work in My Projects. Export lets you review resolution and credit requirements. This tour won’t start an export.']
]
export function studioTour(root,immediate){
 const help=document.createElement('button')
 help.type='button'
 help.className='ntTourHelp'
 help.title='Studio Tour'
 help.setAttribute('aria-label','Studio Tour')
 help.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M7.4 7.6a2.6 2.6 0 1 1 4 2.2Q10 10.6 10 12M10 13.6v1.5"/></svg><span>Studio Tour</span>'
 root.querySelector('#undo').before(help)
 const host=document.createElement('div')
 host.hidden=true
 host.style.position="absolute"
 help.after(host)
 const shadow=host.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>
 :host{font:14px/1.45 Arial,sans-serif;color:#fff}
 .ring,.tip{position:fixed;z-index:10000;box-sizing:border-box}
 .ring{pointer-events:none;border:2px solid #ff7855;border-radius:11px;box-shadow:0 0 0 100vmax #0007,0 0 20px #ff684637}
 .tip{background:#1a1a1e;border:1px solid #ffffff25;border-radius:16px;padding:18px;width:min(338px,calc(100vw - 20px));box-shadow:0 14px 55px #0009;overflow:auto;overscroll-behavior:contain}
 header,footer{display:flex;align-items:center;gap:8px}
 header{justify-content:space-between;color:#ff896c;font-weight:600;font-size:12px}
 footer{justify-content:flex-end}
 h2{font-size:21px;letter-spacing:-.04em;margin:10px 0 5px;line-height:1.1}
 p{margin:0 0 16px;color:#d1d1d7}
 button{cursor:pointer;font:600 13px Arial;background:#303037;color:#fff;border:none;border-radius:9px;padding:11px 16px}
 button:hover{filter:brightness(1.15)}
 button:focus-visible{outline:2px solid white;outline-offset:2px}
 #skip{background:none;color:#ccc;padding:6px}
 #next{background:#ff6846;color:#190f0b}
 meter:not([hidden]){display:block;width:100%;height:4px;margin-top:8px;appearance:none;background:#444;border:none}
 meter::-webkit-meter-bar{background:#444;border:none}
 meter::-webkit-meter-optimum-value{background:#ff6846}
 @media(prefers-reduced-motion:no-preference){.moving{transition:top .22s,left .22s,width .22s,height .22s}}
 @media(max-height:500px),(max-width:420px){.tip{padding:12px;font-size:13px}h2{font-size:18px}p{margin-bottom:10px}}
 </style><div class="ring" hidden></div>
 <section class="tip" role="dialog" aria-labelledby="title" aria-describedby="copy">
 <header><span></span><button id="skip">Skip</button></header><meter min="0" max="6" aria-label="Tour progress"></meter>
 <div aria-live="polite"><h2 id="title"></h2><p id="copy"></p></div>
 <footer><button id="back">Back</button><button id="next">Next</button></footer></section>`
 const get=s=>shadow.querySelector(s),tip=get('.tip'),ring=get('.ring'),next=get('#next')
 let index=-1,restore,events,frame,originalTool
 const shelf=root.querySelector('#browserTools')
 // Only switch a plain, open media shelf. Preserve inspector, transcript,
 // storyboard, filters and in-progress edits on replays.
 function canBrowse(){
  return shelf?.offsetWidth && !root.querySelector('.inspectorHead')?.offsetWidth &&
   !root.querySelector('.cueEdit:not([hidden]),.moreOptions[open],.showBoard,.cutDesk.compact,.cutDesk.hideRight') &&
   ['Templates','Uploads'].includes(shelf.dataset.section) &&
   !shelf.querySelector('input[type=search]')?.value &&
   !shelf.querySelector('select option:checked:not(:first-child),.facets button[aria-pressed=true]:not(:first-child)')
 }
 function browse(name){
  if(originalTool && canBrowse() && name!==shelf.dataset.section){
   root.querySelector(name==='Templates'?'[data-tool=styles]':'[data-tool=uploads]').click()
  }
 }
 function targetFor(selector){
  const el=root.querySelector(selector)
  if(originalTool&&innerWidth>950){
   const field=selector===steps[0][0]?shelf.querySelector('.importZone'):selector===steps[1][0]?shelf.querySelector('input[type=search]'):null
   if(field?.offsetWidth)return field
  }
  if(selector==='#track')return [root.querySelector('#split'),root.querySelector('#split + button'),el].find(e=>e?.offsetWidth) || root.querySelector('#timeline')
  return el?.offsetWidth?el:root.querySelector('.stage')
 }
 function place(){
  if(host.hidden)return
  const target=index<0?help:targetFor(steps[index][0])
  if(!target)return close()
  const b=target.getBoundingClientRect(),w=innerWidth,h=innerHeight
  Object.assign(ring.style,{left:b.left-4+'px',top:b.top-4+'px',width:b.width+8+'px',height:b.height+8+'px'})
  const below=h-b.bottom,above=b.top
  const side=Math.max(b.left,w-b.right)>tip.offsetWidth+25
  tip.style.maxHeight=Math.max(84,side?h-20:Math.max(above,below)-26)+'px'
  const x=side?(b.left>w-b.right?b.left-tip.offsetWidth-16:b.right+16):b.left+b.width/2-tip.offsetWidth/2
  const y=side?b.top+b.height/2-tip.offsetHeight/2:below>above?b.bottom+16:b.top-tip.offsetHeight-16
  tip.style.left=Math.max(10,Math.min(x,w-tip.offsetWidth-10))+'px'
  tip.style.top=Math.max(10,Math.min(y,h-tip.offsetHeight-10))+'px'
 }
 function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(place)}
 function close(){
  if(host.hidden)return
  host.hidden=true
  events.abort()
  cancelAnimationFrame(frame)
  try{localStorage.setItem(seenKey,'1')}catch{}
  if(!root.isConnected)return
  browse(originalTool)
  originalTool=null
  for(const [el,x,y] of restore)el.scrollTo({left:x,top:y,behavior:'instant'})
  if(shadow.activeElement||index>=0)help.focus({preventScroll:true})
 }
 function show(i){
  if(i===steps.length)return close()
  const previous=index
  index=i
  const offer=i<0
  const [selector,title,copy]=offer?['.ntTourHelp','Welcome to NextTrim Studio','See where to add clips, sync lyrics and export in six quick steps. You can replay this guide anytime.']:steps[i]
  get('header span').textContent=offer?'Studio Tour':'Studio Tour  ·  '+(i+1)+' / '+steps.length
  get('#title').textContent=title
  get('#copy').textContent=copy
  get('#skip').textContent=offer?'Skip':'Skip Tour'
  get('meter').hidden=offer
  get('meter').value=i+1
  get('#back').hidden=i<=0
  next.textContent=offer?'Start Tour':i===steps.length-1?'Start Creating':'Next'
  ring.hidden=offer
  ring.classList.toggle('moving',previous>=0&&!offer)
  if(!offer){
   if(previous<0 && canBrowse())originalTool=shelf.dataset.section
   browse(i===0?'Uploads':i===1?'Templates':originalTool)
   targetFor(selector).scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
   next.focus({preventScroll:true})
  }
  tip.scrollTop=0
  place()
 }
 function open(i){
  if(!host.hidden)return show(0)
  index=-1
  offered=true
  restore=[window,...root.querySelectorAll('*')].filter(el=>el===window||el.scrollWidth>el.clientWidth||el.scrollHeight>el.clientHeight).map(el=>[el,el===window?scrollX:el.scrollLeft,el===window?scrollY:el.scrollTop])
  events=new AbortController()
  const options={capture:true,signal:events.signal}
  window.addEventListener('resize',schedule,options)
  document.addEventListener('scroll',schedule,options)
  document.addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]'))return
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
   else if(e.target===host)e.stopPropagation()
  },options)
  document.addEventListener('click',e=>{
   if(e.target===host||help.contains(e.target))return
   if(index>=0&&e.target.closest('#export,#save,#confirmExport')){
    e.preventDefault();e.stopImmediatePropagation();return
   }
   if(index<0)close()
  },options)
  host.hidden=false
  show(i)
 }
 help.onclick=()=>open(0)
 get('#skip').onclick=close
 get('#back').onclick=()=>show(index-1)
 next.onclick=()=>show(index+1)
 const observer=new MutationObserver(()=>{
  if(!root.isConnected){close();observer.disconnect()}
 })
 observer.observe(root.parentElement,{childList:true})
 let seen=offered
 try{seen||=!!localStorage.getItem(seenKey)}catch{}
 if(immediate||!seen)requestAnimationFrame(()=>{if(root.isConnected)open(immediate?0:-1)})
}
