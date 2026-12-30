import sharp from 'sharp'
const assets=['auditorium','hostess']
for (const [id,name] of assets.entries()){
  const source=sharp(id===0?'artwork/opera-house.png':'artwork/stage-'+id+'.png')
  await source.webp({quality:id===0?92:id===1?94:85,smartSubsample:true}).toFile('public/sprites/'+name+'.webp')
}
await sharp('artwork/masque-of-blood.png').resize({width:900,withoutEnlargement:true}).webp({quality:94,smartSubsample:true}).toFile('public/sprites/masque-of-blood.webp')
