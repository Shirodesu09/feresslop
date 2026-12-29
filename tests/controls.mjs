import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {zstdDecompressSync} from 'node:zlib'
import {chromium} from 'playwright'

// Keep a real, no-win round on repeat to isolate manual stops and count limits.
const rules=JSON.parse(readFileSync('math/fixtures/rules.json','utf8'))
const rows=zstdDecompressSync(readFileSync('math/fixtures/enhancer.jsonl.zst')).toString().split('\n')
const book=rows.map(line=>line&&JSON.parse(line)).find(b=>b.payoutMultiplier===0&&b.events.length===2)
assert.ok(book)
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({hasTouch:true})
 const errors=[],plays=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/demo/auth',route=>route.fulfill({json:{
   ...rules,levels:[100],session:'controls',currency:'CR',decimals:2,balance:null,round:null
 }}))
 await page.route('**/demo/play',route=>{
   const {mode,bet}=route.request().postDataJSON()
   plays.push(mode)
   return route.fulfill({json:{balance:null,round:{...book,mode,bet,payout:0}}})
 })
 await page.goto(process.env.GAME_URL??'http://127.0.0.1:5188')
 const btn=name=>page.getByRole('button',{name,exact:true})
 const turbo=btn('Turbo'),auto=btn('Autoplay'),start=btn('Start autoplay')
 const idle=()=>page.waitForSelector('.spin[aria-label="Spin"]:enabled')
 await idle()
 // The mobile layout used to shift these buttons half their own width on press,
 // dropping clicks when the pointer was released after the CSS transition.
 async function hold(control){
   const {x,y,width,height}=await control.boundingBox()
   await page.mouse.move(x+width/2,y+height/2)
   await page.mouse.down()
   await page.waitForTimeout(250)
   const pressed=await control.boundingBox()
   assert.ok(Math.abs(pressed.x-x)<1&&Math.abs(pressed.y-y)<1)
   await page.mouse.up()
 }
 for(const [width,height] of [[1280,720],[390,844],[844,390]]){
   await page.setViewportSize({width,height})
   await hold(turbo)
   assert.equal(await turbo.getAttribute('aria-pressed'),'true')
   await turbo.tap()
   assert.equal(await turbo.getAttribute('aria-pressed'),'false')
   await hold(auto)
   await start.waitFor()
   assert.deepEqual(await page.locator('.auto-counts button').allTextContents(),['0','10','25','50','100','250','∞'])
   assert.equal(await start.isDisabled(),true)
   await btn('250 spins').click()
   assert.equal(await start.isEnabled(),true)
   await btn('0 spins · Off').click()
   assert.equal(await start.isDisabled(),true)
   await page.keyboard.press('Escape')
 }
 assert.equal(plays.length,0)
 await page.locator('.buy').click()
 await page.locator('.option').first().click()
 await auto.click()
 await btn('Infinite spins').click()
 await start.click()
 await btn('Stop autoplay').waitFor()
 assert.equal(await auto.innerText(),'∞')
 for(const expected of ['true','false','true']){
   await turbo.tap()
   assert.equal(await turbo.getAttribute('aria-pressed'),expected)
 }
 await page.waitForFunction(()=>document.querySelector('.auto')?.innerText==='∞')
 await btn('Stop autoplay').click()
 await idle()
 const first=plays.length
 assert.ok(first>=1)
 await auto.click()
 await btn('10 spins').click()
 await start.click()
 await idle()
 assert.equal(plays.length-first,10)
 assert.ok(plays.every(mode=>mode==='enhancer'))
 assert.deepEqual(errors,[])
 console.log('Turbo holds, touch toggles, autoplay limits and enhanced spins verified.')
}finally{await browser.close()}
