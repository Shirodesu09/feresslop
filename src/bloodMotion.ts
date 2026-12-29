import {type Container,Rectangle,Sprite,Texture} from 'pixi.js'

const tau=Math.PI*2
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
function ease(x:number){
  const p=clamp(x)
  return p*p*(3-2*p)
}

// Clip only exposed tails on a copy. The original is still used on a moving
// reel and in reduced-motion mode. Coordinates are local to the 320 px print.
function dryPlates(sheet:Texture){
  const image=document.createElement('canvas')
  image.width=1280
  image.height=960
  const ctx=image.getContext('2d')!
  ctx.drawImage(sheet.source.resource as CanvasImageSource,0,0)
  function trim(id:number,path:string){
    ctx.save()
    ctx.translate(id%4*320,Math.floor(id/4)*320)
    ctx.globalCompositeOperation='destination-out'
    ctx.fill(new Path2D(path))
    ctx.restore()
  }
  trim(0,'M64 239Q156 263 254 239V317H64Z')
  trim(1,'M18 127H42L47 176H18Z M72 228L92 238V256H72Z M90 258H118V310H90Z '+
    'M200 258H217V302H200Z M226 230L243 218V259H226Z M267 144H285V187H262Z')
  trim(2,'M33 46H280V0H33Z M73 151H103V207H73Z M194 165L222 158V249H194Z M222 148L245 140V182H222Z')
  // Reconnect the narrow back lip under the two removed splash fans.
  // Moving beads can now leave the surface without a frozen splash behind.
  ctx.save()
  ctx.translate(640,0)
  ctx.fillStyle='#090609'
  ctx.fill(new Path2D('M61 54C68 23 239 22 260 54L232 59H80Z'))
  ctx.strokeStyle='#fff4dd'
  ctx.lineWidth=6
  ctx.lineCap='round'
  ctx.stroke(new Path2D('M63 49C91 26 224 22 254 47'))
  ctx.strokeStyle='#72000b'
  ctx.lineWidth=2
  ctx.stroke(new Path2D('M106 38Q126 34 149 34M201 36Q218 36 234 41'))
  ctx.restore()
  trim(3,'M31 146H52V169H31Z M60 151H90V216H60Z M146 177L164 188V205H146Z M224 276L242 267V308H224Z')
  trim(8,'M93 252L111 260V318H93Z M211 261L228 245V314H211Z')
  const texture=Texture.from(image,true)
  const clean=[0,1,2,3].map(i=>new Texture({source:texture.source,frame:new Rectangle(i*320,0,320,320)}))
  return {image,replacement:(id:number)=>clean[id],destroy(){
    clean.forEach(t=>t.destroy())
    texture.destroy(true)
  }}
}

// Root, pendant length, radius, free-fall travel and cycle in seconds.
// The droplets originate a few pixels inside the pools left by trim().
type Run=[x:number,y:number,length:number,radius:number,fall:number,seconds:number]
const runs:Partial<Record<number,Run[]>>={
  0:[[82,237,24,5,43,4.84],[105,239,37,7.4,32,3.51],[150,241,53,10,18,4.37],
     [193,241,30,6.6,40,2.95],[237,237,20,5.1,43,5.23]],
  1:[[37,120,43,6.2,56,3.27],[84,223,26,5.6,43,4.13],[105,249,32,6.4,27,3.89],
     [209,251,25,5.5,26,4.43],[233,217,33,6,41,4.87],[272,135,41,7,64,3.75]],
  2:[[91,142,45,9,66,3.67],[206,151,71,11,60,3.21],[233,135,37,8,53,4.62]],
  3:[[43,133,24,6.2,48,4.22],[75,141,54,9,68,3.25],[157,168,29,6.8,46,4.63],[235,259,31,6.8,21,3.56]],
  8:[[103,243,51,6.8,17,3.41],[218,243,48,6.3,20,4.72]]
}
const release=.77
const levels=88
function pendantDepth(p:number){
  // Surface tension holds a shallow meniscus before stretching the bridge.
  return p<release ? .15+.39*ease(p/.56)+.29*ease((p-.39)/.31)+.17*ease((p-.67)/.10)
    : .15+.60*(1-ease((p-release)/.091))+.064*Math.sin((p-.86)*52)*ease((p-.86)/.03)*(1-ease((p-.89)/.1))
}

