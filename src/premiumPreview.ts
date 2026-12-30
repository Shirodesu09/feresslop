import {Assets,Container,Rectangle,Sprite,Texture} from 'pixi.js'
import manifest from '../artwork/masquerade/symbols.json'

const {columns,frames,frameMs,padding,size,symbols}=manifest
const pitch=size+2*padding

// All copies of a symbol share the same 60 frames. Elapsed time selects
// the frame even when a slow device skips a tick or a tab was hidden.
async function loadLoop(file:string){
  const page=await Assets.load<Texture>('/sprites/'+file+'-frames.webp')
  return Array.from({length:frames},(_,i)=>new Texture({
    source:page.source,
    frame:new Rectangle(i%columns*pitch+padding,Math.floor(i/columns)*pitch+padding,size,size)
  }))
}

export async function loadPremiumSet(original:Texture){
  const [strip,loops]=await Promise.all([
    Assets.load<Texture>('/sprites/masquerade-strip.webp'),
    Promise.all(symbols.map(s=>loadLoop(s.file)))
  ])
  // Plain reel sprites, shattering triangles, and reduced motion all use
  // this same registered sheet. Keep the original immutable for comparison.
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=960
  const ctx=canvas.getContext('2d')!
  const source=original.source.resource as CanvasImageSource
  ctx.drawImage(source,0,0)
  const sheet=Texture.from(canvas,true)
  let enabled=true
  function select(active:boolean){
    enabled=active
    ctx.clearRect(0,0,1280,320)
    const top=active?strip.source.resource as CanvasImageSource:source
    ctx.drawImage(top,0,0,1280,320,0,0,1280,320)
    sheet.source.update()
  }
  select(true)

  function attach(reel:Container,icon:Sprite){
    const view=new Sprite(loops[0][0])
    view.anchor.set(.5)
    view.visible=false
    reel.addChild(view)
    return (id:number,age:number,quiet:boolean)=>{
      view.visible=false
      if(!enabled||id<0||id>=loops.length)return false
      if(quiet||icon.alpha<.05)return true
      view.texture=loops[id][Math.floor(age/frameMs)%frames]
      view.position.copyFrom(icon.position)
      view.rotation=icon.rotation
      view.scale.set(icon.scale.x*320/size,icon.scale.y*320/size)
      view.alpha=icon.alpha
      view.zIndex=icon.zIndex+.25
      view.visible=true
      icon.visible=false
      return true
    }
  }
  function destroy(){
    for(const loop of loops)for(const frame of loop)frame.destroy()
    sheet.destroy(true)
  }
  return {sheet,select,attach,destroy}
}
export type PremiumSet=Awaited<ReturnType<typeof loadPremiumSet>>
