import {parts,dir} from './pack.mjs'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
const round=n=>+n.toFixed(4)
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const blend=(a,b,t)=>({[a]:1-t,[b]:t})
const peak=(x,c,r)=>Math.exp(-(((x-c)/r)**2))
const rigs=[]
const centers=[]
// All bind positions use the original sheet coordinates. Spine local axes
// are Y-up. The JSON is also importable with the adjacent images folder.
function make(name,x,y){
  centers.push([x,y])
  const bones=[{name:'root'}],slots=[],attachments={},tracks={}
  const bind={root:[x,y,0]}
  const rig={skeleton:{spine:'4.3.26',images:'./images/',fps:60,x:-350,y:-350,width:700,height:700},
    bones,slots,skins:[{name:'default',attachments}],animations:{perform:{bones:tracks}}}
  rigs.push({name,rig})
  function bone(name,x,y,parent='root'){
    const [a,b]=bind[parent]
    bind[name]=[x,y,bones.length]
    bones.push({name,parent,x:x-a,y:b-y})
  }
  function add(path,joint,data){
    slots.push({name:path,bone:joint,attachment:path})
    attachments[path]={[path]:data}
  }
  function region(path,joint){
    const {left,top,width,height}=parts[path], [a,b]=bind[joint]
    add(path,joint,{width,height,x:left+width/2-a,y:b-top-height/2})
  }
  function mesh(path,joint,n,m,weights){
    const {left,top,width,height}=parts[path]
    const uvs=[],vertices=[],triangles=[],index=[]
    function point(i,j){
      const u=i/n,v=j/m,x=left+width*u,y=top+height*v
      index[j*(n+1)+i]=uvs.length/2
      uvs.push(round(u),round(v))
      const influence=Object.entries(weights(x,y)).filter(([,w])=>w>.002)
      const sum=influence.reduce((s,[,w])=>s+w,0)
      vertices.push(influence.length)
      for(const [key,w] of influence){
        const [a,b,id]=bind[key]
        vertices.push(id,round(x-a),round(b-y),round(w/sum))
      }
    }
    for(let i=0;i<n;i++)point(i,0)
    for(let j=0;j<m;j++)point(n,j)
    for(let i=n;i>0;i--)point(i,m)
    for(let j=m;j>0;j--)point(0,j)
    const hull=uvs.length/2
    for(let j=1;j<m;j++)for(let i=1;i<n;i++)point(i,j)
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const k=j*(n+1)+i
      triangles.push(index[k],index[k+n+1],index[k+1],index[k+1],index[k+n+1],index[k+n+2])
    }
    add(path,joint,{type:'mesh',width,height,uvs,vertices,triangles,hull})
  }
  function track(joint,type,points){
    const keys=points.map(([time,...values],i)=>{
      const next=points[i+1]
      const key=values.length===2?{time:round(time),x:round(values[0]),y:round(values[1])}:{time:round(time),value:round(values[0])}
      if(next){
        const h=(next[0]-time)*.36
        key.curve=values.flatMap((v,j)=>[time+h,v,next[0]-h,next[j+1]]).map(round)
      }
      return key
    })
    ;(tracks[joint]??={})[type]=keys
  }
  return {bone,region,mesh,turn:(b,p)=>track(b,'rotate',p),move:(b,p)=>track(b,'translate',p),scale:(b,p)=>track(b,'scale',p)}
}
{
  const {bone,turn,move,scale,mesh,region}=make('Last Ovation',284,297)
  bone('ruby',395,169)
  bone('bevel',355,108,'ruby')
  region('stone','ruby')
  scale('ruby',[[0,1,1],[.26,1.08,1.08],[.46,.74,.86],[.58,1.15,1.12],[.73,.94,.95],[.86,1.045,1.08],[1.08,1,1],[1.37,.95,.94],[1.5,1.09,1.12],[1.75,1,1],[2.6,1,1]])
  move('ruby',[[0,0,0],[.27,0,20],[.46,-4,-6],[.62,-6,32],[1.08,0,4],[1.5,0,10],[2.3,0,0]])
  turn('ruby',[[0,0],[.32,-4],[.61,6],[1.2,-2],[2,0]])
  for(const [part,d,x,y,tx,ty] of [['left',1,184,279,225,146],['right',-1,334,382,449,301]]){
    const tips=part+'-tips',velvet=part+'-ruff'
    bone(part,x,y)
    bone(tips,tx,ty,part)
    bone(velvet,x-20,y+70,part)
    mesh(part,part,13,17,(a,b)=>{
      const f=ease(-35,68,.48*(a-tx)+.75*(ty-b)),v=ease(y+40,y+126,b)
      return {[part]:(1-f)*(1-v),[tips]:f,[velvet]:v*(1-f)}
    })
    turn(part,[[0,0],[.26,7*d],[.46,-10*d],[.67,6*d],[.96,-1.5*d],[1.35,0],[1.54,2*d],[2.3,0]])
    move(part,[[0,0,0],[.26,-13*d,10*d],[.46,34*d,-20*d],[.7,-7*d,11*d],[1.13,1,0],[1.59,-4*d,5*d],[2.3,0,0]])
    turn(tips,[[0,0],[.31,5*d],[.49,-10*d],[.73,4*d],[1.1,-2*d],[1.6,1*d],[2.2,0]])
    turn(velvet,[[0,0],[.39,8*d],[.58,-14*d],[.85,7*d],[1.23,-2*d],[1.7,0]])
  }
}
{
  const {bone,move,scale,mesh}=make('Wailing Choir',941,302)
  const chorus=[[792,301,49,.06],[944,213,76,.32],[1092,302,49,.57]]
  for(const [i,[x,y,r,t]] of chorus.entries()){
    const jaw='jaw'+i
    bone(jaw,x,y)
    move(jaw,[[0,0,0],[t,0,0],[t+.15,0,.46*r],[t+.39,0,-.19*r],[t+.58,0,-.08*r],[t+.82,0,.32*r],[1.59,0,-.2*r],[1.99,0,-.11*r],[2.51,0,0]])
    scale(jaw,[[0,1,1],[t+.15,.86,.72],[t+.42,1.14,1.08],[t+.86,.93,.86],[1.61,1.14,1.08],[2.55,1,1]])
  }
  const notes=[788,830,874,917,965,1008,1050,1095]
  for(const [i,x] of notes.entries()){
    bone('key'+i,x,491)
    bone('pipe'+i,x,390)
    const t=.11+i*.12
    for(const [k,dy] of [['key',-9],['pipe',22]]){
      move(k+i,[[0,0,0],[t,0,0],[t+.08,0,dy],[t+.29,0,0],[1.37,0,0],[1.58,0,dy*.85],[1.92,0,0]])
    }
  }
  mesh('organ','root',56,54,(x,y)=>{
    if(y>480){
      const i=notes.findIndex(a=>Math.abs(a-x)<17)
      if(i!==-1)return blend('root','key'+i,peak(x,notes[i],13)*ease(485,516,y)*ease(555,531,y))
    }
    for(const [i,[a,b,r]] of chorus.entries()){
      if(Math.abs(x-a)<r&&Math.abs(y-b)<r*2)
        return blend('root','jaw'+i,ease(.92,.22,Math.abs(x-a)/r)*ease(-.38,.53,(y-b)/r)*ease(1.94,1.02,(y-b)/r))
    }
    const i=notes.findIndex(a=>Math.abs(a-x)<20)
    if(i!==-1)return blend('root','pipe'+i,peak(x,notes[i],14)*peak(y,393,46))
    return {root:1}
  })
}
{
  const {bone,turn,move,mesh,region}=make('Masque Raven',307,307)
  bone('breast',302,491)
  bone('nape',337,336,'breast')
  bone('skull',321,299,'nape')
  bone('crest',339,107,'skull')
  bone('quill',415,179,'skull')
  bone('scarlet',488,127,'quill')
  bone('hackle',468,200,'quill')
  bone('ruffLeft',237,461,'breast')
  bone('ruffRight',328,439,'breast')
  bone('brooch',261,469,'breast')
  bone('eye',278,193,'skull')
  bone('loop',41,353,'skull')
  bone('garnet',41,370,'loop')
  bone('facet',28,401,'garnet')
  // The beak, orbit, filigree and upper chain link share the rigid skull.
  // The flex zone runs across the neck just above the velvet collar.
  mesh('raven','skull',34,36,(x,y)=>{
    const seam=386-90*ease(270,515,x)
    const plumage=ease(377,509,x)*ease(309,232,y)
    const neck=ease(seam-85,seam+38,y)*ease(104,184,x)
    const skull=1-neck
    const crest=ease(105,47,y)*ease(213,307,x)*(1-plumage)
    const red=ease(462,570,x)*ease(195,133,y)
    const lower=ease(196,238,y)
    const ruff=ease(seam-20,seam+65,y)
    const l=ruff*ease(235,112,x),r=ruff*ease(311,520,x)
    return {
      skull:skull*(1-plumage-crest),crest:skull*crest,
      quill:skull*plumage*(1-red-lower),scarlet:skull*plumage*red,hackle:skull*plumage*lower,
      nape:neck*(1-ruff),breast:neck*(ruff-l-r),ruffLeft:neck*l,ruffRight:neck*r
    }
  })
  mesh('pendant','loop',4,10,(_x,y)=>blend('loop','garnet',ease(364,377,y)))
  // The eyelid slot is empty at rest, including the static reel strip.
  const rig=rigs.at(-1).rig
  rig.slots.push({name:'blink',bone:'skull'})
  rig.skins[0].attachments.blink={
    squint:{width:72,height:48,x:-39,y:105},lid:{width:72,height:48,x:-39,y:105}
  }
  rig.animations.perform.slots={blink:{attachment:[
    {time:0,name:null},{time:.14,name:'squint'},{time:.19,name:'lid'},
    {time:.265,name:'squint'},{time:.304,name:null},{time:1.95,name:'squint'},
    {time:1.985,name:'lid'},{time:2.055,name:'squint'},{time:2.095,name:null}
  ]}}
  // Draw back, dart down and catch the stone. The two lengths of
  // chain counter-rotate against the head, settling at different rates.
  move('breast',[[0,0,0],[.28,4,-3],[.49,-2,-11],[.82,1,5],[1.3,0,-2],[2.12,0,2],[2.8,0,0]])
  turn('nape',[[0,0],[.25,-3],[.45,3.2],[.76,-2.1],[1.22,.6],[1.64,-1.3],[2.08,.7],[2.61,0]])
  move('skull',[[0,0,0],[.26,12,2],[.43,-11,-12],[.58,-4,-4],[.85,5,4],[1.28,0,0],[1.59,4,3],[1.96,-1,-2],[2.67,0,0]])
  turn('skull',[[0,0],[.25,-4.6],[.433,10],[.535,8.1],[.787,-5.5],[1.16,1.5],[1.49,-2.8],[1.76,-2.5],[2.03,1.3],[2.54,0]])
  turn('crest',[[0,0],[.31,5],[.51,-9],[.79,3.8],[1.06,-2.5],[1.46,.8],[2.24,0]])
  turn('quill',[[0,0],[.3,4],[.49,-8.5],[.84,5],[1.23,-3],[1.62,1.8],[2.12,-1],[2.54,0]])
  turn('scarlet',[[0,0],[.36,5],[.55,-10],[.91,8],[1.3,-5],[1.76,2.6],[2.19,-1.8],[2.67,0]])
  turn('hackle',[[0,0],[.31,-2],[.57,-7],[.89,9],[1.26,-4],[1.71,1.9],[2.15,-.5],[2.57,0]])
  turn('ruffRight',[[0,0],[.31,2.2],[.55,-6.3],[.9,4.2],[1.42,-2.7],[1.98,1.5],[2.69,0]])
  turn('ruffLeft',[[0,0],[.36,-3],[.63,6.5],[1.04,-3.7],[1.56,2],[2.14,-1],[2.67,0]])
  turn('loop',[[0,0],[.19,-6],[.27,-4],[.44,4],[.615,12],[.94,-4],[1.23,7],[1.54,-4],[1.85,6],[2.16,-4],[2.48,2],[2.8,0]])
  turn('garnet',[[0,0],[.26,-4],[.45,6],[.57,12],[.92,-6],[1.25,5],[1.58,-3],[1.91,5],[2.21,-2],[2.52,1],[2.8,0]])
}
{
  const {bone,turn,move,scale,mesh,region}=make('Widow’s Fan',930,954)
  bone('pivot',930,1021)
  const count=20
  for(let i=0;i<=count;i++){
    const q=(i-count/2)/(count/2),name='rib'+i
    bone(name,930,1021,'pivot')
    const t=.35+.1*Math.abs(q)
    turn(name,[[0,0],[t,65*q],[t+.37,-3*q],[1.02,6*q],[1.27,0],[1.72,12*q],[1.94,-2*q],[2.47,0]])
  }
  mesh('silk','pivot',44,28,(x,y)=>{
    const angle=Math.atan2(x-930,Math.max(1,1021-y))
    const index=clamp(.5+angle/Math.PI)*count
    const i=Math.min(count-1,Math.floor(index))
    return blend('rib'+i,'rib'+(i+1),index-i)
  })
  bone('chain',929,1060,'pivot')
  bone('knot',940,1143,'chain')
  bone('ends',1037,1158,'knot')
  mesh('fringe','chain',17,10,(x,y)=>{
    const f=ease(1115,1165,y),tail=ease(955,1110,x)
    return {chain:(1-f)*(1-tail),knot:f*(1-tail),ends:tail}
  })
  bone('flower',929,1022,'pivot')
  region('rose','flower')
  turn('pivot',[[0,0],[.44,13],[.8,-6],[1.22,2],[1.73,-3],[2.42,0]])
  move('pivot',[[0,0,0],[.43,1,-32],[.84,0,34],[1.36,0,3],[1.88,3,10],[2.5,0,0]])
  turn('chain',[[0,0],[.56,-29],[.99,23],[1.45,-13],[1.9,7],[2.28,-4],[2.7,0]])
  turn('knot',[[0,0],[.65,19],[1.04,-29],[1.59,12],[2.08,-8],[2.6,0]])
  turn('ends',[[0,0],[.75,15],[1.2,-18],[1.75,9],[2.26,-5],[2.8,0]])
  scale('flower',[[0,1,1],[.44,.88,.88],[.87,1.12,1.12],[1.18,1,1],[1.88,1.05,1.05],[2.36,1,1]])
}
for(const {name,rig} of rigs)writeFileSync(dir+name+'.json',JSON.stringify(rig))
// The paper strip and the skeletal animation must agree on the very
// first frame, including when a reel leaves or reduced motion is active.
const layers=[]
for(const [id,{rig}] of rigs.entries()){
  const [x,y]=centers[id]
  for(const {attachment:name} of rig.slots){
    if(!name)continue
    const {left,top}=parts[name]
    layers.push({input:dir+'images/'+name+'.png',left:700*id+350+left-x,top:350+top-y})
  }
}
const strip=await sharp({create:{width:2800,height:700,channels:4,background:'#00000000'}})
  .composite(layers).png().toBuffer()
await sharp(strip).resize(1280,320).webp({quality:96,smartSubsample:true}).toFile(dir+'strip.webp')
export {rigs}
