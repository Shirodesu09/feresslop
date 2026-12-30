import {Application,Assets,Container,Sprite,Texture} from 'pixi.js'
import {MixFrom,Spine} from '@esotericsoftware/spine-pixi-v8'
import {gesture,samplePerformer,type Cast} from './cast'
import {createFamiliar,createRuby} from './familiar'
import {loadRelics} from './reliquary'
import {makeResponse,reaction,type ReelCue} from './reactions'

type Pose={reveal:number,free:boolean,gathering:boolean,shot:Cast|undefined,playing:boolean,cue:ReelCue|undefined,column:number,win:boolean,invitation:number}
const width=1280,height=1854
const pulse=(x:number)=>Math.exp(-x*x)
function ease(x:number){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

// A tiny additive light map is reused by the palm and the eyes.
function lightMap(){
  const surface=document.createElement('canvas')
  surface.width=surface.height=192
  const ctx=surface.getContext('2d')!
  const glow=ctx.createRadialGradient(96,96,0,96,96,96)
  glow.addColorStop(0,'#ff9d64')
  glow.addColorStop(.15,'#fe241cce')
  glow.addColorStop(.45,'#eb001c78')
  glow.addColorStop(1,'#c4002100')
  ctx.fillStyle=glow
  ctx.fillRect(0,0,192,192)
  return Texture.from(surface)
}
async function loadLady(){
  const skeleton='/sprites/arlequina.json',atlas='/sprites/arlequina.atlas'
  await Assets.load([skeleton,atlas])
  return new Spine({skeleton,atlas,autoUpdate:false})
}

export async function mountPerformer(host:HTMLElement,marker:HTMLElement,pose:()=>Pose,load=loadLady){
  const app=new Application()
  const [lady,relics]=await Promise.all([load(),loadRelics()])
  const rig=lady.skeleton
  const joint=(name:string)=>rig.findBone(name)!
  const joints=Object.fromEntries(rig.bones.map(b=>[b.data.name,b.pose]))
  const clips=Object.fromEntries(rig.data.animations.map(a=>[a.name,a]))
  const hipOrigin=joint('hips').data.setupPose.x
  const lids=[joint('near-lid'),joint('far-lid')]
  await app.init({width,height,resolution:.72,preference:'webgl',backgroundAlpha:0,antialias:true,autoStart:false})
  host.prepend(app.canvas)
  const actor=new Container()
  actor.eventMode='none'
  app.stage.addChild(actor)
  lady.position.set(544,1760)
  actor.addChild(lady)
  const light=lightMap()
  function halo(){
    const sprite=new Sprite(light)
    sprite.anchor.set(.5)
    sprite.blendMode='add'
    actor.addChild(sprite)
    return sprite
  }
  const leftEye=halo(),rightEye=halo(),aura=halo()
  const ruby=createRuby(actor,relics)
  const familiar=createFamiliar(actor,relics),respond=makeResponse()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const portrait=matchMedia('(orientation: portrait)')
  const start=performance.now()
  let old=pose(),last=0,idleTime=0,invited=-20,deal=-20,gather=-20,win=-20
  let pointerX=0,pointerY=0,lookUntil=0,gaze=0,nod=0
  let oldTilt=0,swing=0,velocity=0,rest=1
  let silkX=0,liningX=0,hairTilt=-7,lastHead=-7
  const intervals=[4.56,3.38,5.24,2.91,4.17]
  let blinkAt=-10,nextBlink=2.92,blinkIndex=0,lastReaction=-Infinity
  function look(e:PointerEvent){
    if(e.pointerType!=='mouse'||reduced.matches)return
    pointerX=e.clientX/innerWidth-.5
    pointerY=e.clientY/innerHeight-.35
    lookUntil=performance.now()+1750
  }
  window.addEventListener('pointermove',look,{passive:true})

  // Sample Spine tracks directly against the presentation clock. In
  // particular, a dropped frame must never postpone contact or queue a cast.
  function apply(name:string,time:number,weight=1,loop=false){
    clips[name].apply(rig,-1,time,loop,null,weight,MixFrom.current,true,false,false)
  }
  let sampled=-Infinity,wasQuiet=false
  function frame(now:number){
    const state=pose(),quiet=reduced.matches
    if(now<=sampled)return
    if(quiet&&wasQuiet&&state.free===old.free)return
    if(!quiet&&!wasQuiet&&!state.shot&&!state.playing&&now-sampled<15)return
    sampled=now
    wasQuiet=quiet
    const t=(now-start)*.001
    const dt=Math.min(.08,t-last)
    last=t
    const follow=1-Math.exp(-dt*13)
    if(state.reveal!==old.reveal)deal=t
    if(state.gathering&&!old.gathering)gather=t
    if(state.win&&!old.win)win=t
    if(state.invitation!==old.invitation){invited=t;idleTime=0}
    old=state
    rest+=((state.playing?0:1)-rest)*follow
    if(rest<.01||quiet){idleTime=0;invited=-20}
    else if(!state.playing)idleTime+=dt
    const cycle=idleTime%16
    const moth=t-invited<5?t-invited:cycle-8
    const cast=state.shot&&!quiet?gesture(state.shot,now):null
    // Fit follow-through into the beam's fade, including a far destination
    // or the rehearsal page's slow cast. The contact frame stays at 1.
    let age=cast?.age??-1
    if(age>1&&state.shot){
      const fade=state.shot.duration<460?219:365
      age=1+(age-1)*Math.max(1,.51*state.shot.duration/fade)
    }
    const acting=reaction(quiet?undefined:state.cue,now)
    const response=respond(acting,dt,state.column>=0?state.column:state.cue?.column??2,portrait.matches,quiet)
    rig.setupPose()
    if(!quiet){
      const strength=cast?ease(age/.18)*(1-ease((age-1)/.48)):0
      apply('vigil',t,(1-.65*strength)*(1-.42*acting.follow),true)
      if(rest>.01&&moth>=0&&moth<5)apply('blood-moth',moth,rest)
      else if(rest>.01&&cycle>2&&cycle<4.7)apply('beckon',cycle-2,rest)
      if(acting.rank&&acting.age<1.6)apply('encore',acting.age)
      if(cast){
        apply('blood-lash',Math.max(0,age))
        const aim=cast.aim+(portrait.matches?.62:0)
        const reach=ease((age-.26)/.22)*(1-ease((age-.78)/.43))
        joints.shoulder.rotation-=reach*(aim*10+cast.sweep*19)
        joints.elbow.rotation-=reach*(aim*7-cast.sweep*16)
        joints.chin.rotation-=reach*aim*7
        joints.ribs.x+=reach*(cast.force-1)*26
      }
      const looking=!state.playing&&now<lookUntil
      gaze+=((looking?pointerX:0)-gaze)*follow
      nod+=((looking?pointerY:0)-nod)*follow
      const toss=pulse((t-deal-.13)/.11)-.72*pulse((t-deal-.4)/.18)
      const lift=pulse((t-gather-.28)/.265)
      const smile=pulse((t-win-.26)/.19)
      joints.hips.x+=response.lean*15+4*toss
      joints.hips.y-=response.dip*14+4*toss
      joints['knee-L'].x+=response.lean*7
      joints['knee-R'].x+=response.lean*10
      joints.waist.rotation-=response.lean*1.1
      joints.ribs.rotation-=response.lean*2.1+1.2*toss
      joints['back-elbow'].x-=response.lean*10+4*lift
      joints['hip-fingers'].rotation+=response.raise*5-4*lift
      joints.neck.x+=response.lean*6+gaze*6
      joints.chin.rotation+=-response.chin*32-6*nod-3*toss+3*smile+4*lift
      joints.chin.x+=gaze*6+response.pupil*4
      joints.cheek.y+=smile*3.2+response.grin*2
      joints.jaw.y-=acting.laugh*3+acting.surprise*2
      joints.shoulder.rotation+=(1-strength)*(-response.arm*52+lift*18-5*toss)
      joints.elbow.rotation+=(1-strength)*(response.arm*31-lift*6+8*toss)
      joints.wrist.rotation-=response.wrist*35
      joints.fingers.rotation+=response.raise*8
      // Blinks play in real seconds, even in Turbo and slow casting.
      // Don't layer two blinks or interrupt a closure when a cue changes.
      const cue=state.cue
      const reacting=cue&&cue.at!==lastReaction&&
        (acting.release>.46||(acting.rank>0&&acting.age>.09&&acting.age<.3))
      if(reacting)lastReaction=cue.at
      if((reacting||t>=nextBlink&&(!cast||age>.92))&&t-blinkAt>1.1){
        blinkAt=t
        nextBlink=t+intervals[blinkIndex++%intervals.length]
      }
      const elapsed=t-blinkAt
      if(elapsed<clips.blink.duration){
        clips.blink.apply(rig,-1,elapsed,false,null,1,MixFrom.setup,false,false,false)
      }
      // The chain responds to acceleration, while the lining of the train
      // follows the heavier overskirt. Measure the authored pose first so
      // no secondary displacement feeds back into the next sample.
      const shift=joints.hips.x-hipOrigin
      silkX+=(shift-silkX)*(1-Math.exp(-dt*9))
      liningX+=(silkX-liningX)*(1-Math.exp(-dt*5))
      joints.chains.x+=(silkX-shift)*.32
      joints.overskirt.rotation+=(silkX-shift)*.07
      joints.velvet.x+=(liningX-silkX)*.32
      joints.lining.x+=(liningX-shift)*.21
      const tilt=joints.chin.rotation+joints.ribs.rotation+joints.waist.rotation
      hairTilt+=(tilt-hairTilt)*(1-Math.exp(-dt*11))
      lastHead+=(hairTilt-lastHead)*(1-Math.exp(-dt*8))
      joints.curls.rotation+=(hairTilt-tilt)*.33
      joints.tresses.rotation+=(lastHead-hairTilt)*.56
      velocity-=(tilt-oldTilt)*6
      oldTilt=tilt
      velocity=(velocity-swing*82*dt)*Math.exp(-6*dt)
      swing=Math.min(16,Math.max(-16,swing+velocity*dt))
      joints.bellL.rotation+=.72*swing-.48*tilt
      joints.bellR.rotation+=.59*swing-.52*tilt
      joints.garnet.rotation+=.68*swing-.64*tilt
    }else{
      joints.chin.rotation=-7
      oldTilt=-7
      velocity=swing=silkX=liningX=0
      hairTilt=lastHead=-7
    }
    lady.update(0)
    const head=joint('chin').appliedPose
    const flare=quiet?0:Math.min(1,(state.free?.24:0)+acting.charge+acting.surprise+(cast?.reach??0))
    for(const eye of [leftEye,rightEye]){
      const x=eye===leftEye?32:84,y=eye===leftEye?117:96
      eye.position.set(lady.x+head.worldX+head.a*x+head.b*y,lady.y+head.worldY+head.c*x+head.d*y)
      const lid=lids[eye===leftEye?0:1]
      const openness=quiet||t-blinkAt>=clips.blink.duration?1:
        ease((lid.pose.y-lid.data.setupPose.y)/(eye===leftEye?11.6:10.2))
      eye.alpha=(.26+.67*flare)*openness
      eye.scale.set(.14+.21*flare,.085+.12*flare)
    }

    const empty=cast?ease(age/.15)*(1-ease((age-1.08)/.37)):0
    const close=quiet||moth>=0||cast?0:rest*ease((cycle-2.9)/.24)*(1-ease((cycle-3.63)/.33))
    const float=quiet?0:8*Math.sin(t*3.12)
    // The energy rolls from palm to knuckles to the casting fingertips.
    // Sampling a continuous path prevents the beam jumping on a hand key.
    const palm=joint('palm').appliedPose,fist=joint('knuckle').appliedPose,tip=joint('point').appliedPose
    const grip=Math.max(close,empty),reach=cast?ease((age-.235)/.11)*(1-ease((age-.98)/.17)):0
    const x=lady.x+palm.worldX+(fist.worldX-palm.worldX)*grip+(tip.worldX-fist.worldX)*reach
    const y=lady.y+palm.worldY+(fist.worldY-palm.worldY)*grip+(tip.worldY-fist.worldY)*reach-(98+float)*(1-grip)
    const winged=familiar(moth+.77,x,y,quiet?0:rest)
    const charge=quiet?0:acting.hook+.65*acting.charge+.26*acting.follow+(cast?.wind??0)
    const size=(1-winged)*(1-empty)*(1-close)*(1+.39*charge)
    ruby(x,y,size,t,quiet)
    aura.position.set(x,y)
    aura.alpha=Math.min(1,.55+.25*Number(state.free)+charge)*Math.max(1-empty,charge,winged*.6)
    aura.scale.set(.95+charge*.6+float*.014)
    if(state.shot)marker.style.transform='translate('+(x/width*100)+'%,'+(y/height*100)+'%)'
    app.render()
  }
  let request=0
  function animate(now:number){
    frame(now)
    request=requestAnimationFrame(animate)
  }
  samplePerformer.set(marker,frame)
  animate(start)
  return ()=>{
    cancelAnimationFrame(request)
    samplePerformer.delete(marker)
    window.removeEventListener('pointermove',look)
    app.destroy(true,{children:true})
    light.destroy(true)
  }
}
