import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const origin=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const main=JSON.parse(await readFile(new URL('../math/main/results.json',import.meta.url)))
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const errors=[]
async function run(key,name,portrait){
  const page=await browser.newPage({viewport:portrait?{width:390,height:844}:{width:1100,height:695}})
  const wagers=[]
  page.setDefaultTimeout(160000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))wagers.push(r.url())})
  const response=await page.goto(origin)
  assert.equal(response.headers()['x-masque-build'],'crown')
  await page.locator('.spin:enabled').waitFor()
  if(key!=='feature')await page.locator('.quick.round').click()
  await page.getByRole('button',{name:'Rules',exact:true}).click()
  const req=page.waitForResponse(r=>r.url().endsWith('/demo/lesson'))
  await page.getByRole('button',{name,exact:true}).click()
  const data=await (await req).json()
  const book=key==='feature'?data.featureReplay:data.bonusExamples[key]
  const ref=main.replays[key]
  const replay=await (await page.request.get(origin+'/bet/replay/masque/1/'+ref.mode+'/'+ref.id)).json()
  assert.deepEqual(replay.state,book.events)
  assert.equal(book.payoutMultiplier,3000000)
  const parts=[...ref.last].sort((a,b)=>a.amount-b.amount)
  await page.evaluate(()=>{
    window.readout=[]
    const obs=new MutationObserver(()=>{
      const el=document.querySelector('.cap-part')
      if(el && !window.readout.some(r=>r.id===el.dataset.symbol)){
        const box=el.getBoundingClientRect()
        window.readout.push({id:el.dataset.symbol,text:el.innerText,inside:box.left>=0&&box.right<=innerWidth,
          wilds:Array.from(document.querySelectorAll('[data-multiplier]'),w=>Number(w.dataset.multiplier)).sort((a,b)=>b-a)})
      }
    })
    obs.observe(document.body,{childList:true,subtree:true})
  })
  await page.locator('.cap-part').waitFor()
  await page.waitForTimeout(260)
  await page.screenshot({path:'tests/crown-'+key+'.png'})
  await page.locator('.grand.finished[data-stage="maximum"]').waitFor()
  const readout=await page.evaluate(()=>window.readout)
  console.log(key,readout)
  assert.equal(readout.length,2)
  for(const [i,r] of readout.entries()){
    assert.equal(Number(r.id),parts[i].symbol)
    assert.ok(r.inside)
    assert.ok(r.text.includes((parts[i].amount/100).toLocaleString('en-US')+'×'))
    assert.deepEqual(r.wilds,{feature:[16,8,1,1],six:[16,16,1,1,1,1],triple:[16,16,16]}[key])
  }
  assert.match(await page.locator('.grand strong').innerText(),/30,000/)
  await page.getByRole('button',{name:'Continue',exact:true}).click()
  await page.locator('.spin[aria-label="Spin"]:enabled').waitFor()
  assert.equal(await page.locator('.blood-gauge,[data-multiplier],.cap-part,.tracker').count(),0)
  assert.deepEqual(wagers,[])
  await page.close()
}
try{
  await Promise.all([run('feature','Watch full max round',false),run('six','Watch six-Wild Super',false),run('triple','Watch three 16× Wilds',true)])
  assert.deepEqual(errors,[])
  console.log('Three complete previews matched paid records, no wager, wallet or replay errors')
}finally{await browser.close()}
