import {Application} from 'pixi.js'
import {premiumActors} from '../../src/premiumActor'
const $=s=>document.querySelector(s)
const control=$('#reduce'),small=$('#small'),slow=$('#slow'),pause=$('#pause')
const media=matchMedia('(prefers-reduced-motion: reduce)')
const prompt='Select a symbol to replay its animation.'
const status=$('output')
async function start(){
  const app=new Application(),host=$('.stage')
  const image=new Image()
  image.src=window.art.texture
  await Promise.all([image.decode(),app.init({backgroundAlpha:0,preference:'webgl',antialias:true,autoStart:false,
    resolution:Math.min(2,devicePixelRatio),width:host.clientWidth,height:host.clientHeight})])
  const cast=premiumActors(image,window.art.atlas,window.art.rigs.map(s=>s.rig))
  host.prepend(app.canvas)
  let paused=false,solo
  control.checked=media.matches
  const studies=window.art.rigs.map(({name},i)=>{
    const {group,sample}=cast.actor(i)
    app.stage.addChild(group)
    const button=document.createElement('button')
    button.innerHTML='<small>'+['I','II','III','IV'][i]+'</small><span>'+name+'</span>'
    button.setAttribute('aria-label','Replay '+name)
    $('#names').appendChild(button)
    const study={group,button,time:-.16*i,draw(){
      const t=Math.max(0,study.time)
      sample(t,control.checked?0:1)
    }}
    button.onclick=()=>replay(study)
    return study
  })
  function render(){
    studies.forEach(study=>study.draw())
    app.render()
  }
  function layout(){
    const box=host.getBoundingClientRect()
    app.renderer.resize(box.width,box.height)
    for(const {button,group} of studies){
      const b=button.getBoundingClientRect()
      const edge=Math.min(b.width,b.height*.798)
      group.position.set(b.left-box.left+b.width*.5,b.top-box.top+b.height*.404)
      group.scale.set((small.checked?Math.min(edge,110):edge)/705)
    }
    render()
  }
  function setPaused(value){
    paused=value
    pause.textContent=paused?'Play':'Pause'
    pause.setAttribute('aria-label',paused?'Play animations':'Pause animations')
  }
  function replay(chosen){
    solo=chosen
    studies.forEach((s,i)=>{s.time=chosen?(s===chosen?0:3.25):-.16*i})
    setPaused(false)
    render()
  }
  function motion(){
    solo=undefined
    status.textContent=control.checked?'Reduced motion is on. Replay shows light cues only.':prompt
    pause.hidden=control.checked
    pause.style.display=control.checked?'none':''
    studies.forEach((s,i)=>s.time=control.checked?3.25:-i*.16)
    setPaused(control.checked)
    render()
  }
  media.onchange=()=>{control.checked=media.matches;motion()}
  control.onchange=motion
  small.onchange=layout
  pause.onclick=()=>setPaused(!paused)
  $('#all').onclick=()=>replay()
  new ResizeObserver(layout).observe(host)
  layout();motion()
  let last=performance.now()
  function tick(now){
    requestAnimationFrame(tick)
    const dt=Math.min(.1,(now-last)/1000)
    last=now
    if(paused||document.hidden)return
    for(const s of studies){
      if(solo&&s!==solo)continue
      s.time+=dt*(slow.checked?.5:1)
      if(!control.checked&&s.time>=4.3)s.time-=4.3
    }
    if(control.checked&&studies.every(s=>s.time>=2.8))setPaused(true)
    render()
  }
  requestAnimationFrame(tick)
}
start().catch(error=>{status.textContent=error.message;console.error(error)})
