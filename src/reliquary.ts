import {Texture} from 'pixi.js'
import {AtlasAttachmentLoader,MixFrom,SkeletonJson,Spine,SpineTexture,TextureAtlas,type SkeletonData} from '@esotericsoftware/spine-pixi-v8'
import atlasText from '../artwork/reliquary/reliquary.atlas?raw'
import plate from '../artwork/reliquary/reliquary.webp?url'
import insect from '../artwork/reliquary/Moth.json'
import crystal from '../artwork/reliquary/Tear.json'

export type Relics={moth:SkeletonData,tear:SkeletonData}
let pending:Promise<Relics>|undefined
export function loadRelics(){
  return pending??=readRelics()
}
async function readRelics(){
  // Vite inlines the page for offline rehearsal and hashes it in the game.
  const image=new Image()
  image.src=plate
  await image.decode()
  const atlas=new TextureAtlas(atlasText)
  atlas.pages[0].setTexture(SpineTexture.from(Texture.from(image).source))
  const reader=new SkeletonJson(new AtlasAttachmentLoader(atlas))
  return {moth:reader.readSkeletonData(insect),tear:reader.readSkeletonData(crystal)}
}
export function makeMoth(data:Relics){
  const view=new Spine({skeletonData:data.moth,autoUpdate:false})
  const rig=view.skeleton
  const flap=data.moth.findAnimation('flutter')!
  const beads=['train-L-bead','train-R-bead'].map(name=>rig.findBone(name)!.appliedPose)
  const wings=['fan-L','fan-R','train-L','train-R'].map(name=>rig.findBone(name)!.pose)
  function sample(seconds:number,strength:number,bank=0){
    flap.apply(rig,-1,seconds,true,null,strength,MixFrom.setup,false,false,false)
    for(const [i,wing] of wings.entries())wing.scaleX*=1+(i%2?-1:1)*bank*.31
    view.update(0)
  }
  return {view,sample,beads,wings:['train-L','train-R','fan-L','fan-R'].map(n=>rig.findBone(n)!.appliedPose)}
}
