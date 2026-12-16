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
  const assets=['dawn.jpg','traveler.webp','studio-preview.jpg','studio-mobile.jpg'].map(src=>{
    const image=new Image()
    image.src='/'+src
    return image
  })
  Promise.all(assets.map(image=>image.decode())).then(()=>{
    if(closed||window.scrollY>hero.offsetHeight)return
    media.add('(prefers-reduced-motion: no-preference) and (min-height: 640px)',()=>{
      if(hero.offsetHeight>innerHeight+2)return
      const [sky,traveler,studio,phone]=assets
      const head={time:0}
      let width,height
      function resize(){
        width=hero.clientWidth
        height=hero.clientHeight
        const density=Math.min(devicePixelRatio,width<760?1.15:1.5,2048/width)
        canvas.width=Math.round(width*density)
        canvas.height=Math.round(height*density)
        ctx.setTransform(density,0,0,density,0,0)
        paint()
      }

      function paint(){
        const phase=(a,b)=>ease((head.time-a)/(b-a))
        const mobile=width<760
        const zoom=phase(0,38)
        const aperture=phase(25,53)
        const pull=phase(67,96)
        const arrival=phase(48,68)
        video.style.transform='scale('+mix(1,1.32,zoom)+')'
        intro.forEach(item=>{
          item.style.opacity=1-phase(1,17)
          item.inert=head.time>14
        })
        finale.hidden=head.time<89
        finale.style.opacity=phase(89,98)
        ctx.clearRect(0,0,width,height)
        if(head.time<=0)return

        // The bars follow the track, then join to become a full-width aperture.
        const signal=phase(8,24)*(1-phase(29,50))
        ctx.fillStyle='rgba(13,5,9,'+(.48*zoom+.52*pull)+')'
        ctx.fillRect(0,0,width,height)
        if(signal){
          const bars=mobile?68:184
          const step=width/bars
          const light=ctx.createLinearGradient(0,0,width,0)
          light.addColorStop(0,'#ff5033')
          light.addColorStop(.55,'#fff1cd')
          light.addColorStop(1,'#ff7657')
          ctx.fillStyle=light
          ctx.beginPath()
          for(let i=0;i<bars;i++){
            const energy=wave[Math.floor(i*wave.length/bars)]||0
            const h=height*(.006+.27*energy**2)*signal
            const y=height*(.5-aperture*.5)
            ctx.rect(i*step,y-h/2,step*.53,h)
            if(aperture)ctx.rect(i*step,height-y-h/2,step*.53,h)
          }
          ctx.globalAlpha=signal
          ctx.fill()
          ctx.globalAlpha=1
        }
        if(!aperture)return

        // Keep the portrait aligned with the actual preview in the studio capture.
        const studioWidth=mobile ? Math.min(width*.94,height*.36) : Math.min(width*.96,height*1.4)
        const w=mix(width,studioWidth*(mobile ? .61 : .166),pull)
        const h=mix(height,studioWidth*(mobile ? 1.082 : .294),pull)
        const centerY=height*mix(.5,mobile ? .49 : .46,pull)
        if(pull){
          const size=studioWidth*mix(1.16,1,pull)
          ctx.globalAlpha=pull
          const capture=mobile?phone:studio
          const y=centerY-size*(mobile ? 1.35 : .296)
          ctx.drawImage(capture,(width-size)/2,y,size,size*capture.height/capture.width)
          ctx.globalAlpha=1
        }
        ctx.save()
        ctx.translate((width-w)/2,centerY-h/2)
        ctx.beginPath()
        ctx.rect(0,h*(1-aperture)/2,w,h*aperture)
        ctx.clip()
        const scale=Math.max(w/sky.width,h/sky.height)*mix(1.14,1,arrival)
        const sw=sky.width*scale,sh=sky.height*scale
        ctx.drawImage(sky,(w-sw)*.6,(h-sh)*.44,sw,sh)
        const figureH=h*mix(.95,.87,pull)
        const figureW=figureH*traveler.width/traveler.height
        ctx.globalAlpha=arrival
        ctx.drawImage(traveler,w*mix(mobile ? .74 : .77,.55,pull)-figureW*.5,h-figureH*arrival,figureW,figureH)
        ctx.globalAlpha=1
        const shade=ctx.createLinearGradient(0,0,w,h*.45)
        shade.addColorStop(0,'rgba(16,9,26,.74)')
        shade.addColorStop(1,'rgba(32,8,18,.13)')
        ctx.fillStyle=shade
        ctx.fillRect(0,0,w,h)
        const size=Math.min(h*.18,w*(mobile ? .158 : .11))
        const x=w*mix(.08,.5,pull)
        const y=h*mix(mobile ? .34 : .46,.48,pull)
        ctx.fillStyle='#fff5e5'
        ctx.shadowColor='#1a061dcc'
        ctx.shadowBlur=size*.16
        for(const [i,line] of ['Silver on','the water'].entries()){
          const reveal=phase(32+i*6,45+i*6)
          const baseline=y+i*size*.94
          ctx.save()
          ctx.beginPath()
          ctx.rect(0,baseline+size*.21-size*1.2*reveal,w,size*1.2*reveal)
          ctx.clip()
          ctx.font=(i?'italic ':'')+size+'px Georgia, serif'
          const offset=ctx.measureText(line).width*pull*.5
          ctx.fillText(line,x-offset,baseline)
          ctx.restore()
        }
        ctx.restore()
      }
      resize()
      const timeline=gsap.timeline({scrollTrigger:{
        trigger:hero,start:'top top',
        end:()=>'+='+Math.round(innerHeight*(innerWidth<760?1.12:1.7)),
        pin:true,anticipatePin:1,scrub:.23,onRefresh:resize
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
