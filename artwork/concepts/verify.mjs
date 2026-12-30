import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const captures=new URL('../../tests/idle-frames/concepts/',import.meta.url)
 mkdirSync(captures,{recursive:true})
 const snap=name=>page.screenshot({path:fileURLToPath(new URL(name+'.png',captures))})
 await page.clock.install()
 await page.goto(new URL('../../../outputs/Premium-concepts.html',import.meta.url).href)
 await page.waitForFunction(()=>!document.querySelector('output').textContent.startsWith('Loading'))
 console.log(await page.locator('output').innerText(),errors)
 assert.deepEqual(errors,[])
 await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+2000))
 const click=s=>page.locator(s).evaluate(b=>b.click())
 const step=async n=>{for(let i=0;i<n;i++)await page.clock.fastForward(50)}
 await click('#reduce');await snap('rest')
 await click('#reduce');await click('#all')
 await step(9);await snap('strike')
 await step(7);await snap('unfold')
 await click('#pause');await step(4)
 const first=await page.screenshot()
 await step(6);assert.deepEqual(first,await page.screenshot())
 await click('#small');await snap('small')
 await click('#small');await click('#slow');await click('#names button:nth-child(2)')
 await step(16);await snap('solo')
 await page.setViewportSize({width:390,height:844})
 await step(3);await snap('mobile')
 await page.emulateMedia({reducedMotion:'reduce'})
 await step(3)
 assert.equal(await page.locator('#reduce').isChecked(),true)
 const quiet=await page.screenshot()
 await step(15);assert.deepEqual(quiet,await page.screenshot())
 assert.equal(await page.locator('#names button').count(),4)
 assert.deepEqual(errors,[])
 console.log('Offline playback, individual selection, replay, pause, reel sizing, half speed and reduced motion passed.')
}finally{await browser.close()}
