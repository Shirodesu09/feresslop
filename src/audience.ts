import {Animation,AtlasAttachmentLoader,MixFrom,Physics,RegionAttachment,Skeleton,
  SkeletonJson,TextureAtlas,isBoneTimeline,isSlotTimeline,type Slot} from '@esotericsoftware/spine-core'
import rig from '../artwork/audience/Guests.json'
import atlasText from '../artwork/audience/Guests.atlas?raw'

// Both the standalone rehearsal and the game use one SVG texture page.
// Spine supplies slot placement and opacity. SVG clips the company at the
// carved railings, so there is no additional game canvas or WebGL context.
const atlas=new TextureAtlas(atlasText)
const data=new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(rig)
export const page=atlas.pages[0]

function region(slot:Slot){
  const image=slot.pose.attachment as RegionAttachment
  const tex=atlas.findRegion(image.path!)!
  return {x:image.x-image.width/2,y:-image.y-image.height/2,
    width:image.width,height:image.height,viewBox:[tex.x,tex.y,tex.width,tex.height].join(' ')}
}

function seatTrack(clip:Animation,name:string){
  const timelines=clip.timelines.filter(t=>{
    if(isBoneTimeline(t))return data.bones[t.boneIndex].name.startsWith(name+'-')
    if(isSlotTimeline(t))return data.slots[t.slotIndex].name.startsWith(name+'-')
    return false
  })
  return new Animation(name,timelines,clip.duration)
}

// Each take contains the entire cast for editing. Give each seat its own
// clock during playback to keep the original 13–22 second stagger.
const tracks=data.slots.filter(s=>s.name===s.attachmentName).map(({name},i)=>({
  name,delay:i*7.31%19,period:13+i*11%10,
  vigil:seatTrack(data.findAnimation('vigil')!,name),
  curse:seatTrack(data.findAnimation('curse')!,name)
}))

export function createAudience(){
  const rig=new Skeleton(data)
  const guests=tracks.map(track=>{
    const portrait=rig.findSlot(track.name)!
    const eyes=rig.slots.filter(s=>s.bone===portrait.bone&&s!==portrait)
    return {...track,neck:portrait.bone.appliedPose,portrait:region(portrait),
      eyes:eyes.map(region),light:eyes[0].pose.color}
  })

  function mount(svg:SVGSVGElement){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const stage=svg.closest('main')!
    const elements=Array.from(svg.querySelectorAll<SVGGElement>('.guest'),g=>({
      g,light:g.querySelector<SVGGElement>('.look')!,transform:'',alpha:-1
    }))
    const start=performance.now()
    let frame=0,last=-Infinity,mode=''
    function render(now:number){
      const free=stage.classList.contains('free')
      const next=reduced.matches?(free?'still-lit':'still'):(free?'curse':'vigil')
      if(mode===next&&(reduced.matches||now-last<1000/26))return
      if(mode!==next){
        rig.setupPose()
        mode=next
        svg.setAttribute('data-take',mode)
      }
      last=now
      if(!reduced.matches){
        for(const member of guests){
          const take=free?member.curse:member.vigil
          const time=((now-start)*.001+member.delay)*take.duration/member.period
          take.apply(rig,-1,time,true,null,1,MixFrom.setup,false,false,false)
        }
      }
      rig.updateWorldTransform(Physics.none)
      // The shared Pixi runtime can use Y-down coordinates. Convert from
      // Spine's local axes to the theatre's top-left SVG coordinate system.
      const sign=Skeleton.yDir
      guests.forEach(({neck:b,light},i)=>{
        const node=elements[i]
        const transform='matrix('+[b.a,-sign*b.c,-b.b,sign*b.d,360+b.worldX,405-sign*b.worldY].map(n=>n.toFixed(5)).join(' ')+')'
        const alpha=reduced.matches?(free?.8:0):Math.round(light.a*100)/100
        if(transform!==node.transform){
          node.g.setAttribute('transform',transform)
          node.transform=transform
        }
        if(alpha!==node.alpha){
          node.light.setAttribute('opacity',String(alpha))
          node.alpha=alpha
        }
      })
    }
    function tick(now:number){
      render(now)
      frame=requestAnimationFrame(tick)
    }
    tick(start)
    return ()=>cancelAnimationFrame(frame)
  }
  return {boxes:guests.slice(0,17),stalls:guests.slice(17),mount}
}

