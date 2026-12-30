// Cut the animation plates at source resolution. The atlas and the editor
// images are built together so mesh UVs always use the same image extents.
import sharp from 'sharp'
import {writeFileSync} from 'node:fs'

export const sizes={}
const layers=[]
let atlas='arlequina.webp\nsize: 2048, 2048\nfilter: Linear, Linear\n'
async function part(name,left,top,source,x,y,width,height,mask){
  // Reserve the left column for the broader train and puffed shoulder.
  if(left>=650)left+=62
  const sprite=sharp(source+'.png').extract({left:x,top:y,width,height})
  if(mask) sprite.composite([{input:Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+mask+'</svg>'
  ),blend:'dest-in'}])
  const input=await sprite.png().toBuffer()
  writeFileSync('images/'+name+'.png',input)
  layers.push({input,left,top})
  sizes[name]=[width,height]
  atlas+=name+'\n  bounds: '+[left,top,width,height].join(', ')+'\n'
}
await part('brocade',4,4,'diva',0,0,701,1520,
  '<path d="M0 0H575V218L536 243L548 276L548 309L540 336L527 354L540 423L679 530L695 970L630 1150L586 1240L599 1392L700 1445V1520H0Z"/>')
await part('sleeve',4,1540,'plate',698,515,150,460)
await part('puff',850,1250,'plate',150,140,140,150,
  '<path d="M6 88 Q2 60 36 39 L87 6 Q136 19 129 82 Q124 132 90 137 Q78 90 18 95 Z"/>')
await part('offer',184,1540,'plate',598,990,426,380)
await part('repose',654,4,'expressions',0,0,625,640)
await part('triumph',1290,4,'expressions',605,0,625,640,
  '<path d="M20 0H625V640H20Z"/>')
await part('clench',652,660,'expressions',88,650,490,570)
await part('command',1152,660,'expressions',605,650,636,570)
// The same painted eyes sit on the closed portrait. The tear stays attached
// to the cheek. On a blink only the lids change, never the surrounding hair.
await part('gaze',656,1250,'expressions',965,259,170,122,
  '<defs><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter></defs><path filter="url(#soft)" d="M9 45 Q45 -7 107 22 L122 57 Q162 48 159 97 L146 113 L118 91 L110 101 L46 74 Z"/>')
await sharp({create:{width:2048,height:2048,channels:4,background:'#00000000'}})
  .composite(layers).webp({quality:96,smartSubsample:true,alphaQuality:100}).toFile('../../public/sprites/arlequina.webp')
writeFileSync('../../public/sprites/arlequina.atlas',atlas)

