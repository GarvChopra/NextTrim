// One playhead drives the camera, waveform aperture and final studio framing.
const mix=(a,b,t)=>a+(b-a)*t
function ease(x){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

export function mountStory(wave){
  const {gsap,ScrollTrigger}=window
  if(!gsap||!ScrollTrigger)return
  gsap.registerPlugin(ScrollTrigger)
  const hero=document.querySelector('#hero')
  const canvas=hero.querySelector('#story')
  const ctx=canvas.getContext('2d')
  const video=hero.querySelector('video')
  const finale=hero.querySelector('#finale')
  const intro=hero.querySelectorAll('article,footer')
  const media=gsap.matchMedia()
  let closed=false
  const assets=['cover.jpg','dawn.jpg','traveler.webp','studio-preview.jpg'].map(src=>{
    const image=new Image()
    image.src='/'+src
    return image
  })
  Promise.all(assets.map(image=>image.decode())).then(()=>{
    if(closed)return
    media.add('(prefers-reduced-motion: no-preference) and (min-height: 640px)',()=>{
      if(window.scrollY>hero.offsetHeight||hero.offsetHeight>innerHeight+2)return
      const [cover,sky,traveler,studio]=assets
      const head={time:0}
      let width,height,glow
      function resize(){
        width=hero.clientWidth
        height=hero.clientHeight
        const scale=Math.min(devicePixelRatio,width<760?1.25:1.5,2048/width)
        canvas.width=Math.round(width*scale)
        canvas.height=Math.round(height*scale)
        ctx.setTransform(scale,0,0,scale,0,0)
        glow=ctx.createRadialGradient(width/2,height/2,0,width/2,height/2,width*.58)
        glow.addColorStop(0,"#992b1c88")
        glow.addColorStop(1,"#17050900")
        paint()
      }
      function paint(){
        const t=head.time
        const phase=(from,to)=>ease((t-from)/(to-from))
        const mobile=width<760
        const zoom=phase(0,24)
        const signal=phase(9,27)
        const open=phase(27,46)
        const anime=phase(55,73)
        const pull=phase(73,97)
        video.style.transform='scale('+mix(1,1.48,zoom)+')'
        for(const item of intro){
          item.style.opacity=1-phase(0,12)
          item.inert=t>10
        }
        finale.hidden=t<92
        finale.style.opacity=phase(92,99)
        ctx.clearRect(0,0,width,height)
        if(!signal)return
        ctx.fillStyle='rgba(10,8,9,'+signal+')'
        ctx.fillRect(0,0,width,height)
        ctx.globalAlpha=signal*(1-pull)
        ctx.fillStyle=glow
        ctx.fillRect(0,0,width,height)
        ctx.globalAlpha=1
        // Align the live portrait with the preview in the captured PromoCut editor.
        const studioWidth=Math.min(width*(mobile?2.16:.95),height*1.42)
        const studioHeight=studioWidth*9/16
        const center=height*.46
        const frameWidth=mix(Math.min(width*.83,height*.45),studioWidth*.166,pull)
        const frameHeight=frameWidth*16/9
        const cy=mix(height*.5,center+studioHeight*.016,pull)
        const left=(width-frameWidth)/2
        const top=cy-frameHeight/2
        if(pull){
          const size=frameWidth/.166
          ctx.globalAlpha=pull
          ctx.drawImage(studio,(width-size)/2,cy-size*.29,size,size*9/16)
          ctx.globalAlpha=1
        }
        ctx.save()
        ctx.beginPath()
        if(open<1){
          const count=mobile?48:144
          const span=mix(width*.88,frameWidth,open)
          const step=span/count
          for(let i=0;i<count;i++){
            const x=i/count
            const amplitude=wave[Math.floor(x*wave.length)]||0
            const h=mix((.012+(mobile ? .22 : .32)*amplitude**2)*height*signal,frameHeight,ease(open*1.5-x*.5))
            ctx.rect((width-span)/2+i*step,cy-h/2,mix(step*.54,step+1,open),h)
          }
          const light=ctx.createLinearGradient(0,cy-height*.15,0,cy+height*.15)
          light.addColorStop(0,'#fc301b')
          light.addColorStop(.5,'#ffb691')
          light.addColorStop(1,'#f32310')
          ctx.fillStyle=light
          ctx.globalAlpha=signal
          ctx.fill()
          ctx.globalAlpha=1
        }else ctx.rect(left,top,frameWidth,frameHeight)
        ctx.clip()
        ctx.translate(left,top)
        ctx.scale(frameWidth/540,frameHeight/960)
        ctx.globalAlpha=phase(28,42)
        const camera=1+.13*phase(30,60)
        ctx.drawImage(cover,270-480*camera,480-480*camera,960*camera,960*camera)
        ctx.globalAlpha=1
        if(anime){
          ctx.save()
          ctx.beginPath()
          ctx.arc(360,380,anime*710,0,2*Math.PI)
          ctx.clip()
          ctx.drawImage(sky,-22,-50+anime*50,584,1050)
          const w=490
          ctx.drawImage(traveler,105-125*anime,960-w*traveler.height/traveler.width,w,w*traveler.height/traveler.width)
          ctx.restore()
        }
        if(t>37){
          ctx.textAlign='center'
          ctx.shadowColor='#160408'
          ctx.shadowBlur=14
          ctx.fillStyle='#fff7eb'
          ctx.font='bold 82px Impact, sans-serif'
          for(const [i,line] of ['Silver on','the water'].entries()){
            const reveal=phase(37+i*6,45+i*6)
            ctx.save()
            ctx.beginPath()
            ctx.rect(0,475+i*88-90*reveal,540,96*reveal)
            ctx.clip()
            ctx.fillText(line,270,468+i*88,415)
            ctx.restore()
          }
          ctx.globalAlpha=phase(46,54)
          ctx.font='bold 19px Arial'
          ctx.fillText('S O R A   V A L E',270,85)
        }
        ctx.restore()
      }
      resize()
      const timeline=gsap.timeline({scrollTrigger:{
        trigger:hero,start:'top top',end:()=>'+='+Math.round(innerHeight*(innerWidth<760?1.35:2.15)),
        pin:true,scrub:.22,onRefresh:resize
      }})
      timeline.to(head,{time:100,duration:1,ease:'none',onUpdate:paint})
      return ()=>{
        head.time=0
        paint()
        video.style.transform=''
      }
    })
  }).catch(error=>console.warn('Story assets unavailable',error))
  return ()=>{closed=true;media.revert()}
}
