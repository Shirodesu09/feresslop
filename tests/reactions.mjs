// Drive recorded rounds in browser time. The two base records have identical
// Scatter locations and only diverge at the last Second Chance landing.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const base=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const out='tests/idle-frames'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const errors=[],wagers=[]
  const page=await browser.newPage({viewport:{width:1100,height:640}})
  page.setDefaultTimeout(60000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))wagers.push(r.url())})
  await page.clock.install()
  const actor=page.locator('.performer')
  const snap=async name=>page.screenshot({path:out+'/'+name+'.png'})
  async function open(id){
    await page.goto(base+(id===undefined?'':'/?replay=true&mode=base&event='+id))
    await page.locator('.performer canvas').waitFor()
    await page.locator('.spin:enabled').waitFor()
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+8000))
    await page.evaluate(()=>{
      window.acts=[]
      const actor=document.querySelector('.performer')
      new MutationObserver(()=>{
        const v=actor.dataset.reaction
        if(v&&window.acts.at(-1)!==v)window.acts.push(v)
      }).observe(actor,{attributes:true,attributeFilter:['data-reaction']})
    })
    if(id!==undefined)await page.locator('.replay-button').evaluate(el=>el.click())
  }
  async function advance(ms,step=120){
    for(let i=0;i<ms;i+=step)await page.clock.fastForward(Math.min(ms-i,step))
  }
  async function until(kind,ms=11000){
    for(let i=0;i<ms;i+=120){
      if(await actor.getAttribute('data-reaction')===kind)return
      await advance(120)
    }
    throw Error('Missing '+kind+' after '+await page.evaluate(()=>window.acts.join(', '))+' '+errors)
  }
  const history=()=>page.evaluate(()=>window.acts)
  for(const [id,finish] of [[2541,'miss'],[10405,'third']]){
    await open(id)
    await advance(250)
    assert.deepEqual(await history(),[])
    await until('watch')
    await advance(420,60)
    assert.equal(await actor.getAttribute('data-reel'),'3')
    if(id===2541)await snap('two-scatter')
    await until(finish)
    await advance(160,40)
    assert.deepEqual(await history(),['watch',finish])
    await snap(finish)
    console.log(id,await history())
    await page.clock.resume()
  }
  await open(1472)
  await until('merge')
  await advance(270,45)
  await snap('merge')
  await until('catch')
  await advance(120,40)
  await snap('catch')
  assert.deepEqual((await history()).slice(-2),['merge','catch'])
  console.log('Merge',await history())
  await page.clock.resume()
  await open()
  const button=name=>page.getByRole('button',{name,exact:true})
  await button('Rules').evaluate(el=>el.click())
  await button('Preview max win').evaluate(el=>el.click())
  await page.locator('.grand').waitFor()
  for(const kind of ['big','mega','epic','maximum','crown']){
    await until(kind,4500)
    if(kind==='maximum')continue
    await advance(380,55)
    if(kind==='big'||kind==='crown')await snap(kind)
  }
  assert.match(await page.locator('.grand strong').innerText(),/30,000/)
  await page.setViewportSize({width:390,height:844})
  await advance(540)
  await snap('max-tall')
  await page.mouse.click(40,100)
  await button('Spin').waitFor()
  assert.equal(await actor.getAttribute('data-reaction'),null)
  console.log('Awards',await history())
  assert.deepEqual(errors,[])
  assert.deepEqual(wagers,[])
}finally{await browser.close()}
