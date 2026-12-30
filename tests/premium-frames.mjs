// Compare each packed frame to its source. Ignore the colour of transparent
// pixels, where WebP is free to discard RGB. The alpha channel is lossless.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
const art=file=>readFileSync(new URL('../artwork/masquerade/'+file,import.meta.url))
const sprite=file=>readFileSync(new URL('../public/sprites/'+file,import.meta.url))
const {symbols,frames,frameMs,size,padding,columns}=JSON.parse(art('symbols.json'))
const pitch=size+2*padding
assert.equal(frames*frameMs,2400)
for(const [id,{file,name}] of symbols.entries()){
  const input=sharp(art(file+'.webp'),{animated:true})
  const meta=await input.metadata()
  assert.equal(meta.pages,60)
  assert.ok(meta.delay.every(ms=>ms===40))
  const source=await input.resize(size,size,{fit:'fill'}).ensureAlpha().raw().toBuffer()
  const page=await sharp(sprite(file+'-frames.webp')).ensureAlpha().raw().toBuffer()
  const width=pitch*columns
  let worst=0
  for(let i=0;i<frames;i++){
    let error=0,total=0
    for(let y=0;y<size;y++){
      let a=(i*size+y)*size*4
      let b=((Math.floor(i/columns)*pitch+padding+y)*width+i%columns*pitch+padding)*4
      for(let x=0;x<size;x++,a+=4,b+=4){
        const alpha=source[a+3]
        if(alpha!==page[b+3])assert.fail(name+' alpha mismatch at '+i)
        for(let c=0;c<3;c++)error+=Math.abs(source[a+c]-page[b+c])*alpha
        total+=alpha*3
      }
    }
    assert.ok(total>0)
    worst=Math.max(worst,error/total)
  }
  const original=await sharp(art(file+'.png')).resize(320,320).ensureAlpha().raw().toBuffer()
  const still=await sharp(sprite('masquerade-strip.webp')).extract({left:id*320,top:0,width:320,height:320}).ensureAlpha().raw().toBuffer()
  // Packing the still over a transparent sheet rounds partially covered
  // pixels by one code value during premultiplication.
  for(let k=0;k<original.length;k+=4){
    assert.equal(still[k+3],original[k+3])
    if(!original[k+3])continue
    for(let c=0;c<3;c++)if(Math.abs(original[k+c]-still[k+c])>1)assert.fail(name+' paytable mismatch')
  }
  assert.ok(worst<9,name+' RGB drift '+worst)
  console.log(name,frames,'frames, largest alpha-weighted mean colour error',worst.toFixed(2),'/255')
}
