// One tap skips the count. A separate tap closes a completed maximum.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1100,height:650},hasTouch:true})
  const errors=[],wagers=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))wagers.push(r.url())})
  const btn=name=>page.getByRole('button',{name,exact:true})
  const open=async(max=false)=>{
    await btn('Rules').click()
    const response=page.waitForResponse(r=>r.url().endsWith('/demo/lesson'))
    await btn(max?'Preview max win':'Preview big win').click()
    const data=await (await response).json()
    await page.locator('.grand:not(.finished)').waitFor()
    const total=(max?data.maximumAward:data.exampleAward).amount/100
    return total.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' CR'
  }
  const check=async(expected)=>{
    const el=page.locator('.grand.finished strong')
    await el.waitFor({timeout:1800})
    assert.equal(await el.textContent(),expected)
  }
  await page.goto('http://127.0.0.1:5188/')
  await btn('Spin').waitFor()
  const previous=await page.locator('.win').innerText()
  const sound=await btn('Sound').getAttribute('aria-pressed')
  for(const where of ['amount','edge','sound','skip']){
    const expected=await open()
    await page.waitForTimeout(240)
    if(where==='skip')await btn('Skip win').click()
    else if(where==='sound')await btn('Sound').click()
    else if(where==='amount')await page.mouse.click(550,360)
    else await page.mouse.click(3,3)
    await check(expected)
    await btn('Spin').waitFor()
    assert.equal(await btn('Sound').getAttribute('aria-pressed'),sound)
  }
  const desktop=await open(true)
  await page.mouse.click(4,4)
  await check(desktop)
  await btn('Sound').click()
  await btn('Spin').waitFor()
  assert.equal(await btn('Sound').getAttribute('aria-pressed'),sound)
  await page.setViewportSize({width:390,height:844})
  const expected=await open(true)
  await page.touchscreen.tap(72,258)
  await check(expected)
  await page.touchscreen.tap(260,91)
  await btn('Spin').waitFor()
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const target of ['amount','continue']){
    await btn('Rules').tap()
    await btn('Preview max win').tap()
    await check(expected)
    if(target==='amount')await page.touchscreen.tap(184,416)
    else await btn('Continue').tap()
    await btn('Spin').waitFor()
  }
  assert.equal(await page.locator('.win').innerText(),previous)
  assert.deepEqual(errors,[])
  assert.deepEqual(wagers,[])
  console.log('Count skip and separate max dismissal passed on desktop, touch and reduced motion. No control leakage or wagers.')
}finally{await browser.close()}
