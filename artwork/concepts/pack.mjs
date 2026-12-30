import sharp from 'sharp'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

export const dir=fileURLToPath(new URL('.',import.meta.url))
mkdirSync(dir+'images',{recursive:true})
export const parts={}
const sheet=await sharp(dir+'ideas.png').removeAlpha().raw().toBuffer()
const clip=(x)=>Math.max(0,Math.min(1,x))
const layers=[]
let atlas='concepts.webp\nsize: 2048, 2048\nfilter: MipMapLinearLinear, Linear\n'
async function plate(name,[left,top,width,height],x,y,mask='',paint='',key=true){
  const out=Buffer.alloc(width*height*4)
  // Unmix the deep plum matte. Preserve near-black ink and metallic outlines.
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const a=((j+top)*1254+i+left)*3,b=(j*width+i)*4
    const r=sheet[a],g=sheet[a+1],blue=sheet[a+2]
    const opacity=key?clip((Math.hypot(r-19,g,blue-15)-3)/11):1
    out[b]=r;out[b+1]=g;out[b+2]=blue;out[b+3]=Math.round(255*opacity)
  }
  const svg=inner=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}" width="${width}" height="${height}">${inner}</svg>`)
  const edits=[]
  if(paint)edits.push({input:svg(paint)})
  if(mask)edits.push({input:svg('<path d="'+mask+'"/>'),blend:'dest-in'})
  const input=await sharp(out,{raw:{width,height,channels:4}}).composite(edits).png().toBuffer()
  writeFileSync(dir+'images/'+name+'.png',input)
  parts[name]={left,top,width,height}
  layers.push({input,left:x,top:y})
  atlas+=name+'\n  bounds: '+[x,y,width,height].join(', ')+'\n'
}
await plate('left',[8,7,326,502],4,4,'M5 5H333V70L294 91L280 165L266 279L221 331L243 431L188 477L172 508H0Z')
await plate('right',[163,141,390,463],345,4,'M162 502L213 463L266 379L326 264L390 270L430 246L463 224L512 143H560V610H163Z')
await plate('stone',[290,69,209,199],750,4,'M291 120L308 94L336 72H492L498 168L449 226L396 266L351 243L290 171Z')
await plate('organ',[651,0,580,607],975,4)
// Preserve the upper metal loop with the beak. The lower jump ring is
// a separate attachment, pivoted exactly where both loops overlap.
const raven=await sharp(dir+'raven.png').ensureAlpha().raw().toBuffer()
const split=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254"><path d="M0 708H80L82 711L77 718Q80 727 92 715L126 716L154 771L144 931H0Z"/></svg>')
async function ravenPart(name,left,top,width,height,x,y,input){
  const png=await sharp(input).extract({left,top,width,height}).png().toBuffer()
  writeFileSync(dir+'images/'+name+'.png',png)
  parts[name]={left,top,width,height}
  layers.push({input:png,left:x,top:y})
  atlas+=name+'\n  bounds: '+[x,y,width,height].join(', ')+'\n'
}
for(const drop of [false,true]){
  const isolated=await sharp(raven,{raw:{width:1254,height:1254,channels:4}})
    .composite([{input:split,blend:drop?'dest-in':'dest-out'}]).png().toBuffer()
  const art=await sharp(isolated).resize(616,616).png().toBuffer()
  if(drop)await ravenPart('pendant',8,344,67,112,758,283,art)
  else await ravenPart('raven',0,0,616,616,1170,616,art)
}
// Two overlapping painted eyelid poses follow the orbit under the mask.
for(const closed of [false,true]){
  const arc=closed?'Q562 454 614 397L633 360':'Q558 381 625 375L633 360'
  const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="616" height="616" viewBox="0 0 1254 1254">
  <defs><linearGradient id="lid" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="#120e1f"/><stop offset=".7" stop-color="#2b2034"/><stop offset="1" stop-color="#06040c"/></linearGradient></defs>
  <path d="M510 421${arc}Q555 353 510 421Z" fill="url(#lid)" stroke="#06020d" stroke-width="5"/>
  <path d="M510 421${arc}" stroke="#6b5365" stroke-width="2" fill="none"/></svg>`)
  await ravenPart(closed?'lid':'squint',246,170,72,48,758,419+Number(closed)*55,svg)
}
await plate('silk',[609,662,645,407],508,630,'M606 660H1254V1067H608Z')
await plate('rose',[823,957,214,130],1566,5,'M865 1019L875 1005L899 979L945 967L966 982L984 1009L994 1021L1011 1022L1037 1056L1000 1053L988 1082L930 1064L877 1085L821 1040Z')
await plate('fringe',[906,1056,247,180],1566,149,'M913 1066L948 1062L951 1093L1153 1099V1236H906Z')
await sharp({create:{width:2048,height:2048,channels:4,background:'#00000000'}}).composite(layers)
  .webp({quality:97,alphaQuality:100,smartSubsample:true}).toFile(dir+'concepts.webp')
writeFileSync(dir+'concepts.atlas',atlas)
