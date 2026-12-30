// Exercise the transition in isolation, including the board swap after a
// skipped frame and a viewport change while the curtain is fully opaque.
import {chromium} from 'playwright'
import {transformSync} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const script=transformSync(readFileSync(new URL('../src/bloodWash.ts',import.meta.url),'utf8'),
  {loader:'ts',format:'iife',globalName:'effect'}).code
const out=process.env.WASH_PREVIEW
if(out)mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge'})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setContent('<style>body{background:#110d18}</style>')
  await page.addScriptTag({content:script})
  const coverage=ms=>page.evaluate(ms=>{
    if(ms!==null)window.wash.draw(ms)
    const el=document.querySelector('.blood-wash')
    const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data
    let opaque=0,visible=0
    for(let i=3;i<data.length;i+=4){
      if(data[i]===255)opaque++
      if(data[i])visible++
    }
    return [opaque,visible].map(v=>v/(data.length/4))
  },ms)
  for(const [width,height,royal] of [[960,540,true],[390,844,false]]){
    await page.setViewportSize({width,height})
    await page.evaluate(royal=>window.wash=effect.bloodWash(royal),royal)
    assert.deepEqual(await coverage(0),[0,0])
    for(const ms of [182,400,602]){
      const [opaque,visible]=await coverage(ms)
      if(ms===400)assert.equal(opaque,1)
      else assert.ok(opaque>.1&&visible<.95)
      if(out)await page.screenshot({path:out+'/blood-'+width+'-'+ms+'.png'})
    }
    assert.deepEqual(await coverage(914),[0,0])
    const timing=await page.evaluate(()=>{
      const times=[]
      for(let i=0;i<36;i++){
        const start=performance.now()
        window.wash.draw(i*25)
        times.push(performance.now()-start)
      }
      return times.sort((a,b)=>a-b)[18].toFixed(1)
    })
    await coverage(400)
    await page.setViewportSize({width:height,height:width})
    await page.waitForFunction(()=>document.querySelector('.blood-wash').width>document.querySelector('.blood-wash').height=== (innerWidth>innerHeight))
    assert.deepEqual(await coverage(null),[1,1])
    await page.evaluate(()=>window.wash.destroy())
    assert.equal(await page.locator('.blood-wash').count(),0)
    console.log(width+'×'+height,'passed, median draw',timing+' ms')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
