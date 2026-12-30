import {Container,Rectangle,Sprite,Texture} from 'pixi.js'
import {thumbAndFingers} from './handKinematics'

type Pen=CanvasRenderingContext2D
const ink='#100b0e',paper='#ffdfaf',gilt='#b78d61'
function paperAt(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')!
}
function fill(c:Pen,color:string,path:string){
  c.fillStyle=color;c.fill(new Path2D(path))
}
function line(c:Pen,color:string,path:string,size=1){
  c.lineWidth=size;c.strokeStyle=color;c.stroke(new Path2D(path))
}

// The fold is a real object even when parked against the hip. Each leaf
// shares one rivet; the lace moves with the leaf rather than scrolling.
export function makeSilk(){
  const c=paperAt(112,522)
  c.translate(56,498);c.scale(2,2)
  const leaf='M-3 0L-23 -215Q-12 -233 0 -238Q13 -233 23 -215L3 0Z'
  fill(c,ink,leaf)
  c.save();c.clip(new Path2D(leaf))
  fill(c,'#991325','M0 -30L-22 -211Q-13 -232 0 -232L22 -211Z')
  fill(c,'#df0f24','M0 -40L-21 -212L0 -230Z')
  fill(c,'#48071a','M0 -63L19 -211L6 -168Z')
  for(let i=0;i<56;i++){
    const y=-69-i*2.9
    line(c,'#2509147a','M-22 '+y+'l39 -11',.82)
  }
  fill(c,ink,'M-24 -185Q0 -156 24 -185V-236H-24Z')
  line(c,paper,'M-21 -212Q0 -247 21 -212 M-19 -190Q0 -171 19 -190',1.7)
  line(c,gilt,'M-18 -186Q0 -164 18 -186 M-18 -174Q0 -154 18 -174 M0 0L-15 -169',1.5)
  fill(c,'#df0d24','M0 -228L14 -206L0 -187L-14 -206Z')
  fill(c,paper,'M0 -222L8 -207L0 -195L-8 -207Z')
  fill(c,ink,'M0 -214L3 -207L0 -202L-3 -207Z M-13 -152Q0 -138 13 -152L0 -102Z')
  for(const x of [-15,15])for(let i=0;i<5;i++){
    c.beginPath();c.arc(x+Math.sign(x)*Math.sin(i*1.1)*2,-216+i*6,.98,0,Math.PI*2)
    c.fillStyle=paper;c.fill()
  }
  c.restore()
  line(c,ink,leaf,2.3)
  line(c,gilt,'M0 0L-14 -175M0 0L2 -92',2.3)
  line(c,'#171012','M-2 -8L-4 -103L-10 -184L-2 -219L9 -184L3 -104L2 -8Z',4)
  line(c,'#d6aa71','M-2 -10L-4 -107L-10 -185L-2 -219L9 -185L3 -104L2 -10',1.6)
  fill(c,'#b60a1e','M-2 -34L-7 -173L1 -122L7 -173L1 -56Z')
  const tex=Texture.from(c.canvas,true)
  const pivot=new Container(),ribs=new Container()
  const base=paperAt(64,194)
  base.translate(32,84);base.scale(2,2)
  fill(base,ink,'M-10 -42H10L8 38L0 50L-8 38Z')
  line(base,gilt,'M-7 -42L-5 36L0 44L5 36L7 -42',2.5)
  fill(base,'#b70420','M0 24L5 32L0 40L-5 32Z')
  const handle=new Sprite(Texture.from(base.canvas,true))
  handle.position.set(-16,-42);handle.scale.set(.5)
  pivot.addChild(handle,ribs)
  const leaves=Array.from({length:13},(_,i)=>{
    const r=new Sprite(tex);r.anchor.set(.5,498/522)
    r.tint=i%2?0xe6bead:0xffffff
    ribs.addChild(r)
    return r
  })
  const pin=paperAt(64,64);pin.translate(32,32)
  for(const [r,col] of [[29,ink],[23,paper],[19,ink],[14,'#ac071d']] as const){
    pin.beginPath();pin.arc(0,0,r,0,Math.PI*2);pin.fillStyle=col;pin.fill()
  }
  fill(pin,paper,'M-10 -3L0 -12L-3 -3L-8 5Z')
  const stud=new Sprite(Texture.from(pin.canvas,true))
  stud.anchor.set(.5);stud.scale.set(.45)
  pivot.addChild(stud)
  function move(x:number,y:number,turn:number,open:number,roll:number){
    pivot.position.set(x,y);pivot.rotation=turn
    // The first guard stays between the thumb and forefinger. The
    // remaining pleats are dragged in succession by the opening guard.
    const edge=.65+.35*(1-open)
    ribs.pivot.set(0,-39);ribs.y=-39
    ribs.scale.set(edge,1)
    ribs.rotation=.035*open*roll
    for(let i=0;i<13;i++){
      const leaf=leaves[i]
      const amount=Math.max(0,Math.min(1,open*(1+i*.018)))
      leaf.position.y=-39
      leaf.rotation=i*(.00085+.154*amount)
      leaf.scale.set((.74+.26*amount)*.5,.49)
    }
  }
  return {pivot,move,destroy(){tex.destroy(true);handle.texture.destroy(true);stud.texture.destroy(true)}}
}

