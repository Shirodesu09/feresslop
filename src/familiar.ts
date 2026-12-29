import {Container, Graphics, MeshPlane, Rectangle, Sprite, Texture} from 'pixi.js'

// The drop is separated from the fingertips by transparent pixels. Remove
// exactly those grid faces and reuse their UV rectangle as a rigid prop.
export function detachDrop(mesh:MeshPlane,skin:Texture){
  const frame=new Rectangle(864,168,64,120)
  const geo=mesh.geometry, indices=geo.indices, xy=geo.positions
  const keep:number[]=[]
  for(let i=0;i<indices.length;i+=3){
    const a=2*indices[i],b=2*indices[i+1],c=2*indices[i+2]
    if(!frame.contains((xy[a]+xy[b]+xy[c])/3,(xy[a+1]+xy[b+1]+xy[c+1])/3))
      keep.push(indices[i],indices[i+1],indices[i+2])
  }
  geo.indices=new Uint32Array(keep)
  const drop=new Sprite(new Texture({source:skin.source,frame}))
  drop.anchor.set(36/64,85/120)
  return drop
}

const wine=0x620317, red=0xf50b2b, bone=0xffe1ab, black=0x14050b
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))

// Fore- and hindwings hinge independently. Their narrow foreshortened
// silhouettes pass through the upstroke at slightly different times.
function wings(side:number){
  const pair=new Container()
  pair.scale.x=side
  const fore=new Graphics(),hind=new Graphics()
  pair.addChild(hind,fore)
  hind.moveTo(1,0).bezierCurveTo(42,-16,67,8,45,24)
    .quadraticCurveTo(33,33,42,58).quadraticCurveTo(16,39,15,25)
    .quadraticCurveTo(1,27,1,0).fill(wine).stroke({width:3,color:bone})
  hind.moveTo(5,3).lineTo(46,5).lineTo(24,15).lineTo(36,42).closePath().fill(red)
  hind.ellipse(28,12,7,5).fill(black).circle(29,11,2.5).fill(bone)
  fore.moveTo(2,5).bezierCurveTo(8,-29,47,-51,83,-51)
    .quadraticCurveTo(79,-28,68,-21).lineTo(72,-17).lineTo(56,-5)
    .quadraticCurveTo(48,9,3,8).closePath().fill(black).stroke({width:3,color:bone})
  fore.moveTo(6,2).quadraticCurveTo(26,-33,76,-47).lineTo(56,-24)
    .lineTo(62,-23).lineTo(44,-10).lineTo(47,-7).lineTo(6,4).fill(red)
  fore.moveTo(8,2).lineTo(58,-34).lineTo(24,-6).lineTo(53,-14).stroke({width:2,color:wine})
  fore.circle(41,-16,9).fill(black).circle(41,-16,6).fill(bone).ellipse(42,-16,3,5).fill(wine)
  fore.moveTo(63,-28).lineTo(71,-39).lineTo(68,-29).fill(bone)
  return {pair,fore,hind}
}

export function createFamiliar(actor:Container){
  const moth=new Container()
  const left=wings(-1),right=wings(1)
  const body=new Graphics()
  body.ellipse(0,6,5,16).fill(black).stroke({color:bone,width:2})
    .circle(0,-6,7).fill(bone).poly([0,-10,4,-5,0,1,-4,-5]).fill(wine)
  for(const side of [-1,1])body.moveTo(side*2,-9).quadraticCurveTo(side*5,-27,side*16,-25).stroke({width:2,color:bone})
  moth.addChild(left.pair,right.pair,body)
  const motes=Array.from({length:10},(_,i)=>{
    const fleck=new Graphics().poly([0,-7,3,0,0,7,-3,0]).fill(i%3===0?bone:red)
    actor.addChild(fleck)
    return fleck
  })
  actor.addChild(moth)
  const x=(p:number)=>Math.sin(Math.PI*p)*(-51+83*Math.sin(p*6.28))
  const y=(p:number)=>-Math.sin(Math.PI*p)*(153+32*Math.sin(p*9.42+.5))
  return (t:number,hx:number,hy:number,presence:number)=>{
    const p=clamp((t-1.72)/3.32)
    const amount=ease(p/.082)*ease((1-p)/.13)*presence
    moth.visible=amount>.001
    if(!moth.visible){
      for(const speck of motes)speck.visible=false
      return 0
    }
    const beat=t*25+1.8*Math.sin(t*4)
    const bank=.45*Math.sin(6.28*p-1.6)
    moth.position.set(hx+x(p),hy+y(p)+5*Math.sin(beat))
    moth.rotation=bank
    moth.scale.set(amount*(1+.09*Math.sin(8*p)))
    for(const wing of [left,right]){
      const side=wing===left?-1:1
      wing.fore.scale.x=(.6+.4*Math.sin(beat))*(1-side*bank*.4)
      wing.hind.scale.x=(.67+.33*Math.sin(beat-.77))*(1-side*bank*.4)
      wing.fore.rotation=.19*Math.cos(beat)
      wing.hind.rotation=.28*Math.cos(beat-.72)
    }
    for(let i=0;i<motes.length;i++){
      const spark=motes[i],age=(p*6+i*.39)%1,q=Math.max(0,p-age*.15)
      spark.visible=true
      spark.position.set(hx+x(q)+Math.cos(i*2)*age*44,hy+y(q)+66*age*age)
      spark.rotation=i+age*3
      spark.alpha=amount*(1-age)*.9
      spark.scale.set(.4+age*.5)
    }
    return amount
  }
}
