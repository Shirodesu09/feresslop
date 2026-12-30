import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=process.env.VIGIL_PREVIEW||'http://127.0.0.1:5188'
const out='tests/idle-frames'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/\/demo\/(play|end)$/.test(r.url()))errors.push(r.url())})
  for(const [mode,id,portrait,fast,quiet] of [['super',0,false,false,false],['regular',0,true,true,false],['base',10,false,false,true],['base',0,true,false,false]]){
    const tier=mode==='super'||mode==='base'&&id===0?'Super':'Regular'
    await page.setViewportSize(portrait?{width:390,height:844}:{width:1280,height:720})
    await page.emulateMedia({reducedMotion:quiet?'reduce':'no-preference'})
    await page.goto(base+'/?replay=true&mode='+mode+'&event='+id)
    await page.locator('.replay-button:enabled').waitFor()
    await page.locator('.performer canvas').waitFor()
    if(fast)await page.locator('.quick.round').evaluate(el=>el.click())
    await page.locator('.replay-button').evaluate(el=>el.click())
    await page.locator('.ceremony[data-phase="2"]').waitFor()
    const read=await page.locator('.ceremony').evaluate(el=>({
      text:el.textContent,label:el.getAttribute('aria-label'),number:el.querySelector('b').textContent,
      fits:[...el.querySelectorAll('.numbers,.tier,.rule')].every(n=>n.scrollWidth<=n.clientWidth+1)
    }))
    assert.ok(read.label.includes(tier+' bonus, '+read.number+' free spins'))
    assert.ok(read.fits)
    assert.match(read.text,/Free Spins/)
    if(!quiet)await page.waitForTimeout(fast?355:545)
    await page.screenshot({path:out+'/reveal-'+mode+'-'+id+'.png'})
    await page.locator('main.free:not(.entering)').waitFor()
    await page.locator('.blood-wash').waitFor({state:'detached'})
    assert.deepEqual(errors,[])
    console.log(mode,id,tier,portrait?'portrait':'desktop',fast?'Turbo':quiet?'reduced':'normal')
  }
}finally{await browser.close()}
