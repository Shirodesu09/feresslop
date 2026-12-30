// Sprite cuts share one atlas with the untrimmed editor images. Keep the
// underpainting behind the supporting hand, so it can leave the waist.
import sharp from 'sharp'
import {writeFileSync} from 'node:fs'
import {stageMetal} from '../metal.mjs'

export const sizes={}
const layers=[]
let atlas='arlequina.webp\nsize: 2048, 2048\nfilter: Linear, Linear\n'
async function part(name,left,top,source,x,y,width,height,mask='',ratio=1,metal=0){
  const crop=sharp(source).extract({left:x,top:y,width,height})
  if(mask)crop.composite([{input:Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+mask+'</svg>'
  ),blend:'dest-in'}])
  const pixels=sharp(await crop.png().toBuffer())
  width=Math.round(width*ratio);height=Math.round(height*ratio)
  pixels.resize(width,height,{fit:'fill'})
  const input=await (metal?await stageMetal(pixels,metal):pixels).png().toBuffer()
  if(left+width>2048||top+height>2048)throw Error(name+' outside texture')
  for(const item of layers){
    const [w,h]=sizes[item.name]
    if(left<item.left+w+3&&left+width+3>item.left&&top<item.top+h+3&&top+height+3>item.top)
      throw Error(name+' overlaps '+item.name)
  }
  writeFileSync('images/'+name+'.png',input)
  layers.push({input,left,top,name})
  sizes[name]=[width,height]
  atlas+=name+'\n  bounds: '+[left,top,width,height].join(', ')+'\n'
}

const cloth=await sharp('lining.png').resize(701,1520,{fit:'fill'}).png().toBuffer()
// Cut across the curved piping, allowing the lower layer to tuck under it.
await part('bodice',4,4,cloth,0,0,701,561,
  '<path d="M0 0H701V508L530 504Q490 501 469 548Q440 505 353 499Q300 459 242 498L174 513L0 489Z"/>',1,.36)
await part('brocade',4,571,cloth,0,425,701,1095,'',1,.36)
await part('support',720,655,'diva.png',8,140,352,402,
  '<path d="M58 138Q39 88 93 59Q164 -11 244 38C293 87 258 200 198 225L148 226Q142 236 169 287L197 322L227 308L261 292L291 286L333 299L333 310L323 314L339 331L330 341L333 352L313 358L310 375L291 373L266 361C231 365 212 398 171 379Q54 319 16 243Q5 224 58 138Z"/>',1,.32)
await part('sleeve',1080,654,'plate.png',698,515,150,460,'',1,.4)
await part('puff',1240,654,'plate.png',150,140,140,150,
  '<path d="M6 88 Q2 60 36 39 L87 6 Q136 19 129 82 Q124 132 90 137 Q78 90 18 95 Z"/>')
await part('gauntlet',1390,654,'plate.png',598,1092,255,278,
  '<path d="M0 0H196Q225 4 243 29L255 278H0Z"/>',1,.49)
await part('offer',1655,656,'plate.png',785,992,239,146,
  '<path d="M0 0H239V146H48L5 126Z"/>',1,.36)
await part('cup',716,1125,'hands.png',65,91,520,482,'',.68,.34)
await part('clench',1080,1125,'hands.png',692,125,433,452,'',.68,.34)
await part('unfurl',1386,1125,'hands.png',62,677,534,523,'',.67,.34)
await part('command',720,1490,'hands.png',645,785,609,409,'',.67,.34)
await part('repose',716,4,'expressions.png',0,0,625,640,'',1,.23)
// Keep the same face and hair throughout the laugh. The lower face is
// feathered into the cheek and chin, entirely below the eye sockets.
await part('triumph',1351,4,'expressions.png',990,353,129,123,
  '<defs><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter></defs><path filter="url(#soft)" d="M10 18 Q74 9 114 19 L119 57 L98 112 L42 102Z"/>')
await part('gaze',1660,825,'expressions.png',965,259,170,122,
  '<defs><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter></defs><path filter="url(#soft)" d="M9 45 Q45 -7 107 22 L122 57 Q162 48 159 97 L146 113 L118 91 L110 101 L46 74 Z"/>')
// Separate lids from the matching closed portrait. The lash follows the
// curved lower waterline. Neither mask includes the brows or cheek.
for(const [name,x,path] of [
  ['near-lid',1510,'M10 28 Q26 16 53 26 Q73 34 86 57 L98 76 Q60 75 25 54Z'],
  ['far-lid',1710,'M121 78 Q132 67 154 70 L156 99 Q150 105 139 98 L126 87Z']
]){
  await part(name,x,180,'expressions.png',367,272,170,122,
    '<defs><filter id="soft"><feGaussianBlur stdDeviation=".9"/></filter></defs><path filter="url(#soft)" d="'+path+'"/>')
}
await sharp({create:{width:2048,height:2048,channels:4,background:'#00000000'}})
  .composite(layers.map(({input,left,top})=>({input,left,top})))
  .webp({quality:96,smartSubsample:true,alphaQuality:100}).toFile('../../public/sprites/arlequina.webp')
writeFileSync('../../public/sprites/arlequina.atlas',atlas)

