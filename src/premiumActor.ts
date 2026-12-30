import {Container,Sprite,Texture} from 'pixi.js'
import {Spine,SpineTexture,TextureAtlas,SkeletonJson,AtlasAttachmentLoader,MixFrom} from '@esotericsoftware/spine-pixi-v8'
const pulse=(t:number,center:number,width:number)=>Math.exp(-(((t-center)/width)**2))
function lightTexture(star:boolean){
  const surface=document.createElement('canvas')
  surface.width=surface.height=192
  const ctx=surface.getContext('2d')!
  const g=ctx.createRadialGradient(96,96,0,96,96,96)
  g.addColorStop(0,star?'#ffedd8':'#ff572e')
  g.addColorStop(.28,star?'#ffc3a955':'#ff00287f')
  g.addColorStop(1,'#f7153900')
  ctx.fillStyle=g;ctx.fillRect(0,0,192,192)
  if(star){
    ctx.fillStyle='#fff2da'
    ctx.fill(new Path2D('M96 0Q101 90 186 96Q101 102 96 192Q90 102 6 96Q90 90 96 0'))
  }
  return Texture.from(surface)
}
// The study board and the offline gallery sample the same animation and
// bone-mounted lights. Only the clock and amount of motion differ.
export function premiumActors(image:HTMLImageElement,atlasSource:string,rigs:object[]){
  const atlas=new TextureAtlas(atlasSource)
  const source=Texture.from(image,true)
  atlas.pages[0].setTexture(SpineTexture.from(source.source))
  const parser=new SkeletonJson(new AtlasAttachmentLoader(atlas))
  const data=rigs.map(rig=>parser.readSkeletonData(rig))
  const flash=lightTexture(true),aura=lightTexture(false)
  function actor(i:number){
    const group=new Container()
    const spine=group.addChild(new Spine({skeletonData:data[i],autoUpdate:false}))
    const skeleton=spine.skeleton,clip=skeleton.data.animations[0]
    const cues:((t:number)=>void)[]=[]
    function light(joint:string,tex:Texture,x:number,y:number,size:number,times:number[],span:number){
      const node=group.addChild(new Sprite(tex))
      node.anchor.set(.5)
      node.blendMode='add'
      const bone=skeleton.findBone(joint)!
      cues.push(t=>{
        const a=Math.min(1,times.reduce((s,c)=>s+pulse(t,c,span),0))
        node.visible=a>.003
        if(!node.visible)return
        const p=bone.appliedPose
        node.position.set(p.worldX+p.a*x+p.b*y,p.worldY+p.c*x+p.d*y)
        node.alpha=a
        node.scale.set((.65+.35*a)*size/192)
        node.rotation=tex===flash?t*1.3:0
      })
    }
    if(i===0){
      light('ruby',aura,0,-17,270,[.57,.86,1.5],.105)
      light('bevel',flash,0,0,120,[.64,1.55],.13)
    }
    if(i===1){
      for(let j=0;j<3;j++){
        light('jaw'+j,aura,0,j===1?-34:-18,j===1?170:105,[.45+j*.25,1.63],.19)
        light('jaw'+j,flash,0,j===1?-46:-26,j===1?49:32,[.48+j*.25,1.68],.116)
      }
      light('root',aura,0,-254,148,[1.61],.19)
    }
    if(i===2){
      light('eye',aura,0,0,153,[.443,1.52],.115)
      light('eye',flash,5,7,65,[.464,1.54],.084)
      light('garnet',aura,0,-48,143,[.59,1.22,1.87],.142)
      light('facet',flash,0,0,77,[.631,1.29],.105)
      light('brooch',aura,0,0,146,[.95],.164)
      light('brooch',flash,-8,17,86,[.99],.114)
    }
    if(i===3){
      light('flower',aura,0,0,190,[.88,1.95],.18)
      for(let j=0;j<7;j++){
        const angle=(j-3)*.206
        light('pivot',flash,259*Math.sin(angle),259*Math.cos(angle),75,[.79+j*.061,1.88+j*.055],.079)
      }
    }
    function sample(t:number,weight=1){
      skeleton.setupPose()
      if(weight>0)clip.apply(skeleton,-1,t,false,null,weight,MixFrom.current,true,false,false)
      spine.update(0)
      cues.forEach(fn=>fn(t))
    }
    return {group,sample}
  }
  return {actor,destroy(){flash.destroy(true);aura.destroy(true);source.destroy(true)}}
}
