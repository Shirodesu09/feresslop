import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[],wagers=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))wagers.push(r.url())})
 await page.goto('http://127.0.0.1:5188')
 const button=name=>page.getByRole('button',{name,exact:true})
 await page.waitForSelector('.spin:enabled')
 const bet=await page.locator('.stake .meter').innerText()
 const previous=await page.locator('.win').innerText()
 const preview=async()=>{
   await button('Rules').click()
   const response=page.waitForResponse(r=>r.url().endsWith('/demo/lesson'))
   await button('Preview big win').click()
   return (await (await response).json()).exampleAward
 }
 const event=await preview()
 assert.deepEqual(event.steps.map(([name])=>name),['big','mega','epic'])
 for(const [name] of event.steps){
   const stage=page.locator('.grand[data-stage='+name+']')
   await stage.waitFor()
   console.log('Reached',name)
 }
 await page.locator('.grand.finished').waitFor()
 await page.waitForTimeout(330)
 const expected=(event.amount/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' CR'
 assert.equal(await page.locator('.grand strong').textContent(),expected)
 await page.screenshot({path:'tests/epic.png'})
 await button('Spin').waitFor()
 await preview()
 await page.locator('.grand[data-stage=big]').waitFor()
 await button('Skip win').click()
 await page.locator('.grand.finished').waitFor()
 assert.equal(await page.locator('.grand strong').textContent(),expected)
 await button('Spin').waitFor()
 assert.equal(await page.locator('.win').innerText(),previous)
 assert.equal(await page.locator('.stake .meter').innerText(),bet)
 assert.deepEqual(wagers,[])
 assert.deepEqual(errors,[])
 console.log('Count-up preview, final total, skip and no wager verified')
}finally{await browser.close()}
