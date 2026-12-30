import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
const root=fileURLToPath(new URL('../../',import.meta.url))
for(const [name,left,top,bottom] of [
  ['big',0,38,435],['mega',768,0,435],
  ['epic',0,486,980],['maximum',768,435,1024]
]){
  await sharp(root+'artwork/opera/titles.png')
    .extract({left,top,width:768,height:bottom-top})
    .webp({quality:96,smartSubsample:true}).toFile(root+'public/sprites/award-'+name+'.webp')
}
