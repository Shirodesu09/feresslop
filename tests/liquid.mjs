import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'

// Exercise the game painter in isolation, including the infrequent seal and
// all 18 atlas slots. Use actual Canvas2D pixels rather than checking timers.
const result=await build({
  entryPoints:[fileURLToPath(new URL('../src/liquidInk.ts',import.meta.url))],
  bundle:true,write:false,format:'iife',globalName:'ink',
  plugins:[{name:'atlas-probe',setup(b){
    b.onResolve({filter:/^pixi\.js$/},()=>({path:'pixi',namespace:'probe'}))
    b.onLoad({filter:/.*/,namespace:'probe'},()=>({contents:`
      export class Rectangle {constructor(x,y,w,h){Object.assign(this,{x,y,w,h})}}
      export class Texture {
        static from(image){return {source:{image,update(){},},destroy(){}}}
        constructor(opts){Object.assign(this,opts)} destroy(){}
      }`}))
  }}]
})
const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage({viewport:{width:1080,height:810}})
  await page.setContent('<body style="background:#090509;margin:0"><canvas width=1080 height=810></canvas>')
  await page.addScriptTag({content:result.outputFiles[0].text})
  const sheet=readFileSync(new URL('../public/sprites/gallery-relics.webp',import.meta.url)).toString('base64')
  const changes=await page.evaluate(async data=>{
    const image=new Image()
    image.src='data:image/webp;base64,'+data
    await image.decode()
    const ctx=document.querySelector('canvas').getContext('2d')
    const painter=ink.createLiquidInk()
    const changes=[]
    for(let i=0;i<18;i++){
      const id=i%11,tile=painter.attach(i)
      const read=(time,age)=>{
        const {frame:{x,y,w,h},source}=tile(id,time,Infinity,Infinity,age)
        const data=source.image.getContext('2d').getImageData(x,y,w,h).data
        if(i<11){
          const px=id%4*270,py=Math.floor(id/4)*270
          ctx.clearRect(px,py,270,270)
          ctx.drawImage(image,id%4*320,Math.floor(id/4)*320,320,320,px,py,270,270)
          ctx.drawImage(source.image,x,y,w,h,px,py,270,270)
        }
        return data
      }
      const a=read(200,Infinity),b=read(570,Infinity),c=read(571,Infinity),d=read(630,78)
      const diff=(x,y)=>x.reduce((n,v,i)=>n+Number(v!==y[i]),0)
      changes.push([diff(a,b),diff(b,c),diff(c,d)])
    }
    painter.commit()
    painter.destroy()
    return changes
  },sheet)
  mkdirSync('tests/idle-frames',{recursive:true})
  await page.screenshot({path:'tests/idle-frames/liquid.png'})
  changes.forEach(([idle,cached,impact],i)=>{
    assert.ok(idle>15&&impact>15,'Missing liquid in cell '+i)
    if(i%11!==1&&i%11!==8)assert.equal(cached,0)
  })
  console.log('All 11 liquid interiors move at rest and on impact across 18 slots')
}finally{await browser.close()}
