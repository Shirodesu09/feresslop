import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {AtlasAttachmentLoader,MeshAttachment,MixFrom,Physics,Skeleton,SkeletonJson,TextureAtlas} from '@esotericsoftware/spine-core'
import {sections} from '../artwork/audience/rows.mjs'

const read=file=>readFileSync(new URL('../artwork/audience/'+file,import.meta.url),'utf8')
const atlas=new TextureAtlas(read('Guests.atlas'))
const rig=new Skeleton(new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(read('Guests.json')))
const surfaces=rig.slots.filter(s=>s.pose.attachment instanceof MeshAttachment)
const eyes=rig.slots.filter(s=>s.data.attachmentName==='ember')
assert.equal(surfaces.length,sections.length)
assert.equal(rig.bones.length-1,68)
assert.equal(eyes.length,132)
const positions=new Map(),moving=new Set(),lit=new Set()
const buffers=surfaces.map(s=>new Float32Array(s.pose.attachment.worldVerticesLength))
for(const clip of rig.data.animations){
  for(let i=0;i<=92;i++){
    const t=i*.25
    rig.setupPose()
    clip.apply(rig,-1,t,false,null,1,MixFrom.setup,false,false,false)
    rig.updateWorldTransform(Physics.none)
    for(const bone of rig.bones.slice(1)){
      const p=bone.appliedPose
      if(!i)positions.set(bone,[p.worldX,p.worldY,p.rotation])
      const [x,y,a]=positions.get(bone)
      const d=Math.hypot(x-p.worldX,y-p.worldY)
      if(d>.08&&Math.abs(a-p.rotation)>.35)moving.add(bone)
      if(i===92)assert.ok(d<.003&&Math.abs(p.rotation-a)<.003,'seamless loop')
    }
    const active=eyes.filter(s=>s.pose.color.a>.4)
    if(clip.name==='vigil'){
      assert.ok(active.length<eyes.length/2)
      for(const eye of active)lit.add(eye)
    }else assert.ok(active.length>100)
    for(const [n,slot] of surfaces.entries()){
      const mesh=slot.pose.attachment,v=buffers[n]
      mesh.computeWorldVertices(rig,slot,0,v.length,v,0,2)
      const tri=mesh.triangles
      for(let j=0;j<tri.length;j+=3){
        const a=tri[j]*2,b=tri[j+1]*2,c=tri[j+2]*2
        const area=(v[b]-v[a])*(v[c+1]-v[a+1])-(v[c]-v[a])*(v[b+1]-v[a+1])
        assert.ok(area>0,'Folded triangle in '+slot.data.name)
      }
    }
  }
}
assert.equal(lit.size,eyes.length)
assert.equal(moving.size,68)
console.log(moving.size,'animated patrons,',lit.size,'eyes and both continuous loops verified')
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1300,height:740},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('../../outputs/Audience.html',import.meta.url).href)
  await page.locator('figure[data-take=vigil] canvas').waitFor()
  mkdirSync('tests/idle-frames',{recursive:true})
  const snap=name=>page.screenshot({path:'tests/idle-frames/company-'+name+'.png'})
  await snap('stalls')
  await page.locator('#curse').click()
  await page.locator('figure[data-take=curse]').waitFor()
  await page.waitForTimeout(1050)
  await snap('lit')
  for(const button of await page.locator('nav button').all()){
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'),'true')
  }
  await snap('loge')
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('figure[data-take=still-lit]').waitFor()
  await snap('portrait')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
