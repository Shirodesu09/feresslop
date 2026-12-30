// Preview and original play the same recorded base round. No demo session.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
const origin=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const out='tests/idle-frames'
mkdirSync(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
  const errors=[],requests=[]
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('request',r=>requests.push(new URL(r.url()).pathname))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const btn=name=>page.getByRole('button',{name,exact:true})
  const snap=key=>page.screenshot({path:out+'/premium-'+key+'.png'})
  const board=page.locator('.board')
  const waitDraw=()=>page.evaluate(()=>new Promise(resolve=>{
    const start=performance.now()
    function next(now){if(now-start>180)resolve();else requestAnimationFrame(next)}
    requestAnimationFrame(next)
  }))
  const choose=async name=>{
    await btn(name).click()
    assert.equal(await btn(name).getAttribute('aria-pressed'),'true')
    await waitDraw()
  }
  await page.goto(origin+'/?premiums=study')
  await page.locator('.replay-button:enabled,.banner button').waitFor()
  assert.equal(await btn('Play replay').isEnabled(),true,JSON.stringify(errors))
  await page.locator('.performer canvas').waitFor()
  await waitDraw()
  assert.equal(await btn('Spin').count(),0)
  assert.equal(await btn('New').getAttribute('aria-pressed'),'true')
  const names=['Last Ovation','Wailing Choir','Heart Bell','Widow’s Fan']
  for(const name of names)assert.ok(await btn('Inspect '+name).count(),name)
  const still=await board.screenshot()
  await btn('Inspect Heart Bell').first().click()
  const heart=await page.locator('.status').textContent()
  assert.match(heart,/Heart Bell/)
  await choose('Original')
  const cup=await page.locator('.status').textContent()
  assert.equal(heart.replace('Heart Bell','Blood Chalice'),cup)
  assert.ok(!(await board.screenshot()).equals(still),'Changing the art must repaint the reels')
  await snap('original')
  await choose('New')
  assert.ok((await board.screenshot()).equals(still),'Round trip should restore the still')
  await btn('Inspect Heart Bell').first().click()
  await snap('study')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await btn('Inspect Wailing Choir').first().hover()
  await waitDraw()
  await snap('motion')
  const totals=[]
  for(const label of ['New','Original']){
    if(label==='Original')await choose(label)
    await page.locator('.replay-button:enabled').click()
    await page.locator('main.playing').waitFor()
    assert.equal(await btn('New').isDisabled(),true)
    await btn('Play again').waitFor()
    totals.push((await page.locator('.status').textContent()).trim())
    await snap('result-'+label)
  }
  assert.equal(totals[0],totals[1])
  assert.match(totals[0],/1\.3× total/i)
  await page.setViewportSize({width:390,height:844})
  await choose('New')
  await snap('mobile')
  assert.deepEqual(requests.filter(p=>p.startsWith('/demo/')),[])
  assert.deepEqual(requests.filter(p=>p.startsWith('/bet/')),['/bet/replay/masque/1/base/4770'])
  requests.length=0
  await page.goto(origin+'/')
  await page.locator('.spin:enabled').waitFor()
  assert.equal(await btn('New').count(),0)
  assert.ok(await btn('Inspect Blood Chalice').count())
  assert.deepEqual(requests.filter(p=>/premiumPreview|concepts-|strip-/.test(p)),[])
  assert.deepEqual(errors,[])
  console.log('Premium study, original, portrait, payouts and default isolation passed',totals)
}finally{await browser.close()}
