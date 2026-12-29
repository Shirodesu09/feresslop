import {Container,Graphics} from 'pixi.js'

// The board, performer, audio and multiplier all use this contact frame.
export const contact=.57
const tau=2*Math.PI
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const ease=(v:number)=>clamp(v)**2*(3-2*clamp(v))
const ivory=0xffedd0,red=0xf80a24,wine=0x720012,black=0x100208

export function trajectory(u:number){
  const wind=ease(u/.185)
  const p=clamp((u-.185)/(contact-.185))
  // The loose mask winds away from the lock, then accelerates into it.
  const fly=p*p*(1.42-.42*p)
  const arc=Math.sin(p*Math.PI)
  const age=clamp((u-contact)/(1-contact))
  const slam=age<=0?0:Math.sin(age*11)*Math.exp(-age*5.6)*1.96
  return {fly,arc,age,slam,x:12*arc,y:-7*wind*(1-fly)+115*fly,
    gather:wind*(1-ease((u-.38)/.19)),approach:wind*(1-fly),
    strength:.46*wind*(1-ease((u-.47)/.11))+.99*(1-ease(age)) * (u>=contact?1:0)}
}

// The two ribbon roots sit just behind the horns. A pair of hooked,
// tapering brush strokes wrap the lock. Only one join runs at a time.
export function makeFusion(){
  const root=new Container()
  root.eventMode='none'
  const lacquer=new Graphics(),shock=new Graphics()
  root.addChild(lacquer,shock)
  const fragments=Array.from({length:26},(_,i)=>{
    const chip=new Graphics()
    if(i%3===1)chip.poly([-1.6,0,0,-3,2,1,-.4,6]).fill(ivory).stroke({color:black,width:.65})
    else chip.moveTo(0,-5).quadraticCurveTo(4,3,.3,4).quadraticCurveTo(-3.4,3,0,-5).fill(i%4?red:wine)
    root.addChild(chip)
    const angle=i*2.39996
    return {chip,dx:Math.cos(angle),dy:Math.sin(angle),spin:angle,reach:28+i*31%43}
  })
  for(let i=0;i<24;i++){
    const a=i*tau/24,r=39+(i*37%23)
    shock.moveTo(28*Math.cos(a-.07),28*Math.sin(a-.07))
      .lineTo(r*Math.cos(a),r*Math.sin(a))
      .lineTo(31*Math.cos(a+.086),31*Math.sin(a+.086))
      .fill(i%4?red:ivory)
  }
  shock.position.y=115
  function draw(u:number,phase:ReturnType<typeof trajectory>,direction:number){
    const {age,x,y,arc}=phase
    lacquer.clear()
    // Stagger the breaking of the two menisci so they do not mirror.
    for(const sign of [-1,1]){
      const spread=ease(u/.21)*(1-ease((u-.53)/.24))
      if(spread<.01)continue
      const a=sign*(30+9*spread),b=sign*(26+7*arc)
      const start=y+8,tip=115-5
      const bend=sign*(55+9*arc),w=(3+6*arc)*spread
      const sag=sign*9+5*Math.sin(8*u+sign)
      lacquer.moveTo(x+a,start)
        .bezierCurveTo(x+b+sign*w,start+38+sag,bend,tip-33+sag,sign*12,tip+19)
        .bezierCurveTo(bend+sign*w*1.4,tip-30,b+sign*w*2,start+24+sag,x+a,start)
        .fill({color:red,alpha:spread})
      lacquer.moveTo(x+a,start)
        .bezierCurveTo(x+b+sign*w*1.4,start+34+sag,bend,tip-33+sag,sign*12,tip+19)
        .stroke({color:ivory,alpha:spread*.88,width:1.15*spread})
    }
    // Short parallel streaks trace the silhouette left by the moving mask.
    for(let i=0;i<9;i++){
      const run=clamp((u-.22-(i%3)*.033)/.49)
      const power=Math.sin(Math.PI*run)
      if(power<.02)continue
      const offset=direction*(i%2?-1:1)*(11+(i*17)%42)
      const tail=115*run*run-20
      lacquer.moveTo(offset,tail)
        .quadraticCurveTo(offset+direction*20*arc,tail+27,direction*x+offset*.62,y+3)
        .lineTo(direction*x+offset*.62-4*power,y-4).quadraticCurveTo(offset+direction*8*arc,tail+12,offset,tail)
        .fill({color:i%3?wine:red,alpha:.88*power})
    }
    shock.visible=age>0&&age<.86
    if(shock.visible){
      shock.scale.set(.69+.63*(1-(1-age)**4))
      shock.rotation=.28*age
      shock.alpha=1-ease((age-.21)/.65)
    }
    for(const f of fragments){
      const p=clamp((age-.027*(f.reach%5))*1.21)
      f.chip.visible=p>0&&p<1
      if(!f.chip.visible)continue
      const r=24+f.reach*(1-(1-p)**2)
      f.chip.position.set(f.dx*r*.8,115+f.dy*r+direction*16*p*p)
      f.chip.rotation=f.spin+p*1.4
      f.chip.scale.set(.82*(1-p*p),1.2*(1-p*p))
      f.chip.alpha=1-p*p
    }
  }
  return {root,draw}
}
