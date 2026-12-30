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
     const floor=rect('.architecture'),platform=rect('.rostrum image'),canvas=rect('.performer canvas')
     // Coordinate pairs are the two heels and the two toe caps in the Spine canvas.
     const planted=[[333,1725],[462,1747],[612,1718],[782,1735]].every(([x,y])=>{
       const px=canvas.left+canvas.width*x/1280,py=canvas.top+canvas.height*y/1854
       const u=(px-platform.left)/platform.width,v=(py-platform.top)/platform.height
       return ((u-.5)/.49)**2+((v-.404)/.36)**2<1&&py>floor.top+.835*floor.height
     })
     return {
       planted,inside:platform.left>=host.left-.5&&platform.bottom<host.bottom,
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
   assert.ok(bounds.inside&&bounds.planted,name+' heels and toes on the platform')
   if(!name.includes('super'))assert.ok(bounds.gap>8,name+' logo clearance')
   await page.screenshot({path:dir+'/opera-'+name+'.png'})
 }
 const size=(width,height)=>page.setViewportSize({width,height})
 await page.goto(base)
 await page.locator('.performer canvas').waitFor()
 await page.locator('.spin:enabled').waitFor()
 await page.evaluate(()=>document.fonts.ready)
 const take=name=>page.locator('.company[data-take="'+name+'"]').waitFor()
 const crowd=async()=>page.locator('.company canvas').screenshot({style:`
   main.poster>*:not(.print),.print>*:not(.house),.illumination,.architecture {opacity:0!important}
   .poster .print .house,.company{filter:none!important;transform:none!important;transition:none!important}
   .print{background:#060407!important}`})
 await take('vigil')
 const before=await crowd()
 assert.ok(before.length>24000,'Crowd did not render in isolation: '+before.length)
 await snap('house')
 await page.waitForTimeout(1000)
 assert.ok(!before.equals(await crowd()),'Seated guests should move during idle')
 await size(390,844)
 await snap('portrait')
 await size(768,1024)
 await snap('tablet')
 await size(825,660)
 await snap('compact')
 await page.emulateMedia({reducedMotion:'reduce'})
 await take('still')
 const still=await crowd()
 await page.waitForTimeout(260)
 assert.ok(still.equals(await crowd()),'The ensemble should hold a still pose')
 await page.emulateMedia({reducedMotion:'no-preference'})
 await size(1280,720)
 if(!process.env.SKIP_REPLAY){
   await page.goto(base+'/?replay=true&mode=super&event=1207')
   await page.locator('.replay-button:enabled').waitFor()
   await page.locator('.quick.round').click()
   await page.locator('.replay-button').click()
   await page.locator('main.free:not(.entering)').waitFor({timeout:60000})
   await take('curse')
   await page.waitForTimeout(900)
   const first=await crowd()
   const red=async png=>{
     const {default:sharp}=await import('sharp')
     const data=await sharp(png).removeAlpha().raw().toBuffer()
     let n=0
     for(let i=0;i<data.length;i+=3)if(data[i]>159&&data[i+1]<85&&data[i+2]<85)n++
     return n
   }
   assert.ok(await red(first)>await red(before)+30,'Red light must spread to the audience in the bonus')
   await snap('super')
   assert.ok(!first.equals(await crowd()),'Seated guests should move during the bonus')
   await size(390,844)
   await snap('super-portrait')
 }
 assert.deepEqual(payments,[])
 assert.deepEqual(errors,[])
 console.log('Audience motion, reduced motion, stage alignment and Super eye glow passed. No wagers.')
}finally{await browser.close()}
