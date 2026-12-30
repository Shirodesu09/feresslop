import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {sections} from './rows.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
mkdirSync('ensemble',{recursive:true})

// Stage space is Y-down. Spine local coordinates are Y-up. Eight continuous
// surfaces keep the painted hands, collars, seats and their shadows together.
const bones=[{name:'root'}],slots=[],attachments={},layers=[],eyes=[]
const animations={vigil:{bones:{},slots:{}},curse:{bones:{},slots:{}}}
let atlas='guests.webp\nsize: 2048, 2048\nfilter: MipMapLinearLinear, Linear\n'
const round=n=>+n.toFixed(4)
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const cycle=23
function pack(name,input,left,top,width,height){
  writeFileSync('ensemble/'+name+'.png',input)
  atlas+=name+'\n  bounds: '+[left,top,width,height].join(', ')+'\n'
  layers.push({input,left,top})
}
function curve(points){
  return points.map(([t,v],i)=>{
    const frame={time:round(t),value:round(v)},next=points[i+1]
    if(next){
      const d=.39*(next[0]-t)
      frame.curve=[t+d,v,next[0]-d,next[1]].map(round)
    }
    return frame
  })
}

let number=0
for(const section of sections){
  const {name,rect:[x0,y0,w,h],grid:[cols,rows],atlas:[left,top,width,height],pit,slope=0}=section
  const [cx,cy,sw,sh]=section.crop??[0,0,2172,724]
  const image=sharp((section.source??(section.crop?'balconies':name))+'.png')
    .extract({left:cx,top:cy,width:sw,height:sh}).resize(width,height,{fit:'fill'})
  // Fade only into deep shadow. The front edge is clipped to the actual
  // balcony or apron in the renderer, not a dark rectangle on the player.
  const shade=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><linearGradient id="v" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="white" stop-opacity="0"/><stop offset="${pit?.23:.22}" stop-color="white"/>
    <stop offset=".92" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="${slope?0:1}"/></linearGradient>
    <linearGradient id="h"><stop stop-color="white" stop-opacity="0"/><stop offset=".04" stop-color="white"/>
    <stop offset=".96" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
    <mask id="edge"><rect width="100%" height="100%" fill="url(#h)"/></mask></defs>
    <rect width="100%" height="100%" fill="url(#v)" mask="url(#edge)"/></svg>`)
  pack(name,await image.composite([{input:shade,blend:'dest-in'}]).png().toBuffer(),left,top,width,height)
  const pos=(u,v)=>[x0+w*u,y0+(h-Math.abs(slope))*v+(slope<0?1-u:u)*Math.abs(slope)]
  const near=pit?8:slope?0:3
  const people=section.faces.map(([lx,ly,rx,ry,farScale=1],i)=>{
    const j=number++,primary=i<near
    const [x,y]=pos((lx+(rx??lx))/(2*sw),(ly+(ry??ly))/(2*sh))
    const span=(pit?(primary?22:12):slope?12:primary?24:13)
    const bone=name+'-'+i,index=bones.length,base=y+.42*span
    bones.push({name:bone,parent:'root',x:round(x-360),y:round(405-base)})
    const sign=(j*13%11<5?-1:1)
    const start=.3+(j*1.782)%14.9,duration=1.8+(j*1.163)%2.65
    const amount=(primary?1:.56)*(.72+(j*1.73%1)*.52)
    const lean=sign*amount*(j%6===1?4.2:2.7)
    const breath=2.25+j*.319%1.61
    const bob=Array.from({length:9},(_,k)=>[k*cycle/8,amount*.42*Math.sin(k*breath+j*3.1)])
    bob[8][1]=bob[0][1]
    const movement={
      translatey:curve(bob),
      translatex:curve([[0,0],[start,0],[start+.94,-lean*.33],[start+duration,-lean*.42],[start+duration+1.48,0],[cycle,0]]),
      rotate:curve([[0,0],[start,0],[start+1.33,lean],[start+duration,lean*.83],
        [start+duration+1.28,-lean*.19],[start+duration+2.07,0],[cycle,0]])
    }
    // Some visitors' hands touch their masks. Move only a small amount at
    // the cheek. The easing into the shoulder leaves the armrests fixed.
    for(const take of Object.values(animations))take.bones[bone]=movement
    const points=rx==null?[[lx,ly]]:[[lx,ly],[rx,ry]]
    for(const [side,[px,py]] of points.entries()){
      const [ex,ey]=pos(px/sw,py/sh)
      const id=bone+'-ember-'+side
      const radius=span*(primary?.229:.204)*(side===1?farScale:1)
      eyes.push({id,bone,x:ex-x,y:base-ey,radius,angle:rx==null?0:-Math.atan2(ry-ly,rx-lx)*180/Math.PI})
      const appear=(j*6.273+2.92)%17.8,peak=primary?1:.67
      const arc=.68+(j*1.09)%1.18
      animations.vigil.slots[id]={alpha:curve([[0,0],[appear,0],[appear+.72,peak],[appear+1.27+arc,peak*.87],
        [appear+2.63+arc,0],[cycle,0]])}
      const level=primary?.93:.64
      animations.curse.slots[id]={alpha:curve([[0,level],[appear,level],[appear+.091,.01],
        [appear+.26,level],[appear+2.11,level*.78],[appear+4.5,level],[cycle,level]])}
    }
    return {x,y,base,index,span}
  })
  const vertices=[],uvs=[],triangles=[],map=[]
  function vertex(i,j){
    const u=i/cols,v=j/rows,[x,y]=pos(u,v)
    map[j*(cols+1)+i]=uvs.length/2
    uvs.push(round(u),round(v))
    const edge=ease(Math.min(u,1-u,v,1-v)*18)
    const weights=[]
    let sum=0
    for(const p of people){
      const dx=(x-p.x)/p.span,dy=(y-p.y)/p.span
      const distance=Math.hypot(dx/.61,dy/(dy>0?.85:.69))
      const weight=ease((1-distance)/.68)*edge
      if(weight>.004){sum+=weight;weights.push([p.index,x-p.x,p.base-y,weight])}
    }
    if(sum<.999)weights.push([0,x-360,405-y,1-sum])
    vertices.push(weights.length)
    for(const [index,bx,by,weight] of weights)vertices.push(index,round(bx),round(by),round(weight/Math.max(sum,1)))
  }
  for(let i=0;i<cols;i++)vertex(i,0)
  for(let j=0;j<rows;j++)vertex(cols,j)
  for(let i=cols;i>0;i--)vertex(i,rows)
  for(let j=rows;j>0;j--)vertex(0,j)
  const hull=uvs.length/2
  for(let j=1;j<rows;j++)for(let i=1;i<cols;i++)vertex(i,j)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i
    triangles.push(map[a],map[a+cols+1],map[a+1],map[a+1],map[a+cols+1],map[a+cols+2])
  }
  slots.push({name,bone:'root',attachment:name})
  attachments[name]={[name]:{type:'mesh',width,height,uvs,vertices,triangles,hull}}
}
const glow=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64">
  <defs><radialGradient id="iris"><stop stop-color="#ffceb0"/><stop offset=".16" stop-color="#ff5440"/>
  <stop offset=".41" stop-color="#fc0010"/><stop offset=".65" stop-color="#dd0010" stop-opacity=".5"/>
  <stop offset="1" stop-color="#af0006" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="48" cy="32" rx="48" ry="32" fill="url(#iris)" opacity=".62"/>
  <ellipse cx="48" cy="32" rx="35" ry="13" fill="url(#iris)"/></svg>`)
pack('ember',await sharp(glow).png().toBuffer(),1380,1780,96,64)
for(const {id,bone,x,y,radius,angle} of eyes){
  slots.push({name:id,bone,attachment:'ember',color:'ffffff00',blend:'additive'})
  attachments[id]={ember:{x:round(x),y:round(y),width:round(radius),height:round(radius*.74),rotation:round(angle)}}
}
await sharp({create:{width:2048,height:2048,channels:4,background:'#00000000'}})
  .composite(layers).webp({quality:93,smartSubsample:true,alphaQuality:100}).toFile('../../public/sprites/guests.webp')
writeFileSync('Guests.atlas',atlas)
writeFileSync('walls.json',JSON.stringify(sections.map(s=>s.outline)))
writeFileSync('Guests.json',JSON.stringify({
  skeleton:{spine:'4.3.26',images:'./ensemble/',fps:30,x:-360,y:0,width:720,height:405},
  bones,slots,skins:[{name:'default',attachments}],animations
}))
console.log(sections.length,'continuous paintings,',number,'moving patrons,',eyes.length,'eye lights')
