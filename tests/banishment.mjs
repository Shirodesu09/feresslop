import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:619}})
 page.setDefaultTimeout(60000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const snap=async name=>page.screenshot({path:'tests/'+name+'.png'})
 const load=async(mode,id,quick=true)=>{
   await page.goto('http://127.0.0.1:5188/?replay=true&mode='+mode+'&event='+id)
   await page.locator('.replay-button:enabled').waitFor()
   if(quick)await page.locator('.quick.round').click()
   await page.locator('.replay-button').click()
 }
 await load('super',1207)
 for (const symbol of [7,6,5]){
   await page.locator('.banish[data-symbol="'+symbol+'"]').waitFor()
   await page.waitForTimeout(420)
   await snap('banish-'+symbol)
   if(symbol===7)await page.setViewportSize({width:390,height:844})
 }
 await page.locator('.banish').waitFor({state:'detached'})
 assert.equal(await page.getByRole('meter').getAttribute('aria-valuenow'),'3')
 await snap('banish-done')
 await load('regular',1634)
 await page.locator('.tracker').waitFor()
 assert.equal(await page.locator('.blood-gauge').count(),0)
 await snap('regular-sticky')
 await page.setViewportSize({width:1100,height:619})
 await load('feature',4)
 await page.locator('.run-total').waitFor()
 await page.waitForTimeout(150)
 await snap('cap-buildup')
 await page.locator('.grand.finished[data-stage="maximum"]').waitFor()
 await page.waitForTimeout(620)
 await snap('cap-impact')
 assert.match(await page.locator('.grand strong').innerText(),/30,000/)
 await page.getByRole('button',{name:'Continue'}).click()
 await page.getByRole('button',{name:'Play again'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Super removals, Regular without meter, progressive Feature maximum and Continue passed')
}finally{await browser.close()}
