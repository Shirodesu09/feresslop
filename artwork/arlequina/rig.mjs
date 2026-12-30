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
bone('hips','root',396,456)
bone('ribs','hips',383,362)
bone('breath','ribs',370,274)
bone('plumes','ribs',345,175)
bone('train','hips',272,517)
bone('velvet','train',168,915)
bone('hem','velvet',139,1252)
bone('ruffle','hips',509,520)
bone('chin','ribs',347,138)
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
bone('point','fingers',801,246)
bone('knuckle','wrist',685,230)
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
slot('dress','hips','brocade')
mesh('dress','brocade',0,0,1,25,46,(x,y)=>{
  const upper=fade(498,258,y)
  const plumes=fade(200,62,y)*fade(55,180,Math.abs(x-343))
  const breath=.66*bell(x,425,126)*bell(y,310,84)
  const train=fade(503,738,y)*fade(274,139,x)
  const velvet=fade(686,1010,y),hem=fade(1050,1410,y)
  const side=fade(509,700,y)*fade(541,626,x)*fade(1208,872,y)
  const feet=fade(624,1336,y)
  const legs=1-upper-train-side
  return {root:feet*legs,hips:legs*(1-feet),ribs:upper*(1-plumes-breath),breath:upper*breath,
    plumes:upper*plumes,train:train*(1-velvet),velvet:train*velvet*(1-hem),hem:train*hem,ruffle:side}
})
slot('portrait','chin','repose')
const faceScale=.603
for(const key of ['repose','triumph']){
  mesh('portrait',key,347-365*faceScale,138-528*faceScale,faceScale,22,23,(x,y)=>{
    const left=fade(196,155,x)*fade(-108,-49,y)*fade(5,-33,y)
    const right=fade(455,472,x)*fade(-72,-11,y)
    const hair=(1-left)*fade(295,201,x)*fade(-93,57,y)
    const tips=fade(237,150,x)
    const gem=bell(x,312,16)*fade(51,94,y)*fade(155,120,y)
    return {chin:1-left-right-hair-gem,bellL:left,bellR:right,curls:hair*(1-tips),tresses:hair*tips,garnet:gem}
  })
}
slot('lids','chin','gaze')
region('lids','gaze',(445-365)*faceScale,(528-339)*faceScale,faceScale)
slot('gesture','elbow','offer')
for(const [name,cx,cy,scale] of [['offer',62,310,.793],['clench',96,473,.502],['command',87,473,.502]]){
  mesh('gesture',name,539-cx*scale,424-cy*scale,scale,15,15,(x,y)=>{
    const palm=fade(-56,29,(x-660)*.61-(y-274)*.79)
    const tip=fade(707,762,x)
    return {elbow:1-palm,wrist:palm*(1-tip),fingers:palm*tip}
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

