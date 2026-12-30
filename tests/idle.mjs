// Exercise the bundled Pixi canvases and capture poses for visual review.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'

const out='tests/idle-frames'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1200,height:720},hasTouch:true})
  page.setDefaultTimeout(60000)
  const errors=[],plays=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))plays.push(r.url())})
  await page.clock.install()
  await page.goto(process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188')
  await page.locator('.performer canvas').waitFor()
  await page.getByRole('button',{name:'Spin',exact:true}).waitFor()
  const performer=page.getByRole('button',{name:'Summon a blood moth'})
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+5000))
  const shot=async name=>page.screenshot({path:out+'/'+name+'.png'})
  // Progress with bounded frame deltas even when running on a software GPU.
  async function advance(n){
    for(let i=0;i<n;i++)await page.clock.fastForward(70)
  }
  await shot('stage')
  // Interrupt the beckoning gesture with the moth. Inspection must remain
  // available without starting a round.
  const mask=page.getByRole('button',{name:'Inspect Wild',exact:true})
  await advance(30)
  await shot('beckon')
  await advance(8)
  await shot('lift')
  await advance(21)
  await shot('return')
  await performer.evaluate(el=>el.click())
  await advance(6)
  await shot('summon')
  await advance(36)
  await shot('flight')
  await mask.hover()
  await advance(5)
  await shot('turn')
  await page.setViewportSize({width:390,height:844})
  await advance(10)
  await shot('portrait')
  const wild=page.getByRole('button',{name:'Inspect Wild',exact:true})
  await wild.evaluate(el=>el.click())
  await advance(5)
  assert.match(await page.locator('.status').textContent(),/Mask Wild/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await advance(3)
  assert.equal(await performer.isVisible(),false)
  assert.equal(await page.locator('.performer.fallback').count(),0)
  const before=await page.locator('.performer').screenshot({path:out+'/reduced-before.png'})
  await advance(6)
  const after=await page.locator('.performer').screenshot({path:out+'/reduced-after.png'})
  // The browser composites translucent lights over the auditorium. On
  // software WebGL the same still can round a channel differently.
  const [a,b]=await Promise.all([before,after].map(png=>sharp(png).raw().toBuffer()))
  assert.equal(a.length,b.length)
  assert.ok(a.every((v,i)=>Math.abs(v-b[i])<=3),'reduced-motion portrait should stay still')
  assert.deepEqual(plays,[])
  assert.deepEqual(errors,[])
  console.log('Idle performance, inspection, mobile, reduced motion and no wagers passed.')
}finally{await browser.close()}
