import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'

const dir=fileURLToPath(new URL('.',import.meta.url))
mkdirSync(dir+'images',{recursive:true})
const parts={
  forewing:[47,9,556,586], train:[67,641,458,598],
  deathshead:[680,10,522,574], garnet:[761,631,360,608]
}
let atlas='reliquary.webp\nsize: 1254, 1254\nfilter: MipMapLinearLinear, Linear\n'
for(const [name,[left,top,width,height]] of Object.entries(parts)){
  await sharp(dir+'plate.png').extract({left,top,width,height}).png().toFile(dir+'images/'+name+'.png')
  atlas+=name+'\n  bounds: '+[left,top,width,height].join(', ')+'\n'
}
writeFileSync(dir+'reliquary.atlas',atlas)
await sharp(dir+'plate.png').webp({quality:96,alphaQuality:100,smartSubsample:true}).toFile(dir+'reliquary.webp')

function skeleton(){
  return {skeleton:{spine:'4.3.26',images:'./images/',fps:60,x:-160,y:-160,width:320,height:320},
    bones:[{name:'root'}],slots:[],skins:[{name:'default',attachments:{}}],animations:{}}
}
function part(rig,name,parent,x,y,path,width,height,dx,dy,mirror=false){
  rig.bones.push({name,parent,x,y})
  rig.slots.push({name,bone:name,attachment:path})
  rig.skins[0].attachments[name]={[path]:{width,height,x:dx,y:dy,scaleX:mirror?-1:1}}
}
// Spine's Bezier controls are absolute times and values, one curve per axis.
function keys(...points){
  return points.map(([time,...values],i)=>{
    const frame=values.length===2?{time,x:values[0],y:values[1]}:{time,value:values[0]}
    const next=points[i+1]
    if(next){
      const h=.37*(next[0]-time)
      frame.curve=values.flatMap((v,j)=>[time+h,v,next[0]-h,next[j+1]])
    }
    return frame
  })
}
const moth=skeleton()
moth.bones.push({name:'thorax',parent:'root'})
const beat=moth.animations.flutter={bones:{thorax:{
  translate:keys([0,0,0],[.108,0,8],[.21,0,-2],[.25,0,0])
}}}
for(const side of [-1,1]){
  const tail=side===1?'train-R':'train-L'
  part(moth,tail,'thorax',side*9,10,'train',124,148,side*57,-65,side<0)
  beat.bones[tail]={
    scale:keys([0,1,1],[.123,.34,.91],[.232,1.02,1],[.25,1,1]),
    rotate:keys([0,0],[.134,side*13],[.222,-side*3],[.25,0])
  }
  // Local coordinates of the hanging ruby at the tip of each swallowtail.
  moth.bones.push({name:tail+'-bead',parent:tail,x:side*82,y:-129})
}
for(const side of [-1,1]){
  const wing=side===1?'fan-R':'fan-L'
  part(moth,wing,'thorax',side*8,4,'forewing',154,136,side*71,57,side<0)
  beat.bones[wing]={
    scale:keys([0,1,1],[.093,.19,1.04],[.199,1.035,.96],[.25,1,1]),
    rotate:keys([0,0],[.09,side*10],[.196,-side*5],[.25,0])
  }
}
part(moth,'crown','thorax',0,0,'deathshead',186,196,0,12)
beat.bones.crown={rotate:keys([0,0],[.122,-2.5],[.215,1.5],[.25,0])}
const jewel=skeleton()
part(jewel,'drop','root',0,0,'garnet',86,136,0,10)
jewel.bones.push({name:'spark',parent:'drop',x:-13,y:5})
jewel.animations.breathe={bones:{
  drop:{rotate:keys([0,0],[1.1,-4],[2.4,3.5],[3.2,0]),
    scale:keys([0,1,1],[.93,.97,1.05],[1.95,1.055,.96],[3.2,1,1])},
  spark:{translate:keys([0,-8,-13],[1.3,6,24],[2.1,6,24],[3.2,-8,-13]),
    scale:keys([0,.01,.01],[.47,1,1],[.78,.43,.43],[1.24,.01,.01],[3.2,.01,.01])}
}}
for(const [name,rig] of Object.entries({Moth:moth,Tear:jewel}))writeFileSync(dir+name+'.json',JSON.stringify(rig))

// Pack the exact setup pose into the paytable and outgoing reel texture.
const layers=[]
for(const slot of moth.slots){
  const bone=moth.bones.find(b=>b.name===slot.bone)
  const a=moth.skins[0].attachments[slot.name][slot.attachment]
  const texture=sharp(dir+'images/'+slot.attachment+'.png').resize(a.width,a.height,{fit:'fill'})
  if(a.scaleX<0)texture.flop()
  layers.push({input:await texture.png().toBuffer(),
    left:160+bone.x+a.x-a.width/2,top:160-bone.y-a.y-a.height/2})
}
await sharp({create:{width:320,height:320,channels:4,background:'#00000000'}})
  .composite(layers).png().toFile(dir+'moth.png')

