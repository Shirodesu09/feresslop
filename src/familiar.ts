import {Container,Graphics} from 'pixi.js'
import {MixFrom,Spine} from '@esotericsoftware/spine-pixi-v8'
import {makeMoth,type Relics} from './reliquary'

const red=0xf50b2b,bone=0xffe1ab
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))

export function createRuby(actor:Container,data:Relics){
  const view=new Spine({skeletonData:data.tear,autoUpdate:false})
  const breathe=data.tear.findAnimation('breathe')!
  const spark=view.skeleton.findBone('spark')!.appliedPose
  const flare=new Graphics().poly([0,-15,2,-2,12,0,2,2,0,15,-2,2,-12,0,-2,-2]).fill(0xfff6dd)
  flare.blendMode='add'
  actor.addChild(view,flare)
  return (x:number,y:number,size:number,time:number,quiet:boolean)=>{
    view.visible=flare.visible=size>.005
    if(!view.visible)return
    breathe.apply(view.skeleton,-1,quiet?0:time,true,null,1,MixFrom.setup,false,false,false)
    view.position.set(x,y)
    view.scale.set(size)
    view.update(0)
    flare.position.set(x+spark.worldX*size,y+spark.worldY*size)
    flare.scale.set(spark.scaleX*size)
    flare.rotation=.24
  }
}

export function createFamiliar(actor:Container,data:Relics){
  const moth=makeMoth(data)
  const motes=Array.from({length:10},(_,i)=>{
    const fleck=new Graphics().poly([0,-7,3,0,0,7,-3,0]).fill(i%3===0?bone:red)
    actor.addChild(fleck)
    return fleck
  })
  actor.addChild(moth.view)
  const x=(p:number)=>Math.sin(Math.PI*p)*(-51+83*Math.sin(p*6.28))
  const y=(p:number)=>-Math.sin(Math.PI*p)*(153+32*Math.sin(p*9.42+.5))
  return (t:number,hx:number,hy:number,presence:number)=>{
    const p=clamp((t-1.72)/3.32)
    const amount=ease(p/.082)*ease((1-p)/.13)*presence
    moth.view.visible=amount>.001
    if(!moth.view.visible){
      for(const speck of motes)speck.visible=false
      return 0
    }
    const bank=.41*Math.sin(6.28*p-1.6)
    moth.view.position.set(hx+x(p),hy+y(p))
    moth.view.rotation=bank
    moth.view.scale.set(.67*amount*(1+.09*Math.sin(8*p)))
    moth.sample(t+.064*Math.sin(t*4),.94,bank)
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
