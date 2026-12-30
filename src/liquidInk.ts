import {Rectangle,Texture} from 'pixi.js'
import type {BonePose} from '@esotericsoftware/spine-core'

// Inner glass boundaries, measured in the 320px setup pose. Keep all gold
// bevels outside the fluid. Coordinates of moving wing gems are bone local.
type Vessel={path:Path2D,x:number,y:number,w:number,h:number}
function glass(d:string,x:number,y:number,w:number,h:number):Vessel{
  return {path:new Path2D(d),x,y,w,h}
}
function oval(x:number,y:number,rx:number,ry:number):Vessel{
  const path=new Path2D()
  path.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  return {path,x,y,w:rx,h:ry}
}
const vessels:Vessel[][]=[
  [glass('M162 147L185 185L163 226L137 185Z',161,185,25,40),
   glass('M97 139Q115 130 150 121Q144 148 128 165L117 165L121 179L115 192Q91 184 97 139Z M175 121Q208 129 228 140Q234 182 211 191L204 179L209 165L197 165Q179 145 175 121Z',162,154,71,36)],
  [oval(-83,27,8,8),oval(83,27,8,8),
   glass('M-27 -19Q-50 -36 -70 -54Q-69 -36 -27 -19Z M-24 -14Q-40 -35 -59 -28Q-49 -18 -24 -14Z',-47,-30,24,18),
   glass('M27 -19Q50 -36 70 -54Q69 -36 27 -19Z M24 -14Q40 -35 59 -28Q49 -18 24 -14Z',47,-30,24,18)],
  [glass('M75 34Q163 14 244 32Q226 52 151 49Q92 48 75 34Z',160,35,84,15),oval(158,93,10,14)],
  [oval(95,89,19,19),glass('M150 162L158 154L224 218L214 226Z',187,191,39,36)],
  [glass('M162 272C107 209 43 177 30 111C17 37 99 11 142 70L164 99L183 68C226 9 309 38 294 114C282 169 222 211 162 272Z',162,139,133,132)],
  [glass('M161 43C180 92 239 113 269 150C304 198 257 275 184 229L161 204L138 229C72 271 19 201 52 154C89 109 133 91 161 43Z',161,160,121,116)],
  [glass('M133 140C70 75 110 31 162 31C213 31 252 81 190 141C256 93 312 155 276 209C252 248 195 238 161 195C127 239 58 251 39 197C26 151 74 108 133 140Z',159,146,122,111)],
  [glass('M152 45Q170 89 240 148Q176 207 152 264Q125 200 65 148Q130 91 152 45Z',152,149,85,107)],
  [glass('M162 43L173 68L162 84L150 68Z',162,64,12,21),oval(37,256,8,8),oval(284,256,8,8)],
  [glass('M106 143Q110 105 160 101Q213 104 215 143Q214 187 160 192Q111 190 106 143Z',160,149,55,47)],
  [glass('M162 70C174 105 207 140 206 178C208 245 112 245 113 179Q113 153 162 70Z',160,155,47,80)]
]
const ruby=['#360016','#ff3345','#c90027','#ff0b32','#ffb398']
const colors=[
  ruby,ruby,ruby,ruby,ruby,
  ['#051037','#22bfff','#0754cf','#3e97ff','#acfaff'],
  ['#021d28','#00ecd3','#00887f','#15c6ad','#a5fff3'],
  ['#460517','#ff713d','#dc161c','#ff491e','#ffe896'],
  ruby,ruby,ruby
]
const side=144,pitch=side+4,steps=34
const impulse=(age:number)=>age>=0&&age<1900?Math.exp(-age*.0026)*Math.sin(age*.014):0

