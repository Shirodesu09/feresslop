import {Container,Sprite,Texture} from 'pixi.js'
import {premiumActors} from './premiumActor'
import atlas from '../artwork/concepts/concepts.atlas?raw'
import pageUrl from '../artwork/concepts/concepts.webp?url'
import stripUrl from '../artwork/concepts/strip.webp?url'
import ovation from '../artwork/concepts/Last Ovation.json'
import choir from '../artwork/concepts/Wailing Choir.json'
import bell from '../artwork/concepts/Heart Bell.json'
import fan from '../artwork/concepts/Widow’s Fan.json'

async function image(url:string){
  const img=new Image()
  img.src=url
  await img.decode()
  return img
}

// The comparison has its own texture. Its lower rows and all the live
// game's textures are left untouched when switching between designs.
export async function loadPremiumPreview(original:Texture){
  const [page,strip]=await Promise.all([image(pageUrl),image(stripUrl)])
  const cast=premiumActors(page,atlas,[ovation,choir,bell,fan])
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=960
  const ctx=canvas.getContext('2d')!
  const source=original.source.resource as CanvasImageSource
  ctx.drawImage(source,0,0)
  const sheet=Texture.from(canvas,true)
  let enabled=false
  function select(active:boolean){
    enabled=active
    ctx.clearRect(0,0,1280,320)
    ctx.drawImage(active?strip:source,0,0,1280,320,0,0,1280,320)
    sheet.source.update()
  }
  select(true)

  function attach(reel:Container,icon:Sprite,index:number){
    let actor:ReturnType<typeof cast.actor>|undefined
    let current=-1
    return (id:number,age:number,inspectAge:number,landAge:number,hitAge:number,rest:boolean,quiet:boolean)=>{
      if(actor)actor.group.visible=false
      if(!enabled||id<0||id>3||quiet||icon.alpha<.05)return false
      // Rest poses come from the same artwork packed into the outgoing
      // reel strip. Never animate the departing copy or a hidden cell.
      const inspect=rest&&inspectAge>=0&&inspectAge<1800
      const landed=!rest&&landAge>=0&&landAge<760
      const won=hitAge>=0&&hitAge<970
      const cycle=(age+index*2711)%(8000+index%4*521)
      if(!inspect&&!won&&!landed&&(!rest||cycle>2770))return true
      if(!actor||current!==id){
        actor?.group.destroy({children:true})
        actor=cast.actor(id)
        current=id
        reel.addChild(actor.group)
      }
      const {group,sample}=actor
      const t=won?hitAge/970:inspect?inspectAge/1800:landed?landAge/760:cycle/2770
      sample(t*2.8,won||inspect?1:landed?.45:.64)
      group.visible=true
      group.position.copyFrom(icon.position)
      group.rotation=icon.rotation
      group.scale.set(icon.scale.x*320/700,icon.scale.y*320/700)
      group.alpha=icon.alpha
      group.zIndex=icon.zIndex+.25
      icon.visible=false
      return true
    }
  }
  return {sheet,select,attach,destroy(){cast.destroy();sheet.destroy(true)}}
}
export type PremiumPreview=Awaited<ReturnType<typeof loadPremiumPreview>>
