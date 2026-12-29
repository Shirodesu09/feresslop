import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try {
 const page = await browser.newPage({viewport:{width:1024,height:576}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(60000)
 await page.addInitScript(()=>{
   const log=window.spinLog={counts:[],awards:[],early:[],sound:0}
   let firstLock=false
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
     // Only natural respins use the dance loop at its 11-second offset.
     if(this.loop&&args[1]===11){
       log.sound++
       if(!document.querySelector('[data-multiplier]')&&!firstLock)
         log.soundAt=performance.now()
     }
     return start.apply(this,args)
   }
   new MutationObserver(()=>{
     const el=document.querySelector('.tracker[data-remaining]')
     if(el){
       const n=Number(el.dataset.remaining)
       if(log.counts.at(-1)!==n){
         log.counts.push(n)
         if(document.querySelector('.banish'))log.awards.push(n)
       }
     }
     if(!firstLock&&document.querySelector('[data-multiplier]')){
       firstLock=true
       log.landed=performance.now()
     }
     if(!firstLock&&(document.querySelector('.round-info')||
       /sticky wilds|blood respins|find a new wild/i.test(document.querySelector('.status')?.textContent??'')))
       log.early.push('respin UI')
   }).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['data-remaining']})
 })
 async function load(mode,id,turbo){
   const response=page.waitForResponse(r=>r.url().includes('/bet/replay/'))
   await page.goto('http://127.0.0.1:5188/?replay=true&mode='+mode+'&event='+id)
   const {state}=await (await response).json()
   await page.locator('.replay-button:enabled').waitFor()
   if(turbo)await page.locator('.quick.round').click()
   await page.locator('.replay-button').click()
   return state
 }
 for(const [mode,id] of [['base',1326],['enhancer',1317],['feature',490]]){
   await load(mode,id,mode!=='base')
   await page.locator('.round-info').waitFor()
   const log=await page.evaluate(()=>window.spinLog)
   assert.deepEqual(log.early,[])
   assert.ok(log.landed)
   // The audio node and the lock update share one JS turn.
   assert.ok(!log.soundAt||log.landed-log.soundAt<100)
   assert.equal(log.sound,mode==='feature'?0:1)
   console.log(mode,'no early respin')
 }
 for(const [mode,id] of [['regular',20],['super',31],['super',24],['regular',0]]){
   if(id===31)await page.setViewportSize({width:390,height:844})
   const events=await load(mode,id,true)
   const expected=[],awards=[]
   let balance=0
   for(const e of events){
     if(e.type==='bonusStart')balance=e.remaining
     if(e.type==='reveal'&&e.phase===mode)expected.push(--balance)
     if(e.type==='banish'){
       balance+=e.extraSpins
       expected.push(balance)
       awards.push(balance)
     }
   }
   if(id===31){
     await page.locator('.figure .last').first().waitFor()
     await page.screenshot({path:'tests/final-spin.png'})
   }
   await page.locator('.award').waitFor()
   assert.equal(await page.locator('.tracker[data-remaining]').count(),0)
   const log=await page.evaluate(()=>window.spinLog)
   if(log.counts[0]===10)log.counts.shift() // ceremony
   assert.deepEqual(log.counts,expected)
   assert.deepEqual(log.awards,awards)
   console.log(mode,id,log.counts.join(','))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
