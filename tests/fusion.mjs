// Verify that only a physical collision updates a multiplier, even for a
// double merge. Use the unmodified server recordings and no wallet requests.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const origin=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const out='tests/idle-frames'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const errors=[],wagers=[]
 const page=await browser.newPage({viewport:{width:1140,height:670}})
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))wagers.push(r.url())})
 await page.clock.install()
 const actor=page.locator('.performer')
 const snap=name=>page.screenshot({path:out+'/'+name+'.png'})
 async function advance(ms,step=80){
   for(let t=0;t<ms;t+=step)await page.clock.fastForward(Math.min(step,ms-t))
 }
 for(const [mode,id,quick] of [['base',1472,false],['feature',1483,true],['base',807,true],['feature',3226,true]]){
   if(quick)await page.setViewportSize({width:390,height:844})
   const book=await (await page.request.get(origin+'/bet/replay/masque/1/'+mode+'/'+id)).json()
   const merges=book.state.filter(e=>e.type==='wildMerge')
   await page.goto(origin+'/?replay=true&mode='+mode+'&event='+id)
   await page.locator('.performer canvas').waitFor()
   await page.locator('.replay-button:enabled').waitFor()
   await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+6000))
   if(quick)await page.locator('.quick.round').evaluate(el=>el.click())
   const values=()=>page.locator('[data-multiplier]').evaluateAll(els=>els.map(el=>+el.dataset.multiplier).sort((a,b)=>a-b))
   await page.locator('.replay-button').evaluate(el=>el.click())
   let observed=0
   const need=id===807?2:id===3226?merges.findIndex(e=>e.value===16)+1:1
   for(let frame=0;frame<260&&observed<need;frame++){
     await page.clock.fastForward(quick?85:112)
     if(await actor.getAttribute('data-reaction')!=='merge')continue
     const e=merges[observed]
     const before=await values()
     assert.ok(before.includes(e.value/2))
     assert.doesNotMatch(await page.locator('.status').innerText(),/GROWS TO/i)
     if(!quick){
       await advance(125,45)
       await snap('fusion-wind')
       await advance(210,35)
       await snap('fusion-flight')
     }else await advance(102,34)
     assert.deepEqual(await values(),before)
     await advance(quick?158:199,38)
     assert.equal(await actor.getAttribute('data-reaction'),'catch')
     before[before.indexOf(e.value/2)]=e.value
     assert.deepEqual(await values(),before.sort((a,b)=>a-b))
     if(id!==807)await snap('fusion-hit-'+id)
     await advance(quick?270:454)
     if(id===1472)await snap('fusion-refill')
     observed++
   }
   assert.ok(need>0)
   assert.equal(observed,need)
   assert.deepEqual(errors,[])
   console.log(mode,id,quick?'Turbo':'Normal',merges.slice(0,observed).map(e=>[e.source,e.target,e.value]))
   await page.clock.resume()
 }
 assert.deepEqual(wagers,[])
}finally{await browser.close()}
