import {Container,MeshPlane,Sprite,Texture} from 'pixi.js'
import {makeGlove,makeSilk} from './silk'
import {solveArm,type fanPath} from './handKinematics'

// The clear space between the feather tips and the glove is only seven
// pixels at its narrowest. Keep this boundary in original print coordinates.
const outline='M724 456L741 438L756 424L767 407L782 391L792 371L800 348L805 269L863 269L868 285L927 285L931 257L1016 257L1016 556L737 556Q683 527 724 456Z'
function surface(width:number,height:number){
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  return canvas.getContext('2d')!
}

// Draw the tailoring along the long axis of each limb. Keep the elbow
// radius separate from the projected forearm length. A short forearm
// must still have a full, round elbow and a close-fitting wrist.
function tailor(lower:boolean){
  const g=surface(520,260)
  g.scale(2,2);g.translate(48,65)
  const ink='#0e0709',ivory='#efdbb9'
  const shape=new Path2D(lower
    ? 'M-33 0C-33 -25 -12 -35 3 -35Q34 -38 61 -39C109 -37 133 -20 182 -19L189 -11V12L180 19C126 20 102 37 50 40Q21 40 0 35C-20 31 -33 19 -33 0Z'
    : 'M-39 1C-40 -35 -9 -56 27 -52Q61 -50 88 -42C119 -36 145 -37 166 -32Q194 -20 193 2Q192 26 169 33C136 38 112 48 73 50Q-32 61 -39 1Z')
  const stroke=(path:string,c:string,w:number)=>{
    g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(path))
  }
  const fill=(path:string,c:string)=>{g.fillStyle=c;g.fill(new Path2D(path))}
  g.lineCap='round';g.lineJoin='round'
  const dye=g.createLinearGradient(0,-43,0,42)
  dye.addColorStop(0,ink);dye.addColorStop(.21,'#463732');dye.addColorStop(.39,'#2c2021')
  dye.addColorStop(.75,'#180e11');dye.addColorStop(1,'#080507')
  g.fillStyle=dye;g.fill(shape)
  g.strokeStyle=ink;g.lineWidth=4;g.stroke(shape)
  g.save();g.clip(shape)
  g.strokeStyle='#0c080abc';g.lineWidth=1.2;g.beginPath()
  for(let x=-100;x<315;x+=3.6){g.moveTo(x,-60);g.lineTo(x-66,60)}
  g.stroke()
  if(!lower){
    // Narrow folds flatten towards the upper arm. Avoid a band at the elbow.
    fill('M68 -45Q101 -28 119 -30Q93 -31 62 -38Z M72 43Q107 25 118 28Q99 19 62 39Z M101 38Q129 23 152 31Q122 20 101 38Z',ink)
    stroke('M42 -49Q96 -35 133 -36M97 44Q131 33 153 35',ivory,2.2)
    stroke('M108 32Q128 24 141 29M73 -39Q90 -31 98 -31','#87654b',1.6)
    stroke('M148 -21Q123 -6 113 14M131 -24Q110 -10 108 6','#10080ac9',3.4)
  }else{
    const band='M32 -38Q62 0 32 39Q74 12 118 16L184 15V-16L118 -16Q77 -15 32 -38Z'
    fill(band,'#140d10')
    stroke('M42 -35Q64 -3 40 35M38 -35Q59 -1 34 36',ivory,2.4)
    // The same ivory vine pattern as the opposite glove.
    for(const sign of [-1,1]){
      g.save();g.scale(1,sign)
      stroke('M35 35Q68 12 118 14Q157 16 179 14',ivory,2.2)
      fill('M48 27Q71 4 95 10C87 10 87 0 77 3Q85 7 74 11Q59 16 48 27Z',ivory)
      stroke('M92 9Q66 -1 61 7C53 19 71 19 69 8Q68 5 65 9M103 9Q117 -1 124 4C130 9 122 13 119 7',ivory,2)
      fill('M86 11C104 12 103 -3 116 1Q110 3 108 8Q107 15 86 11Z M124 11Q139 5 138 0Q141 7 161 10Q146 8 142 11L138 7Q134 12 124 11',ivory)
      stroke('M45 25Q58 15 61 14M68 24L84 18M112 18L127 17','#140d10',2)
      g.restore()
    }
    fill('M89 0L98 -6L106 0L98 6Z','#bd101e')
    stroke('M-24 18Q-5 29 21 19M-15 24Q8 35 30 22M-14 -19Q5 -32 26 -16','#12090ddc',3.6)
    stroke('M-23 16Q-2 26 19 17M-14 22Q9 30 20 24','#735949',1.6)
    stroke('M6 -34Q53 -44 86 -35M68 38Q132 20 164 20',ivory,2.5)
  }
  g.restore()
  return Texture.from(g.canvas,true)
}
export function splitCostume(skin:Texture){
  const body=surface(1024,1536)
  body.drawImage(skin.source.resource as CanvasImageSource,0,0)
  body.globalCompositeOperation='destination-out'
  body.fill(new Path2D(outline))
  body.fill(new Path2D('M731 453L716 454L697 444Q683 462 655 471L648 509L711 544L775 569L825 522Z'))
  return {body:Texture.from(body.canvas,true),arm:tailor(true)}
}
function upperArm(){
  const sleeve=new Sprite(tailor(false))
  sleeve.pivot.set(96,130)
  return sleeve
}
export function glove(texture:Texture){
  const upper=upperArm()
  const limb=new MeshPlane({texture,verticesX:27,verticesY:9})
  const geometry=limb.geometry
  const pos=geometry.getBuffer('aPosition')
  const verts=pos.data as Float32Array,rest=verts.slice()
  const silk=makeSilk(),hand=makeGlove(),front=new Container()
  front.addChild(hand.palm,silk.pivot,hand.digits)
  const palm={x:0,y:0}
  function move(sx:number,sy:number,bx:number,by:number,offsetX:number,offsetY:number,
    tx:number,ty:number,z:number,bearing:number,path:ReturnType<typeof fanPath>,
    flex:number,point:number,rock:number){
    const q=path.fan
    const x=tx+(path.x+offsetX-tx)*q,y=ty+(path.y+offsetY-ty)*q
    const {ex,ey,wx,wy}=solveArm(sx,sy,x,y,z+(path.z-z)*q,5+(path.pole-5)*q)
    upper.position.set(sx,sy)
    upper.rotation=Math.atan2(ey-sy,ex-sx)
    upper.scale.set(Math.hypot(ex-sx,ey-sy)/320,.5)
    const length=Math.hypot(wx-ex,wy-ey)
    const axis=Math.atan2(wy-ey,wx-ex)
    const turnAtElbow=axis-upper.rotation
    const bendAmount=.5*(1-Math.cos(turnAtElbow))
    const near=Math.sin(turnAtElbow)
    // The shoulder side retains the width of the original engraving.
    // The inner crease gathers, the outer seam curves around the joint.
    for(let i=0;i<rest.length;i+=2){
      const u=(rest[i]-96)*.5,v=(rest[i+1]-130)*.5
      const root=Math.max(0,1-Math.abs(u)/76)
      const side=v*near>0?1:0
      const inner=bendAmount*side*root
      const along=u<0?u:u*length/182
      verts[i]=along+inner*5
      verts[i+1]=v*(1-.16*inner)+.07*root*u*near
    }
    pos.update()
    limb.position.set(ex,ey)
    limb.rotation=axis
    const raw=bearing+(path.angle-bearing)*q
    // Avoid a wrist fold when a distant cell makes the elbow swing back.
    // In projection, the hand is free to turn farther toward the viewer.
    const bend=Math.atan2(Math.sin(raw-axis),Math.cos(raw-axis))
    const limit=.94+.33*(1-length/186)
    const angle=raw+(1-q)*(Math.max(-limit,Math.min(limit,bend))-bend)
    const held=path.held
    const turn=held?angle:path.anchorAngle
    const gripX=held?wx:bx,gripY=held?wy:by
    // The hinge and the grip move as one rigid body while held. At either
    // exchange the two coordinate systems agree, down to the sash motion.
    silk.move(gripX+56*Math.cos(turn)-26*Math.sin(turn),
      gripY+56*Math.sin(turn)+26*Math.cos(turn),turn,path.open,rock)
    hand.move(wx,wy,angle,path.roll,path.close,path.spread,flex,point,rock)
    palm.x=wx+59*Math.cos(angle)+12*Math.sin(angle)
    palm.y=wy+59*Math.sin(angle)-12*Math.cos(angle)
    return palm
  }
  return {upper,limb,front,move,dispose(){
    geometry.destroy();upper.texture.destroy(true);texture.destroy(true);silk.destroy();hand.destroy()
  }}
}
