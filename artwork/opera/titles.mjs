import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {stageMetal} from '../metal.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
for(const [name,left,top,bottom] of [
  ['big',0,38,435],['mega',768,0,435],
  ['epic',0,486,980],['maximum',768,435,1024]
]){
  const plate=sharp(root+'artwork/opera/titles.png').extract({left,top,width:768,height:bottom-top})
  const title=await stageMetal(plate,name==='maximum'?.54:.91)
  await title.webp({quality:96,smartSubsample:true}).toFile(root+'public/sprites/award-'+name+'.webp')
}
