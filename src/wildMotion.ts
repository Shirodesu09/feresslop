import {Rectangle,Texture} from 'pixi.js'

type Stamp=(texture:Texture,x:number,y:number,sx:number,sy:number,alpha?:number,angle?:number)=>void
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>{const p=clamp(n);return p*p*(3-2*p)}
const beat=(t:number,start:number,peak:number,end:number)=>
  smooth((t-start)/(peak-start))*(1-smooth((t-peak)/(end-peak)))

// Cut the original porcelain and its four black curls on the inky seams.
// Eye apertures and the grin are small hand-drawn inbetweens. The shared
// atlas is made once, so a full reel of masks needs no extra canvas uploads.
export function createWildMotion(image:CanvasImageSource){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=624
  const ctx=canvas.getContext('2d')!
  const atlas=Texture.from(canvas,true)
  const frames:Texture[]=[]
  function tile(x:number,y:number,w:number,h:number,draw:()=>void){
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
    draw()
    ctx.restore()
    const tex=new Texture({source:atlas.source,frame:new Rectangle(x,y,w,h)})
    frames.push(tex)
    return tex
  }
  function fill(color:string,path:string){
    ctx.fillStyle=color
    ctx.fill(new Path2D(path))
  }
  function print(path:string){
    ctx.clip(new Path2D(path))
    ctx.drawImage(image,0,640,320,320,0,0,320,320)
  }
  const face=tile(2,2,320,320,()=>{
    print('M90 0H230L230 50L225 91L245 105L247 166L233 192L236 224L252 319H65L85 224L85 193L72 160L72 99L87 89L90 52Z')
    // Keep the painted lashes and tears, remove only the red eye slits.
    fill('#030204','M94 129Q138 124 143 154L106 146ZM226 129Q182 124 177 154L214 146Z')
  })
  const curls=Array.from({length:4},(_,part)=>tile(326+part*174,2,170,238,()=>{
    if(part%2)ctx.translate(-150,0)
    print([
      'M0 0H103L107 65L91 112L55 121L40 113L0 109Z',
      'M320 0H217L213 65L229 112L265 121L280 113L320 109Z',
      'M0 113L46 108L75 88L73 155L82 193L77 236H0Z',
      'M320 113L274 108L245 88L247 155L238 193L243 236H320Z'
    ][part])
  }))
  const brow=tile(326,247,68,38,()=>{
    fill('#0b0505','M3 13C22 -2 45 6 63 30Q58 35 52 29C33 13 23 9 3 13Z')
    fill('#6c5a4f','M13 9Q36 3 56 26Q37 8 13 9Z')
  })
  const backing=tile(432,246,240,76,()=>{
    fill('#030204','M14 9L223 7L215 66Q199 66 195 75H45Q42 66 25 66Z')
  })
  // The upper lid sweeps down to the lower lid. A tiny ember under each
  // pupil keeps the eyes luminous without introducing a white flash.
  const eye=Array.from({length:17},(_,i)=>tile(2+(i%12)*82,326+Math.floor(i/12)*44,78,40,()=>{
    const a=i/16
    const upper=26-a*32
    const d=`M12 13Q42 ${upper} 62 32Q${42-17*a} ${26+5*a} 12 13Z`
    fill('#f40018',d)
    ctx.clip(new Path2D(d))
    fill('#ff6745',`M11 13Q42 ${upper} 63 32Q41 ${upper+10} 11 13`)
  }))
  const pupil=tile(396,247,22,26,()=>{
    fill('#190001','M11 1Q22 13 11 25Q0 13 11 1')
    fill('#ff8c58','M11 5L14 9L11 13L8 9Z')
  })
  const lips=Array.from({length:27},(_,i)=>tile(2+(i%9)*112,414+Math.floor(i/9)*69,108,66,()=>{
    const t=i/26
    const opened=smooth((t-.17)/.83)
    const up=13*t,down=12*opened
    ctx.translate(-106,-186)
    // Raise one corner first, then part both lips. Only the opening exposes
    // teeth. Reinforce the original tiny ink hooks at the corners.
    fill('#060305',`M${119-6*t} ${210-up}Q${123-5*t} ${202-up} ${126-4*t} ${207-up}
      C140 ${222-up} 151 ${204-up*.3} 160 ${216-up*.6}
      C172 ${203-up*.4} 184 ${220-up} ${196+5*t} ${206-up*.62}
      L${194+4*t} ${202-up*.62}Q${203+4*t} ${205-up*.62} ${198+5*t} ${211-up*.62}
      C185 220 181 ${241+down} 160 ${241+down}C139 ${241+down} 133 218 ${119-6*t} ${210-up}Z`)
    fill('#6c5350',`M143 ${226+down}Q157 ${232+down} 176 ${225+down}Q161 ${236+down} 143 ${226+down}`)
    if(t<.04)return
    const gap=`M122 ${210-up}Q159 ${226-up*.85} 198 ${209-up*.62}Q161 ${227+opened*34} 122 ${210-up}Z`
    fill('#54000d',gap)
    ctx.clip(new Path2D(gap))
    fill('#df0018',`M140 240Q146 ${224-down*.4} 161 ${228-down*.5}Q177 221 182 239Z`)
    ctx.translate(0,-up*.75)
    fill('#fff0ce','M119 204H202L185 217L176 235L174 219L166 220L161 218L156 220L147 219L143 235L136 216Z')
    fill('#be9d83','M136 212L141 216L143 235ZM174 219L176 235L177 215ZM153 216L155 222L155 216ZM166 216L167 220L168 215Z')
  }))
  atlas.source.update()
  function draw(stamp:Stamp,index:number,age:number,landAge:number,hitAge:number,inspectAge:number,merge:number){
    const phase=index*2.39996
    const clock=(age+index*1187)%(6190+index%5*177)
    const breath=Math.sin(age*.0022+phase)
    const glance=beat(clock,160,450,1530)-.84*beat(clock,1600,1830,2420)
    const smirk=beat(clock,560,1150,2470)
    const wink=beat(clock,1370,1520,1680)
    const blink=beat(clock,3480,3600,3800)
    const landed=beat(landAge,0,145,620)
    const pleased=beat(hitAge,0,210,855)
    const inspect=beat(inspectAge,0,238,1250)
    const recoil=beat(landAge,110,260,850)
    const received=Math.max(0,merge),giving=Math.max(0,-merge)
    const attack=Math.max(pleased,inspect,received)
    // A slow, unprompted grin breaks the idle stare. During a transfer
    // the arriving mask draws shut and the receiver answers it.
    const grin=beat(clock,4050,4680,5660)*(1-giving)
    const open=clamp(attack+.32*landed+.28*smirk+.83*grin)
    const cock=(index%2?1:-1)*(.081*glance+.125*inspect-.106*pleased-.085*grin)
    const flare=.023*breath+.036*smirk+.075*attack-.051*giving+.05*recoil+.048*grin
    const follow=.026*Math.sin(age*.0022+phase-.8)+.065*beat(clock,730,1300,2600)
      +.11*beat(hitAge,75,315,880)+.09*received-.076*giving+.094*recoil
    stamp(backing,160,141,1,1.5)
    // Rotate about each curl's attachment to the dark edge of the mask.
    for(let i=0;i<4;i++){
      const side=i%2?1:-1
      const top=i<2
      const a=-side*(top?flare:follow)
      const x=top?95:51,y=top?20:111
      const dx=(85-x)*-side,dy=119-y
      const cx=side<0?x:320-x
      // The outer seam at the temple follows the upper joint.
      const shiftX=top?0:side*91*flare
      const shiftY=top?0:-44*flare
      stamp(curls[i],cx+shiftX+dx*Math.cos(a)-dy*Math.sin(a),y+shiftY+dx*Math.sin(a)+dy*Math.cos(a),1,1,1,a)
    }
    stamp(face,160,160,1,1)
    for(let i=0;i<2;i++){
      const side=i?1:-1
      const arched=(i?smirk:.24*smirk)+attack*.65+(i?.18:.8)*grin
      const shut=Math.max(blink,i?wink:0)*(1-attack)
      const focus=clamp(.63+.04*breath+.37*attack-.23*giving-.22*landed)
      const aperture=focus*(1-shut)
      const gaze=glance*7*(1-attack)-side*3*attack
      stamp(brow,160+side*39,114-6*arched+3*giving,-side,1,1,-side*(.08-.19*arched))
      stamp(eye[Math.round(16*aperture)],160+side*42,140,-side,1)
      stamp(pupil,160+side*42+gaze,144-6*aperture-side*gaze*.29,.85,.88*aperture,clamp(aperture*4))
    }
    stamp(lips[Math.round(26*open)],160,219,1,1)
    return cock+.018*breath+.06*giving-.047*landed
  }
  return {draw,destroy(){frames.forEach(t=>t.destroy());atlas.destroy(true)}}
}
