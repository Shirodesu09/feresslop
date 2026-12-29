// Compare real main-table records using browser time, independent of GPU load.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const origin=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:896,height:504}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().includes('/demo/'))errors.push(r.url())})
  const at=new Date('2026-01-01T12:00:00Z')
  await page.clock.install({time:at})
  async function start(mode,id,turbo=false,reduced=false){
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    const response=await page.request.get(origin+'/bet/replay/masque/1/'+mode+'/'+id)
    assert.ok(response.ok())
    const {state}=await response.json()
    await page.goto(origin+'/?replay=true&mode='+mode+'&event='+id)
    const play=page.locator('.replay-button:enabled')
    await play.waitFor()
    // Let assets load in real time, then advance one sampled frame per step.
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+10000))
    if(turbo)await page.locator('.quick.round').evaluate(el=>el.click())
    await play.evaluate(el=>el.click())
    return state
  }
  async function reelAfter(ms){
    await page.clock.fastForward(ms)
    return page.evaluate(()=>Number(document.querySelector('.anticipation')?.dataset.reel||0))
  }
  // Both records land Scatters at the very same cells on reels 1, 2 and 4.
  for(const [mode,id] of [['base',13196],['regular',0]]){
    const [first]=await start(mode,id)
    const board=first.entryBoard??first.board
    assert.deepEqual(board.flatMap((s,i)=>s===9?[i]:[]),[0,5,14])
    assert.equal(await reelAfter(650),3)
    assert.equal(await reelAfter(350),mode==='base'?3:4)
    assert.equal(await reelAfter(240),4)
    assert.equal(await reelAfter(310),mode==='base'?4:0)
    assert.equal(await reelAfter(260),0)
    await page.clock.resume()
  }
  await start('base',13196,true)
  assert.equal(await reelAfter(225),3)
  assert.equal(await reelAfter(300),0)
  await page.clock.resume()
  await start('base',13196,false,true)
  assert.equal(await reelAfter(650),0)
  await page.clock.resume()

  // A missed retry locks reels 2 and 4. Only the other three can refill.
  const events=await start('base',2856)
  assert.equal(events[1].type,'secondChanceWipe')
  await page.clock.fastForward(2000)
  await page.clock.fastForward(540)
  await page.clock.fastForward(570)
  assert.equal(await reelAfter(500),1)
  assert.equal(await reelAfter(500),3)
  assert.equal(await reelAfter(700),5)
  assert.equal(await reelAfter(600),0)
  assert.deepEqual(errors,[])
  console.log('Passed matched natural and purchased timing, Turbo, reduced motion and Second Chance.')
}finally{await browser.close()}
