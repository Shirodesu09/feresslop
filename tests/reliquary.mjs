import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {AtlasAttachmentLoader,MixFrom,Physics,Skeleton,SkeletonJson,TextureAtlas} from '@esotericsoftware/spine-core'
import sharp from 'sharp'

const file=path=>new URL('../artwork/reliquary/'+path,import.meta.url)
const atlas=new TextureAtlas(readFileSync(file('reliquary.atlas'),'utf8'))
const parser=new SkeletonJson(new AtlasAttachmentLoader(atlas))
for(const name of ['Moth','Tear']){
  const data=parser.readSkeletonData(JSON.parse(readFileSync(file(name+'.json'))))
  const rig=new Skeleton(data),clip=data.animations[0]
  const samples=[]
  for(let i=0;i<=120;i++){
    clip.apply(rig,-1,i*clip.duration/120,false,null,1,MixFrom.setup,false,false,false)
    rig.updateWorldTransform(Physics.none)
    const joint=name=>rig.findBone(name).appliedPose
    if(name==='Moth'){
      const left=joint('train-L-bead'),right=joint('train-R-bead')
      assert.ok(Math.abs(left.worldX+right.worldX)<.001)
      assert.ok(Math.abs(left.worldY-right.worldY)<.001)
      assert.ok(Math.abs(right.worldY)<149)
      samples.push([right.worldX,joint('fan-L').scaleX,joint('train-L').scaleX])
    }else samples.push([joint('drop').rotation,joint('spark').worldX,joint('spark').worldY])
  }
  for(let j=0;j<3;j++){
    const values=samples.map(v=>v[j])
    assert.ok(Math.max(...values)-Math.min(...values)>.5)
    assert.ok(Math.abs(values[0]-values.at(-1))<.001)
  }
  console.log(name,clip.name,'121 poses, moving attachments and closed loop passed')
}
const tile=await sharp(readFileSync(new URL('../public/sprites/gallery-relics.webp',import.meta.url))).extract({left:320,top:0,width:320,height:320}).raw().toBuffer()
const still=await sharp(readFileSync(file('moth.png'))).raw().toBuffer()
assert.equal(still.length,tile.length)
for(let i=0;i<tile.length;i+=4){
  assert.equal(still[i+3],tile[i+3])
  if(still[i+3]===255)assert.equal(still.readUInt32BE(i),tile.readUInt32BE(i))
}
console.log('Paytable and fallback use the same butterfly as the reels')


