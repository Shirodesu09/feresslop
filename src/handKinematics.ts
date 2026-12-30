// Authoring space is the 1024 × 1536 print. Depth increases toward the
// viewer. The wrist travels through depth as the palm rolls over the sash.
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const ease=(t:number,a:number,b:number)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const rad=Math.PI/180
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const gripStart=2.35,gripEnd=6.88

// Time, wrist x/y/z, hand bearing, elbow pole, forearm roll. The hand
// settles on the handle twice at exactly the same local coordinates.
const dock=[706,571,155,157,.50,1]
const keys=[
  [0,835,390,123,-11,5,0],
  [1.18,835,390,123,-11,5,0],
  [1.45,850,412,134,-7,3.18,.09],
  [1.71,883,493,151,6,1.8,.26],
  [1.89,865,557,149,39,.85,.5],
  [2.08,801,599,144,89,.51,.76],
  [2.24,725,583,151,143,.47,.94],
  [gripStart,...dock],[2.69,...dock],
  [2.95,694,505,166,178,.68,1],
  [3.29,679,430,180,224,1.54,1],
  [3.60,671,382,187,246,2.66,1],
  [3.83,666,389,184,251,3.1,1],
  [4.12,671,402,183,247,3.26,1],
  [4.52,664,396,182,250,3.32,1],
  [4.90,658,385,185,249,3.14,1],
  [5.39,668,398,184,247,2.92,1],
  [5.82,679,395,182,247,2.55,1],
  [6.04,686,398,182,240,2.14,1],
  [6.42,689,463,170,201,.97,1],
  [6.75,703,555,156,162,.54,1],
  [gripEnd,...dock],[7.19,...dock],
  [7.41,776,590,150,112,.49,.70],
  [7.68,864,557,147,34,.90,.32],
  [7.92,864,459,149,-6,2.22,.10],
  [8.23,838,399,128,-15,4.32,.03],
  [8.4,835,390,123,-11,5,0]
]
export const fanDuration=8.4
function tangent(i:number,j:number){
  if(i<=0||i>=keys.length-1)return 0
  const a=keys[i-1],b=keys[i],c=keys[i+1]
  const l=(b[j]-a[j])/(b[0]-a[0]),r=(c[j]-b[j])/(c[0]-b[0])
  return l*r<=0?0:2*l*r/(l+r)
}
export function fanPath(t:number){
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],dt=b[0]-a[0],u=clamp((t-a[0])/dt)
  function sample(j:number){
    return mix(a[j],b[j],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*tangent(i,j)-u*tangent(i+1,j))
  }
  const held=t>=2.69&&t<gripEnd
  const fan=ease(t,1,1.70)*(1-ease(t,7.69,8.4))
  const open=ease(t,3.58,3.96)*(1-ease(t,5.64,5.98))
  const peek=ease(t,3.24,3.9)*(1-ease(t,5.94,6.4))
  // Begin spreading on approach. The outer fingers wrap first and the
  // thumb seats last. Reverse the load transfer when returning the fan.
  const close=ease(t,2.14,2.66)*(1-ease(t,6.92,7.3))
  const spread=ease(t,1.42,2.11)*(1-ease(t,2.11,2.50))
    +ease(t,7.08,7.37)*(1-ease(t,7.37,7.9))
  return {x:sample(1),y:sample(2),z:sample(3),angle:sample(4)*rad,pole:sample(5),roll:sample(6),
    fan,open,held,peek,close,spread,anchorX:dock[0],anchorY:dock[1],anchorAngle:dock[3]*rad}
}

// Two rigid links. Project the pole onto the circle of valid elbows;
// the resulting elbow is continuous even when it crosses behind the wrist.
export function solveArm(sx:number,sy:number,tx:number,ty:number,tz:number,pole:number){
  const upper=195,lower=186
  const x=tx-sx,y=ty-sy,l=Math.max(.001,Math.hypot(x,y,tz))
  const d=Math.max(upper-lower+.001,Math.min(l,upper+lower-.001))
  const a=x/l,b=y/l,c=tz/l
  const along=(upper**2-lower**2+d*d)/(2*d)
  const radius=Math.sqrt(Math.max(0,upper**2-along**2))
  const dot=a+pole*b-.24*c
  const u=1-a*dot,v=pole-b*dot,w=-.24-c*dot
  const factor=radius/Math.max(.0001,Math.hypot(u,v,w))
  return {ex:sx+a*along+u*factor,ey:sy+b*along+v*factor,ez:c*along+w*factor,
    wx:sx+a*d,wy:sy+b*d,wz:c*d}
}

export function thumbAndFingers(close:number,spread:number,curl:number,point:number,rock:number){
  const fingers=[]
  for(let i=0;i<4;i++){
    const grip=ease(close,.18-.047*i,.99-.056*i)
    const hook=clamp(curl+[-.035,.068,.163,.249][i]+(.04+i*.008)*rock)
    const straight=i===0?point:0
    const fold=mix(mix(hook,1,point),0,straight)
    const flex=mix(fold*(1-.52*spread),1,grip)
    const splay=(i-1.5)*(.058+.091*spread+.048*(1-fold))*(1-grip)
    const len=[1,1.07,.975,.806][i]
    const rootX=[53,57,55,48][i],rootY=[-23,-8,7,20][i]
    const chain=[[rootX,rootY,0]]
    // Each joint has its own angle. Curl through the camera plane, never
    // interpolate fingertip coordinates or scale a straight finger shorter.
    const mcp=flex*(.87+.042*i),pip=ease(flex,.09,.97)*1.43,dip=ease(flex,.22,1)*.72
    for(let j=0;j<3;j++){
      const [x,y,z]=chain[j],angle=[mcp,mcp+pip,mcp+pip+dip][j]
      const length=[35,22,17][j]*len,reach=length*Math.cos(angle)
      const f=splay-(.12+.128*j)*(1-flex)+.19*straight
      chain.push([x+reach*Math.cos(f),y+reach*Math.sin(f),z+length*Math.sin(angle)])
    }
    fingers.push(chain)
  }
  const oppose=ease(close,.29,.996)
  const thumb=[[6,-12,0]]
  const bend=clamp(.57*curl+.37*point+.82*oppose)
  for(let j=0;j<3;j++){
    const [x,y,z]=thumb[j],length=[30,24,20][j]
    const angle=[-1.04,-.43,-.29][j]+[.60,1.16,1.51][j]*bend-.29*spread
    const pitch=[.62,.36,.20][j]+[.15,.32,.19][j]*oppose
    thumb.push([x+length*Math.cos(angle)*Math.cos(pitch),y+length*Math.sin(angle)*Math.cos(pitch),z+length*Math.sin(pitch)])
  }
  return [...fingers,thumb]
}