// One spill follows the outside of the cup. The surface, spill and splash
// share the same small canvas tile, including the tilt from a reel stop.
function chaliceSpill(ctx:CanvasRenderingContext2D,now:number,index:number,impact:number){
  const ease=(v:number)=>{const p=Math.max(0,Math.min(1,v));return p*p*(3-2*p)}
  const period=3420+(index%4)*170
  const p=(now/period+index*.618034)%1
  const wet=ease(p/.15)*(1-ease((p-.73)/.23))
  const kick=impact<0||impact>850?0:ease(impact/120)*(1-ease((impact-180)/670))
  if(wet+kick<.003)return
  const tau=2*Math.PI
  function oval(x:number,y:number,w:number,h:number,color:string,angle=0){
    ctx.fillStyle=color
    ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,tau);ctx.fill()
  }
  function gloss(x:number,w:number){
    const liquid=ctx.createLinearGradient(x-w,0,x+w,0)
    liquid.addColorStop(0,'#55000b')
    liquid.addColorStop(.25,'#fa1327')
    liquid.addColorStop(.54,'#d00013')
    liquid.addColorStop(.82,'#74000c')
    liquid.addColorStop(1,'#ff1022')
    return liquid
  }
  // A flared lip narrows into a tail behind the round advancing bead.
  function pour(x:number,y:number,reach:number,bend:number,r:number,pinch=0){
    if(reach<1||r<.6)return
    const tip=x+bend,end=y+reach
    const neck=r*(.64-.6*pinch),joint=y+reach*.7
    const base=Math.min(reach*.3,21)
    ctx.beginPath()
    ctx.moveTo(x-2.4*r,y)
    ctx.bezierCurveTo(x-r,y+3,x-.8*r,y+base,tip-neck,joint)
    ctx.bezierCurveTo(tip-neck,joint+(end-joint)*.5,tip-r,end-r,tip-r,end)
    ctx.bezierCurveTo(tip-r,end+1.6*r,tip+r,end+1.6*r,tip+r,end)
    ctx.bezierCurveTo(tip+r,end-r,tip+neck,joint+(end-joint)*.5,tip+neck,joint)
    ctx.bezierCurveTo(x+r,y+base,x+r,y+3,x+2.4*r,y-2)
    ctx.lineWidth=2.4;ctx.strokeStyle='#45020c';ctx.stroke()
    ctx.fillStyle=gloss(tip,r*1.25);ctx.fill()
    oval(tip-.42*r,end-.11*r,.2*r,.53*r,'#ffe0bf',.15)
    ctx.beginPath()
    ctx.moveTo(x-.61*r,y+3)
    ctx.quadraticCurveTo(x-.58*r,y+base*.6,tip-neck*.52,joint)
    ctx.strokeStyle='#ff8374';ctx.lineWidth=1.95*(1-pinch);ctx.stroke()
  }
  const split=.62
  const grow=ease((p-.1)/.31)
  const stretch=ease((p-.37)/.25)
  const recoil=ease((p-split)/.17)
  const neck=ease((p-.525)/.095)
  const reach=p<split?77*grow+51*stretch:90*(1-recoil)+7*recoil
  const r=(p<split?5+4.7*grow:1.9+3*recoil)*wet
  const tipX=218
  // Two shorter, staggered rivulets stay on the porcelain. The long
  // one clears the underside at y=123, then stretches under gravity.
  pour(194,48,57*ease((p-.14)/.31)*(1-ease((p-.55)/.28)),5,5.8*wet)
  pour(239,41,61*ease((p-.05)/.27)*(1-ease((p-.39)/.42)),-3,6.4*wet)
  pour(224,44,reach,-6,r,p<split?neck:1-recoil)
  // A fresh slosh crosses the opposite lip on a win, landing or inspection.
  // It leaves the ongoing drip's phase and release velocity uninterrupted.
  pour(94,41,49*kick,5,6.3*kick)
  if(wet>.01){
    ctx.save()
    ctx.translate(215,44)
    ctx.scale(wet,wet*(1+.26*kick))
    ctx.beginPath()
    ctx.moveTo(-51,3)
    ctx.bezierCurveTo(-27,1,-14,-10,10,-10)
    ctx.bezierCurveTo(27,-11,42,-9,35,3)
    ctx.bezierCurveTo(22,-1,17,21,8,17)
    ctx.bezierCurveTo(-5,6,-10,21,-25,13)
    ctx.quadraticCurveTo(-41,7,-51,3)
    const lip=ctx.createLinearGradient(0,-9,0,17)
    lip.addColorStop(0,'#81000c');lip.addColorStop(.32,'#fd1825')
    lip.addColorStop(.61,'#c20016');lip.addColorStop(1,'#690012')
    ctx.fillStyle=lip;ctx.fill()
    oval(-18,4,17,1.7,'#ff6254',.08)
    oval(8,-1,11,1.9,'#fff1ce',-.15)
    oval(24,-5,4,1.35,'#ffb78a',.1)
    ctx.restore()
  }
  if(p<split)return
  // A falling bead lands on the gilded foot. Its mass spreads sideways
  // into a short film as four smaller drops fly out and fall back.
  const fall=(p-split)*period/336
  if(fall<1){
    const elongation=1+.61*Math.exp(-fall*4)*Math.cos(fall*11)+.34*fall*fall
    const x=tipX-3*fall,y=172+83*fall*fall
    const width=10/Math.sqrt(elongation)
    oval(x,y,width+1.7,12*elongation+1.7,'#39020b')
    oval(x,y,width,12*elongation,'#ed001a')
    oval(x+width*.28,y+1,width*.59,9*elongation,'#980014')
    oval(x-width*.42,y-1,2.25,5.7*elongation,'#fff1ca',.23)
    return
  }
  const splash=(fall-1)*336/382
  if(splash>=1)return
  const fade=1-ease((splash-.42)/.58)
  oval(215,265,(10+18*ease(splash*3))*fade,6*fade,'#d5011b',.28)
  for(let i=0;i<4;i++){
    const size=(4.9-.63*i)*fade
    const x=215+(i%2?1:-1)*(4+splash*(27+9*i))
    const y=263-4*splash*(1-splash)*(18+8*i)+splash*12
    oval(x,y,size,size*1.65,'#ef0318',i%2?.65:-.65)
    oval(x-1,y-1,size*.38,size*.68,'#ffa287')
  }
}

