import {Container,Rectangle,Sprite,Texture} from 'pixi.js'
import {createLiquidInk} from './liquidInk'
import {makeMoth,type Relics} from './reliquary'
import {createBloodMotion} from './bloodMotion'
import {createWildMotion} from './wildMotion'
import type {PremiumPreview} from './premiumPreview'

const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const bell=(p:number)=>Math.sin(Math.PI*clamp(p))**2
const pulse=(p:number)=>bell(p/.31)+.58*bell((p-.32)/.44)

// All coordinates below refer to a single 320px print in gallery-relics.
// Build one small secondary atlas. No per-cell masks, filters or redraws.
function engravings(){
  const canvas=document.createElement('canvas')
  canvas.width=100
  canvas.height=100
  const g=canvas.getContext('2d')!
  const base=Texture.from(canvas,true)
  const frames:Texture[]=[]
  function tile(x:number,y:number,w:number,h:number,paint:()=>void){
    g.save()
    g.translate(x,y)
    g.beginPath()
    g.rect(0,0,w,h)
    g.clip()
    paint()
    g.restore()
    const tex=new Texture({source:base.source,frame:new Rectangle(x,y,w,h)})
    frames.push(tex)
    return tex
  }
  function shape(color:string,d:string){
    g.fillStyle=color
    g.fill(new Path2D(d))
  }
  const star=tile(0,0,96,96,()=>{
    const glow=g.createRadialGradient(48,48,0,48,48,46)
    glow.addColorStop(0,'#fffccd')
    glow.addColorStop(.34,'#ffa34680')
    glow.addColorStop(1,'#ff340000')
    g.fillStyle=glow
    g.fillRect(0,0,96,96)
    shape('#fff6d4','M48 2Q50 44 88 48Q51 51 48 94Q44 51 8 48Q45 44 48 2')
  })
  return {star,destroy(){
    frames.forEach(t=>t.destroy())
    base.destroy(true)
  }}
}

export function createRelicMotion(sheet:Texture,relics:Relics,preview?:PremiumPreview){
  const blood=createBloodMotion(sheet)
  const art=engravings()
  const mask=createWildMotion(sheet)
  const ink=createLiquidInk()
  const epoch=performance.now()
  function attach(reel:Container,icon:Sprite,index:number){
    const study=preview?.attach(reel,icon,index)
    const group=new Container()
    group.pivot.set(160,160)
    reel.addChild(group)
    const sprites=Array.from({length:13},()=>{
      const sprite=new Sprite(art.star)
      sprite.anchor.set(.5)
      group.addChild(sprite)
      return sprite
    })
    const liquid=ink.attach(index)
    const flow=blood.attach(group,index)
    let wild:ReturnType<typeof mask.attach>|undefined
    let moth:ReturnType<typeof makeMoth>|undefined
    let used=0,inspected=-Infinity,landed=-Infinity
    const period=4900+((index*683)%2137)
    const offset=((index*11+3)%18)/18*period
    function stamp(tex:Texture,x:number,y:number,sx:number,sy:number,opacity=1,angle=0){
      if(opacity<=.005)return
      const s=sprites[used++]
      s.texture=tex
      s.visible=true
      s.position.set(x,y)
      s.scale.set(sx,sy)
      s.rotation=angle
      s.alpha=opacity
    }
    function glint(x:number,y:number,amount:number,size=1){
      const r=amount*size*.67
      stamp(art.star,x,y,r,r,amount,.3*amount)
    }
    function pose(id:number,now:number,hitAge:number,rest:boolean,quiet:boolean,merge=0){
      icon.visible=true
      group.visible=false
      if(moth)moth.view.visible=false
      if(wild)wild.view.visible=false
      if(study?.(id,now-epoch,now-inspected,now-landed,hitAge,rest,quiet))return
      if(quiet||icon.alpha<.05)return
      const age=now-epoch
      const cycle=((age+offset)%period)/1250
      const inspectAge=now-inspected
      const hit=hitAge>=0&&hitAge<810
      const touched=rest&&inspectAge<970
      const landing=(now-landed)/530
      const land=!rest&&landing>=0&&landing<1
      const t=hit?hitAge/810:touched?inspectAge/970:land?landing:cycle
      const awake=hit||touched
      const accent=awake?1:land?.44:.68
      const lift=bell(t)
      const energy=Math.max(lift*accent,Math.abs(merge))
      let fold=0,swing=0
      used=0
      group.rotation=icon.rotation
      switch(id){
        case 0:
          glint(65,147,bell(t/.6)*accent,.68)
          glint(162,171,energy,.8)
          glint(255,143,bell((t-.4)/.6)*accent,.64)
          break
        case 1: {
          if(!moth){
            moth=makeMoth(relics)
            moth.view.position.set(160,160)
            group.addChildAt(moth.view,0)
          }
          icon.visible=false
          moth.view.visible=true
          const phase=clamp(t)*2
          const strength=(awake?.83:land?.55:.46)*(phase>1?.74:1)
          moth.sample(phase*.25,strength)
          fold=pulse(t)*strength
          glint(148,108,energy,.4)
          glint(172,108,energy,.4)
          break
        }
        case 2:
          icon.visible=false
          stamp(blood.chalice,160,160,1,1)
          glint(111,28,energy,.65)
          glint(157,88,bell((t-.22)/.68)*accent,.55)
          break
        case 3:
          glint(85,73,bell(t/.58)*accent,.69)
          glint(129+t*118,122+t*124,bell((t-.23)/.68)*accent,.57)
          break
        case 8: {
          if(!wild){
            wild=mask.attach()
            group.addChildAt(wild.view,0)
          }
          icon.visible=false
          wild.view.visible=true
          const reaction=wild.move(index,age,now-landed,hitAge,rest?inspectAge:Infinity,merge)
          swing=reaction.swing
          glint(119,153,reaction.react,.55)
          glint(202,153,reaction.react,.55)
          glint(159,55,energy,.7)
          break
        }
        case 9:
          glint(172,120,energy,.74)
          glint(159,58,energy,.62)
          break
        case 10:
          glint(141,145,energy,.74)
          break
      }
      const fluid=liquid(id,now,hitAge,rest?inspectAge:Infinity,now-landed,id===1?moth?.wings:undefined,swing)
      stamp(fluid,160,160,320/fluid.width,320/fluid.height)
      for(let j=used;j<sprites.length;j++)sprites[j].visible=false
      const wet=flow(id,now,energy,fold,awake||land||merge?energy:0,moth?.beads)
      if(used||wet||moth?.view.visible){
        group.visible=true
        group.alpha=icon.alpha
        group.position.copyFrom(icon.position)
        group.scale.copyFrom(icon.scale)
        group.zIndex=icon.zIndex+.25
      }
    }
    return {pose,inspect(){inspected=performance.now()},land(time:number){landed=time}}
  }
  return {attach,commit:ink.commit,destroy(){art.destroy();mask.destroy();ink.destroy();blood.destroy()}}
}
