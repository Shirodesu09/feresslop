import {Rectangle,Texture} from 'pixi.js'

// The four inner contours stop just inside the heavy black keyline. Work in
// the original 320 by 320 print coordinates and leave the outer plate alone.
const cups=[
  'M34 91Q52 25 106 47L160 102L211 47Q275 25 286 90Q281 149 230 195L160 260L75 186Q34 141 34 91Z',
  'M162 53Q141 87 83 130C29 177 42 240 91 240Q126 239 149 206Q160 192 172 207Q197 241 225 239C279 236 289 171 235 128Q182 83 162 53Z',
  'M106 80C103 34 198 11 214 72Q220 105 197 133C304 94 315 236 235 236Q193 237 177 199Q160 182 145 199C87 284 -4 200 57 140Q80 115 125 133Q104 111 106 80Z',
  'M161 51Q192 104 255 155Q199 204 161 260Q124 206 67 155Q135 91 161 51Z'
]
const level=[157,165,173,166]
const slope=[-.06,-.27,-.13,-.34]
const width=144,height=96,stride=width+4,pitch=height+4
const tau=2*Math.PI
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const wavelet=(age:number)=>age>=0&&age<2?Math.exp(-2.9*age)*Math.sin(age*12):0
const sampleCount=48
const step=288/sampleCount

// Keep the original flecks and paper colour above the ink. Where the old
// black pool was printed, reconstruct the paper from nearby clear stock.
function paperStock(image:CanvasImageSource){
  const paper=document.createElement('canvas')
  paper.width=width*4;paper.height=height
  const c=paper.getContext('2d')!
  for(let s=0;s<4;s++)c.drawImage(image,s*320+16,388,288,192,s*width,0,width,height)
  const source=c.getImageData(0,0,paper.width,height)
  const output=c.createImageData(paper.width,height)
  const src=source.data,out=output.data
  for(let y=0;y<height;y++)for(let x=0;x<paper.width;x++){
    const i=(x+y*paper.width)*4
    const seed=x*73856093^y*19349663
    const suit=Math.floor(x/width)
    const tone=suit===0?0:(seed&7)-4
    const paperIndex=4*(suit*width+64+paper.width*14)
    const fleck=y<56&&src[i-16]>145&&src[i+16]>145&&src[i+paper.width*16]>145
    const keep=src[i]>145||y<14||src[i]>60&&y<26||fleck
    for(let k=0;k<3;k++)out[i+k]=keep?src[i+k]:src[paperIndex+k]+tone
    out[i+3]=255
  }
  c.putImageData(output,0,0)
  return paper
}

export function createLiquidInk(sheet:Texture){
  const paper=paperStock(sheet.source.resource as CanvasImageSource)
  const clips=cups.map(d=>new Path2D(d))
  // Only the middle band changes. Eighteen patches share one upload on an
  // animation frame. No filter or render pass per reel or per symbol.
  const atlas=document.createElement('canvas')
  atlas.width=stride*6;atlas.height=pitch*3
  const ctx=atlas.getContext('2d')!
  const base=Texture.from(atlas,true)
  const frames:Texture[]=[]
  const surface=new Float32Array(sampleCount+1)
  let dirty=false
  const epoch=performance.now()
  function attach(index:number){
    const ox=index%6*stride+2,oy=Math.floor(index/6)*pitch+2
    const texture=new Texture({source:base.source,frame:new Rectangle(ox,oy,width,height)})
    frames.push(texture)
    const phase=index*2.39996
    const speed=1.32+(index*7%13)*.045
    let last=-Infinity,previous=-1
    function paint(id:number,now:number,hitAge:number,inspectAge:number,landAge:number){
      const s=id-4
      // Share the refresh budget even as different cells land on different
      // frames. Repaint immediately if the server supplies a different suit.
      const tick=Math.floor((now-epoch)/40)
      if(s===previous&&tick===last)return texture
      previous=s;last=tick;dirty=true
      const time=(now-epoch)/1000
      const theta=phase+time*speed+s*1.37
      const swell=Math.sin(theta)*.68+.32*Math.sin(theta*1.63+.6)
      const impact=wavelet(landAge*.001)*30+wavelet(inspectAge*.001)*39+wavelet(hitAge*.001)*49
      const tilt=14*swell+impact*(index%2?1:-1)
      const amplitude=9+Math.abs(impact)*.36
      ctx.save()
      ctx.translate(ox,oy)
      ctx.clearRect(0,0,width,height)
      ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip()
      ctx.scale(.5,.5);ctx.translate(-16,-68)
      ctx.clip(clips[s])
      ctx.drawImage(paper,s*width,0,width,height,16,68,288,192)
      // A rotating first mode plus a shorter returning wave. The oblique
      // pool preserves the original weighting of each suit's illustration.
      ctx.fillStyle='#030204'
      ctx.beginPath()
      for(let n=0;n<=sampleCount;n++){
        const x=16+step*n,u=(x-160)/144
        const crest=Math.sin(4.4*u-theta*1.49)
        const ripple=Math.cos(8.7*u+theta*1.15)
        const wall=Math.max(0,Math.abs(u)-.63)
        const y=level[s]+slope[s]*(x-160)+tilt*u+amplitude*(crest+.38*ripple)
          -wall*wall*120-.18*impact
        surface[n]=y
        ctx.lineTo(x,y)
      }
      ctx.lineTo(304,264);ctx.lineTo(16,264);ctx.closePath();ctx.fill()
      // Broken parallel edges show the slow return flow under the crest.
      ctx.lineCap='round'
      for(let j=0;j<2;j++){
        const from=(j?26:8)+Math.round(Math.sin(theta+j)*4)
        ctx.strokeStyle='rgba(171,153,144,.5)'
        ctx.lineWidth=2.7
        ctx.beginPath()
        for(let n=from;n<=from+7;n++)ctx.lineTo(16+step*n,surface[n]+6)
        ctx.stroke()
      }
      // Small ink flecks follow the moving boundary, with a few trapped
      // air pockets rising from the black field and closing at its surface.
      for(let j=0;j<17;j++){
        const p=(time*(.43+(j%4)*.07)+index*.401+j*.618)%1
        const n=8+(j*19+index*7)%33
        const x=16+step*n+Math.sin(theta+j)*5
        const pore=j%4===0
        const dy=pore?6+(1-p)*33:-4-p*(10+(j*7)%29)
        const radius=Math.sin(p*Math.PI)*(pore?4.4:1.6+(j%3)*.91)
        ctx.fillStyle=pore?'#897c75':'#0c0809'
        ctx.beginPath()
        ctx.arc(x,surface[n]+dy,radius,0,tau)
        ctx.fill()
      }
      ctx.restore()
      return texture
    }
    return paint
  }
  return {attach,commit(){
    if(dirty){base.source.update();dirty=false}
  },destroy(){
    frames.forEach(t=>t.destroy())
    base.destroy(true)
  }}
}