// One atlas upload for all reels. Every cavity has a primary standing wave,
// a travelling ripple and a damped reaction to reel deceleration or inspection.
export function createLiquidInk(){
  const surface=document.createElement('canvas')
  surface.width=pitch*6;surface.height=pitch*3
  const ctx=surface.getContext('2d')!
  const base=Texture.from(surface,true)
  const textures:Texture[]=[]
  const crest=new Float32Array(steps+1)
  let dirty=false
  function attach(index:number){
    const x0=(index%6)*pitch+2,y0=Math.floor(index/6)*pitch+2
    const texture=new Texture({source:base.source,frame:new Rectangle(x0,y0,side,side)})
    textures.push(texture)
    const phase=index*2.39996
    let previous=-1,last=-Infinity
    return (id:number,now:number,hit:number,touch:number,land:number,wings?:BonePose[],swing=0)=>{
      const tick=Math.floor(now/32)
      if(id===previous&&tick===last&&id!==1&&id!==8)return texture
      last=tick;previous=id;dirty=true
      const t=now*.001
      const kick=impulse(land)*.53+impulse(hit)*.41+impulse(touch)*.49
      const [shadow,light,mid,glow,rim]=colors[id]
      ctx.save()
      ctx.clearRect(x0,y0,side,side)
      ctx.translate(x0,y0);ctx.scale(side/320,side/320)
      ctx.beginPath();ctx.rect(0,0,320,320);ctx.clip()
      for(const [j,v] of vessels[id].entries()){
        ctx.save()
        if(id===8&&j>0)ctx.translate(swing,(j===1?-.48:.48)*swing)
        if(id===1&&!wings)ctx.translate(160,160)
        if(id===1&&wings){
          const b=wings[j]
          ctx.transform(b.a,b.c,-b.b,-b.d,160+b.worldX,160+b.worldY)
          ctx.translate((j<2?9:8)*(j%2?-1:1),j<2?10:4)
        }
        ctx.clip(v.path)
        const theta=t*(2.9+.11*(index%5))+phase+j*2.1
        const tilt=.155*Math.sin(theta)+.066*Math.cos(theta*.61)+kick*(index%2?1:-1)
        const depth=v.h*(.088+.19*Math.abs(kick))
        const x=v.x-v.w-2,step=(2*v.w+4)/steps
        const top=v.y-v.h-5,bottom=v.y+v.h+5
        const level=v.y-.045*v.h+.06*v.h*Math.sin(theta*1.7)
        const big=id>=4&&id<=7
        ctx.globalAlpha=big?.48:.31
        ctx.fillStyle=shadow;ctx.fillRect(x,top,step*steps,bottom-top)
        for(let k=0;k<=steps;k++){
          const u=k*2/steps-1
          crest[k]=level+v.h*tilt*u+depth*(Math.sin(4*u+theta*1.21)+.31*Math.sin(8*u-theta*1.63))
            -v.h*.076*Math.abs(u)**6
        }
        function line(offset:number,from=0,to=steps){
          ctx.beginPath()
          for(let k=from;k<=to;k++)ctx.lineTo(x+k*step,crest[k]+offset)
        }
        // The pupil stays jet black behind the glass.
        if(id===9){
          const pupil=new Path2D()
          pupil.rect(x,top,step*steps,bottom-top)
          pupil.moveTo(160,94);pupil.quadraticCurveTo(143,143,160,200)
          pupil.quadraticCurveTo(179,143,160,94)
          ctx.clip(pupil,'evenodd')
        }
        const liquid=ctx.createLinearGradient(0,level-.27*v.h,0,bottom)
        liquid.addColorStop(0,mid);liquid.addColorStop(.26,light)
        liquid.addColorStop(.55,mid);liquid.addColorStop(.81,shadow);liquid.addColorStop(1,glow)
        line(0);ctx.lineTo(x+step*steps,bottom);ctx.lineTo(x,bottom);ctx.closePath()
        ctx.globalAlpha=big?.73:.61;ctx.fillStyle=liquid;ctx.fill()
        ctx.lineJoin='round';ctx.lineCap='round'
        const scale=Math.max(1.8,Math.min(v.h*.075,8))
        line(-scale*.17);ctx.strokeStyle=shadow;ctx.lineWidth=scale*1.7;ctx.globalAlpha=.79;ctx.stroke()
        line(0);ctx.strokeStyle=light;ctx.lineWidth=scale;ctx.globalAlpha=1;ctx.stroke()
        line(-.35*scale);ctx.strokeStyle=rim;ctx.lineWidth=Math.max(1.4,scale*.4);ctx.stroke()
        if(v.w>28){
          const pos=5+Math.round(4*Math.cos(theta*.79))
          line(2,pos,pos+8);ctx.strokeStyle='#fff8da';ctx.lineWidth=scale*.51;ctx.stroke()
          line(scale*1.3,19,28);ctx.strokeStyle=rim;ctx.globalAlpha=.72;ctx.stroke()
          for(let n=0;n<(big?8:4);n++){
            const q=(t*(.48+n*.026)+phase+n*.618)%1
            const k=4+((n*11+index)%27)
            const px=x+k*step+Math.sin(theta+q*6+n)*v.w*.045
            const py=crest[k]+(1-q)*v.h*.84
            const r=(.024+.012*(n%4))*v.h*Math.sin(Math.PI*q)**.48
            ctx.globalAlpha=.76;ctx.fillStyle=shadow
            ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill()
            ctx.fillStyle=rim;ctx.beginPath();ctx.arc(px-r*.25,py-r*.32,r*.63,0,Math.PI*2);ctx.fill()
          }
        }
        ctx.restore()
      }
      if(id===2)chaliceSpill(ctx,now,index,Math.min(hit<0?Infinity:hit,land<0?Infinity:land,touch))
      ctx.restore()
      return texture
    }
  }
  return {attach,commit(){if(dirty)base.source.update();dirty=false},
    destroy(){for(const texture of textures)texture.destroy();base.destroy(true)}}
}
