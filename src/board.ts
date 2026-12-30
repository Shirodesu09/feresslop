import {Application,Container,Assets,Rectangle,Sprite,Texture,Graphics} from 'pixi.js'
import type {Pair} from './types'
import {fractureLayer} from './shatter'
import {contact,makeFusion,trajectory} from './fusion'
import {createRelicMotion} from './relicMotion'
import {loadRelics} from './reliquary'
import {loadPremiumSet} from './premiumPreview'

const red=0xff0014,ivory=0xfff5e5,black=0x060302
// No size changes when the new row neighbors a taller symbol or hits the floor.
const sizes=[118,116,112,108,82,81,80,78,104,114,98]
const smooth=(u:number)=>{
  const v=Math.max(0,Math.min(1,u))
  return v*v*(3-2*v)
}

// Bake the reflected footlights into the red pool once for all winning cells.
function makeInk(){
 const surface=document.createElement('canvas')
 surface.width=surface.height=300
 const ctx=surface.getContext('2d')!
 ctx.translate(150,150)
 const blood=ctx.createRadialGradient(-25,-22,12,0,0,127)
 blood.addColorStop(0,'#ff962a')
 blood.addColorStop(.45,'#ec0026')
 blood.addColorStop(.75,'#830016')
 blood.addColorStop(.84,'#ff3042')
 blood.addColorStop(1,'#5c031c')
 ctx.fillStyle=blood
 ctx.beginPath()
 for(let i=0;i<160;i++){
   const a=i*Math.PI/80
   const r=85+6*Math.sin(6*a)+7*Math.cos(11*a)+6*Math.sin(27*a)+40*Math.max(0,Math.cos(17*a))**11
   ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 ctx.closePath()
 ctx.fill()
 for(let j=0;j<85;j++){
   ctx.rotate(2.4)
   ctx.fillStyle=j%7===0?'#ffd178':j%3?'#d60026':'#8a0319'
   ctx.beginPath()
   ctx.ellipse(91+(j*37)%45,0,1+j%9,1+j%4,.1,0,Math.PI*2)
   ctx.fill()
 }
 ctx.globalCompositeOperation='destination-out'
 for(let i=0;i<93;i++){
   ctx.rotate(2.399+.7*Math.sin(i*13))
   ctx.beginPath()
   ctx.arc(35+(i*67)%83,0,1+(i%5)*.48,0,Math.PI*2)
   ctx.fill()
 }
 return Texture.from(surface)
}

// A smaller version of the enamel plaques on the Scatter and Seal.
// The shared mark sits below the mask's eyes, including on the edge reels.
function makeWildMark(value:number){
 const surface=document.createElement('canvas')
 surface.width=300
 surface.height=198
 const ctx=surface.getContext('2d')!
 ctx.scale(3,3)
 ctx.translate(47,33)
 const max=value===16
 const plate=new Path2D('M-39 0L-34 -10 -32 -19 -8 -19 0 -21 8 -19 32 -19 34 -10 39 0 34 10 32 19 8 19 0 21 -8 19 -32 19 -34 10Z')
 const silver=ctx.createLinearGradient(-22,-23,15,23)
 silver.addColorStop(0,'#f6f5ed')
 silver.addColorStop(.27,'#697486')
 silver.addColorStop(.5,'#f5f1e5')
 silver.addColorStop(.72,'#505765')
 silver.addColorStop(1,'#ece7da')
 const enamel=ctx.createLinearGradient(0,-18,0,18)
 enamel.addColorStop(0,max?'#ff4334':'#501a14')
 enamel.addColorStop(.31,max?'#c80420':'#230b0c')
 enamel.addColorStop(.74,max?'#810014':'#0e0408')
 enamel.addColorStop(1,max?'#500010':'#4b1710')
 ctx.lineJoin='round'
 ctx.strokeStyle='#090203'
 ctx.lineWidth=7
 ctx.stroke(plate)
 ctx.strokeStyle=silver
 ctx.lineWidth=4.2
 ctx.stroke(plate)
 ctx.fillStyle=enamel
 ctx.fill(plate)
 ctx.fillStyle=silver
 ctx.fill(new Path2D('M-36 0L-32 -5 -29 0 -32 5Z M36 0L32 -5 29 0 32 5Z'))
 ctx.font='italic 900 43px "Barlow Condensed",sans-serif'
 ctx.textBaseline='alphabetic'
 ctx.textAlign='center'
 ctx.fillStyle='#fff5d9'
 ctx.strokeStyle='#270507'
 ctx.lineWidth=2.4
 const text=String(value),numberX=max?-8:-10
 ctx.strokeText(text,numberX,14,max?35:23)
 ctx.fillText(text,numberX,14,max?35:23)
 ctx.translate(max?18:12,2)
 ctx.lineWidth=5.2
 ctx.lineCap='round'
 ctx.strokeStyle=silver
 ctx.stroke(new Path2D('M-7 -7L7 7M7 -7L-7 7'))
 return Texture.from(surface)
}

// A pair of tapered ink trails, curled back around the mask's temples.
// The scarlet underprint is a single shared texture below the porcelain.
function makeRibbons(){
 const surface=document.createElement('canvas')
 surface.width=420
 surface.height=330
 const ctx=surface.getContext('2d')!
 ctx.scale(3,3)
 ctx.translate(70,55)
 for(const dir of [-1,1]){
   ctx.save()
   ctx.scale(dir,1)
   const wine=ctx.createLinearGradient(0,-49,0,48)
   wine.addColorStop(0,'#5e0615')
   wine.addColorStop(.26,'#ff1532')
   wine.addColorStop(.48,'#8e0010')
   wine.addColorStop(.7,'#f3142f')
   wine.addColorStop(1,'#5e0615')
   ctx.fillStyle=wine
   ctx.fill(new Path2D('M25 33C49 23 40 5 51 -7C63 -19 62 -31 54 -38C70 -30 65 -12 56 -4C43 7 51 30 25 33Z'))
   ctx.fill(new Path2D('M29 39C44 33 48 15 58 9C63 6 64 0 63 -3C68 6 61 12 55 16C48 21 46 35 29 39Z'))
   ctx.fill(new Path2D('M20-36C37-55 58-46 55-26C52-41 36-46 20-36ZM42 31Q52 24 54 18Q53 26 42 31Z'))
   ctx.fill(new Path2D('M60 13C59 24 57 26 57 29C58 33 62 30 61 27Q59 24 60 13Z'))
   ctx.beginPath()
   ctx.arc(56,37,1.2,0,Math.PI*2)
   ctx.moveTo(62.5,-38)
   ctx.arc(61,-38,1.5,0,Math.PI*2)
   ctx.fill()
   ctx.fillStyle='#ffc599'
   ctx.fill(new Path2D('M46 12C46 -4 61 -10 61 -22C62 -8 49 -4 46 12ZM56 13Q64 7 64 3Q64 9 56 13Z'))
   ctx.restore()
 }
 return Texture.from(surface)
}

// The eye artwork is never replaced. This narrow crescent catches light on
// the iris while the two landed Scatters wait for the next physical stop.
function makeEyeLight(){
 const surface=document.createElement('canvas')
 surface.width=300
 surface.height=162
 const ctx=surface.getContext('2d')!
 ctx.scale(3,3)
 ctx.translate(50,27)
 ctx.fillStyle='#fff7dc'
 ctx.fill(new Path2D('M-41 7Q-4-32 39 2Q-4-26-41 7ZM-16 2Q-15 12-4 14Q-17 14-16 2Z'))
 ctx.fill(new Path2D('M6 -16Q6-7 16-6Q6-6 6 4Q6-6-4-6Q6-7 6-16Z'))
 return Texture.from(surface)
}

// Reel interiors are flat black. These feathered shutters hide moving art
// through a pinned symbol's transparent holes, including the edge of a ribbon.
// No render-to-texture mask or hard-edged panel is needed over the symbol.
function makeShutter(){
 const surface=document.createElement('canvas')
 surface.width=140
 surface.height=134
 const ctx=surface.getContext('2d')!
 const gradient=ctx.createLinearGradient(0,0,0,134)
 for(const [p,opacity] of [[0,0],[.035,.25],[.066,.81],[.092,1],[.908,1],[.934,.81],[.965,.25],[1,0]]){
   gradient.addColorStop(p,'rgba(0,0,0,'+opacity+')')
 }
 ctx.fillStyle=gradient
 ctx.fillRect(0,0,140,134)
 return Texture.from(surface)
}

const heights=[3,4,4,4,3]
const pitch=115
export const cells=heights.flatMap((n,c)=>Array.from({length:n},(_,row)=>({
 x:c*140+70,y:230+(row-(n-1)/2)*pitch,c,row
})))
const indexes=cells.map((_,i)=>i)
const clamp=(value:number)=>Math.min(1,Math.max(0,value))
const fall=(p:number,heavy:boolean)=>heavy?p*(.09+.91*p):p*(.28+.72*p)
const gravity=(p:number)=>Math.sin(p*Math.PI*2)*Math.exp(-3.2*p)*(1-p)
const wild=8
type ReelStop=(column:number,last:boolean,eyes:number)=>void
type Motion={release:number,start:number,impact:number,travel:number,settleMs:number,heavy:boolean,staged:boolean}
type Stop={c:number,at:number,tense:boolean,eyes:number}

export async function createBoard(host:HTMLElement,initial:number[],onReelStop?:ReelStop,onAnticipation?:(column:number)=>void,study=false){
 const app=new Application()
 await app.init({width:700,height:460,resolution:2,backgroundAlpha:0,antialias:true,preference:'webgl'})
 host.appendChild(app.canvas)
 const [original,props]=await Promise.all([
   Assets.load<Texture>('/sprites/gallery-relics.webp'),
   loadRelics(),
   document.fonts.load('italic 900 43px "Barlow Condensed"','1248').catch(()=>[])
 ])
 const premiums=await loadPremiumSet(original)
 const sheet=premiums.sheet
 let selected=true
 const symbolHeight=(id:number)=>id===0&&!selected?108:id===8?114:sizes[id]
 sheet.source.autoGenerateMipmaps=true
 sheet.source.style.mipmapFilter='linear'
 const textures=Array.from({length:11},(_,i)=>new Texture({
   source:sheet.source,frame:new Rectangle(i%4*320,Math.floor(i/4)*320,320,320)
 }))
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
 const stain=makeInk()
 const ribbons=makeRibbons()
 const eyeLight=makeEyeLight()
 const shutter=makeShutter()
 const marks=new Map([1,2,4,8,16].map(value=>[value,makeWildMark(value)] as const))

 // The short outer reels have their own apertures. All motion, including
 // departing symbols, is clipped before it reaches the frame or the header.
 const reels=heights.map((n,c)=>{
   const height=n*pitch
   const clip=new Graphics().rect(c*140,(460-height)/2,140,height).fill(0xffffff)
   const reel=new Container()
   reel.sortableChildren=true
   app.stage.addChild(clip,reel)
   reel.mask=clip
   return reel
 })
 function layer(i:number,texture:Texture,z:number){
   const sprite=new Sprite(texture)
   sprite.anchor.set(.5)
   sprite.position.set(cells[i].x,cells[i].y)
   sprite.zIndex=z
   reels[cells[i].c].addChild(sprite)
   return sprite
 }
 const fusion=makeFusion(),stream=fusion.root
 const fracture=reels.map(reel=>fractureLayer(reel,sheet))
 const relics=createRelicMotion(original,props,premiums)
 let idle=true
 stream.zIndex=5
 const slots=initial.map((symbol,i)=>{
   const burst=layer(i,stain,0)
   burst.rotation=i*1.12
   const outgoing=layer(i,textures[symbol],1)
   const oldRibbon=layer(i,ribbons,.5)
   const icon=layer(i,textures[symbol],2)
   const ribbon=layer(i,ribbons,1.5)
   const glint=layer(i,eyeLight,8)
   const cover=layer(i,shutter,4)
   cover.visible=false
   const flash=layer(i,textures[symbol],3)
   flash.blendMode='add'
   const mark=layer(i,marks.get(1)!,9)
   const detail=relics.attach(reels[cells[i].c],icon,i)
   return {burst,outgoing,oldRibbon,icon,ribbon,glint,cover,flash,mark,detail,previous:symbol,changed:-Infinity,refilled:-Infinity}
 })
 const droplets=Array.from({length:54},(_,i)=>{
   const spark=new Graphics()
   spark.ellipse(0,0,1+i%3*.85,1+i%4*1.45).fill(i%4?red:ivory)
   spark.circle(-.45,-.4,.62).fill(black)
   spark.visible=false
   app.stage.addChild(spark)
   return spark
 })
 let next=initial.slice(),wilds:number[]=[],arrivals:number[]=[]
 let highlights=new Set<number>(),removed=new Set<number>()
 let flashStart=0,inkHit=false,fadeStart=0,fadeMs=275
 let melting:{from:number,to:number,started:number,ms:number}|undefined
 let moving=new Map<number,Motion>()
 let stops:Stop[]=[]
 let anticipating=-1,eyeStart=Infinity,eyeEnd=0
 let started=0,duration=0,cascade=false

 function setWilds(values:number[]){
   const now=performance.now()
   slots.forEach((slot,i)=>{
     if(values[i] && values[i]!==wilds[i])slot.changed=now
   })
   wilds=values.slice()
 }
 function melt(from:number,to:number,ms:number){
   arrivals=arrivals.map(i=>i===from?to:i)
   reels[cells[from].c].addChild(stream)
   stream.position.set(cells[from].x,cells[from].y)
   stream.scale.y=Math.sign(cells[to].y-cells[from].y)
   slots[from].icon.zIndex=7
   slots[to].icon.zIndex=6
   melting={from,to,started:performance.now(),ms:Math.max(1,ms)}
 }
 function refill(i:number,symbol:number){
   melting=undefined
   next[i]=symbol
   slots[i].icon.zIndex=2
   slots[i].icon.texture=textures[symbol]
   slots[i].refilled=performance.now()
   slots[i].detail.land(slots[i].refilled+135)
 }
 function highlight(ids:number[],color:'pearl'|'ink'='pearl'){
   highlights=new Set(ids)
   flashStart=performance.now()
   inkHit=color==='ink'
 }
 function wipe(ids:number[],ms:number){
   highlight([])
   const locked=new Set(indexes.filter(i=>next[i]===9).map(i=>cells[i].c))
   removed=new Set(ids.filter(i=>!locked.has(cells[i].c)))
   fadeStart=performance.now()
   fadeMs=Math.max(ms,1)
   if(reduced.matches)return
   const columns=[...new Set([...removed].map(i=>cells[i].c))]
   for(const i of removed){
     const cell=cells[i],symbol=next[i]
     fracture[cell.c].cut(cell,symbol,sizes[symbol],symbolHeight(symbol),
       .05*columns.indexOf(cell.c)+.026*cell.row)
   }
   for(const c of columns)fracture[c].start()
   draw()
 }

 function cue(column:number){
   if(anticipating===column)return
   anticipating=column
   onAnticipation?.(column)
 }

 // One deterministic schedule drives the sprites, audio contacts and HUD.
 // Timing is in actual milliseconds, including the caller's Turbo scaling.
 type DropOptions={ids?:number[],sources?:Map<number,number>,chase?:boolean,entry?:boolean}
 function begin(board:number[],ms:number,{ids=indexes,sources,chase=false,entry=false}:DropOptions={}){
   melting=undefined
   highlight([])
   if(removed.size)for(const layer of fracture)layer.clear()
   removed.clear()
   moving.clear()
   stops=[]
   cue(-1)
   cascade=!!sources
   const locked=new Set(chase?[]:indexes.filter(i=>!ids.includes(i)&&board[i]===9).map(i=>cells[i].c))
   const quick=ms<400
   const animate=ms>0&&!reduced.matches
   let landed=locked.size,previousStop=0,end=ms
   let staged=false,resume=0
   eyeStart=landed===2?0:Infinity
   eyeEnd=0

   for(const c of heights.keys()){
     const active=ids.filter(i=>cells[i].c===c)
     if(!active.length)continue
     // Only actual prior landings (or the two visible retry locks) trigger
     // the pause. The result of this column never selects its own tempo.
     const tense=animate&&landed===2&&!locked.has(c)
     const heavy=tense||(animate&&(chase||cascade))
     const normalStart=ms*(cascade?.02+.075*c:.06+.1*c)
     let release=normalStart,fallMs=ms*(cascade?.47:.36),lagMs=ms*.019
     let settleMs=ms*.12
     if(cascade&&animate){
       // Only the three open reels refill. Keep a full row of separation
       // between falling symbols and stagger contact from bottom to top.
       const order=stops.length
       release=previousStop+(quick?15:(tense?105:65)+order*14)
       fallMs=quick?145:(tense?490:420)+order*32
       lagMs=quick?7:24
       settleMs=quick?62:128
       staged=true
     }else if(chase&&animate){
       // The caller requests this pacing from an already displayed credit.
       // Only the number of moving reels affects the crescendo.
       const order=stops.length
       release=previousStop+(quick?38:132+13*order)
       fallMs=quick?108:301+14*order
       lagMs=quick?4:9
       settleMs=quick?58:132
       staged=true
     }else if(tense){
       // Purchased entries are already guaranteed. Only stretch natural teases.
       const hold=quick?32:entry?155:220
       release=previousStop+hold
       fallMs=quick?85:entry?306:405
       lagMs=quick?4:10
       settleMs=quick?58:132
       staged=true
     }else if(staged){
       // Resume the regular stagger as soon as the third Scatter lands.
       if(!resume)resume=Math.max(0,previousStop-normalStart)
       release=normalStart+resume
     }

     let lastImpact=0,eyeImpact=0
     for(const i of active){
       const {row,y}=cells[i],n=heights[c]
       const origin=sources?.get(i)
       const travel=origin===undefined?n*pitch+10:y-cells[origin].y
       const start=release+(n-1-row)*lagMs
       const impact=start+fallMs
       moving.set(i,{release,start,impact,travel,settleMs,heavy,staged})
       slots[i].outgoing.texture=textures[next[i]]
       slots[i].previous=next[i]
       lastImpact=Math.max(lastImpact,impact)
       if(!chase&&board[i]===9)eyeImpact=impact
     }
     const at=cascade?lastImpact:eyeImpact||lastImpact
     if(ms>0)stops.push({c,at,tense,eyes:eyeImpact?landed+1:0})
     previousStop=at
     if(eyeImpact){
       landed++
       if(landed===2)eyeStart=at
       if(landed===3)eyeEnd=at
     }
     end=Math.max(end,lastImpact+settleMs)
   }
   if(landed===2)eyeEnd=previousStop
   next=board.slice()
   slots.forEach((slot,i)=>{
     slot.icon.texture=textures[next[i]]
     slot.icon.zIndex=moving.has(i)?2:6
     slot.cover.visible=!moving.has(i)&&stops.some(stop=>stop.c===cells[i].c)
     slot.refilled=-Infinity
   })
   arrivals=ids.filter(i=>board[i]===wild||board[i]===10)
   started=performance.now()
   for(const [i,motion] of moving)slots[i].detail.land(ms?started+motion.impact:-Infinity)
   duration=ms
   if(stops[0]?.tense)cue(stops[0].c)
   return Math.ceil(end)
 }
 const show=begin
 function drop(moves:Pair[],fresh:Pair[],ms:number){
   const b=next.slice()
   for(const [from,to] of moves)b[to]=next[from]
   for(const [i,s] of fresh)b[i]=s
   return begin(b,ms,{ids:[...moves.map(p=>p[1]),...fresh.map(p=>p[0])],sources:new Map(moves.map(([from,to])=>[to,from]))})
 }
 function fireStops(elapsed:number){
   while(stops.length&&stops[0].at<=elapsed){
     const {c,eyes}=stops.shift()!
     onReelStop?.(c,stops.length===0,eyes)
     cue(stops[0]?.tense&&Number.isFinite(elapsed)?stops[0].c:-1)
   }
 }
 function finish(){
   fireStops(Infinity)
   moving.clear()
   duration=0
   for(const slot of slots)slot.cover.visible=false
   draw()
 }
 // Move a bead for each drop of blood, from the actual symbol to the vial.
 // The animation spans the Pixi canvas and the HTML header in the same scene.
 function collectBlood(gained:number,previous:number,ms=420){
   if(reduced.matches||!gained||!arrivals.length)return
   const vial=host.closest('.scene')?.querySelector('[data-blood-vial]')
   if(!vial)return
   const bounds=host.getBoundingClientRect(),to=vial.getBoundingClientRect()
   const top=to.top-bounds.top+to.height*.5
   const pace=ms/420
   for(let j=0;j<gained;j++){
     // Both drops come from one Seal, or one from each newly landed mask.
     const arrival=arrivals[j]??arrivals[0]
     const x=cells[arrival].x*bounds.width/700
     const y=cells[arrival].y*bounds.height/460
     const end=to.left-bounds.left+to.width*(Math.min(2,previous+j)+.5)/3
     const bend=(j?-1:1)*bounds.width*.115
     const path='path("M '+x+' '+y+' Q '+((x+end)*.5+bend)+' '+(y*.2)+' '+end+' '+top+'")'
     for(let i=0;i<7;i++){
       const bead=document.createElement('i')
       bead.setAttribute('aria-hidden','true')
       bead.style.cssText='position:absolute;inset:0 auto auto 0;width:'+(2.5-i*.31)+'%;aspect-ratio:1.34;pointer-events:none;border-radius:65% 45% 45% 65%;background:radial-gradient(ellipse at 60% 21%,#fff5e5 9%,#ff0014 12%);border:1px solid #080503;box-shadow:0 0 0 1px #fff5e5;z-index:3;'
       bead.style.offsetPath=path
       host.appendChild(bead)
       const animation=bead.animate([
         {offsetDistance:'0%',opacity:0},{offsetDistance:'10%',opacity:1,offset:.2},
         {offsetDistance:'94%',opacity:1,offset:.9},{offsetDistance:'100%',opacity:0}
       ],{duration:330*pace,delay:(i*9+j*36)*pace,fill:'both'})
       animation.onfinish=animation.oncancel=()=>bead.remove()
     }
   }
 }

 function draw(){
   const now=performance.now(),quiet=reduced.matches
   const breaking=clamp((now-fadeStart)/fadeMs)
   if(removed.size&&!quiet)for(const layer of fracture)layer.draw(breaking)
   const elapsed=now-started
   if(duration)fireStops(elapsed)
   const eyeFocus=duration&&!quiet?smooth((elapsed-eyeStart)/95)*smooth((eyeEnd-elapsed)/85):0
   const u=melting?clamp((now-melting.started)/melting.ms):0
   const hitMs=now-flashStart
   stream.visible=!!melting&&!quiet
   const phase=stream.visible?trajectory(u):null
   if(phase)fusion.draw(u,phase,stream.scale.y)

   slots.forEach(({icon,burst,outgoing,oldRibbon,ribbon,glint,previous,flash,mark,changed,refilled,detail},i)=>{
     const {c,y,x}=cells[i]
     const motion=moving.get(i)
     const symbol=next[i]
     const size=sizes[symbol]
     const value=symbol===wild?wilds[i]:0
     let dy=0,zoom=1,squash=0,sheen=0
     let alpha=1
     outgoing.visible=false

     if(motion&&duration){
       const {release,start,impact,travel,settleMs,heavy,staged}=motion
       if(quiet){
         // No falling sprites or anticipation delay with reduced motion.
         if(elapsed<impact){
           alpha=0
           outgoing.visible=!cascade
           if(cascade)outgoing.texture=icon.texture
           outgoing.y=cascade?y-travel:y
           outgoing.alpha=1
           const old=cascade?symbol:previous
           outgoing.scale.set(sizes[old]/320,symbolHeight(old)/320)
         }
       }else{
         const p=clamp((elapsed-start)/(impact-start))
         const settle=clamp((elapsed-impact)/settleMs)
         const bounce=gravity(settle)
         const distance=fall(p,heavy)
         const lift=heavy?6*Math.sin(Math.PI*clamp(1+(elapsed-release)/85)):0
         if(!cascade){
           // Hold the dimmed previous strip until release. The real incoming
           // board follows it through the aperture with no filler symbols.
           const depart=staged?fall(clamp((elapsed-release)/(impact-start)),heavy):clamp((elapsed/duration-c*.042-.044)/.255)**1.7
           outgoing.visible=depart<1
           if(outgoing.visible){
             // Never leave an old Scatter, Wild or Seal visible in the queue.
             const dim=staged?smooth(elapsed/120)*(previous>=wild?1:.73):0
             const pull=staged?lift:5*smooth((elapsed/duration-c*.042)/.044)
             outgoing.y=y-pull+travel*depart
             outgoing.scale.set(sizes[previous]/320*(1-.065*depart),symbolHeight(previous)/320*(1+.19*depart))
             outgoing.alpha=(1-dim)*(1-.7*depart)
           }
         }
         dy=-travel*(1-distance)+bounce*(heavy?16:9)
         if(cascade){
           dy-=lift
           if(staged)alpha*=1-.56*eyeFocus*(1-smooth(p*2))
         }
         squash=bounce*(heavy?.31:.22)-Math.sin(p*Math.PI)*.085
         sheen=(symbol===wild||symbol===9?.23:.075)*Math.sin(settle*Math.PI)
       }
     }
     if(removed.has(i))alpha=quiet?1-smooth(breaking):0
     if(!quiet&&now-refilled<215){
       const p=clamp((now-refilled)/215)
       const pinnedAbove=cells[i-1]?.c===c&&next[i-1]===wild
       dy=(pinnedAbove?0:-30)*(1-smooth(p*1.5))+7*gravity(clamp((p-.62)/.38))
       zoom*=.75+.25*smooth(p*1.5)
       alpha=smooth(p*2.1)
     }

     const activeEye=symbol===9&&eyeFocus>0&&(!motion||elapsed>=motion.impact)
     glint.visible=activeEye
     if(activeEye){
       const light=.5+.5*Math.sin((elapsed-eyeStart)*.013)
       zoom+=.032*light*eyeFocus
       sheen+=.2*light*eyeFocus
       glint.y=y-9
       glint.scale.set((.9+light*.15)/3)
       glint.alpha=(.65+light*.35)*eyeFocus
     }else if(motion&&symbol!==9&&elapsed>=motion.impact){
       alpha*=1-.28*eyeFocus*smooth((elapsed-motion.impact)/130)
     }
     const selected=highlights.has(i)
     const focus=smooth(hitMs/100)
     let intensity=0
     if(selected){
       // One attack and release per highlighted cell, even across many ways.
       const phase=clamp((hitMs-(inkHit?0:c*20))/350)
       const hit=quiet?0:smooth(phase/.32)*(1-smooth((phase-.32)/.68))
       zoom+=hit*(symbol===wild?.135:.088)
       sheen+=hit*(symbol===wild?.28:.36)
       intensity=focus*.32+hit*.68
     }else if(highlights.size&&!value){
       alpha*=1-focus*(inkHit?.36:.57)
     }

     let merge=0,dx=0,turn=0
     if(melting && phase){
       const dir=stream.scale.y
       if(melting.from===i){
         merge=-phase.gather
         // Keep the face legible in flight. Both masks meet before the
         // donor vanishes. The old multiplier belongs to the receiver.
         dx=phase.x*dir
         dy=dir*phase.y
         turn=dir*(.115*phase.gather-.22*phase.arc)
         zoom=1+.065*phase.gather-.35*phase.fly
         squash=.10*phase.gather-.18*phase.arc
         alpha*=1-smooth((u-contact+.045)/.085)
       }else if(melting.to===i){
         merge=phase.strength
         dy=dir*(7*phase.slam-5*phase.approach)
         turn=-dir*(.07*phase.approach+.10*phase.slam)
         squash=.18*phase.slam
         zoom+=.11*phase.slam-.082*phase.approach
         intensity=merge*.68
       }else if(!value){
         alpha*=1-.37*smooth(u/.18)*(1-smooth((u-contact)/.32))
       }
     }else if(melting?.from===i&&u>=contact)alpha=0

     icon.position.set(x+dx,y+dy)
     icon.rotation=turn
     icon.alpha=alpha
     icon.scale.set(size/320*zoom*(1+squash*.63),symbolHeight(symbol)/320*zoom*(1-squash))
     const hitAge=selected?hitMs-(inkHit?0:c*20):Infinity
     // Bring the live plate in with the reel. Swapping a long printed
     // drip for a short moving one at the stop makes it jump on contact.
     const aboveReel=icon.y+size*.65<(460-heights[c]*pitch)/2
     detail.pose(symbol,now,hitAge,idle,quiet||removed.has(i)||aboveReel,merge)

     oldRibbon.visible=outgoing.visible&&outgoing.texture===textures[wild]
     if(oldRibbon.visible){
       oldRibbon.alpha=outgoing.alpha
       oldRibbon.y=outgoing.y
       oldRibbon.scale.set(outgoing.scale.x*320/(3*sizes[wild]),outgoing.scale.y*320/(3*symbolHeight(wild)))
     }
     ribbon.visible=symbol===wild
     if(ribbon.visible){
       ribbon.position.copyFrom(icon.position)
       ribbon.rotation=turn
       ribbon.zIndex=icon.zIndex-.5
       ribbon.alpha=alpha
       ribbon.scale.set(Math.min(1.04,zoom*(1+squash*.63))/3,zoom*(1-squash)/3)
     }

     flash.visible=icon.visible&&(symbol<4||symbol>7)&&sheen>.005
     if(flash.visible){
       flash.texture=icon.texture
       flash.position.copyFrom(icon.position)
       flash.rotation=turn
       flash.scale.copyFrom(icon.scale)
       flash.alpha=alpha*sheen
       flash.zIndex=icon.zIndex+1
     }
     burst.visible=intensity>0
     if(burst.visible){
       burst.position.copyFrom(icon.position)
       burst.alpha=intensity*alpha
       burst.scale.set(.38+intensity*.22)
     }

     const glyph=marks.get(value)
     mark.visible=!!glyph
     if(glyph){
       const lock=quiet?1:clamp((now-changed)/310)
       const stamp=1+.32*gravity(clamp((lock-.16)/.84))
       const scale=stamp*(1-.2*(1-smooth(lock/.21)))
       mark.texture=glyph
       mark.position.set(x+32,icon.y+32+(1-smooth(lock/.22))*6)
       mark.scale.set(.9*scale*(1+(zoom-1)*.58)/3)
       mark.alpha=alpha*(melting?.to===i&&!quiet?1-.88*Math.sin(Math.PI*smooth((u-.425)/.235)):1)
     }
   })

   relics.commit()
   if(quiet||!highlights.size||hitMs>730){
     for(const drop of droplets)drop.visible=false
     return
   }
   const hits=Array.from(highlights)
   droplets.forEach((drop,i)=>{
     const {c,x,y}=cells[hits[i%hits.length]]
     const life=(hitMs-(inkHit?0:c*27)-i%5*16)/530
     drop.visible=life>=0&&life<1
     if(!drop.visible)return
     const angle=i*2.4,radius=22+(25+i%7*3)*Math.sqrt(life)
     drop.x=x+Math.cos(angle)*radius
     drop.y=y+Math.sin(angle)*radius-life*48+life**2*68
     // Keep the lower-right multiplier clear as the impact fans outward.
     if(wilds[hits[i%hits.length]]&&drop.x>x-6&&drop.y>y+6)drop.visible=false
     drop.rotation=angle+1.57
     drop.scale.set(1.25-life*.95)
     drop.alpha=Math.sin(life*Math.PI)
   })
 }
 draw()
 app.ticker.add(draw)
 return {
   show,finish,highlight,drop,melt,refill,collectBlood,wipe,setWilds,
   selectArt(active:boolean){
     if(!study)return
     selected=active;premiums.select(active);draw()
   },
   inspect(i:number){slots[i]?.detail.inspect()},
   setIdle(rest:boolean){idle=rest;app.ticker.maxFPS=idle&&reduced.matches?18:60},
   destroy(){
     if(!stream.parent)stream.destroy()
     app.destroy(true,{children:true})
     relics.destroy()
     premiums.destroy()
     stain.destroy(true)
     ribbons.destroy(true)
     eyeLight.destroy(true)
     shutter.destroy(true)
     marks.forEach(mark=>mark.destroy(true))
   }
 }
}
