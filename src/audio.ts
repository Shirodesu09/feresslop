type Cue = 'select'|'spin'|'respin'|'wild'|'merge'|'banish'|'scatter'|'wipe'|'drop'|'win'|'resolve'
type Stage = 'big' | 'mega' | 'epic' | 'maximum'
type Ceremony = 'awaken' | 'strike' | 'reveal' | 'depart' | 'upgrade' | 'return' | 'mark'
const preference = 'midnight-vigil.audio'
const TAU = Math.PI * 2

// Short, damped contact sounds. Deliberately avoid the old modulated noise
// texture, which distorted the high end when accelerated in Turbo.
function makeFoley(){
  const rate=32000
  function body(duration:number,freq:number,attack:number,decay:number,ratio:number){
    let cache:AudioBuffer|undefined
    return ()=>{
      if(cache)return cache
      cache=new AudioBuffer({numberOfChannels:1,length:Math.ceil(rate*duration),sampleRate:rate})
      const data=cache.getChannelData(0)
      for(let i=0;i<data.length;i++){
        const t=i/rate,phase=TAU*freq*t
        const envelope=(1-Math.exp(-t/attack))*Math.exp(-t*decay)
        const tail=Math.min(1,(data.length-i-1)/480)
        data[i]=envelope*tail*(.78*Math.sin(phase)+.22*Math.sin(phase*ratio)*Math.exp(-12*t))
      }
      return cache
    }
  }
  return {
    wood:body(.135,190,.002,37,2.7),
    knock:body(.22,112,.004,22,1.91),
    weight:body(.52,61,.008,10,1.63),
    glass:body(.37,670,.006,14,2.61),
  }
}

type Scene = 'base' | 'tease' | 'regular' | 'super' | 'respins'
const score = {
  base:    {file:'velvet', gain:.49, rate:.94, offset:0},
  tease:   {file:'breath', gain:.72, rate:1, offset:0},
  regular: {file:'dance',  gain:.52, rate:1, offset:0},
  super:   {file:'court',  gain:.61, rate:1, offset:0},
  respins: {file:'dance',  gain:.47, rate:.88, offset:11}
} as const
const samples = {
  clasp:'wood', sweep:'wood', latch:'glass', marble:'weight',
  shards:'knock', organ:'weight', coronation:'weight',
  vial:'glass', air:'knock', breath:'weight'
} as const
type Sample=keyof typeof samples
type Effect=keyof ReturnType<typeof makeFoley> | Sample
type Asset=Sample | (typeof score)[Scene]['file']

// Decode independently of autoplay permissions. The first gesture still owns the
// live AudioContext. One failed sound must never stop event playback.
function recordings(){
  const controller=new AbortController()
  const buffers=new Map<Asset,AudioBuffer>()
  let started=false
  let onReady:(name:Asset)=>void=()=>{}
  function load(){
    if(started||typeof OfflineAudioContext==='undefined')return
    started=true
    const decoder=new OfflineAudioContext(2,1,32000)
    const loops=new Set<string>(Object.values(score).map(b=>b.file))
    const files:Asset[]=['vial','air','clasp','sweep','velvet','breath','latch','marble','shards','dance','court','organ','coronation']
    for(const file of files){
      void fetch('/audio/'+file+'.mp3',{signal:controller.signal}).then(async response=>{
        if(!response.ok)return
        const buf=await decoder.decodeAudioData(await response.arrayBuffer())
        if(controller.signal.aborted)return
        // Smooth any residual encoder step at a loop boundary.
        if(loops.has(file)){
          const width=Math.ceil(buf.sampleRate*.0015)
          for(let i=0;i<buf.numberOfChannels;i++){
            const x=buf.getChannelData(i)
            for(let j=0;j<width;j++){
              const k=.5-.5*Math.cos(Math.PI*j/width)
              x[j]*=k
              x[x.length-j-1]*=k
            }
          }
        }
        buffers.set(file,buf)
        onReady(file)
      }).catch(()=>{/* Local procedural effects cover missing samples. */})
    }
  }
  return {load,buffers,ready(fn:typeof onReady){onReady=fn},dispose(){controller.abort();buffers.clear()}}
}

