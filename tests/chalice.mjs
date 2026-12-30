import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

// Sample the actual runtime textures, independently of game outcomes.
const {outputFiles}=await build({
  stdin:{contents:`export {createBloodMotion} from './bloodMotion'
    export {createLiquidInk} from './liquidInk'
    export {Texture} from 'pixi.js'`,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},
  bundle:true,write:false,format:'iife',globalName:'motion'
})
const sheet=readFileSync(new URL('../public/sprites/gallery-relics.webp',import.meta.url)).toString('base64')
const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:640}})
  await page.setContent('<body style="margin:0;background:#080507"><canvas width="1280" height="640"></canvas>')
  await page.addScriptTag({content:outputFiles[0].text})
  const output=process.env.CHALICE_PREVIEW
  const frames=[]
  if(output)await page.exposeFunction('saveChaliceFrame',png=>frames.push(Buffer.from(png,'base64')))
  const stats=await page.evaluate(async data=>{
    const image=new Image()
    image.src='data:image/webp;base64,'+data
    await image.decode()
    const sheet=motion.Texture.from(image)
    const art=motion.createBloodMotion(sheet),ink=motion.createLiquidInk(),paint=ink.attach(0)
    const ctx=document.querySelector('canvas').getContext('2d')
    function stamp(texture){
      const {x,y,width,height}=texture.frame
      ctx.drawImage(texture.source.resource,x,y,width,height,0,0,320,320)
    }
    const count=(x,y,w,h)=>{
      const pixels=ctx.getImageData(x,y,w,h).data
      let n=0
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>120&&pixels[i]>65&&pixels[i]>pixels[i+1]*3.2)n++
      return n
    }
    const stats=[]
    for(const [i,phase] of [.01,.28,.46,.61,.664,.735,.97,.99].entries()){
      const x=i%4*320,y=Math.floor(i/4)*320
      ctx.save();ctx.translate(x,y)
      stamp(art.chalice)
      stamp(paint(2,phase*3420,Infinity,Infinity,i===7?155:Infinity))
      ctx.restore()
      stats.push([count(x+207,y+137,30,46),count(x+197,y+184,42,60),
        count(x+176,y+221,100,57),count(x+80,y+64,39,43)])
    }
    if(window.saveChaliceFrame){
      const film=document.createElement('canvas')
      film.width=film.height=320
      const g=film.getContext('2d')
      for(let i=0;i<90;i++){
        g.fillStyle='#0e060b';g.fillRect(0,0,320,320)
        for(const texture of [art.chalice,paint(2,3420+i*38,Infinity,Infinity,Infinity)]){
          const {x,y,width,height}=texture.frame
          g.drawImage(texture.source.resource,x,y,width,height,0,0,320,320)
        }
        await window.saveChaliceFrame(film.toDataURL().split(',')[1])
      }
    }
    art.destroy();ink.destroy();sheet.destroy(true)
    return stats
  },sheet)
  mkdirSync('tests/idle-frames',{recursive:true})
  await page.screenshot({path:'tests/idle-frames/chalice.png'})
  assert.equal(stats[0][0]+stats[6][0],0,'No baked drip at either end of the loop')
  assert.ok(stats[3][0]>125,'A stretched bead hangs under the lip')
  assert.ok(stats[4][1]>100,'The detached bead falls below the bowl')
  assert.ok(stats[5][2]>100,'Blood splashes on the foot')
  assert.ok(stats[7][3]>stats[6][3]+75,'A reel landing forces a second spill')
  if(output){
    const {default:sharp}=await import('sharp')
    const data=await Promise.all(frames.map(image=>sharp(image).ensureAlpha().raw().toBuffer()))
    await sharp(Buffer.concat(data),{raw:{width:320,height:320*90,channels:4,pageHeight:320}})
      .webp({quality:95,loop:0,delay:Array(90).fill(38)}).toFile(output)
    assert.equal((await sharp(output).metadata()).pages,90)
  }
  console.log('Chalice drainage, bead, splash and landing passed',stats)
}finally{await browser.close()}
