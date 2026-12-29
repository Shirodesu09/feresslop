// Decorative print layers. A stage comes from the recorded round; elapsed
// time only drives the artwork. Coordinates are fractions of the short side.
export type Level='big'|'mega'|'epic'|'maximum'
const cream='#fff3df',red='#ff001c',black='#080405'
const ranks={big:0,mega:1,epic:2,maximum:3}
const TAU=Math.PI*2
const unit=(n:number)=>((n*137.508)%360)/360
const ease=(v:number)=>1-(1-Math.min(1,Math.max(0,v)))**3

export function createBurst(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d')!
 let width=0,height=0,scale=1
 let last:[Level,number,boolean,number]|undefined
 const resize=()=>{
   const ratio=Math.min(1.6,devicePixelRatio,1800/Math.max(1,canvas.clientWidth))
   width=canvas.width=Math.round(canvas.clientWidth*ratio)
   height=canvas.height=Math.round(canvas.clientHeight*ratio)
   scale=Math.min(width,height)
   if(last)draw(...last)
 }
 resize()
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 // Cache the irregular radial printing plate and the stipple on its edges.
 const rays=new Path2D(),dots=new Path2D(),spray=new Path2D()
 for(let i=0;i<85;i++){
   const a=TAU*(i+.48*unit(i))/85, d=.003+.031*unit(i*11), r=.46+unit(27*i)*1.05
   rays.moveTo(.16*Math.cos(a),.16*Math.sin(a))
   rays.lineTo(r*Math.cos(a-d),r*Math.sin(a-d))
   rays.lineTo(r*.8*Math.cos(a),r*.8*Math.sin(a))
   rays.lineTo(r*1.17*Math.cos(a+d),r*1.17*Math.sin(a+d))
   rays.closePath()
 }
 for(let i=0;i<188;i++){
   const a=i*2.399963,r=.26+.63*unit(i*31),n=.001+.018*unit(41*i)**3
   spray.moveTo(r*Math.cos(a)+n,r*Math.sin(a))
   spray.arc(r*Math.cos(a),r*Math.sin(a),n,0,TAU)
 }
 for(let i=-45;i<=45;i++)for(let j=-30;j<=30;j++){
   const d=Math.hypot(i,j)
   if(d<15||d>43)continue
   const x=(i+.45*(j%2))*.022,y=j*.022,r=.0075*(d-14)/29
   dots.moveTo(x+r,y);dots.arc(x,y,r,0,TAU)
 }
 function plate(path:Path2D,size:number,angle:number,fill:string,alpha:number){
   ctx.save();ctx.scale(size,size);ctx.rotate(angle);ctx.globalAlpha=alpha
   ctx.fillStyle=fill;ctx.fill(path);ctx.restore()
 }
 // The crown lands against a rose window. Cache its lancets and tracery
 // once per presentation, rotating opposing rings as the impact settles.
 const glass=new Path2D(),lead=new Path2D(),jewels=new Path2D()
 for(let i=0;i<24;i++){
   const angle=TAU*i/24
   const petal=new Path2D()
   petal.moveTo(.22,0)
   petal.bezierCurveTo(.4,-.073,.54,-.097,i%2?.68:.76,0)
   petal.bezierCurveTo(.54,.097,.4,.073,.22,0)
   petal.closePath()
   const stone=new Path2D('M .54 0 L .59 -.026 L .65 0 L .59 .026 Z')
   const m=new DOMMatrix().rotate(angle*360/TAU)
   glass.addPath(petal,m)
   jewels.addPath(stone,m)
   lead.addPath(petal,m.scale(.92,.72))
 }
 function aureole(t:number){
   const unfold=ease(t/.5)
   const spin=.24*(1-ease(t/1.8))
   const size=.94+.15*Math.exp(-6*t)*Math.sin(13*t)
   const r=size*(.33+.67*unfold)
   const moon=ctx.createRadialGradient(0,0,0,0,0,1.05)
   moon.addColorStop(0,'#160006');moon.addColorStop(.42,'#b30012')
   moon.addColorStop(.7,'#63000b');moon.addColorStop(1,'#070203')
   ctx.fillStyle=moon;ctx.fillRect(-2,-2,4,4)
   plate(dots,1.1,0,black,.66)
   plate(glass,r,spin,black,.96)
   plate(lead,r,spin,red,.84)
   plate(jewels,r,spin,'#fbb079',.91)
   plate(glass,r*.79,-spin+TAU/48,'#120206',1)
   plate(lead,r*.79,-spin+TAU/48,'#98000d',1)
   plate(jewels,r*.79,-spin+TAU/48,cream,.92)
   for(const ring of [.485,.495,.69,.716]){
     ctx.lineWidth=ring===.69?.007:.0018
     ctx.strokeStyle=ring===.69?black:'#f3aa76'
     ctx.beginPath();ctx.arc(0,0,ring*r,0,TAU);ctx.stroke()
   }
   plate(spray,1.13,0,black,.7)
   // A single short outward shock, finished before the crown settles.
   if(t<.62){
     const v=t/.62
     ctx.globalAlpha=(1-v)**2
     ctx.strokeStyle=cream;ctx.lineWidth=.014+.15*(1-v)**4
     ctx.beginPath();ctx.arc(0,0,.1+v*1.25,0,TAU);ctx.stroke()
     plate(rays,1.4,0,red,.34*(1-v)**2)
     ctx.globalAlpha=1
   }
 }
 function converge(p:number){
   // Streaks follow spirals into the centre, leaving a narrow slit of red.
   ctx.fillStyle='rgba(5,1,3,'+p+')';ctx.fillRect(-2,-2,4,4)
   const c=(1-p)**1.3
   for(let i=0;i<64;i++){
     const a=TAU*unit(i)+p*1.5
     const d=c*(.4+unit(9*i)*.94)
     ctx.save();ctx.rotate(a);ctx.scale(1,.88)
     ctx.fillStyle=i%5?'#e9001a':cream;ctx.globalAlpha=Math.sin(p*Math.PI)
     ctx.beginPath();ctx.moveTo(d,0)
     ctx.quadraticCurveTo(d*1.28,d*.08,d*1.55,-d*.57)
     ctx.quadraticCurveTo(d*1.28,d*.04,d,-.004-.012*unit(i*13))
     ctx.closePath();ctx.fill();ctx.restore()
   }
   ctx.fillStyle=red
   ctx.beginPath();ctx.ellipse(0,-.06,.147*p,.003+.062*c,0,0,TAU);ctx.fill()
 }
 function draw(level:Level,seconds:number,rest=false,charge=0){
   last=[level,seconds,rest,charge]
   const rank=ranks[level],max=rank===3
   const t=rest?1.3:seconds
   const impact=ease((t-.055)/.44)
   ctx.resetTransform();ctx.clearRect(0,0,width,height)
   ctx.translate(width*(width>height?.61:.5),height*.446);ctx.scale(scale,scale)
   if(max){
     if(charge===0)aureole(t)
   }else{
     plate(rays,impact*1.1,t*(rank%2?-.029:.035),red,[.16,.37,.66][rank])
     if(rank>0)plate(rays,impact*.92,-t*.03,rank===1?cream:black,.22)
     plate(dots,1,0,red,impact*.3)
     plate(spray,impact,0,cream,.36)
   }
   if(charge>0){converge(charge);return}
   if(rest)return
   // Perspective projection of tumbling porcelain fragments launched in
   // two fans. The apex is set by the initial upward velocity and gravity.
   const count=[32,54,80,116][rank]
   for(let i=0;i<count;i++){
     const v=t-(i%7)*.024-(i%3)*.035
     if(v<0||v>3.3)continue
     const dir=i%2?-1:1
     const z=1/(1.15+unit(13*i)*.65-v*.17)
     const x=dir*(.17+v*(.21+unit(7*i)*.68))*z
     const y=(.08+unit(3*i)*.18-v*(.5+unit(i*17)*1.17)+v*v*.69)*z
     if(y>.8||Math.abs(x)>width/scale*.54)continue
     const n=(.004+unit(23*i)**3*.049)*z
     ctx.save();ctx.translate(x,y);ctx.rotate(i*2.4+dir*v*(1.9+unit(i)*6))
     const flip=Math.cos(11*i+v*(3+unit(i*3)*7))
     ctx.scale(n*Math.max(.06,Math.abs(flip)),n)
     ctx.fillStyle=flip>0?cream:i%3?red:black
     ctx.strokeStyle=black;ctx.lineWidth=.065
     ctx.beginPath();ctx.moveTo(-.88,-.22);ctx.lineTo(.48,-1)
     ctx.lineTo(.9,.24);ctx.lineTo(-.26,1.18);ctx.closePath()
     ctx.fill();ctx.stroke()
     ctx.fillStyle=flip>0?black:cream
     ctx.beginPath();ctx.moveTo(-.26,1.18);ctx.lineTo(.9,.24);ctx.lineTo(.52,.12);ctx.fill()
     ctx.restore()
   }
 }
 return {draw,destroy:()=>observer.disconnect()}
}