// One continuous outline from the flared root through a thinning neck
// to the belly of a bead. Bake the changing curvature and wet highlight
// once for all 18 cells. Runtime work is limited to sprite transforms.
function bloodArt(){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=800
  const ctx=canvas.getContext('2d')!
  const frames:Texture[]=[]
  function tile(x:number,y:number,width:number,height:number,paint:()=>void){
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,0,width,height)
    ctx.clip()
    paint()
    ctx.restore()
    const tex=new Texture({source:atlas.source,frame:new Rectangle(x,y,width,height)})
    frames.push(tex)
    return tex
  }
  function ink(fill:string,d:string){
    ctx.fillStyle=fill
    ctx.fill(new Path2D(d))
  }
  const atlas=Texture.from(canvas,true)
  const pendant=Array.from({length:levels+1},(_,i)=>tile(i%23*44+1,390+Math.floor(i/23)*100,42,98,()=>{
    ctx.translate(21,5)
    const p=i/levels,depth=pendantDepth(p)*64
    const pinch=ease((p-.66)/.11)*(1-ease((p-release)/.085))
    const r=p<release ? 4+5.9*ease(p/.66)-pinch*.8 : 4-3.2*(1-ease((p-release)/.09))
    const neck=(3.3+1.1*Math.sin(p*4))*(1-pinch*.87)
    const sway=2.1*Math.sin(p*tau)*depth/64
    const mid=depth*.51,corner=Math.min(depth*.38,11)
    ctx.beginPath()
    ctx.moveTo(-5,0)
    ctx.bezierCurveTo(-6,corner,sway-neck,mid*.58,sway-neck,mid)
    ctx.bezierCurveTo(sway-neck,mid+(depth-mid)*.54,-r,depth-r*.85,-r,depth)
    ctx.bezierCurveTo(-r,depth+1.65*r,r,depth+1.65*r,r,depth)
    ctx.bezierCurveTo(r,depth-r*.85,sway+neck,mid+(depth-mid)*.66,sway+neck,mid)
    ctx.bezierCurveTo(sway+neck,mid*.58,6,corner,5,0)
    ctx.quadraticCurveTo(0,-5,-5,0)
    const red=ctx.createLinearGradient(-10,0,10,0)
    red.addColorStop(0,'#b8000a')
    red.addColorStop(.31,'#ff1620')
    red.addColorStop(.65,'#f6000b')
    red.addColorStop(1,'#98000d')
    ctx.fillStyle=red
    ctx.fill()
    ctx.strokeStyle='#480008'
    ctx.lineWidth=1.25
    ctx.stroke()
    ctx.clip()
    ctx.fillStyle='#ff000b'
    ctx.fillRect(-16,-1,32,5)
    // A broad reflection travels down the film and wraps over the drop.
    const z=depth*ease((p-.04)/.60)
    ctx.fillStyle='#ff8170'
    ctx.beginPath()
    ctx.ellipse(sway-neck*.46,z,1.25,Math.min(10,depth*.24),.04,0,tau)
    ctx.fill()
    ctx.fillStyle='#fff0c9'
    ctx.beginPath()
    ctx.ellipse(-r*.57,depth-r*.07,r*.16,r*.53,.17,0,tau)
    ctx.fill()
    ctx.fillStyle='#ff6c57'
    ctx.beginPath()
    ctx.ellipse(r*.23,depth+r*.88,r*.36,r*.11,-.51,0,tau)
    ctx.fill()
  }))
  const bead=tile(32,2,32,40,()=>{
    ink('#510009','M16 0C15 8 1 12 1 24A15 15 0 1 0 31 24C31 14 19 7 16 0')
    ink('#ed0016','M16 0C16 9 3 13 3 24A13 13 0 1 0 29 24C29 14 18 7 16 0')
    ink('#ff2631','M16 4C15 13 4 15 5 26Q7 40 24 32Q12 24 16 4')
    ink('#ffdbc0','M12 13Q3 22 9 29Q7 24 12 13')
    ink('#fff2d2','M19 34Q25 32 27 27Q26 34 19 34')
  })
  const streak=tile(2,2,24,56,()=>{
    ink('#f40012','M12 1Q32 47 12 55Q-8 47 12 1')
    ink('#ff6752','M11 8Q1 47 10 49Q7 35 11 8')
    ink('#ffe2b9','M8 24Q4 43 8 42Z')
  })
  const surface=Array.from({length:48},(_,i)=>tile(68+i%6*158,2+Math.floor(i/6)*47,154,44,()=>{
    const a=tau*i/48
    ctx.beginPath()
    ctx.ellipse(77,22,75,17,-.05,0,tau)
    ctx.clip()
    ctx.fillStyle='#600013'
    ctx.fillRect(0,0,154,44)
    for(let j=0;j<2;j++){
      ctx.beginPath()
      for(let x=0;x<=156;x+=3){
        const y=14+9*j+6*Math.sin(a+j*2.1+x*.054)+3*Math.sin(x*.105-a*2)
        if(!x)ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      }
      ctx.lineTo(154,44)
      ctx.lineTo(0,44)
      ctx.fillStyle=j?'#ed0016':'#aa0014'
      ctx.fill()
      ctx.strokeStyle=j?'#ff8873':'#f40120'
      ctx.lineWidth=2.8
      ctx.stroke()
    }
    const x=79+45*Math.cos(a)
    ctx.beginPath()
    ctx.ellipse(x,22,21,5,-.08,.19,2.63)
    ctx.strokeStyle='#ffe0bd'
    ctx.lineWidth=2.4
    ctx.stroke()
  }))
  atlas.source.update()
  return {pendant,bead,streak,surface,destroy(){frames.forEach(t=>t.destroy());atlas.destroy(true)}}
}

