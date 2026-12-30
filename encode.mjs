import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('public/sprites',{recursive:true})
const sheet='artwork/press-sheet.png'
const region=([left,top,right,bottom])=>sharp(sheet).extract({left,top,width:right-left,height:bottom-top})
await import('./artwork/opera/pack.mjs')
await import('./artwork/masquerade/pack.mjs')
const panels={
 mural:[0,0,394,798],title:[0,0,394,392],face:[0,367,356,795],
 spin:[1380,294,1666,584],slash:[1380,66,1672,222],
 corner:[1376,707,1672,941],tear:[445,907,1368,941],
 streak:[396,0,676,114],drip:[1408,567,1468,714]
}
for(const [name,rect] of Object.entries(panels)){
 await region(rect).webp({quality:96,smartSubsample:true}).toFile('public/sprites/press-'+name+'.webp')
}

await import('./artwork/opera/titles.mjs')
await import('./stage-assets.mjs')
