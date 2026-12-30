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
const clapper='M309 879Q313 875 316 879L316 904L322 897Q344 897 333 917L359 909Q369 911 367 932L350 933L353 937L378 936Q392 942 385 964L366 961Q394 987 378 1028Q369 1058 313 1100Q310 1110 323 1131C347 1182 277 1181 297 1132Q313 1102 303 1095Q248 1051 240 1019Q228 978 257 953L266 925Q260 904 291 914L290 936L299 927L291 903L305 897L310 904Z'
const glass=`<defs>
  <linearGradient id="b" x1="0" y1="0" x2=".08" y2="1"><stop stop-color="#050c12"/><stop offset=".61" stop-color="#081821"/><stop offset=".81" stop-color="#0a3941"/><stop offset=".83" stop-color="#05202a"/><stop offset="1" stop-color="#0b3239"/></linearGradient>
  <radialGradient id="edge"><stop offset=".73" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
  <mask id="cut"><ellipse cx="311" cy="1003" rx="115" ry="147" fill="url(#edge)"/><ellipse cx="310" cy="1134" rx="57" ry="58" fill="url(#edge)"/><path d="${clapper}" fill="white" stroke-width="5" stroke="white"/></mask>
</defs>
<g mask="url(#cut)">
  <rect x="210" y="876" width="195" height="302" fill="url(#b)"/>
  <path d="M235 920L249 975L274 1146L290 1031Z" fill="#4690a5" opacity=".14"/>
  <path d="M333 907L362 964L379 1092L343 1047Z" fill="#286176" opacity=".18"/>
  <path d="M299 1128L334 1128L341 1163L309 1194L274 1166Z" fill="#06161e"/>
  <path d="M299 1128L309 1194L274 1166Z M334 1128L341 1163L344 1168L365 1128Z" fill="#17363f"/>
  <path d="M309 1194L341 1163L344 1168L351 1199Z" fill="#185663"/>
  <path d="M274 1166L311 1194L341 1163" stroke="#47737d" fill="none" opacity=".65"/>
  <path d="M240 1110L298 1103L265 1127Z M339 1104L362 1118L360 1128Z" fill="#498293" opacity=".25"/>
  <path d="M244 1105 Q310 1099 370 1105" stroke="#2c7882" fill="none" stroke-width="2"/>
  <path d="M245 1132Q311 1126 371 1132" stroke="#040f15" fill="none" stroke-width="5"/>
  <path d="M245 1130Q311 1126 371 1130" stroke="#a7e8ed" fill="none" stroke-width="2"/>
  <path d="M299 870C297 891 327 889 326 870" fill="none" stroke="#161118" stroke-width="6"/>
  <path d="M299 870C297 891 327 889 326 870" fill="none" stroke="#c7bfb0" stroke-width="2"/>
</g>`
await plate('glass',[65,606,490,617],4,626,'',glass)
await plate('clapper',[228,871,168,305],760,270,clapper,'',false)
await plate('silk',[609,662,645,407],508,630,'M606 660H1254V1067H608Z')
await plate('rose',[823,957,214,130],1566,5,'M865 1019L875 1005L899 979L945 967L966 982L984 1009L994 1021L1011 1022L1037 1056L1000 1053L988 1082L930 1064L877 1085L821 1040Z')
await plate('fringe',[906,1056,247,180],1566,149,'M913 1066L948 1062L951 1093L1153 1099V1236H906Z')
await sharp({create:{width:2048,height:2048,channels:4,background:'#00000000'}}).composite(layers)
  .webp({quality:97,alphaQuality:100,smartSubsample:true}).toFile(dir+'concepts.webp')
writeFileSync(dir+'concepts.atlas',atlas)
