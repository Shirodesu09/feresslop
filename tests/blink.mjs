// Render the actual Spine track at facial scale, independent of the stage
// camera. The cornea, brow and tear stay on the same base drawing.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const path=file=>fileURLToPath(new URL('../public/sprites/arlequina.'+file,import.meta.url))
const bundle=await build({stdin:{contents:`
  export {Application,Texture} from 'pixi.js'
  export {Spine,SpineTexture,SkeletonJson,TextureAtlas,AtlasAttachmentLoader,MixFrom} from '@esotericsoftware/spine-pixi-v8'
`,resolveDir:fileURLToPath(new URL('..',import.meta.url))},bundle:true,write:false,format:'iife',globalName:'api'})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1200,height:550}})
  await page.setContent('<body style="background:#10060b;margin:0">')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  const readings=await page.evaluate(async ({atlasSource,source,base64})=>{
    const app=new api.Application()
    const img=new Image()
    img.src='data:image/webp;base64,'+base64
    await Promise.all([img.decode(),app.init({width:1200,height:550,backgroundAlpha:0,autoStart:false})])
    const atlas=new api.TextureAtlas(atlasSource)
    atlas.pages[0].setTexture(api.SpineTexture.from(api.Texture.from(img).source))
    const data=new api.SkeletonJson(new api.AtlasAttachmentLoader(atlas)).readSkeletonData(source)
    const strip=document.createElement('canvas')
    strip.width=1200;strip.height=550
    const ctx=strip.getContext('2d')
    document.body.appendChild(strip)
    const face=app.stage.addChild(new api.Spine({skeletonData:data,autoUpdate:false}))
    face.scale.set(3)
    face.position.set(172,(1500-24)*3+114)
    const readings=[]
    for(const [i,t] of [0,.023,.047,.063,.085,.108,.131,.154,.18,.24].entries()){
      const sk=face.skeleton
      sk.setupPose()
      data.findAnimation('blink').apply(sk,-1,t,false,null,1,api.MixFrom.setup,false,false,false)
      face.update(0)
      app.render()
      const x=i%5*240,y=i<5?0:275
      ctx.drawImage(app.canvas,50,0,240,275,x,y,240,275)
      // Measure the irises separately, above the permanent red cheek tear.
      const red=(dx,dy,w,h)=>{
        const pixels=ctx.getImageData(x+dx,y+dy,w,h).data
        let n=0
        for(let j=0;j<pixels.length;j+=4)if(pixels[j]>145&&pixels[j+1]<55&&pixels[j+2]<70)n++
        return n
      }
      readings.push({t,near:red(40,82,45,31),far:red(181,145,39,38),
        base:sk.findSlot('lids').pose.attachment.name,scale:sk.findBone('eyes').pose.scaleY})
    }
    return readings
  },{source:JSON.parse(readFileSync(path('json'))),atlasSource:readFileSync(path('atlas'),'utf8'),base64:readFileSync(path('webp')).toString('base64')})
  mkdirSync('tests/idle-frames',{recursive:true})
  await page.screenshot({path:'tests/idle-frames/blink.png'})
  assert.ok(readings.every(r=>r.base==='gaze'&&r.scale===1))
  for(const side of ['near','far']){
    const red=readings.map(r=>r[side])
    console.log(side,red)
    assert.ok(red[0]>50&&red[4]<red[0]*.05)
    assert.ok(red[1]<red[0]&&red[1]>red[4]&&red[8]>red[4]&&red[8]<red[0])
    assert.equal(red[0],red.at(-1))
  }
}finally{await browser.close()}