export function createBloodMotion(sheet:Texture){
  const plates=dryPlates(sheet)
  const art=bloodArt()
  const epoch=performance.now()
  function attach(group:Container,index:number){
    const drops=Array.from({length:12},()=>{
      const part=new Sprite(art.bead)
      part.anchor.set(.5)
      part.visible=false
      group.addChild(part)
      return part
    })
    let count=0
    function draw(texture:Texture,x:number,y:number,w:number,h:number,alpha=1,angle=0){
      if(w<.1||h<.1||alpha<.005)return
      const s=drops[count++]
      s.texture=texture
      s.position.set(x,y)
      s.scale.set(w/texture.width,h/texture.height)
      s.rotation=angle
      s.alpha=alpha
      s.visible=true
    }
    const released=Array.from({length:6},()=>({x:0,y:0,velocity:0,t:-1,id:-1}))
    return (id:number,now:number,energy:number,fold:number,impact=0)=>{
      const channels=runs[id]
      const time=(now-epoch)*.001
      count=0
      if(id===2){
        const phase=(time*.51+index*.379)%1
        draw(art.surface[Math.floor(phase*art.surface.length)],159,55,154,38+5*impact,.97,.045*Math.sin(phase*tau))
        // A small pair of ballistic splashes at the rim, offset in time.
        for(let j=0;j<2;j++){
          const p=((phase+.13*j)%1)/.36
          if(p>=1)continue
          const size=(j?7:11)*Math.sin(Math.PI*p)
          draw(art.bead,128+58*j+(2*j-1)*24*p,54-4*p*(1-p)*(29+12*impact),size,size*1.49,1,(2*j-1)*.32)
        }
      }
      if(id===8){
        // Wet the mask's two printed tear paths in opposite phases.
        for(let j=0;j<2;j++){
          const p=(time/(j?3.87:3.14)+index*.337+j*.52)%1
          const q=ease(p),size=(10+4*energy)*ease(p/.12)*(1-ease((p-.83)/.17))
          draw(art.bead,j?211-3*q:106+7*q,156+(j?75:84)*q,size,size*1.8,.96)
        }
      }
      if(channels)for(let i=0;i<channels.length;i++){
        const [x,y,length,r,fall,period]=channels[i]
        const phase=time/period+index*.618034+i*.386+id*.127
        const cycle=Math.floor(phase),p=phase-cycle
        const reach=length*(.94+.06*Math.sin(cycle*2.29+index+i)+.09*impact)
        const width=r*(1+.10*energy+.14*impact)
        if(id===2){
          // The printed spill over the bowl feeds each hanging thread.
          const q=ease(p/.56)
          const widthAtLip=width*(1.20+.32*impact)
          draw(art.streak,x+(i===0?2:i===1?-3:3)*(1-q),71+(y-71)*q,
            widthAtLip,34+13*q,Math.sin(Math.PI*q))
        }
        const level=p<release?Math.min(67,Math.round(p*levels)):Math.max(68,Math.round(p*levels))
        const sy=reach*pendantDepth(p)/(64*pendantDepth(level/levels))
        let tx=x,ty=y
        if(id===1&&fold>0){
          // Attach only the root to the hinge. The body hangs vertically.
          const left=x<160,angle=fold*(left?.34:-.34),c=Math.cos(angle),s=Math.sin(angle)
          const dx=(x-160)*(1-fold),dy=y-160
          tx=160+fold*(left?-11:10)+c*dx-s*dy
          ty=160-fold*12+s*dx+c*dy
        }
        const angle=.041*Math.sin(7*p+index+2*i)+impact*.11*Math.sin(i*3+index)+(x<160?-1:1)*fold*.34
        const h=44*sy
        draw(art.pendant[level],tx-Math.sin(angle)*h,ty+Math.cos(angle)*h,width*4.2,98*sy,1,angle)
        // The detached drop keeps its release point and a little tangential
        // speed. Its vertical acceleration is independent of wing motion.
        const snap=released[i]
        if(p<release||snap.t!==cycle||snap.id!==id){
          snap.x=tx-Math.sin(angle)*reach
          snap.y=ty+Math.cos(angle)*reach
          snap.velocity=-angle*fall*.74
          snap.t=cycle
          snap.id=id
        }
        if(p>=release){
          const f=clamp((p-release)*period/Math.sqrt(fall/460))
          const size=width*(1-ease((f-.63)/.37))
          const stretch=1+.38*Math.exp(-6*f)*Math.cos(12*f)
          draw(art.bead,snap.x+snap.velocity*f,snap.y+fall*f*f,size*2/stretch,size*2.48*stretch,1,angle*(1-f))
        }
      }
      for(let i=count;i<drops.length;i++)drops[i].visible=false
      return count>0
    }
  }
  return {attach,image:plates.image,replacement:plates.replacement,destroy(){art.destroy();plates.destroy()}}
}
