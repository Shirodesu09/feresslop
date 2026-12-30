import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const base=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const dir='tests/idle-frames'
mkdirSync(dir,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 const errors=[],payments=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))payments.push(r.url())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+': '+r.status())})
 async function snap(name){
   const bounds=await page.evaluate(()=>{
     const rect=selector=>document.querySelector(selector).getBoundingClientRect()
     const board=rect('.board'),host=rect('main'),actor=rect('.performer'),logo=rect('.marquee')
     return {
       center:board.x+board.width/2-host.x-host.width/2,
       aspect:actor.width/actor.height,
       gap:innerWidth>innerHeight?logo.left-board.right:board.top-logo.bottom,
       matched:document.querySelector('.backing path').getAttribute('d')===
         document.querySelector('.frame path').getAttribute('d')
     }
   })
   assert.ok(Math.abs(bounds.center)<.6,name+' reel centering')
   assert.ok(Math.abs(bounds.aspect-1280/1854)<.001,name+' performer aspect')
   assert.ok(bounds.matched,name+' continuous reel backing')
   if(!name.includes('super'))assert.ok(bounds.gap>8,name+' logo clearance')
   await page.screenshot({path:dir+'/opera-'+name+'.png'})
 }
 const size=(width,height)=>page.setViewportSize({width,height})
 await page.goto(base)
 await page.locator('.performer canvas').waitFor()
 await page.locator('.spin:enabled').waitFor()
 await page.evaluate(()=>document.fonts.ready)
 const take=name=>page.locator('.architecture[data-take="'+name+'"]').waitFor()
 const transforms=()=>page.locator('.guest').evaluateAll(gs=>gs.map(g=>g.getAttribute('transform')))
 const lights=()=>page.locator('.guest .look').evaluateAll(gs=>gs.map(g=>Number(g.getAttribute('opacity'))))
 assert.equal(await page.locator('.boxes .guest').count(),17)
 assert.equal(await page.locator('.stalls .guest').count(),18)
 await take('vigil')
 const portraits=await page.locator('.guest').evaluateAll(gs=>gs.map(g=>g.getAttribute('data-portrait')))
 assert.equal(new Set(portraits).size,35)
 const frames=await page.locator('.guest > svg').evaluateAll(gs=>gs.map(g=>g.getAttribute('viewBox')))
 assert.equal(new Set(frames).size,35,'Every seat has its own atlas region')
 assert.equal(await page.locator('.guest .look svg').count(),69,'The corsair wears an eyepatch')
 const before=await transforms()
 assert.ok(before.every(m=>m?.startsWith('matrix(')&&!m.includes('NaN')))
 await snap('house')
 await page.waitForTimeout(1000)
 assert.notDeepEqual(await transforms(),before)
 await size(390,844)
 await snap('portrait')
 await size(768,1024)
 await snap('tablet')
 await size(825,660)
 await snap('compact')
 await page.emulateMedia({reducedMotion:'reduce'})
 await take('still')
 const still=await transforms()
 await page.waitForTimeout(260)
 assert.deepEqual(await transforms(),still)
 assert.ok((await lights()).every(a=>a===0))
 await page.emulateMedia({reducedMotion:'no-preference'})
 await size(1280,720)
 if(!process.env.SKIP_REPLAY){
   await page.goto(base+'/?replay=true&mode=super&event=1207')
   await page.locator('.replay-button:enabled').waitFor()
   await page.locator('.quick.round').click()
   await page.locator('.replay-button').click()
   await page.locator('main.free:not(.entering)').waitFor({timeout:60000})
   await take('curse')
   assert.ok((await lights()).filter(a=>a>.8).length>20,'Most eyes stay lit in the bonus')
   const first=await transforms()
   await page.waitForTimeout(1350)
   assert.notDeepEqual(await transforms(),first)
   await snap('super')
   await size(390,844)
   await snap('super-portrait')
 }
 assert.deepEqual(payments,[])
 assert.deepEqual(errors,[])
 console.log('Auditorium and all 35 guests passed. No wagers.')
}finally{await browser.close()}
