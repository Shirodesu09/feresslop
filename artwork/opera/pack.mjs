import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {stageMetal} from '../metal.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const out=root+'public/sprites/'
const art=root+'artwork/opera/'
// Order is the event book ID. IDs 4–7 share a row with the suit shaders.
const cells=[
  [0,0,512,512],null,[512,0,512,512],[1024,0,512,512],
  [45,32,578,578],[629,6,578,578],[43,611,578,578],[619,589,620,620],
  [0,512,512,512],[512,512,512,512],[1024,512,512,512]
]
const layers=[]
for(const [id,box] of cells.entries()){
  const left=id%4*320,top=Math.floor(id/4)*320
  if(!box){
    layers.push({input:root+'artwork/reliquary/moth.png',left,top})
    continue
  }
  const [x,y,width,height]=box
  const source=sharp(art+(id>=4&&id<=7?'suits':'icons')+'.png')
    .extract({left:x,top:y,width,height}).resize(304,304,{fit:'fill'})
  // Reserve a warm metal for the highest paying relic.
  const tile=await stageMetal(source,id===0?.49:id===8?.72:.99)
  if(id===8)await tile.clone().webp({lossless:true}).toFile(out+'press-mask.webp')
  layers.push({input:await tile.png().toBuffer(),left:left+8,top:top+8})
}
await sharp({create:{width:1280,height:960,channels:4,background:'#00000000'}})
  .composite(layers).webp({lossless:true}).toFile(out+'gallery-relics.webp')
const plaque=await stageMetal(sharp(art+'bonus.png'),.92)
await plaque.webp({quality:93,smartSubsample:true}).toFile(out+'seal-reveal.webp')
