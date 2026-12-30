import {MeshPlane,Rectangle,Texture} from 'pixi.js'

const pulse=(age:number,peak:number,width:number)=>Math.exp(-(((age-peak)/width)**2))
const bell=(x:number,y:number,cx:number,cy:number,rx:number,ry:number)=>
  Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2))

// Deform the painted eyelids, cheeks and mouth in one continuous portrait.
// The brow moves before the smile. The gilt bells lag the recoil.
export function createWildMotion(sheet:Texture){
  const face=new Texture({source:sheet.source,frame:new Rectangle(0,640,320,320)})
  function attach(){
    const view=new MeshPlane({texture:face,verticesX:43,verticesY:49})
    const buffer=view.geometry.getBuffer('aPosition')
    const pos=buffer.data as Float32Array,rest=pos.slice()
    const weights=Array.from({length:pos.length/2},(_,i)=>{
      const x=pos[i*2],y=pos[i*2+1],side=x<161?-1:1
      return {x,y,side,eye:bell(x,y,161+side*41,154,23,13),
        brow:bell(x,y,161+side*41,137,29,18),
        cheek:bell(x,y,161+side*33,219,25,21),
        chin:bell(x,y,161,247,40,31),bell:bell(x,y,161+side*124,243,29,40)}
    })
    function move(index:number,age:number,landAge:number,hitAge:number,inspectAge:number,merge:number){
      const t=(age+index*1177)%(5760+index%4*363)
      const react=Math.max(pulse(landAge,167,130),pulse(hitAge,265,210),pulse(inspectAge,228,262),Math.abs(merge))
      const smile=.56*pulse(t,1690,525)+.88*react
      const swing=3*Math.sin(age*.0027+index)+7*pulse(landAge,321,173)-4*pulse(landAge,556,112)
      const blink=pulse(t,3005,77),wink=pulse(t,1220,113)
      for(const [i,w] of weights.entries()){
        const {x,y,side}=w
        const shut=Math.max(blink,side===1?wink:0)
        pos[i*2]=x+side*w.cheek*smile*4+w.bell*swing
        pos[i*2+1]=y-(y-154)*w.eye*shut*.89+w.brow*(3*shut-5*react)
          -w.cheek*smile*(side===1?9:6)+w.chin*smile*6+side*w.bell*swing*.48
      }
      buffer.update()
      return {react,swing}
    }
    return {view,move}
  }
  return {attach,destroy:()=>face.destroy()}
}
