import {fileURLToPath} from 'node:url'
import sharp from 'sharp'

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
  const tile=sharp(art+(id>=4&&id<=7?'suits':'icons')+'.png')
    .extract({left:x,top:y,width,height}).resize(304,304,{fit:'fill'})
  if(id===8)await tile.clone().webp({lossless:true}).toFile(out+'press-mask.webp')
  layers.push({input:await tile.png().toBuffer(),left:left+8,top:top+8})
}
await sharp({create:{width:1280,height:960,channels:4,background:'#00000000'}})
  .composite(layers).webp({lossless:true}).toFile(out+'gallery-relics.webp')
await sharp(art+'bonus.png').webp({quality:93,smartSubsample:true}).toFile(out+'seal-reveal.webp')