function connect(ctx:AudioContext,bank:ReturnType<typeof makeFoley>,assets:ReturnType<typeof recordings>){
  const master=ctx.createGain(), music=ctx.createGain(), limiter=ctx.createDynamicsCompressor()
  master.gain.value=0
  limiter.threshold.value=-6
  limiter.knee.value=5
  limiter.ratio.value=10
  limiter.attack.value=.002
  limiter.release.value=.14
  // Keep the orchestra clear while taking the brittle edge off the Foley.
  const effects=ctx.createGain(),soften=ctx.createBiquadFilter()
  effects.gain.value=.77
  soften.type='highshelf'
  soften.frequency.value=2650
  soften.gain.value=-6
  effects.connect(soften).connect(master)
  music.connect(master)
  master.connect(limiter).connect(ctx.destination)
  const voices=new Map<AudioBufferSourceNode,GainNode>()
  let live=false,disposed=false
  let scene:Scene='base'
  let basePosition=0
  let paused:{key:Scene,offset:number,rate:number}|undefined
  type Loop={key:Scene,source:AudioBufferSourceNode,gain:GainNode,start:number,offset:number}
  let current:Loop|undefined
  function change(param:AudioParam,value:number,seconds:number){
    const now=ctx.currentTime
    const held=param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(held,now)
    param.linearRampToValueAtTime(value,now+seconds)
  }
  function blend(seconds:number){
    const def=score[scene]
    const buffer=assets.buffers.get(def.file)
    if(live&&(!buffer||current?.key===scene))return
    const now=ctx.currentTime
    if(current){
      const rate=current.source.playbackRate.value
      const offset=(current.offset+(now-current.start)*rate)%current.source.buffer!.duration
      if(current.key==='base')basePosition=offset
      if(!live)paused={key:current.key,offset,rate}
      change(current.gain.gain,0,seconds)
      current.source.stop(now+seconds+.02)
      current=undefined
    }
    if(!live||!buffer||disposed)return
    const resume=paused?.key===scene?paused:undefined
    paused=undefined
    const offset=resume?.offset??(scene==='base'?basePosition:def.offset)
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    source.buffer=buffer
    source.loop=true
    source.playbackRate.value=resume?.rate??def.rate
    source.connect(gain).connect(music)
    gain.gain.value=0
    change(gain.gain,def.gain,seconds)
    source.start(now,offset)
    current={source,gain,start:now,offset,key:scene}
  }
  function setScene(next:Scene){
    if(scene===next)return
    scene=next
    paused=undefined
    // Resolve a previous one-shot duck before a new musical downbeat.
    change(music.gain,1,.12)
    blend(next==='tease'?.095:next==='base'?.47:.19)
  }
  assets.ready(name=>{if(live&&score[scene].file===name)blend(.15)})
  function duck(depth:number,hold:number){
    change(music.gain,depth,.045)
    music.gain.setTargetAtTime(1,ctx.currentTime+hold+.045,.22)
  }
  function playFX(name:Effect,gain:number,rate=1,delay=0,pan=0){
    const bus=name==='coronation'||name==='organ'||name==='breath'?master:effects
    const source=ctx.createBufferSource(),volume=ctx.createGain()
    const fallback=name in samples?samples[name as Sample]:name as keyof typeof bank
    source.buffer=assets.buffers.get(name as Sample)??bank[fallback]()
    source.playbackRate.value=rate
    // Short edge ramps cover both trimmed recordings and interruptions.
    const start=ctx.currentTime+delay
    const end=start+source.buffer.duration/rate
    volume.gain.setValueAtTime(0,start)
    volume.gain.linearRampToValueAtTime(gain,start+.004)
    volume.gain.setValueAtTime(gain,end-.016)
    volume.gain.linearRampToValueAtTime(0,end)
    source.connect(volume)
    if(pan&&ctx.createStereoPanner){
      const position=ctx.createStereoPanner()
      position.pan.value=pan
      volume.connect(position).connect(bus)
    }else volume.connect(bus)
    voices.set(source,volume)
    source.onended=()=>voices.delete(source)
    source.start(start)
    return source
  }
  function release(source:AudioBufferSourceNode){
    const tap=voices.get(source)
    if(!tap)return
    change(tap.gain,0,.025)
    source.stop(ctx.currentTime+.03)
    voices.delete(source)
  }
  function clear(){for(const source of voices.keys())release(source)}
  let stopRun=0,spin=0,lock=0
  let lastContact=-1
  function tension(column:number,turbo:boolean){
    if(column<0)return
    if(current?.key==='tease'){
      current.source.playbackRate.setTargetAtTime(1+.033*stopRun++,ctx.currentTime,.24)
    }
    // The heartbeat carries the pause. Don't add a new rush on every stop.
    if(!turbo&&stopRun===1)playFX('air',.085,.75,0,(column-2)*.13)
  }
  function eye(count:number,last:boolean){
    lastContact=ctx.currentTime
    if(count===2)stopRun=0
    playFX('glass',count===1?.16:.22,.66+.13*count,0,.07)
    if(count>=2)playFX('knock',.24,count===2?1.07:.91)
    // Stay on the same heartbeat until every reel lands. Only the ceremony
    // starts the organ and bonus loop, once the tier is visible.
    if(count===3&&!last&&current?.key==='tease'){
      current.source.playbackRate.setTargetAtTime(1.17,ctx.currentTime,.24)
    }
  }
  let pulse:AudioBufferSourceNode[]=[]
  function chase(active:boolean){
    pulse.forEach(release)
    pulse=[]
    if(!active)return
    duck(.25,1.65)
    pulse=[playFX('breath',.49,1.12),playFX('weight',.27,.91)]
  }
  function land(column:number,last:boolean,turbo:boolean){
    // A slow frame may report several stops at the same audio-clock time.
    if((turbo&&!last&&column%2)||ctx.currentTime-lastContact<.024)return
    lastContact=ctx.currentTime
    const pan=(column-2)*.13
    const pitch=[.89,1.08,.96,.81,1.02][(column+spin)%5]
    const soft=scene==='tease'||turbo
    playFX('wood',last?.25:soft?.14:.19,last?.74:1.03/pitch,0,pan)
    if(!soft)playFX('clasp',last?.115:.085,last?.75:pitch,.004,pan)
    if(last)playFX('knock',.19,.84,.008,.1)
  }
  function collect(drops:number,turbo:boolean){
    // Place the sound on arrival, before a possible symbol removal.
    const arrival=turbo?.106:.32
    if(drops===2)playFX('vial',.20,.76,arrival-(turbo?.065:.097),-.12)
    playFX('vial',.32,drops===2?.98:.86,arrival,.08)
  }
  function hit(ways:number,turbo:boolean){
    const large=ways>=8
    playFX('glass',large?.23:.16,turbo?1.14:1.05)
    playFX('latch',large?.15:.095,1.01,.028,-.09)
    if(large)playFX('knock',.22,.91,.04,.16)
    if(ways>=20)playFX('marble',.20,.9,.036)
  }
  let tier:Stage|undefined
  function stage(kind:Stage,turbo:boolean){
    tier=kind
    chase(false)
    if(kind==='maximum'){clear();duck(0,.83);return}
    const epic=kind==='epic'
    duck(.26,turbo?.82:1.59)
    playFX('marble',.53,kind==='big'?1.1:epic?.72:.87)
    playFX('shards',.14,.91,.06,-.22)
    playFX('weight',.3,epic?.84:1)
    if(epic)playFX('organ',.23,1.12)
  }
  let lastTick=-1
  function tick(progress:number){
    if(ctx.currentTime-lastTick<.087||tier==='maximum')return
    lastTick=ctx.currentTime
    playFX('wood',.058+.025*progress,.95+progress*.35)
  }
  function resolve(){
    if(tier==='maximum'){
      duck(.085,3.94)
      playFX('marble',.63,.79)
      playFX('weight',.49,.88)
      playFX('shards',.24,.77,.035,-.3)
      playFX('coronation',.58,.98,.02)
    }else{
      playFX('glass',.19,.91)
      playFX('knock',.17,1.13,.03)
    }
    tier=undefined
  }
  function ceremony(action:Ceremony,superMode:boolean,quick:boolean){
    const beat=quick?.6:1
    switch(action){
      case 'awaken':
        duck(.065,1.05*beat)
        playFX('air',.19,quick?.97:.66)
        break
      case 'strike':
        playFX('marble',.41,superMode?.72:.91)
        playFX('weight',.4,.9)
        playFX('glass',.15,.73,.045,.15)
        break
      case 'reveal':
        playFX('organ',superMode?.29:.24,superMode?.84:1.06)
        playFX('glass',.16,.84)
        break
      case 'depart':
        playFX('air',.14,.74/beat)
        break
      case 'upgrade':
        duck(.29,.6*beat)
        playFX('air',.22,quick?.89:.53,.04)
        if(current?.key==='super'){
          const tempo=current.source.playbackRate
          tempo.setTargetAtTime(Math.min(1.09,tempo.value+.03),ctx.currentTime,.39)
        }
        break
      case 'return':
        playFX('air',.17,1.04)
        playFX('wood',.165,1.06,.16)
        break
      case 'mark':
        playFX('air',superMode?.21:.15,.78/beat,0,-.27)
        break
    }
  }
  function play(cue:Cue,turbo:boolean){
    switch(cue){
      case 'select':playFX('clasp',.11,1.04);break
      case 'spin':
        lock=0
        spin=(spin+1)%5
        playFX('wood',.15,.91)
        playFX('air',turbo?.12:.18,turbo?1.21:[.87,.94,.8,.96,.83][spin],0,-.15)
        if(!turbo)playFX('sweep',.06,.91,.02,.12)
        break
      case 'respin':playFX('latch',.16,.81);break
      case 'wild':
        if(lock===0){
          playFX('marble',.32,1.2)
          playFX('glass',.17,.76,.04)
        }else if(lock===1){
          playFX('clasp',.13,.71)
          playFX('glass',.13,1.15,.02,.2)
        }else{
          playFX('weight',.43,.87)
          playFX('marble',.34,.76)
        }
        lock++
        break
      case 'merge':
        playFX('air',.22,turbo?1.12:.61)
        playFX('vial',.20,.68,turbo?.21:.45,.14)
        break
      case 'banish':
        playFX('weight',.31,.9)
        playFX('shards',.30,.89)
        break
      case 'scatter':
        duck(.47,.94)
        playFX('weight',.31,.85)
        playFX('air',.13,.71,0,.25)
        break
      case 'wipe':
        playFX('marble',.16,.84)
        playFX('weight',.26,.84)
        break
      case 'drop':playFX('air',.12,.76);break
      case 'win':playFX('glass',.10,1.09);break
      case 'resolve':resolve();break
    }
  }
  function fade(on:boolean){
    if(on===live||disposed)return
    live=on
    change(master.gain,on?.92:0,on?.05:.018)
    if(!on){clear();pulse=[];change(music.gain,1,.01)}
    blend(on?.18:.03)
  }
  function dispose(){
    disposed=true
    current?.source.stop()
    clear()
    void ctx.close().catch(()=>{})
  }
  return {ctx,setScene,play,land,collect,eye,hit,tension,chase,stage,tick,ceremony,fade,dispose}
}

