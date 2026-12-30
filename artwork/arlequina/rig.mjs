// Author in the coordinates of the costume plate, Y pointing down. Convert
// the bind pose and the keys to Spine's Y-up space at export.
import {fileURLToPath} from 'node:url'
import {writeFileSync} from 'node:fs'
import {animations} from './motion.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {sizes}=await import('./pack.mjs')
const bones=[{name:'root'}],slots=[],attachments={}
const bind={root:[400,1500,0]}
function bone(name,parent,x,y){
  const [px,py]=bind[parent]
  bind[name]=[x,y,bones.length]
  bones.push({name,parent,x:x-px,y:py-y})
}
bone('hips','root',396,491)
bone('waist','hips',386,416)
bone('ribs','waist',383,362)
bone('breath','ribs',397,294)
bone('back-shoulder','ribs',205,235)
bone('back-elbow','back-shoulder',86,371)
bone('hip-hand','hips',203,477)
bone('hip-fingers','hip-hand',279,469)
bone('knee-L','root',273,1023)
bone('knee-R','root',466,1023)
bone('chains','hips',452,504)
bone('overskirt','hips',352,533)
bone('lining','root',370,900)
bone('plumes','ribs',345,175)
bone('train','hips',272,517)
bone('velvet','train',168,915)
bone('hem','velvet',139,1252)
bone('ruffle','hips',509,520)
bone('neck','ribs',347,196)
bone('chin','neck',347,138)
bone('jaw','chin',400,58)
bone('lips','chin',402,69)
bone('eyes','chin',395,24)
bone('near-lid','eyes',379,23)
bone('far-lid','eyes',427,41)
bone('cheek','chin',379,41)
bone('curls','chin',244,30)
bone('tresses','curls',181,66)
bone('garnet','chin',304,33)
bone('bellL','chin',154,-94)
bone('bellR','chin',478,-69)
bone('shoulder','ribs',408,197)
bone('elbow','shoulder',539,424)
bone('wrist','elbow',660,274)
bone('fingers','wrist',720,246)
bone('palm','wrist',726,232)
bone('point','fingers',810,204)
bone('knuckle','wrist',717,218)
bone('thumb','wrist',690,228)
bone('claw','fingers',749,224)
function slot(name,bone,attachment){
  slots.push({name,bone,attachment})
  attachments[name]={}
}
function region(slot,name,x,y,scale=1,rotation=0){
  const [width,height]=sizes[name]
  attachments[slot][name]={x,y,width:width*scale,height:height*scale,rotation}
}
const round=n=>Math.round(n*1e4)/1e4
const fade=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2))
// Perimeter first, clockwise, then interior. Each vertex is expressed
// relative to all its influencing joints in their own setup spaces.
function mesh(slot,name,left,top,scale,cols,rows,weights){
  const [width,height]=sizes[name]
  const vertices=[],uvs=[],triangles=[],indices=[]
  function vertex(i,j){
    indices[j*(cols+1)+i]=uvs.length/2
    const u=i/cols,v=j/rows,x=left+width*scale*u,y=top+height*scale*v
    uvs.push(round(u),round(v))
    const influences=Object.entries(weights(x,y)).filter(([,w])=>w>.002)
    const sum=influences.reduce((a,[,w])=>a+w,0)
    vertices.push(influences.length)
    for(const [key,w] of influences){
      const [bx,by,index]=bind[key]
      vertices.push(index,round(x-bx),round(by-y),round(w/sum))
    }
  }
  for(let i=0;i<cols;i++)vertex(i,0)
  for(let j=0;j<rows;j++)vertex(cols,j)
  for(let i=cols;i>0;i--)vertex(i,rows)
  for(let j=rows;j>0;j--)vertex(0,j)
  const hull=uvs.length/2
  for(let j=1;j<rows;j++)for(let i=1;i<cols;i++)vertex(i,j)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const n=j*(cols+1)+i
    const a=indices[n],b=indices[n+1],c=indices[n+cols+1],d=indices[n+cols+2]
    triangles.push(a,c,b,b,c,d)
  }
  attachments[slot][name]={type:'mesh',width,height,uvs,triangles,vertices,hull}
}

