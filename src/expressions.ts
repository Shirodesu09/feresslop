import {type Container,Matrix,Rectangle,Sprite,Texture} from 'pixi.js'

type Sample=(x:number,y:number,axis:0|1)=>number
type Expression={
  blink:number,wink:number,brow:number,smile:number,part:number,lookX:number,lookY:number
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const signed=(n:number)=>Math.max(-1,Math.min(1,n))
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)}
const density=2

// Work in the 1024 x 1536 print's coordinates. Only three small areas of
// the original are articulated. At rest the underlying plate shows through.
export function createExpressions(actor:Container,skin:Texture){
  const image=skin.source.resource as CanvasImageSource
  const canvas=document.createElement('canvas')
  canvas.width=344;canvas.height=104
  const g=canvas.getContext('2d')!
  const atlas=Texture.from(canvas,true)
  const matrix=new Matrix()
  let dirty=false
  function piece(u:number,x:number,y:number,w:number,h:number){
    const frame=new Rectangle(u,2,w*density,h*density)
    const texture=new Texture({source:atlas.source,frame})
    const view=new Sprite(texture)
    view.anchor.set(.5);view.eventMode='none';view.visible=false
    actor.addChild(view)
    const cx=x+w/2,cy=y+h/2
    let last=-1
    function prepare(sample:Sample,key:number,active:boolean){
      view.visible=active
      if(!active)return false
      // Sample both tangents, including the slight shear beneath the jaw.
      // The printed features follow the same local coordinate frame as the
      // original head, including mirrored orientation and breathing.
      const sx=sample(cx,cy,0),sy=sample(cx,cy,1)
      matrix.set(
        (sample(cx+8,cy,0)-sample(cx-8,cy,0))/32,
        (sample(cx+8,cy,1)-sample(cx-8,cy,1))/32,
        (sample(cx,cy+8,0)-sample(cx,cy-8,0))/32,
        (sample(cx,cy+8,1)-sample(cx,cy-8,1))/32,
        sx,sy
      )
      view.setFromMatrix(matrix)
      if(last===key)return false
      dirty=true;last=key
      g.save()
      g.setTransform(density,0,0,density,u-x*density,2-y*density)
      g.clearRect(x,y,w,h)
      g.beginPath();g.rect(x,y,w,h);g.clip()
      return true
    }
    function destroy(){view.destroy();texture.destroy()}
    return {prepare,destroy}
  }
  const near=piece(2,491,147,62,49)
  const far=piece(130,566,149,38,46)
  const mouth=piece(210,529,210,65,37)

  function fill(color:string,path:string){
    g.fillStyle=color;g.fill(new Path2D(path))
  }
  // Each column of the tapered brow follows its own arch. Carry its etched
  // edge and surrounding grain with it, pinning the forehead and eye crease.
  // Cache only the used poses. Glances and blinks can then reuse the arch.
  const brows=document.createElement('canvas')
  brows.width=8*100;brows.height=9*60
  const brush=brows.getContext('2d')!
  const prepared=new Uint8Array(66)
  function eyebrow(right:boolean,archKey:number){
    const frame=archKey+16+(right?33:0)
    const ox=frame%8*100+2,oy=Math.floor(frame/8)*60+2
    const start=right?570:502,end=right?591:550
    if(!prepared[frame]){
      brush.setTransform(2,0,0,2,ox-start*2,oy-294)
      for(let x=start;x<end;x++){
        const p=(x+.5-start)/(end-start)
        const arch=right?167-9*Math.sin(p*1.68):164-10*Math.sin(p*Math.PI)+3*p
        const lift=archKey/16*(right?3.35:4.6)*Math.sin(Math.PI*p)**.68
        const top=arch-7
        brush.drawImage(image,x,top,1,5.5,x,top,1,5.5-lift)
        brush.drawImage(image,x,arch+1.5,1,5.5,x,arch+1.5-lift,1,5.5+lift)
        brush.drawImage(image,x,arch-2.5,1,5,x,arch-2.5-lift,1,5)
      }
      prepared[frame]=1
    }
    g.drawImage(brows,ox,oy,(end-start)*2,56,start,147,end-start,28)
  }
  function eye(sample:Sample,right:boolean,close:number,brow:number,horizontal:number,vertical:number){
    const shut=Math.round(32*clamp(close))
    const arch=Math.round(16*signed(brow))
    const dx=Math.round(16*signed(horizontal)),dy=Math.round(8*signed(vertical))
    const key=(((shut*33+arch+16)*33+dx+16)*17+dy+8)
    if(!(right?far:near).prepare(sample,key,!!(shut||arch||dx||dy)))return
    if(arch)eyebrow(right,arch)
    if(!shut&&!dx&&!dy){g.restore();return}
    // Retain the original uneven red ink and catchlight on each iris.
    // The central pupil translates while the outer corners stay pinned.
    if(dx||dy){
      const pupil=right?581.5:528.4
      const start=right?573:515,end=right?590:541
      const radius=right?1.6:2.1
      const move=(right?.195:.30)*dx
      const lift=dy*.125
      const y=right?181:179
      const a=pupil-radius-start,b=end-pupil-radius
      g.drawImage(image,start,y,a+.5,8,start,y+lift,a+.5+move,8)
      g.drawImage(image,pupil+radius-.5,y,b+.5,8,pupil+radius-.5+move,y+lift,b+.5-move,8)
      g.drawImage(image,pupil-radius,y,2*radius,8,pupil-radius+move,y+lift,2*radius,8)
    }
    g.translate(right?582.1:528.1,right?184.7:183)
    g.scale(right?-.68:1,right?.92:1)
    const p=shut/32
    if(shut){
      // Close from above, rolling the original dark lash toward its lower
      // edge. A dry highlight along the fold follows the closing lid.
      const drop=p*8.4
      const end=1.9+1.25*p
      const fold=-7.6+drop*.64
      const lid=g.createLinearGradient(0,-11,0,3)
      lid.addColorStop(0,'#331d1a');lid.addColorStop(.32,'#69483b')
      lid.addColorStop(.66,'#d0ac8b');lid.addColorStop(1,'#583829')
      const opacity=smooth(p*2.3)
      g.globalAlpha=opacity
      const crease=new Path2D(`M-21 -6Q-4 -15 10 -6L18 ${end}Q-2 ${-7+16*p} -16 ${-6+5*p}Z`)
      g.save();g.clip(crease)
      g.fillStyle=lid;g.fillRect(-23,-12,44,24)
      g.globalAlpha=.28*opacity
      g.drawImage(image,505,141,23,12,-21,-11,40,17)
      g.globalAlpha=.6*opacity
      fill('#ffebc8',`M-14 ${fold}Q-2 ${fold-2.5} 9 ${fold+1}Q-4 ${fold-1} -14 ${fold}Z`)
      fill('#48261e','M-10 -11L-5 -4L-8 -10ZM-7 -11L-4 -6L-5 -10ZM-12 -9L-8 -4L-10 -9Z')
      g.restore()
      fill('#291310','M-21 -6Q-1 -18 14 -3Q-2 -14 -21 -6Z')
      fill('#0c0606',`M-32 ${-9+4*p}Q-20 ${-4+4*p} -14 ${-5+6*p}Q-3 ${-5+13*p} 18 ${end}
         Q-1 ${1+9*p} -17 ${1+2*p}L-27 1L-22 .2Z`)
      fill('#130906',`M-17 ${1+p}L-24 ${3+3*p}L-14 ${1+2*p}ZM-12 ${2+p}L-17 ${6+2*p}L-9 ${3+p}Z`)
    }
    g.restore()
  }
  const lipContour=Array.from({length:63},(_,i)=>{
    const p=(i+.5)/63
    const near=smooth(p/.074)*smooth((.55-p)/.43)
    const far=smooth((1-p)/.075)*smooth((p-.69)/.2)
    const seam=p<.62?218.5+8.2*Math.sin(p*2.38):226.66-6.5*((p-.62)/.38)**2
    const separation=5.5*Math.sin(Math.PI*clamp((p-.18)/.73))**1.65
    return {p,seam,separation,liftBy:4*near+2.4*far}
  })
  function lips(sample:Sample,smile:number,part:number){
    const s=Math.round(signed(smile)*22),o=Math.round(clamp(part)*22)
    if(!mouth.prepare(sample,(s+22)*23+o,!!(s||o)))return
    const expression=s/22,open=o/22
    // Keep the printed bow, slanted corners and scraped lower-lip highlight.
    // The near corner leads the far one. Both tails taper into the cheek
    // before the red makeup, and the top edge stays clear of the nostrils.
    for(let x=530;x<593;x++){
      const {p,seam,separation,liftBy}=lipContour[x-530]
      const lift=expression*liftBy
      const gap=open*separation
      const upper=seam-lift-gap*.18
      const lower=upper+gap
      const start=211,end=246
      g.drawImage(image,x,start,1,seam-start+.5,x,start,1,upper-start+.5)
      g.drawImage(image,x,seam-.5,1,end-seam+.5,x,lower-.5,1,end-lower+.5)
      if(gap>.02){
        g.fillStyle='#18090a';g.fillRect(x,upper-.35,1,gap+.7)
        // A narrow, broken edge of ivory recedes into red-black shadow.
        if(p>.32&&p<.84&&gap>1.35){
          g.fillStyle=p<.37||p>.75?'#a9876f':'#ebd5b7'
          g.fillRect(x,upper,1,(gap-1.3)*(.44-.11*Math.sin(5*p)))
        }
      }
    }
    g.restore()
  }
  function update(sample:Sample,p:Expression){
    eye(sample,false,Math.max(p.blink,p.wink),p.brow,p.lookX,p.lookY)
    eye(sample,true,p.blink,p.brow*.73+p.wink*.35,p.lookX,p.lookY)
    lips(sample,p.smile,p.part)
    if(dirty){atlas.source.update();dirty=false}
  }
  return {update,destroy(){
    near.destroy();far.destroy();mouth.destroy()
    atlas.destroy(true)
  }}
}
