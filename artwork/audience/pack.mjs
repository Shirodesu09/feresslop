// Rebuild the 35 individual editor portraits, single game texture and Spine rig.
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
mkdirSync('images',{recursive:true})

// Eye centres were marked separately in each source plate, before extraction.
// The corsair has one visible eye. The two-sided mask is not part of this cast.
const plates=[
  ['capriccio',152,217,169],['rosalia',514,581,172],['surgeon',870,942,155],['cheshire',1220,1313,161],
  ['lament',156,221,508],['admiral',512,582,517],['pierrot',870,940,518],['nocturne',1230,1322,511],
  ['abbess',151,222,856],['faun',512,582,869],['comedy',871,950,852],['harpy',1236,1309,890],
  ['hart',154,221,191],['fool',519,579,179],['hare',873,937,196],['silk',1238,1304,183],
  ['pontiff',158,211,540],['eclipse',515,581,511],['tragedy',875,942,499],['asp',1233,1306,481],
  ['wolf',144,225,873],['regent',511,575,866],['bloodrose',869,940,875],['solstice',1230,1308,869],
  ['voivode',154,222,162],['boar',500,587,164],['porcelain',870,944,170],['cardinal',1222,1292,169],
  ['swan',157,229,547],['corsair',509,null,528],['grin',873,941,538],['sentinel',1235,1306,533],
  null,['vixen',499,587,889],['billy',865,946,877],['corvid',1231,1307,881]
]
// Eye baseline in the 720 × 405 stage, printed width, and portrait index.
// Back rows precede front rows for the same occlusion order as the boxes.
const seats=[
  [34,145,37,0],[64,141,42,4],
  [150,158,20,6],[186,173,19,12],
  [535,175,19,16],[558,164,22,15],[581,155,25,18],
  [640,147,32,14],[663,141,35,2],[686,146,34,13],
  [34,301,39,35],[67,295,43,1],
  [644,277,29,8],[680,278,31,7],
  [639,302,35,22],[664,297,40,3],[689,301,34,9],
  [124,299,16,19],[143,297,18,24],[163,293,16,5],[192,298,21,17],[220,303,18,20],
  [495,296,17,25],[552,293,19,27],[578,289,21,10],[597,291,18,11],
  [604,309,22,21],[582,307,26,30],[559,314,21,28],[540,313,21,33],[524,310,18,34],
  [475,313,17,29],[159,310,26,26],[183,307,24,23],[208,316,20,31]
]
if(new Set(seats.map(s=>s[3])).size!==35)throw Error('A guest is repeated')
const bones=[{name:'root'}],slots=[],attachments={},layers=[]
const animations={vigil:{bones:{},slots:{}},curse:{bones:{},slots:{}}}
const pitch=228,side=pitch*6
let atlas='guests.webp\nsize: '+side+', '+side+'\nfilter: Linear, Linear\n'
function pack(i,name,input,width,height){
  const left=i%6*pitch+2,top=Math.floor(i/6)*pitch+2
  atlas+=name+'\n  bounds: '+[left,top,width,height].join(', ')+'\n'
  layers.push({input,left,top})
}
function region(slot,bone,name,x,y,width,height,color='ffffffff'){
  slots.push({name:slot,bone,attachment:name,color})
  attachments[slot]={[name]:{x,y,width,height}}
}
function keys(points,field='value'){
  return points.map(([p,v],idx)=>{
    const time=p*16,key={time,[field]:v}
    if(idx+1<points.length){
      const [end,next]=points[idx+1],dt=(end*16-time)*.42
      key.curve=[time+dt,v,end*16-dt,next].map(n=>+n.toFixed(5))
    }
    return key
  })
}
for(const [i,[x,y,width,index]] of seats.entries()){
  const [name,l,r,cy]=plates[index]
  const left=index%4*362+3,top=[0,361,725][Math.floor(index%12/4)]
  const square=await sharp('row'+(1+Math.floor(index/12))+'.png')
    .extract({left,top,width:356,height:356}).png().toBuffer()
  writeFileSync('images/'+name+'.png',square)
  pack(i,name,await sharp(square).resize(224).png().toBuffer(),224,224)
  const cx=r===null?547:(l+r)/2
  const base=name+'-seat',neck=name+'-neck'
  const s=width/356
  bones.push({name:base,parent:'root',x:x-360,y:405-y-153*s,scaleX:s,scaleY:s},
    {name:neck,parent:base,y:65})
  region(name,neck,name,178+left-cx,88+cy-top-178,356,356)
  const pupils=[l,r].filter(px=>px!==null).map((px,k)=>{
    const id=name+'-eye-'+k
    region(id,neck,'ember',px-cx,88,53,30,'ffffff00')
    return id
  })
  const lean=(i%2?-1:1)*(4+i%6),toward=x<360?1:-1
  for(const [mode,anim] of Object.entries(animations)){
    const free=mode==='curse'
    const rise=[8,15,23].includes(i)&&!free,tilt=i%3===0||[8,15,23].includes(i)
    const bob=rise?[[0,-438],[.14,-438],[.26,-16],[.41,-16],[.51,12],[.68,12],[.8,-438],[1,-438]]
      :tilt?[[0,0],[.15,0],[.24,28],[.4,28],[.44,0],[1,0]]
      :[[0,-4],[.60,-4],[.65,20],[.79,20],[1,-4]]
    const turn=rise?[[0,0],[.41,0],[.51,lean],[.68,lean],[.8,0],[1,0]]
      :bob.map(([p,v])=>[p,v>0?lean:0])
    // Seat offsets are in stage units; neck offsets inherit the seat scale.
    anim.bones[base]={translatey:keys(bob.map(([p,v])=>[p,+(v*s).toFixed(5)])),rotate:keys(turn)}
    anim.bones[neck]={
      rotate:keys([[0,0],[.21,0],[.26,-8*toward],[.35,-8*toward],[.38,4*toward],[.42,0],[1,0]]),
      translatex:keys([[0,0],[.21,0],[.26,16*toward],[.35,16*toward],[.38,0],[1,0]]),
      translatey:keys([[0,0],[.35,0],[.38,-12],[.42,0],[1,0]]),
      scalex:keys([[0,1],[.21,1],[.26,.88],[.35,.88],[.38,1],[1,1]])
    }
    const eyes=free?[[0,1],[.35,1],[.37,.03],[.39,1],[1,1]]:[[0,0],[.33,0],[.38,.96],[.50,.96],[.54,0],[1,0]]
    for(const pupil of pupils)anim.slots[pupil]={alpha:keys(eyes)}
  }
}
// A single shared ember is attached to the individually marked eye sockets.
const pixels=Buffer.alloc(64*36*4)
for(let y=0;y<36;y++)for(let x=0;x<64;x++){
  const d=Math.hypot((x-31.5)/32,(y-17.5)/18)
  const intensity=Math.max(0,1-d)
  pixels.set([255,Math.round(9+145*intensity**5),Math.round(13+65*intensity**5),
    Math.min(255,Math.round(590*intensity**2+185*intensity**8))],4*(y*64+x))
}
const glow=await sharp(pixels,{raw:{width:64,height:36,channels:4}}).png().toBuffer()
writeFileSync('images/ember.png',glow)
pack(35,'ember',glow,64,36)
await sharp({create:{width:side,height:side,channels:4,background:'#00000000'}})
  .composite(layers).webp({quality:94,alphaQuality:100,smartSubsample:true}).toFile('../../public/sprites/guests.webp')
writeFileSync('Guests.atlas',atlas)
writeFileSync('Guests.json',JSON.stringify({
  skeleton:{spine:'4.3.26',images:'./images/',x:-360,y:0,width:720,height:405,fps:30},
  bones,slots,skins:[{name:'default',attachments}],animations
}))
console.log(bones.length,'bones',slots.length,'slots',seats.length,'different portraits')

