import {Container,Graphics,MeshPlane,Texture} from 'pixi.js'

// The clear space between the feather tips and the glove is only seven
// pixels at its narrowest. Keep this boundary in original print coordinates.
const outline='M724 456L741 438L756 424L767 407L782 391L792 371L800 348L805 269L863 269L868 285L927 285L931 257L1016 257L1016 556L737 556Q683 527 724 456Z'
function surface(width:number,height:number){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  return canvas.getContext('2d')!
}

// Separate the existing engraving once during loading. The body includes
// a dark rounded elbow underneath the cuff so there is no gap at full bend.
export function splitCostume(skin:Texture){
  const body=surface(1024,1536),arm=surface(320,320)
  const image=skin.source.resource as CanvasImageSource
  body.drawImage(image,0,0)
  const cut=new Path2D(outline)
  arm.translate(-688,-240)
  arm.clip(cut)
  arm.drawImage(image,0,0)
  body.globalCompositeOperation='destination-out'
  body.fill(cut)
  body.globalCompositeOperation='destination-over'
  body.beginPath()
  body.ellipse(735,500,44,46,.12,0,2*Math.PI)
  body.fillStyle='#100b0b'
  body.fill()
  body.lineWidth=4
  body.strokeStyle='#21140f'
  body.stroke()
  return {body:Texture.from(body.canvas,true),arm:Texture.from(arm.canvas,true)}
}

const ink=0x10080c,bone=0xffdfaf,red=0xdc0620
function handFan(){
  const fan=new Container()
  const leaves=Array.from({length:13},(_,i)=>{
    const g=new Graphics()
    const r=178+(i%2)*4
    g.moveTo(0,2).lineTo(-18,-r+9).quadraticCurveTo(-1,-r-19,18,-r+9)
      .closePath().fill(ink).stroke({color:ink,width:2})
    g.moveTo(0,-28).lineTo(-15,-r+12).quadraticCurveTo(-3,-r-9,15,-r+12)
      .lineTo(0,-29).fill(i%2?0x95091c:red)
    g.moveTo(0,-28).lineTo(0,-r+7).lineTo(15,-r+12).closePath().fill({color:ink,alpha:.37})
    g.moveTo(-16,-r+14).quadraticCurveTo(0,-r-9,16,-r+14).stroke({width:2,color:bone})
    g.moveTo(-12,-r+38).quadraticCurveTo(0,-r+19,12,-r+38).stroke({width:4,color:ink})
    g.poly([0,-r+7,7,-r+20,0,-r+32,-7,-r+20]).fill(ink)
    g.poly([0,-r+12,3,-r+20,0,-r+26,-3,-r+20]).fill(bone)
    g.moveTo(-10,-124).lineTo(0,-85).lineTo(10,-124).quadraticCurveTo(0,-112,-10,-124).fill(ink)
    g.moveTo(0,13).lineTo(-11,-129).stroke({width:4,color:ink})
    g.moveTo(0,10).lineTo(-11,-129).stroke({width:1.5,color:bone})
    fan.addChild(g)
    return g
  })
  const guard=new Graphics().circle(0,0,10).fill(ink).stroke({width:2,color:bone})
    .poly([0,-7,5,0,0,7,-5,0]).fill(red)
  fan.addChild(guard)
  return {fan,leaves}
}

const smooth=(x:number)=>{
  const u=Math.max(0,Math.min(x,1))
  return u*u*(3-2*u)
}

// Separate elbow and wrist rotations compose in local space. The palm,
// fingers, fan pin and projectile origin share the same joint transform.
export function glove(texture:Texture){
  const limb=new MeshPlane({texture,verticesX:41,verticesY:41})
  const geometry=limb.geometry
  const pos=geometry.getBuffer('aPosition')
  const points=pos.data as Float32Array,rest=points.slice()
  const weights=Array.from({length:points.length/2},(_,i)=>{
    const x=rest[i*2]+688,y=rest[i*2+1]+240
    return {x:x-744,y:y-498,wrist:smooth((374-y+(x-841)*.19)/54),
      fingers:smooth((x-889)/75),thumb:smooth((320-y)/23)*smooth((x-866)/42)*smooth((922-x)/13)}
  })
  const {fan,leaves}=handFan()
  const palm={x:0,y:0}
  function move(ex:number,ey:number,angle:number,wrist:number,curl:number,open:number,t:number){
    const a=Math.cos(angle),b=Math.sin(angle),c=Math.cos(wrist)-1,d=Math.sin(wrist)
    for(let i=0;i<weights.length;i++){
      const w=weights[i]
      const x=w.x-96,y=w.y+155
      const dx=w.x+w.wrist*(x*c-y*d)-w.fingers*6*curl
      const dy=w.y+w.wrist*(y*c+x*d)+curl*(w.fingers*19-w.thumb*9)
      points[2*i]=ex+dx*a-dy*b
      points[2*i+1]=ey+dy*a+dx*b
    }
    pos.update()
    const ax=150+54*c+24*d,ay=-179-24*c+54*d
    palm.x=ex+ax*a-ay*b
    palm.y=ey+ax*b+ay*a
    fan.visible=open>.002
    if(fan.visible){
      fan.position.set(palm.x-7,palm.y-6)
      fan.rotation=-.64+.12*Math.sin(8.4*t)+.18*(angle+wrist)
      fan.scale.set(.74+.26*open)
      fan.alpha=smooth(open*4)
      for(let i=0;i<leaves.length;i++){
        const f=smooth(open*1.21-i*.017)
        leaves[i].rotation=-.96+i*.155*f
      }
    }
    return palm
  }
  return {limb,fan,move,dispose(){geometry.destroy();texture.destroy(true)}}
}
