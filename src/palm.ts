import {Container,Graphics} from 'pixi.js'
import type {reaction} from './reactions'

const black=0x110508,bone=0xffedd1,ruby=0xf40621,gold=0xffbc65
// Immobile vector paths. Animate joints, not path tessellation.
export function createPalm(actor:Container){
  const eye=new Container(),crown=new Container()
  const lid=new Graphics()
  lid.moveTo(-74,0).quadraticCurveTo(-3,-69,74,-6)
    .quadraticCurveTo(7,68,-74,0).fill(black).stroke({color:ruby,width:6})
  lid.moveTo(-62,-1).quadraticCurveTo(4,-54,63,-5)
    .quadraticCurveTo(0,49,-62,-1).fill(bone)
  const pupil=new Graphics().circle(0,0,22).fill(ruby).stroke({color:black,width:3})
    .ellipse(0,0,7,19).fill(black).circle(-7,-9,4.7).fill(bone)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(15+i*13),y=-32+i*4
      lid.poly([x-4,y+5,x+s*(6+i*2),y-16+(i%2)*9,x+5,y+7]).fill(ruby)
    }
  }
  eye.addChild(lid,pupil)
  const crest=new Graphics()
  crest.moveTo(-57,22).lineTo(-78,-32).quadraticCurveTo(-32,15,-32,-31)
    .quadraticCurveTo(-13,0,0,-57).quadraticCurveTo(13,0,32,-31)
    .quadraticCurveTo(32,15,78,-32).lineTo(57,22)
    .quadraticCurveTo(0,11,-57,22).fill(black).stroke({color:gold,width:6,join:'round'})
  crest.moveTo(-57,34).quadraticCurveTo(0,24,57,34).stroke({color:bone,width:6})
  crest.poly([0,-38,13,-7,0,13,-13,-7]).fill(ruby).stroke({color:bone,width:2})
  for(const side of [-1,1]){
    crest.circle(36*side,5,6).fill(ruby)
    crest.circle(77*side,-37,6).fill(bone)
  }
  crown.addChild(crest)
  const trails=Array.from({length:12},(_,i)=>{
    const dot=new Graphics().moveTo(0,-10).quadraticCurveTo(2,-4,4,1)
      .bezierCurveTo(7,11,-7,11,-4,1).closePath().fill(i%4?ruby:bone)
    actor.addChild(dot)
    return dot
  })
  actor.addChild(eye,crown)
  return (c:ReturnType<typeof reaction>,x:number,y:number,look:number,now:number)=>{
    const t=c.age
    const open=c.eye*(1+.25*c.surprise)
    eye.visible=open>.001
    if(eye.visible){
      eye.position.set(x,y-9)
      eye.scale.set(open,open*(1+.08*Math.sin(now*4)))
      eye.rotation=-.1+.06*Math.sin(t*3)
      pupil.x=look*37-6
    }
    crown.visible=c.crown>0
    if(crown.visible){
      crown.position.set(x,y-12+Math.sin(4*t)*6)
      crown.scale.set((.74+.065*(c.rank||3))*(c.crown+.19*c.hit))
      crown.rotation=.12*Math.sin(now*3)-.25*c.hit
    }
    const pull=c.hook+Math.max(0,c.recoil)
    const force=Math.max(c.surprise,c.hit,pull)
    for(let i=0;i<trails.length;i++){
      const dot=trails[i]
      const f=(i/12+.17*t)%1, angle=6.283*f+now
      dot.visible=force>.025
      if(!dot.visible)continue
      const distance=38+65*((i*5)%12)/12+26*(1-force)
      const dx=distance*Math.cos(angle),dy=distance*Math.sin(angle)
      dot.position.set(x+dx,y-9+dy*(pull>.01?.52:.87))
      dot.scale.set(.62+.6*force,1+force*.62)
      dot.rotation=angle+1.57
      dot.alpha=Math.min(1,force*1.5)
    }
    return Math.min(1,Math.max(open,c.crown))
  }
}
