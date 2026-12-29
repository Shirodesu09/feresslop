// Use complete, precomputed Event Books. Intercept the test wallet only.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {zstdDecompressSync} from 'node:zlib'
import assert from 'node:assert/strict'

function sample(mode,predicate){
 const bytes=readFileSync('math/fixtures/'+mode+'.jsonl.zst')
 for(const line of zstdDecompressSync(bytes).toString().trim().split('\n')){
   const book=JSON.parse(line)
   if(predicate(book.events))return {...book,mode,bet:100,payout:book.payoutMultiplier}
 }
 throw Error('No suitable '+mode+' book')
}
const big=sample('base',events=>events.length===3&&events.at(-1).presentation==='big')
const bonus=sample('super',events=>events.some(e=>e.type==='banish')&&events.at(-1).presentation==='return')
const ordinary=sample('base',events=>events.length===3&&events.at(-1).presentation==='win')
const queue=[big,big,bonus,ordinary]
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 let active=null,balance=1000000,settled=0
 page.on('pageerror',err=>errors.push(err.message))
 await page.route('**/demo/play',async route=>{
   assert.equal(active,null)
   active=queue.shift()
   assert.equal(active.mode,route.request().postDataJSON().mode)
   balance-=active.mode==='base'?100:25000
   await route.fulfill({json:{balance,round:active}})
 })
 await page.route('**/demo/end',async route=>{
   balance+=active.payout
   active=null;settled++
   await route.fulfill({json:{balance,round:null}})
 })
 await page.goto('http://127.0.0.1:5188')
 const btn=name=>page.getByRole('button',{name,exact:true})
 const spin=btn('Spin')
 await spin.click()
 await page.locator('.grand.finished').waitFor()
 const expected=(big.payout/100).toFixed(2)+' CR'
 assert.equal(await page.locator('.award strong').textContent(),expected)
 await page.screenshot({path:'tests/bigwin.png'})
 await spin.waitFor()
 await page.setViewportSize({width:390,height:844})
 await page.keyboard.press('Space')
 await page.locator('.grand.finished').waitFor()
 await page.screenshot({path:'tests/bigwin-mobile.png'})
 await btn('Skip win').click()
 await spin.waitFor()
 assert.equal(settled,2)
 await page.locator('.buy').click()
 await page.locator('.option').nth(3).click()
 await spin.click()
 await page.locator('.badge.scatter').nth(2).waitFor()
 await page.screenshot({path:'tests/trigger.png'})
 await page.locator('.ceremony').waitFor()
 await page.keyboard.press('Space')
 assert.equal(settled,2)
 const meter=page.getByRole('meter',{name:'Blood'})
 await meter.waitFor()
 const gauge=await meter.boundingBox(),board=await page.locator('.board').boundingBox()
 assert.ok(gauge.y+gauge.height<=board.y,'Blood meter above the reels')
 assert.equal(await meter.getAttribute('aria-valuemax'),'3')
 await page.locator('[role=meter][aria-label="Blood"]:not([aria-valuenow="0"])').waitFor()
 await page.waitForTimeout(350)
 await page.screenshot({path:'tests/blood-progress.png'})
 await btn('Turbo').click()
 await page.locator('.award[data-tier=return]').waitFor()
 await page.screenshot({path:'tests/summary.png'})
 await spin.waitFor()
 assert.equal(settled,3)
 await btn('Return to base').click()
 await btn('Turbo').click()
 const panels=[]
 await page.exposeFunction('recordPanel',()=>panels.push(true))
 await page.evaluate(()=>{
   new MutationObserver(entries=>{
     if(entries.some(e=>[...e.addedNodes].some(n=>n.matches?.('.award'))))window.recordPanel()
   }).observe(document.querySelector('.poster'),{childList:true})
 })
 await spin.click()
 const groups=ordinary.events.find(e=>e.type==='winInfo').wins.filter(w=>w.amount>0)
 const hits=page.locator('.hit')
 await hits.first().waitFor()
 assert.equal(await hits.count(),groups.length)
 for(const [index,group] of groups.entries()){
   assert.equal(await hits.nth(index).locator('b').textContent(),(group.amount/100).toFixed(2)+' CR')
   assert.match(await hits.nth(index).textContent(),/way/)
 }
 await spin.waitFor()
 assert.deepEqual(panels,[])
 assert.equal(settled,4)
 assert.deepEqual(errors,[])
 console.log('Matched Event Book award, mobile, summary and skip behavior verified')
}finally{await browser.close()}