slot('arm','shoulder','sleeve')
region('arm','sleeve',67,-118,.717,32)
attachments.arm.sleeve.scaleX=1.29
slot('silk','shoulder','puff')
region('silk','puff',25,-17,1.19,14)
attachments.silk.puff.scaleX=-1
// Both layers share weights across the belt. The overskirt slides above
// the knees, while each boot has a separate planted zone at the heel.
function cloth(x,y){
  const upper=fade(494,305,y)
  const plumes=fade(200,62,y)*fade(55,180,Math.abs(x-343))
  const breath=.75*bell(x,425,136)*bell(y,310,76)
  const throat=bell(x,346,80)*fade(263,148,y)
  const waist=.48*bell(y,415,57)
  const chain=.87*bell(x,452,93)*bell(y,584,31)
  const boot=fade(963,1240,y)
  const train=fade(503,738,y)*fade(274-105*boot,139-32*boot,x)
  const velvet=fade(686,1010,y),hem=fade(1050,1410,y)
  const side=fade(509,700,y)*fade(541,626,x)*fade(1208,872,y)
  const feet=fade(1010,1370,y)
  const silk=fade(555,742,y)*fade(1040,720,y)*bell(x,296,116)
  const lining=fade(871,1160,y)*fade(1440,1304,y)*bell(x,361,56)
  const legs=(1-upper-train-side)*(1-waist)*(1-chain)*(1-silk)*(1-lining)
  const knee=fade(579,989,y)*(1-feet),right=fade(343,414,x)
  return {root:feet*legs,hips:legs*(1-feet-knee),waist,chains:chain,
    'knee-L':legs*knee*(1-right),'knee-R':legs*knee*right,lining,overskirt:silk,
    neck:throat,ribs:upper*(1-plumes-breath)*(1-throat),breath:upper*breath,
    plumes:upper*plumes,train:train*(1-velvet),velvet:train*velvet*(1-hem),hem:train*hem,ruffle:side}
}
slot('dress','hips','brocade')
mesh('dress','brocade',0,425,1,28,42,cloth)
slot('corset','ribs','bodice')
mesh('corset','bodice',0,0,1,28,24,cloth)
slot('counterarm','back-elbow','support')
mesh('counterarm','support',8,140,1,24,26,(x,y)=>{
  const wrist=fade(126,216,x)*fade(419,466,y)
  const fingers=fade(240,324,x)
  const upper=fade(398,280,y)
  return {'back-shoulder':upper,'back-elbow':(1-upper)*(1-wrist),
    'hip-hand':wrist*(1-fingers),'hip-fingers':wrist*fingers}
})
slot('portrait','chin','repose')
const faceScale=.603
mesh('portrait','repose',347-365*faceScale,138-528*faceScale,faceScale,35,36,(x,y)=>{
    const left=fade(196,155,x)*fade(-108,-49,y)*fade(5,-33,y)
    const right=fade(455,472,x)*fade(-72,-11,y)
    const hair=(1-left)*fade(295,201,x)*fade(-93,57,y)
    const tips=fade(237,150,x)
    const gem=bell(x,312,16)*fade(51,94,y)*fade(155,120,y)
    const jaw=bell(x,399,40)*fade(46,99,y)
    const cheek=bell(x,384,22)*bell(y,47,19)
    return {chin:1-left-right-hair-gem-jaw-cheek,jaw,cheek,bellL:left,bellR:right,curls:hair*(1-tips),tresses:hair*tips,garnet:gem}
})
slot('smile','lips',undefined)
region('smile','triumph',0,0,faceScale)
slot('lids','eyes','gaze')
region('lids','gaze',.24,-.033,faceScale)
for(const name of ['near-lid','far-lid']){
  slot(name,name,name)
  slots.at(-1).color='ffffff00'
  mesh(name,name,395.24-85*faceScale,24.033-61*faceScale,faceScale,26,23,(x,y)=>{
    // The outer and inner corners stay put. Most travel is at the lash
    // centre, tapering to zero at the fold of the upper lid.
    const u=(x-395.24)/faceScale+85,v=(y-24.033)/faceScale+61
    const near=name==='near-lid'
    const distance=v-(near?.35*(u-59):.55*(u-137))
    const edge=near?fade(27,61,distance):fade(75,97,distance)
    const weight=edge*(near?bell(u,59,27):bell(u,138,14))
    return {eyes:1-weight,[name]:weight}
  })
}
slot('forearm','elbow','gauntlet')
mesh('forearm','gauntlet',539-62*.793,424-208*.793,.793,15,17,(x,y)=>{
  const flex=.34*fade(-48,8,(x-660)*.61-(y-274)*.79)
  return {elbow:1-flex,wrist:flex}
})
// Only the hand changes drawing. All poses rotate about the same bracelet
// and blend into the persistent forearm at the base of the cuff.
slot('gesture','wrist','offer')
for(const [name,cx,cy,scale] of [['offer',28,124,.793],['cup',92,388,.29],
    ['clench',103,353,.29],['unfurl',97,423,.29],['command',96,314,.298]]){
  const unit=scale/(name==='offer'?1:name==='unfurl'||name==='command'?.67:.68)
  mesh('gesture',name,660-cx*scale,274-cy*scale,unit,20,16,(x,y)=>{
    const root=fade(-16,22,(x-660)*.61-(y-274)*.79)
    const tip=fade(692,751,x),claw=fade(740,798,x)
    const thumb=bell(x,697,18)*fade(245,213,y)
    return {elbow:(1-root)*.7,wrist:(1-tip)*(1-thumb)*(.3+.7*root),
      thumb,fingers:tip*(1-claw),claw}
  })
}
// Re-seat the complete casting chain on the new shoulder. All local
// attachment and hand socket offsets stay in the original arm space.
const shoulder=bones.find(b=>b.name==='shoulder')
shoulder.x+=29
shoulder.y-=16
const rig={skeleton:{spine:'4.3.26',images:'./images/',fps:60,x:-520,y:-40,width:1280,height:1854},
  bones,slots,skins:[{name:'default',attachments}],animations}
writeFileSync('Arlequina.json',JSON.stringify(rig))
writeFileSync('../../public/sprites/arlequina.json',JSON.stringify(rig))
console.log(bones.length,'bones,',slots.length,'slots,',Object.keys(animations).length,'animations')

