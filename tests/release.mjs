import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:400,height:225},reducedMotion:'reduce'})
 p.setDefaultTimeout(18000)
 const wallet=[],errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/\/(demo|wallet)\//.test(r.url()))wallet.push(r.url())})
 const url='http://127.0.0.1:5188/'
 const open=async q=>{await p.goto(url+'?replay=true&'+q);await p.waitForSelector('.replay-button:enabled');assert.equal(await p.locator('.buy,.auto,.stake button').count(),0)}
 const press=async()=>{await p.locator('.replay-button').click();await p.locator('.replay-button[aria-label="Play again"]').waitFor()}
 const shot=n=>p.screenshot({path:'tests/release-'+n+'.png'})
 await open('mode=base&event=1392&amount=50000&currency=USD')
 await p.locator('.quick').click();await press()
 console.log(await p.locator('.win').innerText())
 assert.equal(await p.locator('.win b').innerText(),'$0.005')
 await press();await shot('subcent')
 await open('mode=feature&event=43&amount=1250000&social=true&currency=XSC')
 await shot('feature')
 await p.locator('.quick').click();await press()
 console.log(await p.locator('footer').innerText())
 assert.equal(await p.locator('.stake b').innerText(),'25.00 SC')
 await p.setViewportSize({width:425,height:812});await shot('phone')
 await p.goto(url+'?replay=true&mode=base&event=invalid')
 await p.getByText('Replay unavailable').waitFor()
 assert.deepEqual(wallet,[])
 await p.goto(url+'?social=true&currency=XGC')
 await p.waitForSelector('.spin:enabled')
 await p.locator('[aria-label=Rules]').click()
 const forbidden=/\b(bet|bets|cash|buy|paytable|pay|pays|paid|credit|purchase|wager|stake|currency)\b/i
 assert.doesNotMatch(await p.locator('body').innerText(),forbidden)
 await shot('rules')
 await p.keyboard.press('Escape')
 await p.locator('.buy').click()
 assert.doesNotMatch(await p.locator('body').innerText(),forbidden)
 await shot('menu')
 await p.keyboard.press('Escape')
 await p.route('**/demo/auth',async route=>{
  const json=await (await route.fetch()).json()
  await route.fulfill({json:{...json,balance:0,levels:[0,11,...Array.from({length:75},(_,i)=>(i+1)*1000).reverse()],defaultBetLevel:27000,stepBet:1000,minBet:1000,maxBet:75000,currency:'BTC',decimals:6}})
 })
 await p.goto(url)
 await p.getByText(/Low balance/).waitFor()
 assert.equal(await p.locator('.stake b').innerText(),'0.027000 BTC')
 await p.keyboard.press('Space')
 await p.locator('[aria-label="Raise bet"]').click()
 assert.equal(await p.locator('.stake b').innerText(),'0.028000 BTC')
 assert(!wallet.some(s=>s.endsWith('/play')))
 await shot('limits')
 assert.deepEqual(errors,[])
 console.log('Replay, repeat, no wallet, social wording, long level list, sub-cent awards, zero funds passed.')
}finally{await b.close()}