export function createAudio() {
  type Mixer = ReturnType<typeof connect>
  let enabled=true,closed=false,scene:Scene='base',mixer:Mixer|undefined
  try{enabled=localStorage.getItem(preference)!=='off'}catch{/* sandboxed iframe */}
  const assets=recordings()
  if(enabled)assets.load()
  const bank=makeFoley()
  const pending=Object.values(bank)
  // Warm one texture at a time, leaving the first input responsive.
  function warm(){
    if(closed || !enabled || typeof AudioBuffer==='undefined' || !pending.length)return
    pending.shift()?.()
    if('requestIdleCallback' in window)window.requestIdleCallback(warm)
    else setTimeout(warm,20)
  }
  setTimeout(warm,40)
  function unlock(){
    if(closed||!enabled||typeof AudioContext==='undefined')return
    try{
      assets.load()
      mixer??=connect(new AudioContext({latencyHint:'interactive'}),bank,assets)
      if(mixer.ctx.state!=='running')void mixer.ctx.resume().catch(()=>{})
      mixer.setScene(scene)
      mixer.fade(!document.hidden)
    }catch{/* Gameplay remains available when web audio is unavailable. */}
  }
  function cue(run:(audio:Mixer)=>void){
    if(enabled&&!closed&&!document.hidden&&mixer)run(mixer)
  }
  function visibility(){mixer?.fade(enabled&&!document.hidden)}
  document.addEventListener('visibilitychange',visibility)
  return {
    get enabled(){return enabled},
    unlock,play:(name:Cue,turbo=false)=>cue(m=>m.play(name,turbo)),
    scene(next:Scene){scene=next;mixer?.setScene(next)},
    collect:(n:number,turbo:boolean)=>cue(m=>m.collect(n,turbo)),
    eye:(n:number,last:boolean)=>cue(m=>m.eye(n,last)),
    tension:(c:number,turbo:boolean)=>cue(m=>m.tension(c,turbo)),
    chase:(active:boolean)=>cue(m=>m.chase(active)),
    land:(column:number,last:boolean,turbo=false)=>cue(m=>m.land(column,last,turbo)),
    hit:(ways:number,turbo=false)=>cue(m=>m.hit(ways,turbo)),
    stage:(kind:Stage,turbo=false)=>cue(m=>m.stage(kind,turbo)),
    tick:(progress:number)=>cue(m=>m.tick(progress)),
    ceremony(action:Ceremony,superMode=false,quick=false){
      if(action==='reveal'){
        scene=superMode?'super':'regular'
        mixer?.setScene(scene)
      }
      cue(m=>m.ceremony(action,superMode,quick))
    },
    toggle(){
      enabled=!enabled
      try{localStorage.setItem(preference,enabled?'on':'off')}catch{/* private browsing */}
      if(enabled){unlock();cue(m=>m.play('select',false))}else mixer?.fade(false)
      return enabled
    },
    destroy(){
      closed=true
      document.removeEventListener('visibilitychange',visibility)
      assets.dispose()
      mixer?.dispose()
    }
  }
}
