import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('public/sprites',{recursive:true})
const sheet='artwork/press-sheet.png'
const region=([left,top,right,bottom])=>sharp(sheet).extract({left,top,width:right-left,height:bottom-top})
await import('./artwork/opera/pack.mjs')
const panels={
 mural:[0,0,394,798],title:[0,0,394,392],face:[0,367,356,795],
 spin:[1380,294,1666,584],slash:[1380,66,1672,222],
 corner:[1376,707,1672,941],tear:[445,907,1368,941],
 streak:[396,0,676,114],drip:[1408,567,1468,714]
}
for(const [name,rect] of Object.entries(panels)){
 await region(rect).webp({quality:96,smartSubsample:true}).toFile('public/sprites/press-'+name+'.webp')
}

// The two print sheets have different gutters between their emblems.
for(const [name,source,top,bottom] of [
 ['big',0,0,625],['mega',0,641,1254],
 ['epic',1,0,602],['maximum',1,603,1254]
]){
 await sharp('artwork/awards-'+source+'.png')
   .extract({left:0,top,width:1254,height:bottom-top})
   .webp({quality:92,smartSubsample:true})
   .toFile('public/sprites/award-'+name+'.webp')
}

await import('./stage-assets.mjs')