// Draw cylindrical phalanges in their actual projected lengths. Knuckles
// overlap at every flexion angle, including the nearly end-on middle links.
function finger(g:Pen,points:number[][],i:number,grip:number,roll:number){
  const width=[8.3,8.2,7.7,6.6,10.9][i]
  const px=(p:number[])=>p[0]+p[2]*.105
  const py=(p:number[])=>p[1]*(.81+.19*roll)-p[2]*(.22-.17*roll)
  for(let j=0;j<3;j++){
    const first=points[j],last=points[j+1]
    const x=px(first),y=py(first)
    const dx=px(last)-x,dy=py(last)-y
    const len=Math.hypot(dx,dy)
    const r=width*(1-.124*j),end=r*(j===2?.29+.41*grip:.9)
    const bend=Math.min(1,Math.abs(first[2]-last[2])/22)
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx))
    g.beginPath();g.moveTo(-.38*r,-r*.92)
    g.quadraticCurveTo(len*.48,-r*(1+.09*bend),len,-end)
    g.bezierCurveTo(len+end*1.3,-end,len+end*1.3,end,len,end)
    g.quadraticCurveTo(len*.36,r,-.42*r,r*.91)
    g.quadraticCurveTo(-1.55*r,0,-.38*r,-r*.92);g.closePath()
    const color=g.createLinearGradient(0,-r,1,r)
    color.addColorStop(0,'#9a7e62');color.addColorStop(.23,'#493737')
    color.addColorStop(.54,'#291919');color.addColorStop(1,'#0b070a')
    g.lineWidth=2.6;g.strokeStyle='#090607';g.stroke();g.fillStyle=color;g.fill();g.clip()
    g.beginPath()
    for(let k=-5;k<len+4;k+=3.1){g.moveTo(k,-r);g.lineTo(k-6,r)}
    g.lineWidth=.78;g.strokeStyle='#150c0ccb';g.stroke()
    g.beginPath();g.moveTo(-r*.35,-r*.72);g.quadraticCurveTo(len*.46,-r*.98,len,-end*.8)
    g.strokeStyle=i===0||i===4?paper:gilt;g.lineWidth=1.4;g.stroke()
    if(j<2){
      g.beginPath();g.moveTo(len-end,-end*.85);g.quadraticCurveTo(len-.5*end,-.25*end,len-end,.4*end)
      g.strokeStyle='#0e0808';g.lineWidth=1.25;g.stroke()
    }else if(grip<.4&&len>10){
      g.beginPath();g.moveTo(len*.15,-r*.64);g.lineTo(len+.7,-end*.4);g.lineTo(len*.47,-r*.12)
      g.fillStyle='#bb8e62';g.fill()
    }
    g.restore()
  }
}

export function makeGlove(){
  const g=paperAt(400,150)
  const tex=Texture.from(g.canvas,true)
  const under=new Texture({source:tex.source,frame:new Rectangle(0,0,200,150)})
  const over=new Texture({source:tex.source,frame:new Rectangle(200,0,200,150)})
  const palm=new Sprite(under),digits=new Sprite(over)
  for(const p of [palm,digits])p.anchor.set(38/200,85/150)
  const shape='M-20 -16C10 -32 16 -36 56 -31Q69 -12 63 20Q56 34 41 31L5 22L-20 16Z'
  let prev=''
  function move(x:number,y:number,angle:number,roll:number,close:number,spread:number,curl:number,point:number,rock:number){
    for(const p of [palm,digits]){p.position.set(x,y);p.rotation=angle}
    const key=[roll,close,spread,curl,point,rock].map((n,i)=>Math.round(n*(i===5?5:48))).join(':')
    if(key===prev)return
    prev=key
    const paths=thumbAndFingers(close,spread,curl,point,rock)
    g.clearRect(0,0,400,150);g.save()
    g.beginPath();g.rect(0,0,200,150);g.clip()
    g.translate(38,85)
    fill(g,'#24171b',shape);line(g,ink,shape,4.5)
    g.save();g.clip(new Path2D(shape))
    fill(g,'#110d11','M-26 -11Q15 3 35 -11L69 -27V36L-20 26Z')
    line(g,'#654a3c','M-22 -12L24 -26L55 -25 M0 -5Q29 -18 47 -13 M5 14L35 20',2)
    for(let i=-28;i<80;i+=3)line(g,'#63483966','M'+i+' -32l-22 64',1.15)
    g.restore()
    // The thumb web stays behind the stick, the thumb pad crosses over it.
    fill(g,'#251919','M0 -6L14 -35Q21 -42 45 -33L50 -6Z')
    g.restore();g.save();g.beginPath();g.rect(200,0,200,150);g.clip()
    g.translate(238,85)
    for(const i of [3,2,1,0,4])finger(g,paths[i],i,Math.max(curl,close),roll)
    fill(g,ink,'M-23 -21Q-12 -28 -1 -25Q-1 6 12 24Q6 31 -5 30Q-20 10 -23 -21')
    line(g,paper,'M-23 -21Q-12 -28 -1 -25Q-1 6 12 24Q6 31 -5 30Q-20 10 -23 -21',1.9)
    line(g,gilt,'M-19 -19Q-12 -24 -5 -22Q-6 4 6 22Q0 25 -3 24Q-16 6 -19 -19',1.25)
    fill(g,'#b2061d','M-6 -15L5 -5L-2 10L-13 -1Z')
    line(g,gilt,'M-6 -15L5 -5L-2 10L-13 -1Z',2)
    g.restore();tex.source.update()
  }
  return {palm,digits,move,destroy(){under.destroy();over.destroy();tex.destroy(true)}}
}
