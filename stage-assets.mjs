import sharp from 'sharp'
import {stageMetal} from './artwork/metal.mjs'
const assets=['auditorium','hostess']
for (const [id,name] of assets.entries()){
  const source=id===0?await stageMetal(sharp('artwork/house-front.png'),.83):sharp('artwork/stage-'+id+'.png')
  await source.webp({quality:id===0?92:id===1?94:85,smartSubsample:true}).toFile('public/sprites/'+name+'.webp')
}
await sharp('artwork/rostrum.png').extract({left:16,top:207,width:2136,height:358})
  .resize(1120).webp({quality:95,alphaQuality:100,smartSubsample:true})
  .toFile('artwork/arlequina/rostrum.webp')
await sharp('artwork/masque-of-blood.png').resize({width:900,withoutEnlargement:true}).webp({quality:94,smartSubsample:true}).toFile('public/sprites/masque-of-blood.webp')
