import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const version=process.argv[2] || 'v2'
assert.ok(['v2','v3'].includes(version))
const server=spawn('python',['-B','preview.py','--balance-'+version,'--finite'],{windowsHide:true,stdio:['ignore','pipe','inherit']})
let browser
try {
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Trial preview failed')})])
  const origin=version==='v3'?'http://127.0.0.1:5191':'http://127.0.0.1:5190'
  const post=async(path,req)=>{
    const res=await fetch(origin+'/demo/'+path,{method:'POST',body:JSON.stringify(req)})
    assert.equal(res.headers.get('X-Masque-Trial'),'balance-'+version)
    assert.ok(res.ok)
    return res.json()
  }
  const cfg=await post('auth',{})
  const session=cfg.session
  assert.equal(cfg.costs.enhancer,2)
  assert.deepEqual(cfg.levels,[100,200,500,1000,2000,5000])
  assert.equal(cfg.cap,3000000)
  let balance=cfg.balance
  for(const [mode,cost] of Object.entries(cfg.costs)){
    const play=await post('play',{session,mode,bet:100})
    balance-=cost*100
    assert.equal(play.balance,balance)
    const replay=await (await fetch(origin+'/bet/replay/masque/1/'+mode+'/'+play.round.id)).json()
    assert.equal(replay.costMultiplier,cost)
    assert.deepEqual(replay.state,play.round.events)
    assert.equal(play.round.payout,play.round.payoutMultiplier)
    const cap=await (await fetch(origin+'/bet/replay/masque/1/'+mode+'/0')).json()
    assert.equal(cap.payoutMultiplier,30000)
    assert.equal(cap.state.at(-1).amount,3000000)
    if(play.round.active){
      balance+=play.round.payout
      assert.equal((await post('end',{session})).balance,balance)
    }
  }
  browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(origin)
  await page.locator('.spin:enabled').waitFor()
  await page.locator('.buy').click()
  const option=page.locator('.option').filter({hasText:'Bonus Enhancer'})
  assert.match(await option.innerText(),/2\.00 CR/)
  await option.click()
  assert.match(await page.locator('.buy').innerText(),/2\.00 CR/)
  const playing=page.waitForResponse(r=>r.url().endsWith('/demo/play'))
  await page.locator('.spin:enabled').click()
  const result=await (await playing).json()
  assert.equal(result.round.mode,'enhancer')
  assert.equal(result.balance,cfg.balance-200)
  assert.deepEqual(errors,[])
  console.log('Passed wallet and replay checks for six modes, displayed and debited 2.00 CR in the browser')
} finally {
  if(browser)await browser.close()
  server.kill()
}
