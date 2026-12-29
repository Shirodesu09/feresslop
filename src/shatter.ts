import {Container, Graphics, MeshSimple, Texture} from 'pixi.js'

type Cell={x:number,y:number,c:number,row:number}
const rim=[[0,0],[.32,0],[1,0],[1,.57],[1,1],[.64,1],[0,1],[0,.42]]
const clamp=(v:number)=>Math.max(0,Math.min(1,v))

// Cut the actual outgoing print into eight textured triangles. Reuse one
// mesh per reel so both the cracks and the pieces stay inside its aperture.
export function fractureLayer(reel:Container,atlas:Texture){
 const n=4*rim.length*3
 const vertices=new Float32Array(n*2)
 const uvs=new Float32Array(n*2)
 const mesh=new MeshSimple({texture:atlas,vertices,uvs,indices:Uint32Array.from({length:n},(_,i)=>i)})
 const cracks=new Graphics()
 mesh.zIndex=10;cracks.zIndex=11
 reel.addChild(mesh,cracks)
 const pieces:{index:number,x:number,y:number,delay:number,dx:number,dy:number,turn:number,shape:number[]}[]=[]
 function clear(){
   mesh.visible=cracks.visible=false
   cracks.clear();pieces.length=0
 }
 clear()
 function cut(cell:Cell,id:number,width:number,height:number,delay:number){
   const seed=cell.c*9+cell.row*5
   const center=[.44+(seed%5)*.03,.48+(seed%3)*.035]
   for(let j=0;j<rim.length;j++){
     const a=rim[j],b=rim[(j+1)%rim.length]
     const u=(center[0]+a[0]+b[0])/3,v=(center[1]+a[1]+b[1])/3
     const x=cell.x+(u-.5)*width,y=cell.y+(v-.5)*height
     const index=pieces.length*6
     const shape:number[]=[]
     for(const point of [center,a,b]){
       const k=index+shape.length
       uvs[k]=(id%4+point[0])/4
       uvs[k+1]=(Math.floor(id/4)+point[1])/3
       shape.push((point[0]-u)*width,(point[1]-v)*height)
     }
     const flip=(seed+j)%2?1:-1
     pieces.push({index,x,y,delay,dx:(u-.5)*(84+seed%7*7),dy:(v-.5)*115-36,turn:flip*(1.6+((seed+j*17)%9)*.29),shape})
     const x0=cell.x+(center[0]-.5)*width,y0=cell.y+(center[1]-.5)*height
     cracks.moveTo(x0,y0).lineTo(x0+(a[0]-center[0])*width*.43+flip*4,y0+(a[1]-center[1])*height*.45)
       .lineTo(x0+(a[0]-center[0])*width*.89,y0+(a[1]-center[1])*height*.89)
       .stroke({color:j%3?0xff1024:0xfff0dc,width:j%3?1.8:1})
   }
 }
 function start(){
   uvs.fill(0,pieces.length*6)
   vertices.fill(0,pieces.length*6)
   mesh.geometry.getBuffer('aUV').update()
   mesh.visible=true
 }
 function draw(t:number){
   if(!mesh.visible)return
   cracks.visible=t<.29
   cracks.alpha=clamp(t*13)*clamp((.29-t)*7)
   for(const part of pieces){
     const p=clamp((t-.115-part.delay)/.68)
     const d=p*p
     const x=part.x+part.dx*p,y=part.y+part.dy*p+228*d
     const size=(1-.48*d)*clamp((1-p)*3.5)
     const cos=Math.cos(part.turn*p)*size,sin=Math.sin(part.turn*p)*size
     const flip=Math.cos(part.turn*d*.72)
     for(let i=0;i<6;i+=2){
       const u=part.shape[i]*flip,v=part.shape[i+1]
       vertices[part.index+i]=x+u*cos-v*sin
       vertices[part.index+i+1]=y+u*sin+v*cos
     }
   }
   mesh.alpha=clamp((1-t)*3)
 }
 return {clear,cut,start,draw}
}

