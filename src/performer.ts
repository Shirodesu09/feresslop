import {gesture,type Cast} from './cast'
import {Application,Assets,MeshPlane,Graphics,Texture,Container} from 'pixi.js'
import {createFamiliar,detachDrop} from './familiar'
import {makeResponse,reaction,type ReelCue} from './reactions'
import {glove,splitCostume} from './glove'
import {createPalm} from './palm'

const smooth=(a:number,b:number,x:number)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const bell=(v:number)=>Math.exp(-v*v)
type Pose={reveal:number,free:boolean,gathering:boolean,shot:Cast|undefined,playing:boolean,cue:ReelCue|undefined,column:number,win:boolean,invitation:number}

// The print is 1024 × 1536. Body weights are independent of the raised
// forearm, which has its own elbow, wrist and finger controls.
function weights(x:number,y:number){
  const earring=Math.max(bell((x-479)/18),bell((x-587)/17))*smooth(239,266,y)*smooth(307,282,y)
  return {
    neck:Math.max(smooth(303,235,y),earring),
    chest:smooth(648,343,y),
    lock:bell((x-224)/139)*bell((y-229)/72),
    bustle:bell((x-280)/166)*bell((y-799)/245),
    glove:bell((x-475)/85)*bell((y-577)/41),
    sleeve:bell((x-300)/116)*bell((y-470)/97),
    apron:smooth(605,995,y)*smooth(1510,1330,y),
    sash:smooth(593,945,y)*smooth(1050,974,y)*bell((x-691)/51),
    hem:smooth(560,1250,y)*smooth(1500,1340,y)*Math.max(smooth(275,70,x),smooth(695,935,x)),
    plume:bell((x-235)/122)*bell((y-332)/139),
    knee:bell((y-1040)/195)*(x<510?-1:1),
    body:smooth(1440,840,y),earring,
    cheek:bell((x-583)/16)*bell((y-220)/13)+.69*bell((x-535)/16)*bell((y-217)/14),
    brow:bell((x-520)/33)*bell((y-157)/11),
    jaw:bell((x-561)/37)*bell((y-238)/13)
  }
}

function makeEye(actor:Container,x:number,y:number,r:number){
  const lid=new Container(), iris=new Container()
  const shadow=new Graphics().ellipse(0,0,r+1,7.2).fill(0x100203)
  const red=new Graphics().moveTo(-r,-2).quadraticCurveTo(0,-12,r,1)
    .quadraticCurveTo(0,10,-r,-2).fill(0xea0016)
  const pupil=new Graphics().ellipse(0,0,3,6).fill(0x38030b).ellipse(2,-2,1.5,2).fill(0xff5036)
  iris.addChild(red,pupil)
  lid.addChild(shadow,iris)
  actor.addChild(lid)
  return {x,y,lid,iris,pupil,r}
}

