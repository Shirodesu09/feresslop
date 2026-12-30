// Keep the supplied frame sequence, alpha and registration. Pixi can sample
// the packed rectangles directly without decoding an animated image per cell.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
const dir=fileURLToPath(new URL('.',import.meta.url))
const {symbols,frames,frameMs,columns,size,padding}=JSON.parse(readFileSync(dir+'symbols.json','utf8'))
const pitch=size+padding*2
const out=dir+'../../public/sprites/'
const stills=[]
for(const [id,{file}] of symbols.entries()){
  const input=sharp(dir+file+'.webp',{animated:true})
  const meta=await input.metadata()
  assert.equal(meta.pages,frames)
  assert.equal(meta.pageHeight,512)
  assert.ok(meta.delay.every(ms=>ms===frameMs))
  const pixels=await input.resize(size,size,{fit:'fill'}).ensureAlpha().raw().toBuffer()
  const width=columns*pitch,height=Math.ceil(frames/columns)*pitch
  const rgba=Buffer.alloc(width*height*4)
  for(let i=0;i<frames;i++){
    const x=i%columns*pitch+padding,y=Math.floor(i/columns)*pitch+padding
    for(let line=0;line<size;line++){
      const start=(i*size+line)*size*4
      pixels.copy(rgba,((y+line)*width+x)*4,start,start+size*4)
    }
  }
  await sharp(rgba,{raw:{width,height,channels:4}})
    .webp({quality:93,smartSubsample:true,alphaQuality:100,effort:5})
    .toFile(out+file+'-frames.webp')
  const still=await sharp(dir+file+'.png').resize(320,320).png().toBuffer()
  stills.push({input:still,left:id*320,top:0})
}
await sharp({create:{width:1280,height:320,channels:4,background:'#00000000'}})
  .composite(stills).webp({lossless:true}).toFile(out+'masquerade-strip.webp')
