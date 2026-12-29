import sharp from 'sharp'
const assets=['auditorium','hostess','curtains','guests']
for (const [id,name] of assets.entries()){
  if(id===2)continue
  const source=sharp('artwork/stage-'+id+'.png')
  if(id===3)source.resize(1440)
  await source.webp({quality:id===1?94:85,smartSubsample:true}).toFile('public/sprites/'+name+'.webp')
}
await sharp('artwork/masque-of-blood.png').resize({width:900,withoutEnlargement:true}).webp({quality:94,smartSubsample:true}).toFile('public/sprites/masque-of-blood.webp')
