import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('public/sprites',{recursive:true})
const sheet='artwork/press-sheet.png'
const region=([left,top,right,bottom])=>sharp(sheet).extract({left,top,width:right-left,height:bottom-top})
// Texture coordinates in the supplied 1672 x 941 illustration, in Event Book ID order.
const tiles=[
 [778,74,956,222],[382,189,561,329],[1198,184,1331,339],[391,533,541,691],
 [395,361,543,513],[605,89,725,223],[1006,99,1134,223],[1201,358,1328,514],
 [764,225,968,429],[975,395,1159,619]
]
const atlas=[]
// Remove only exterior paper. Black linework and eye sockets inside an ivory
// contour must occlude anything falling behind the mask.
function removePaper(tile){
 const side=312, seen=new Uint8Array(side*side), stack=[0]
 while(stack.length){
   const i=stack.pop()
   if(seen[i])continue
   seen[i]=1
   const n=i*4
   const light=Math.max(tile[n],tile[n+1],tile[n+2])
   if(tile[n+3]&&light>48)continue
   tile[n+3]=Math.min(tile[n+3],Math.max(0,(light-12)*7))
   if(i%side)stack.push(i-1)
   if(i%side<side-1)stack.push(i+1)
   if(i>=side)stack.push(i-side)
   if(i<side*(side-1))stack.push(i+side)
 }
}
for(let id=0;id<=10;id++){
 const image=id<4?sharp('artwork/blood-premiums.png').extract({
    left:id%2*627,top:id<2?0:627,width:627,height:627
  }):id===4?sharp('artwork/heart.svg'):id===10?sharp('artwork/press-seal.svg'):region(tiles[id])
 const tile=await image.resize(312,312,{fit:'contain',background:'#00000000'}).ensureAlpha().raw().toBuffer()
 // The print uses black paper. Key it out to let the moving layers overlap.
 for(let n=0;n<tile.length;n+=4){
   // Clip the key and spade tips outside the Scatter's jagged silhouette.
   if(id===9){
     const x=(n/4)%312, y=Math.floor(n/1248)
     if((y<21&&x>177)||(x>114&&x<198&&y>266)){
       tile[n+3]=0
       continue
     }
   }
   if(id>=4&&id<=7)for(let channel=0;channel<3;channel++)tile[n+channel]*=.74
 }
 if(id>=5&&id<=9)removePaper(tile)
 const texture=sharp(tile,{raw:{width:312,height:312,channels:4}})
 if(id===8)await texture.clone().webp({lossless:true}).toFile('public/sprites/press-mask.webp')
 atlas.push({input:await texture.png().toBuffer(),left:id%4*320+4,top:Math.floor(id/4)*320+4})
}
await sharp({create:{width:1280,height:960,channels:4,background:'#00000000'}})
 .composite(atlas).webp({lossless:true}).toFile('public/sprites/gallery-relics.webp')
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
await sharp('artwork/seal-reveal.png').webp({quality:93,smartSubsample:true}).toFile('public/sprites/seal-reveal.webp')
await import('./stage-assets.mjs')
