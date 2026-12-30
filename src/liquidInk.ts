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
      ctx.restore()
      return texture
    }
  }
  return {attach,commit(){if(dirty)base.source.update();dirty=false},
    destroy(){for(const texture of textures)texture.destroy();base.destroy(true)}}
}