export async function mountPerformer(host:HTMLElement,marker:HTMLElement,pose:()=>Pose){
 const app=new Application()
 const skin=await Assets.load<Texture>('/sprites/hostess.webp')
 await app.init({width:1160,height:1680,resolution:.75,preference:'webgl',backgroundAlpha:0,antialias:true,autoDensity:false})
 host.prepend(app.canvas)
 const actor=new Container()
 actor.position.set(55,115)
 actor.eventMode='none'
 app.stage.addChild(actor)
 // 16 × 12 pixel cells align the cut between the floating drop and glove.
 const costume=splitCostume(skin)
 const arm=glove(costume.arm)
 const mesh=new MeshPlane({texture:costume.body,verticesX:65,verticesY:129})
 const drop=detachDrop(mesh,skin)
 const dropTexture=drop.texture
 const geometry=mesh.geometry
 const points=geometry.getBuffer('aPosition')
 const verts=points.data as Float32Array,rest=Float32Array.from(verts)
 const bones=Array.from({length:rest.length/2},(_,i)=>weights(rest[2*i],rest[2*i+1]))
 const glow=new Graphics()
 for(let i=1;i<8;i++)glow.circle(0,0,20+i*10).fill({color:0xff0018,alpha:.071})
 actor.addChild(mesh,glow,arm.limb,drop)
 const eyes=[makeEye(actor,527,183,23),makeEye(actor,583,185,12)]
 const tear=new Graphics().ellipse(0,0,4.3,10).fill(0xe80015)
 actor.addChild(tear)
 const familiar=createFamiliar(actor)
 const showPalm=createPalm(actor)
 const respond=makeResponse()
 const portrait=matchMedia('(orientation: portrait)')
 // A curved line of ivory appears only as the jaw opens. Anchor both
 // corners to the skinned lips so the expression follows head rotation.
 const grin=new Graphics().moveTo(-21,-4).quadraticCurveTo(-4,3,20,-1)
   .quadraticCurveTo(3,16,-21,-4).fill(0x130607)
   .moveTo(-16,-2).quadraticCurveTo(1,3,16,0)
   .quadraticCurveTo(5,9,-16,-2).fill(0xffebc9)
 actor.addChild(grin,arm.fan)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const start=performance.now()
 let win=-20,gather=-20,old=pose(),idle=1,cycle=0,last=0
 let dealAt=-20,lookAt=-20,lastColumn=-1
 let previousNod=0,swing=0,velocity=0,invited=-20
 let focusX=0,focusY=0,targetX=0,targetY=0,lookUntil=-1
 function look(event:PointerEvent){
   if(reduced.matches||event.pointerType!=='mouse')return
   targetX=event.clientX/innerWidth*2-1
   targetY=event.clientY/innerHeight*2-1
   lookUntil=performance.now()+1800
 }
 window.addEventListener('pointermove',look,{passive:true})
 // Sample the same skinned grid as the print, including all parent joints.
 function sample(x:number,y:number,axis:0|1){
   const col=Math.floor(x/16),row=Math.floor(y/12)
   const k=(row*65+col)*2+axis,u=x/16-col,v=y/12-row
   return (verts[k]*(1-u)+verts[k+2]*u)*(1-v)+(verts[k+130]*(1-u)+verts[k+132]*u)*v
 }
 function frame(){
   const state=pose(),now=performance.now(),t=(now-start)*.001,quiet=reduced.matches
   const dt=Math.min(.08,t-last)
   last=t
   if(state.win&&!old.win)win=t
   if(state.reveal!==old.reveal)dealAt=t
   if(state.column>=0&&lastColumn!==state.column)lookAt=t
   lastColumn=state.column
   if(state.gathering&&!old.gathering)gather=t
   if(state.invitation!==old.invitation){
     invited=t
     if(cycle<1||cycle>5.5)cycle=1.02
   }
   if(!state.playing&&old.playing){
     // Resume between gestures. Repeated spins must never reopen a
     // half-folded fan or put the moth back halfway through its flight.
     if(cycle<5.5)cycle=5.6
     else if(cycle>6.48&&cycle<10.66)cycle=10.7
   }
   old=state
   const fps=quiet?8:state.playing?48:30
   if(app.ticker.maxFPS!==fps)app.ticker.maxFPS=fps
   const motion=state.shot&&!quiet?gesture(state.shot,now):null
   const wind=motion?.wind??0
   const throwArm=(motion?.reach??0)*(motion?.force??1)
   const sweep=(motion?.sweep??0)*throwArm
   const aim=(motion?.aim??0)*throwArm
   const flick=motion?.flick??0
   const lift=quiet?0:smooth(0,.32,t-gather)*(1-smooth(.34,.82,t-gather))
   const curl=quiet?0:bell((t-gather-.15)/.115)
   const cue=state.cue
   const acting=reaction(quiet?undefined:cue,now)
   const column=state.column>=0?state.column:cue?.column??2
   const rig=respond(acting,dt,column,portrait.matches,quiet)
   const {startle,hook,recoil,release,surprise,charge,hit,present}=acting
   const laugh=quiet?0:Math.max(acting.laugh,.42*bell((t-win-.25)/.22))
   const follow=quiet?1:1-Math.exp(-dt*10)
   idle+=((state.playing?0:1)-idle)*follow
   if(!state.playing&&!quiet)cycle=(cycle+dt)%14
   const atRest=quiet?0:idle
   const looking=!state.playing&&now<lookUntil&&!quiet
   focusX+=((looking?targetX:0)-focusX)*follow
   focusY+=((looking?targetY:0)-focusY)*follow
   // A preparatory dip, finger snap, then a held look. The second beat is
   // a greeting aimed out of the stage, not another toss.
   const dip=atRest*bell((cycle-1.42)/.26)
   const toss=atRest*bell((cycle-1.84)/.19)
   const track=atRest*smooth(1.18,2.13,cycle)*(1-smooth(4.2,5.17,cycle))
   const catchDrop=atRest*bell((cycle-5.06)/.23)
   const greet=atRest*smooth(7.6,8.56,cycle)*(1-smooth(9.62,10.58,cycle))
   const wink=atRest*Math.max(bell((t-invited-.14)/.112),smooth(8.46,8.57,cycle)*(1-smooth(8.74,8.97,cycle)))
   const flourish=atRest*bell((cycle-11.87)/.48)
   const drift=quiet?0:1-.74*acting.follow-.41*acting.target-.42*present
   // A brief flourish on a new reveal, independent of its outcome. Eyes
   // lead each new reel. Wait for a visible Scatter before holding tension.
   const deal=quiet?0:(1-acting.follow)*(1-acting.target)*(1-present)*(
     bell((t-dealAt-.13)/.109)-.88*bell((t-dealAt-.43)/.19))
   const glance=quiet?0:bell((t-lookAt-.12)/.13)*acting.follow
   const fanPose=atRest*smooth(6.48,7.5,cycle)*(1-smooth(9.69,10.66,cycle))
   const fanOpen=atRest*smooth(7.27,7.71,cycle)*(1-smooth(9.24,9.72,cycle))
   const fanBeat=fanOpen*Math.sin((cycle-7.62)*8.4)
   const rhythm=drift*Math.sin(t*1.45)
   const step=drift*Math.sin(t*.84)
   const breath=drift*Math.sin(t*2.5)
   const shift=step*29+throwArm*26-wind*27+rig.lean*41-greet*9+9*deal
   const sink=quiet?0:5*Math.cos(t*1.68)+wind*27+throwArm*7+dip*12-toss*12+catchDrop*13-laugh*19+rig.dip*31+14*deal+4*fanBeat
   const tilt=quiet?0:rhythm*.026+step*.016+throwArm*.056-laugh*.046+rig.lean*.082-greet*.047+.018*focusX+.021*deal+.014*glance
   const nod=quiet?0:drift*(Math.sin(t*1.61)*.039+Math.sin(t*.96)*.03)+wind*.1-throwArm*.09+sweep*.24+aim*.06-lift*.088-laugh*.09+rig.chin
     +.09*dip-.125*track+.108*catchDrop+.127*greet-.106*wink+.039*focusY+.056*deal-.078*glance+.035*fanBeat
   const point=quiet?0:Math.sin(t*1.71)*.132-wind*.57+throwArm*.38+sweep*.31+aim*.19-lift*.22
     +.248*dip-.347*toss-.151*track+.18*catchDrop-.93*fanPose-.24*flourish+rig.arm*1.6+.19*deal-.106*glance
   const wrist=quiet?0:Math.sin(t*2.13-.41)*.15+wind*.28-throwArm*.30+sweep+flick*.37+aim*.18+curl*.31-lift*.23
     +.24*dip-.39*toss+.2*track+.21*catchDrop+.35*flourish+rig.wrist*1.35+.96*fanPose+.12*fanBeat-.15*deal
   const flutter=quiet?0:Math.sin(2.4*t)*16+throwArm*31+greet*15+27*rig.lean-18*rig.dip
   const smile=quiet?0:2+2*rhythm+5*rig.grin+5*throwArm+7*wink+3*track
   const empty=motion?smooth(.2,.32,motion.age)*(1-smooth(.93,1.38,motion.age)):0
   // Damped pendulum for the garnet earrings. Cloth lags behind the hip.
   velocity-=(nod-previousNod)*310
   previousNod=nod
   velocity=(velocity-swing*58*dt)*Math.exp(-5*dt)
   swing=quiet?0:Math.max(-10,Math.min(10,swing+velocity*dt))
   const sash=quiet?0:Math.sin(t*2.5-.87)*11-14*step+11*throwArm-19*rig.lean
   const plume=quiet?0:Math.cos(t*2.5-.38)*9-wind*23+18*toss+13*laugh+17*rig.raise
   const nc=Math.cos(nod)-1,ns=Math.sin(nod),tc=Math.cos(tilt)-1,ts=Math.sin(tilt)
   const hair=quiet?0:Math.sin(t*2.76-.8)*10+17*rig.raise+19*wind-9*fanBeat
   const weight=quiet?0:Math.sin(t*.84-.49)*14-12*rig.lean+8*throwArm
   const flex=quiet?0:Math.sin(t*1.75)*4+11*wind-7*throwArm+7*rig.dip
   for(let k=0;k<rest.length;k+=2){
     const x=rest[k],y=rest[k+1],w=bones[k/2]
     let dx=w.body*shift+w.knee*shift*.37+w.hem*flutter+w.apron*breath*6
     let dy=w.body*sink+w.hem*breath*7-w.chest*breath*8
     dx+=w.chest*((x-534)*tc-(y-560)*ts)+w.sash*sash-w.plume*plume-w.sleeve*9*greet
     dy+=w.chest*((x-534)*ts+(y-560)*tc)-w.plume*plume*.61+w.sleeve*15*laugh
     dx+=w.neck*((x-526)*nc-(y-266)*ns)+w.earring*swing
     dy+=w.neck*((x-526)*ns+(y-266)*nc)-w.cheek*smile-w.brow*(7*greet+8*rig.raise)+w.jaw*7*laugh
     dx+=w.lock*hair*.82-w.bustle*weight-w.glove*flex
     dy-=w.lock*hair+w.bustle*weight*.57+w.glove*flex*.52
     verts[k]=x+dx
     verts[k+1]=y+dy
   }
   points.update()
   // Bend from the elbow instead of stretching a patch of the costume.
   const angle=Math.min(.76,Math.max(-1.24,point+tilt))
   const wristAngle=Math.min(1.34,Math.max(-.94,wrist))
   const fingers=quiet?0:.25*breath+.56*wind-.86*flick+curl+.63*hook-.62*recoil+.26*fanBeat
   const palm=arm.move(sample(744,498,0),sample(744,498,1),angle,wristAngle,fingers,fanOpen,cycle)
   const hover=quiet?0:Math.sin(t*3)*8+15*dip-11*toss+16*catchDrop-17*acting.follow-26*present+14*hook
   const hx=palm.x+(6+Math.sin(angle+wristAngle)*24)*(1-empty),hy=palm.y+(-66+hover)*(1-empty)
   const winged=familiar(cycle,hx,hy,atRest)
   const transformed=showPalm(acting,hx,hy,rig.pupil,t)
   drop.position.set(hx,hy)
   drop.visible=empty<1&&winged<.995&&transformed<.995
   drop.rotation=point*.45
   const scale=(1-empty)*(1-smooth(.12,.76,fanPose))*(1-winged)*(1-transformed)*(1+.45*hook+.44*recoil+.52*charge)
   drop.scale.set(scale*(1+dip*.24-toss*.17),scale*(1-dip*.2+toss*.21))
   const power=(state.free?.7:.23)+wind+.6*throwArm+lift*.85+.54*winged+.72*toss+.6*transformed+.41*rig.raise+.48*hook
   glow.position.set(hx,hy)
   glow.alpha=Math.min(1,power)*(1-fanPose)
   glow.scale.set(.8+power*.58)
   // Only the active stream reads this marker. A percentage transform
   // follows layout changes without updating left and top every idle frame.
   if(state.shot)marker.style.transform='translate('+((hx+55)/11.6)+'%,'+((hy+115)/16.8)+'%)'
   grin.visible=rig.grin>.35
   if(grin.visible){
     grin.position.set(sample(562,225,0),sample(562,225,1))
     grin.rotation=nod+tilt+.076
     grin.scale.y=Math.min(1.3,rig.grin-.35)
   }
   const blink=quiet?0:Math.max(bell(((t%5.4)-2.6)/.085)*drift,bell(((t%8.1)-5)/.081)*drift,release,hit*.78)
   for(const eye of eyes){
     const {x,y,r,lid,iris,pupil}=eye
     lid.position.set(sample(x,y,0),sample(x,y,1))
     lid.rotation=nod+tilt
     const open=Math.max(.01,1+.2*throwArm-.37*laugh+.28*startle+.3*surprise-.26*hook-.25*charge-Math.max(blink,r===23?wink:0))
     iris.scale.y=open*(r===23?1:.77)
     pupil.x=r*Math.min(.61,.11+.12*glance+.18*focusX+.16*throwArm+rig.pupil+.28*track-.4*greet)
     pupil.y=1.4*focusY-1.6*track+1.8*acting.aim+(portrait.matches?2:1)*acting.follow
   }
   const fall=(t%6.2-3.22)/2.98
   tear.visible=!quiet&&fall>0
   if(tear.visible){
     tear.position.set(sample(520,192,0)+6*fall,sample(520,192,1)+12+fall*fall*204)
     tear.alpha=Math.sin(fall*Math.PI)
     tear.scale.set(.72+.38*fall,.7+.7*fall)
   }
 }
 frame()
 app.ticker.add(frame)
 return ()=>{
   window.removeEventListener('pointermove',look)
   app.destroy(true,{children:true})
   geometry.destroy()
   arm.dispose()
   costume.body.destroy(true)
   dropTexture.destroy()
 }
}
