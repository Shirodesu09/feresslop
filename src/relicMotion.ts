import {Container,Rectangle,Sprite,Texture} from 'pixi.js'
import {createLiquidInk} from './liquidInk'
import {createBloodMotion} from './bloodMotion'
import {createWildMotion} from './wildMotion'

const tau=Math.PI*2
const clamp=(n:number)=>Math.min(1,Math.max(0,n))
const bell=(p:number)=>Math.sin(Math.PI*clamp(p))**2
const pulse=(p:number)=>bell(p/.31)+.58*bell((p-.32)/.44)

// All coordinates below refer to a single 320px print in gallery-relics.
// Build one small secondary atlas. No per-cell masks, filters or redraws.
function engravings(image:CanvasImageSource){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=424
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
  // Trace around the antennae, skull and abdomen. Wings overlap the black
  // contour under the thorax, so a folded wing leaves no bright seam.
  const moth=[
    'M0 0H91L104 58L141 107L154 133L149 197L130 253L130 318H0Z',
    'M320 0H226L215 58L174 107L163 133L168 197L188 253L188 318H320Z',
    'M97 49L113 48L159 96L202 48L219 52L205 78L180 106L183 139L174 174L171 206L184 233L157 252L131 230L145 204L140 170L131 139L135 106L113 76Z'
  ].map((path,i)=>tile(i*324,0,320,320,()=>{
    g.clip(new Path2D(path))
    g.drawImage(image,320,0,320,320,0,0,320,320)
  }))
  const star=tile(0,324,96,96,()=>{
    const glow=g.createRadialGradient(48,48,0,48,48,46)
    glow.addColorStop(0,'#fffccd')
    glow.addColorStop(.34,'#ffa34680')
    glow.addColorStop(1,'#ff340000')
    g.fillStyle=glow
    g.fillRect(0,0,96,96)
    shape('#fff6d4','M48 2Q50 44 88 48Q51 51 48 94Q44 51 8 48Q45 44 48 2')
  })
  const ripple=tile(125,324,154,44,()=>{
    shape('#ffe8cc','M6 22Q7 2 94 7Q17 8 13 22Q9 31 70 34Q7 36 6 22M107 8Q166 18 126 30Q146 18 107 8')
    shape('#ff0719','M19 25Q8 8 103 11Q20 12 19 25M37 37Q112 38 148 25Q127 42 37 37')
  })
  const iris=tile(543,324,56,56,()=>{
    g.fillStyle='#070102'
    g.beginPath();g.arc(28,28,20,0,tau);g.fill()
    g.fillStyle='#fff8d9'
    g.beginPath();g.arc(34,20,5.5,0,tau);g.fill()
    g.beginPath();g.arc(22,33,2,0,tau);g.fill()
  })
  const ruby=tile(603,324,38,62,()=>{
    shape('#fc0f21','M19 3L36 31L19 59L2 31Z')
    shape('#fff1ca','M19 6L18 31L6 31ZM21 32L33 30L20 52Z')
  })
  return {moth,star,ripple,iris,ruby,destroy(){
    frames.forEach(t=>t.destroy())
    base.destroy(true)
  }}
}

export function createRelicMotion(sheet:Texture){
  const blood=createBloodMotion(sheet)
  const art=engravings(blood.image)
  const mask=createWildMotion(blood.image)
  const ink=createLiquidInk(sheet)
  const epoch=performance.now()
  function attach(reel:Container,icon:Sprite,index:number){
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
      let fold=0
      used=0
      group.rotation=icon.rotation
      const replacement=blood.replacement(id)
      if(replacement&&(id===0||id===2||id===3)){
        icon.visible=false
        stamp(replacement,160,160,1,1)
      }
      switch(id){
        case 0: {
          stamp(art.ruby,162,139,.58,.56,energy)
          glint(95,153,bell(t/.60)*accent,.78)
          glint(162,139,energy,1.13)
          glint(227,153,bell((t-.4)/.60)*accent,.78)
          break
        }
        case 1: {
          // Wing hinges sit behind the skull. The fixed abdomen occludes
          // the wing roots, including when the wings fold edge-on.
          fold=(awake?.48:land?.24:.39)*pulse(t)
          const wing=1-fold
          icon.visible=false
          const sway=fold*12
          stamp(art.moth[0],149+11*wing,160-sway,wing,1,1,fold*.34)
          stamp(art.moth[1],170-10*wing,160-sway,wing,1,1,-fold*.34)
          stamp(art.moth[2],160,160-sway,1,1)
          glint(146,129-sway,energy,.34)
          glint(167,129-sway,energy,.34)
          break
        }
        case 2:
          glint(121,172,bell((t-.34)/.66)*accent,.82)
          break
        case 3:
          glint(97,32,bell(t/.58)*accent)
          glint(157+t*84,141+t*87,bell((t-.22)/.78)*accent,.84)
          break
        case 4:case 5:case 6:case 7:
          stamp(liquid(id,now,hitAge,rest?inspectAge:Infinity,now-landed),160,164,2,2)
          break
        case 8: {
          // The blood layers inherit this transform; the multiplier does not.
          icon.visible=false
          group.rotation+=mask.draw(stamp,index,age,now-landed,hitAge,rest?inspectAge:Infinity,merge)
          break
        }
        case 9:{
          const look=5*(bell(t/.53)-bell((t-.45)/.55))
          stamp(art.iris,169+look,125+2*energy,.90+energy*.20,.90+energy*.20)
          glint(176+look,119,energy,.61)
          break
        }
        case 10:
          stamp(art.ripple,158,203,clamp(t*1.2),clamp(t*1.2),energy)
          glint(113-7*lift,140+t*44,energy,.9)
          break
      }
      for(let j=used;j<sprites.length;j++)sprites[j].visible=false
      const wet=flow(id,now,energy,fold,awake||land||merge?energy:0)
      if(used||wet){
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
