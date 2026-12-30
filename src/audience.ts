import {Application,Texture} from 'pixi.js'
import {AtlasAttachmentLoader,MixFrom,SkeletonJson,Spine,SpineTexture,TextureAtlas} from '@esotericsoftware/spine-pixi-v8'
import rig from '../artwork/audience/Guests.json'
import atlasText from '../artwork/audience/Guests.atlas?raw'

// A single skeleton deforms entire groups. Its weighted faces and collars
// remain part of the paintings, with the chairs fixed in the same texture.
export async function mountAudience(host:HTMLDivElement,url:string,
  camera?:()=>{name:string,rect:number[]}){
  const image=new Image()
  image.src=url
  await image.decode()
  const atlas=new TextureAtlas(atlasText)
  const page=Texture.from(image,true)
  atlas.pages[0].setTexture(SpineTexture.from(page.source))
  const data=new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(rig)
  const cast=new Spine({skeletonData:data,autoUpdate:false})
  const vigil=data.findAnimation('vigil')!,curse=data.findAnimation('curse')!
  const lights=cast.skeleton.slots.filter(s=>s.data.attachmentName==='ember')
  const app=new Application()
  await app.init({width:720,height:405,resolution:2.25,preference:'webgl',backgroundAlpha:0,autoStart:false})
  app.stage.addChild(cast)
  cast.position.set(360,405)
  cast.eventMode='none'
  host.appendChild(app.canvas)
  const stage=host.closest('main')!
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,last=-Infinity,mode='',light=stage.classList.contains('free')?1:0
  const start=performance.now()
  let section=''
  function draw(now:number){
    const free=stage.classList.contains('free'),quiet=reduced.matches
    const next=quiet?(free?'still-lit':'still'):(free?'curse':'vigil')
    // For the offline close-up, crop the original rig before rendering.
    // The live theatre always draws the full stage behind its rails.
    const focus=camera?.()
    if(focus&&section!==focus.name){
      section=focus.name
      const [x,y,w,h]=focus.rect
      const scale=w>120?7.5:8
      app.renderer.resize(w*scale,h*scale,1)
      cast.scale.set(scale)
      cast.position.set((360-x)*scale,(405-y)*scale)
      mode=''
    }
    if(next===mode&&(quiet||now-last<1000/24))return
    const dt=Math.min(.1,(now-last)*.001)
    last=now
    if(mode!==next){
      mode=next
      host.dataset.take=mode
    }
    const t=(now-start)*.001
    const sk=cast.skeleton
    sk.setupPose()
    light=quiet?Number(free):light+(Number(free)-light)*(1-Math.exp(-dt*4.6))
    if(quiet){
      for(const slot of lights)slot.pose.color.a=light*.8
    }else{
      if(light<.999)vigil.apply(sk,-1,t,true,null,1,MixFrom.setup,false,false,false)
      // Both clips share motion. Cross-fade only the eye illumination
      // during the change of scene instead of restarting the seated poses.
      if(light>.001)curse.apply(sk,-1,t,true,null,light>=.999?1:light,MixFrom.current,false,false,false)
    }
    if(section)for(const slot of sk.slots){
      const id=slot.data.name
      if(id!==section&&!id.startsWith(section+'-'))slot.pose.color.a=0
    }
    cast.update(0)
    app.render()
  }
  function tick(now:number){
    draw(now)
    frame=requestAnimationFrame(tick)
  }
  tick(start)
  return ()=>{
    cancelAnimationFrame(frame)
    app.destroy(true,{children:true})
    page.destroy(true)
  }
}
