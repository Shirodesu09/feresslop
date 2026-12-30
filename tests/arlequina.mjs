// Exercise the exported skeleton without a GPU or a round.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {TextureAtlas,AtlasAttachmentLoader,SkeletonJson,Skeleton,MeshAttachment,Physics,MixFrom} from '@esotericsoftware/spine-core'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const atlas=new TextureAtlas(read('public/sprites/arlequina.atlas'))
const source=read('artwork/arlequina/Arlequina.json')
assert.equal(source,read('public/sprites/arlequina.json'))
const data=new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(JSON.parse(source))
const lady=new Skeleton(data)
const grips=new Set(),faces=new Set()
const bone=n=>lady.findBone(n).appliedPose
let poses=0
for(const clip of data.animations){
  const samples=Math.ceil(60*clip.duration)
  for(let i=0;i<=samples;i++){
    const t=clip.duration*i/samples
    lady.setupPose()
    clip.apply(lady,-1,t,false,null,1,MixFrom.current,true,false,false)
    lady.updateWorldTransform(Physics.none)
    poses++
    const grip=lady.findSlot('gesture').pose.attachment.name
    grips.add(grip)
    assert.equal(lady.findSlot('portrait').pose.attachment.name,'repose')
    faces.add(lady.findSlot('smile').pose.attachment?.name??'repose')
    if(clip.name==='blood-lash'){
      if(t>.05&&t<.12)assert.equal(grip,'cup')
      if(t>.125&&t<.245)assert.equal(grip,'clench')
      if(t>.25&&t<.33)assert.equal(grip,'unfurl')
      if(t>.34&&t<=1)assert.equal(grip,'command')
      if(t>.46&&t<.64)assert.ok(bone('point').worldX>475,'must reach towards the reels')
    }
    for(const [parent,child,expected] of [['shoulder','elbow',Math.hypot(131,227)],['elbow','wrist',Math.hypot(121,150)]]){
      const a=bone(parent),b=bone(child)
      assert.ok(Math.abs(Math.hypot(a.worldX-b.worldX,a.worldY-b.worldY)-expected)<.01)
    }
    for(const slot of lady.slots){
      const attachment=slot.pose.attachment
      if(!(attachment instanceof MeshAttachment))continue
      const vertices=new Float32Array(attachment.worldVerticesLength)
      attachment.computeWorldVertices(lady,slot,0,vertices.length,vertices,0,2)
      assert.ok(vertices.every(Number.isFinite))
      if(attachment.name==='brocade'){
        // Both boot soles are in the fixed lower band of the costume.
        for(let k=0;k<vertices.length;k+=2){
          const [u,v]=[attachment.regionUVs[k],attachment.regionUVs[k+1]]
          if(v<.94||u<.25)continue
          assert.ok(Math.abs(vertices[k]-(701*u-400))<.12)
          assert.ok(Math.abs(vertices[k+1]-(1075-1095*v))<.12)
        }
      }
    }
  }
}
assert.deepEqual(grips,new Set(['offer','cup','clench','unfurl','command']))
assert.deepEqual(faces,new Set(['repose','triumph']))
console.log(poses,'poses checked in',data.animations.map(a=>a.name).join(', '))
