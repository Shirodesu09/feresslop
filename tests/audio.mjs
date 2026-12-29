// Observe actual decoded music starts and record the post-limiter game mix.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
if(process.env.RECORD_AUDIO)mkdirSync('backups/mix-soft',{recursive:true})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:896,height:504}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',res=>{if(res.url().includes('/audio/')&&!res.ok())errors.push(res.url())})
  await page.addInitScript(()=>{
    const files=new WeakMap(), data=new WeakMap()
    const read=Response.prototype.arrayBuffer
    Response.prototype.arrayBuffer=async function(){
      const value=await read.call(this)
      if(this.url.includes('/audio/'))data.set(value,this.url.split('/').pop())
      return value
    }
    const decode=BaseAudioContext.prototype.decodeAudioData
    window.sounds=[]
    window.loaded=[]
    BaseAudioContext.prototype.decodeAudioData=async function(bytes,...args){
      const value=await decode.call(this,bytes,...args)
      const name=data.get(bytes)
      if(name){files.set(value,name);window.loaded.push(name)}
      return value
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const name=files.get(this.buffer)
      if(name)window.sounds.push({name,time:this.context.currentTime,rate:this.playbackRate.value,loop:this.loop})
      return start.apply(this,args)
    }
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(dest,...args){
      if(dest instanceof AudioDestinationNode && this instanceof DynamicsCompressorNode && !window.rec){
        const tape=this.context.createMediaStreamDestination()
        connect.call(this,tape)
        const chunks=[],rec=window.rec=new MediaRecorder(tape.stream)
        rec.ondataavailable=e=>chunks.push(e.data)
        rec.start()
        window.finishRecording=()=>new Promise(resolve=>{
          rec.onstop=async()=>resolve(await new Blob(chunks).arrayBuffer().then(b=>Array.from(new Uint8Array(b))))
          rec.stop()
        })
      }
      return connect.call(this,dest,...args)
    }
  })
  async function load(mode,event){
    await page.goto('http://127.0.0.1:5188/?replay=true&mode='+mode+'&event='+event)
    await page.waitForFunction(()=>window.loaded.length===13)
    await page.locator('.replay-button').click()
  }
  async function record(key,sequence){
    const events=await page.evaluate(()=>window.sounds)
    const loops=events.filter(e=>e.loop).map(e=>e.name)
    console.log(key,loops)
    assert.deepEqual(loops,sequence.map(x=>x+'.mp3'))
    assert.ok(events.some(e=>e.name==='air.mp3'))
    if(process.env.RECORD_AUDIO)writeFileSync('backups/mix-soft/after-'+key+'.webm',Buffer.from(await page.evaluate(()=>window.finishRecording())))
  }
  await load('base',5338)
  const again=page.locator('.replay-button[aria-label="Play again"]')
  await again.waitFor()
  await again.click()
  await again.waitFor()
  await page.locator('.quick.round').click()
  await again.click()
  await again.waitFor()
  await record('spins',['velvet'])
  for(const [name,id] of [['feature',490],['extreme',432]]){
    await load(name,id)
    await again.waitFor()
    await page.locator('.quick.round').click()
    for(let repeat=0;repeat<2;repeat++){
      await again.click()
      await again.waitFor()
    }
    await record(name,['velvet'])
  }
  await load('base',192)
  await page.locator('.tracker').waitFor()
  await record('early-scatter',['velvet','breath','dance'])
  assert.equal(await page.evaluate(()=>window.sounds.filter(s=>s.name==='organ.mp3').length),1)
  await load('base',2856)
  await page.locator('.replay-button[aria-label="Play again"]').waitFor()
  await record('retry',['velvet','breath','velvet'])
  await load('base',2439)
  await page.locator('.quick.round').click()
  await again.waitFor()
  await record('turbo-retry',['velvet','breath','velvet'])
  assert.ok(await page.evaluate(()=>!window.sounds.some(s=>s.name==='shards.mp3')))
  await load('super',108)
  await page.locator('.quick.round').click()
  await page.locator('.banish').first().waitFor()
  await page.waitForTimeout(800)
  await record('turbo-seal',['velvet','breath','court'])
  assert.equal(await page.evaluate(()=>window.sounds.filter(s=>s.name==='vial.mp3').length>=3),true)
  assert.equal(await page.evaluate(()=>window.sounds.filter(s=>s.name==='shards.mp3').length),1)
  for(const [mode,id,song] of [['super',1207,'court'],['regular',1634,'dance']]){
    await load(mode,id)
    await page.locator('.tracker').waitFor()
    if(mode==='super'){
      await page.locator('.banish').first().waitFor()
      await page.waitForTimeout(1100)
      const played=await page.evaluate(()=>window.sounds.map(s=>s.name))
      assert.ok(played.filter(n=>n==='vial.mp3').length>=3)
      assert.equal(played.filter(n=>n==='shards.mp3').length,1,'One glass cue for the first removal')
    }else await page.waitForTimeout(2100)
    const sound=page.getByRole('button',{name:'Sound'})
    await sound.click()
    await page.waitForTimeout(340)
    await sound.click()
    await page.waitForTimeout(600)
    await record(mode,['velvet','breath',song,song])
    const cues=await page.evaluate(()=>window.sounds)
    assert.equal(cues.filter(c=>c.name==='organ.mp3').length,1,'Only one organ entrance')
    assert.ok(cues.findIndex(c=>c.name===song+'.mp3')<cues.findIndex(c=>c.name==='organ.mp3'))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
