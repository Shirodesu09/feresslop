<script lang="ts">
 import {onMount} from 'svelte'
 import {contact as fusionContact} from './fusion'
 import {createBoard,cells} from './board'
 import previewDrop from '../math/anticipation-example.json'
 import Marquee from './Marquee.svelte'
 import {planCast,type Cast} from './cast'
 import InkFlight from './InkFlight.svelte'
 import Ceremony from './Ceremony.svelte'
 import Wordmark from './Wordmark.svelte'
 import Icon from './Icon.svelte'
 import Frame from './Frame.svelte'
 import HitAmounts from './HitAmounts.svelte'
 import {request,titles,type Mode,type Config,type Round,type Event} from './types'
 import {premiumStudy,replayOnly,loadRecording,sessionConfig,initialLevel,formatAmount,type Recording} from './session'
 import audit from '../math/main/stats_summary.json'
 import Purchase from './Purchase.svelte'
 import SpinCounter from './SpinCounter.svelte'
 import Banish from './Banish.svelte'
 import BloodMeter from './BloodMeter.svelte'
 import WinScreen from './WinScreen.svelte'
 import {createAudio} from './audio'
 import type {CueName,ReelCue} from './reactions'
 import type {Level} from './winBurst'
 const modeNames=Object.keys(titles) as Mode[]
 const audio=createAudio()
 let host:HTMLDivElement,board:Awaited<ReturnType<typeof createBoard>>
 let cfg=$state.raw<Config>()!
 let recording=$state.raw<Recording>()
 let watched=$state(false)
 let studyArt=$state(premiumStudy)
 let originalNames:string[]=[]
 const studyNames=['Last Ovation','Wailing Choir','Heart Bell','Widow’s Fan']
 function selectArt(active:boolean){
   if(!premiumStudy||!ready||busy||active===studyArt)return
   board.selectArt(active)
   studyArt=active
   cfg={...cfg,names:active?[...studyNames,...originalNames.slice(4)]:originalNames}
 }
 let social=$derived(!!cfg?.social)
 let unit=$derived(social?'play':'bet')
 let ready=$state(false),busy=$state(false),turbo=$state(false),sound=$state(audio.enabled)
 let auto=$state(0),error=$state(false),credits=$state<number|null>(0),level=$state(0),win=$state(0)
 let balance=$derived(credits===null?Infinity:credits)
 let status=$state('576 ways · Tap a symbol for details'),banner=$state(''),detail=$state(''),remaining=$state(-1),spin=$state(0),tier=$state('')
 let modal=$state<'rules'|'buy'|'auto'|''>(''),choice=$state<Mode>('base')
 $effect(()=>{if(ready)board.setIdle(!busy)})
 let symbols=$state<number[]>([]),mult=$state<number[]>([]),melting=$state(-1)
 let gathering=$state(false),blood=$state(0),removed=$state(0),respins=$state(false),lesson=$state(false)
 let wake=$state<(()=>void)|undefined>()
 let entrance=$state<Extract<Event,{type:'bonusStart'}>>()
 let ceremonyDone=$state<()=>void>(()=>{})
 let shot=$state.raw<Cast>()
 let banishing=$state<Extract<Event,{type:'banish'}>>()
 let finishBanish=$state<()=>void>(()=>{})
 let pendingRespins:Extract<Event,{type:'respinStart'}>|undefined
 let retriggerBalance=0
 let summoned=false
 let twoWilds=false
 let castOrder=0,reveal=$state(0)
 let contact=$state<(()=>void)|undefined>()
 function cast(cell:number,source:number,value:number,seal=false){
   const quick=turbo&&(!lesson||replaying)
   shot=planCast(cell,source,value,castOrder++,quick)
   if(!seal)audio.ceremony('mark',value===16,quick)
   return new Promise<void>(resolve=>{contact=resolve})
 }
 function enterBonus(e:Extract<Event,{type:'bonusStart'}>){
   // If the tab was hidden across the reveal frame, catch up here. The
   // mixer ignores a request for the scene that's already playing.
   audio.scene(e.tier==='super'?'super':'regular')
   remaining=e.remaining;removed=0;blood=0;mult=[]
 }
 function intro(event:Extract<Event,{type:'bonusStart'}>){
   return new Promise<void>(resolve=>{
     ceremonyDone=()=>{entrance=undefined;resolve()}
     void cast(-1,-1,event.tier==='super'?2:1,true)
     entrance=event
   })
 }
 let tense=$state(-1),chasing=$state(false),replaying=$state(false)
 let replayMode=$state<'feature'|'super'>('feature')
 let premium=$state<{symbol:number,ways:number,amount:number}>()
 let subtotal=$state(0)
 let runningAward=$state(0)
 let countFrom=$state(0)
 let stopped=$state(-1)
 let cue=$state.raw<ReelCue>()
 function react(kind:CueName,column=2,row=0,power=1){
   cue={kind,at:performance.now(),column,row,power,quick:turbo&&(!lesson||replaying)}
 }
 function awardStage(stage:Level){
   react(stage)
   audio.stage(stage,turbo&&(!lesson||replaying))
 }
 function awardResolved(){
   audio.play('resolve')
   if(!lesson&&award)win=award.amount
   if(award?.presentation==='maximum'){
     react('crown')
     collected=true
     wake=endCount
   }
 }
 function reelStop(column:number,last:boolean,eyes:number){
   stopped=column
   if(!eyes)audio.land(column,last,turbo&&(!lesson||replaying))
   // Start on the second visible eye. Keep it running through the retry.
   if(eyes===2){react('watch',column);audio.scene('tease')}
   if(eyes===3)react('third',column)
   if(eyes)audio.eye(eyes,last)
 }
 function units(n:number){return (n/100).toLocaleString('en-US',{maximumFractionDigits:2})+'×'}
 let collected=$state(false)
 function anticipation(column:number){
   tense=column
   audio.tension(column,turbo&&(!lesson||replaying))
 }
 async function settle(ms:number){
   await new Promise<void>(done=>setTimeout(done,ms+20))
   board.finish()
   tense=-1
 }
 let focusSymbol=$state(-1)
 let summary=$state('')
 let award=$state<Extract<Event,{type:'finalWin'}>>()
 let advanceText=$derived(collected?'Continue':award?.showResult&&!award.steps?'Dismiss':'Skip win')
 let hit=$state<Extract<Event,{type:'winInfo'}>>()
 let skipCount=$state(false)
 let roundCost=$state(0)
 let endCount=$state<()=>void>(()=>{})
 function formatWin(amount:number){return money(amount*roundBet/100)}
 function showAward(event:Extract<Event,{type:'finalWin'}>){
   return new Promise<void>(resolve=>{
     skipCount=false;collected=false
     award=event
     endCount=()=>{wake=undefined;award=undefined;cue=undefined;collected=false;resolve()}
     if(event.steps||event.showResult)wake=()=>{skipCount=true;wake=undefined}
   })
 }
 let bet=$derived(cfg?.levels[level]??0)
 let cost=$derived(bet*(cfg?.costs[choice]??1))
 const autoCounts=[0,10,25,50,100,250,Infinity]
 let autoLimit=$state(0)
 let autoAllowed=$derived(!replayOnly&&(choice==='base'||choice==='enhancer'))
 function toggleAuto(){
   if(auto){auto=0;return}
   autoLimit=0
   modal='auto'
 }
 function startAuto(){
   if(!autoAllowed||!ready||busy||modal!=='auto'||!autoLimit||!autoCounts.includes(autoLimit)||balance<cost)return
   auto=autoLimit
   void play(choice)
 }
 let roundBet=$state(100)
 function money(value:number){return formatAmount(value,cfg)}
 function selectMode(mode:Mode){
   choice=mode;modal='';focusSymbol=-1
   status=mode==='base'?'576 ways · Tap a symbol for details':'Press Spin to start'
   audio.unlock();audio.play('select')
 }
 function changeBet(step:number){
   level+=step
   if(choice!=='base')selectMode('base')
 }
 function speed(ms:number){return turbo&&(!lesson||replaying)?Math.max(150,ms*.36):ms}
 function pause(ms:number,winOnly=false){
   return new Promise<void>(done=>{
     const end=()=>{clearTimeout(timer);wake=undefined;done()}
     const timer=setTimeout(end,speed(ms))
     if(winOnly&&!lesson)wake=end
   })
 }
 function interrupt(){
   if(auto){auto=0;return}
   wake?.()
 }
 async function present(e:Event,finalHit=false,banishNext=false){
   switch(e.type){
    case 'reveal': {
      reveal++
      cue=undefined
      summoned=!!e.summoned
      spin=e.spin
      // Spins left excludes the free spin now in flight.
      if(remaining>0&&(e.phase==='regular'||e.phase==='super'))remaining--
      mult=[]
      for(const [i,v] of e.wilds)mult[i]=v
      board.setWilds(mult)
      status=remaining>=0?tier:respins?'Find a new Wild to continue':titles[e.phase]
      if(e.phase==='extreme')status='Three 16× Wilds · Three lows removed'
      audio.play('spin',turbo&&(!lesson||replaying))
      const moving=cells.map((_,i)=>i).filter(i=>!e.held.includes(i))
      for(const i of moving)symbols[i]=-1
      // The pace depends exclusively on awards already shown. It cannot
      // distinguish the next miss from a capped or uncapped win.
      chasing=subtotal>=cfg.cap/2&&subtotal<cfg.cap
      stopped=-1
      if(chasing)audio.chase(true)
      try{await settle(board.show(e.board,speed(770),{ids:moving,chase:chasing}))}
      finally{if(chasing)audio.chase(false)}
      symbols=e.board.slice()
      twoWilds=(e.phase==='regular'||e.phase==='super')&&
        symbols.filter((s,i)=>s===8&&!e.held.includes(i)).length===2
      if(twoWilds){
        const arrivals=moving.filter(i=>symbols[i]===8)
        status='Two Wilds land'
        board.highlight(arrivals,'ink')
        await pause(480)
      }
      break
    }
    case 'wildLock':
      if(pendingRespins){
        respins=true
        auto=0
        // Repeat purchases keep the same background track and playhead.
        if(!pendingRespins.feature)audio.scene('respins')
        pendingRespins=undefined
        audio.play('respin')
      }
      if(summoned){
        status='Summoning a Wild'
        await cast(e.position,-1,e.value)
      }
      mult[e.position]=e.value;board.setWilds(mult)
      if(cue?.kind!=='watch'&&cue?.kind!=='third')react('lock',cells[e.position].c,(cells[e.position].y-230)/173)
      status=summoned?'Summoned Wild · '+e.value+'×':e.besideMax?'16× is full · New Wild sticks':e.value===16?'Max Wild · 16×':'Wild sticks · '+e.value+'×'
      board.highlight([e.position],'ink');audio.play('wild')
      await pause(e.besideMax?800:390);board.highlight([]);break
    case 'wildMerge': {
      const dest=cells[e.target],height=(dest.y-230)/173
      status=summoned?'Summoned Wild · Joining masks':'Blood merge'
      // Strike the arriving mask. Only show the new value at contact.
      await cast(e.source,e.target,e.value)
      const quick=turbo&&(!lesson||replaying)
      const duration=quick?368:790
      const impact=duration*fusionContact
      const power=Math.min(1,.6+e.value*.04)
      react('merge',dest.c,height,power)
      melting=e.source
      board.melt(e.source,e.target,duration)
      audio.play('merge',quick)
      await new Promise<void>(resolve=>setTimeout(resolve,impact))
      mult[e.target]=e.value
      board.setWilds(mult)
      status='Blood merge · Wild grows to '+e.value+'×'
      react('catch',dest.c,height,power)
      audio.play('wild')
      await new Promise<void>(resolve=>setTimeout(resolve,duration-impact))
      board.refill(e.source,e.replacement)
      symbols[e.source]=e.replacement
      melting=-1
      // The revealed replacement can itself be part of the next award.
      await new Promise<void>(resolve=>setTimeout(resolve,quick?225:292))
      break
    }
    case 'respinEnd':
      status=e.reason==='maxWin'?'Respins complete':e.reason==='spinLimit'?'Eight reveals complete':'No new Wild · Respins end'
      summary=e.spinsPlayed+' reveals · Blood Respins'
      await pause(480);respins=false;break
    case 'winInfo':
      if(finalHit)countFrom=subtotal
      else {
        subtotal=e.total
        if(!lesson)win=e.total
      }
      if(finalHit&&e.total===cfg.cap){
        // Settle the final board one symbol at a time before the total count.
        // The server has already combined the Wilds and clipped any overflow.
        chasing=false
        const parts=e.wins.filter(w=>w.amount>0).sort((a,b)=>a.amount-b.amount)
        const masks=[...new Set(parts.flatMap(w=>w.positions).filter(i=>symbols[i]===8))]
        if(masks.length){
          status=masks.length===1?'Wild connects':masks.length+' Wilds connect'
          board.highlight(masks,'ink')
          await pause(540)
        }
        for(const part of parts){
          premium=part
          board.highlight(part.positions)
          audio.hit(part.ways,turbo&&(!lesson||replaying))
          await pause(turbo&&(!lesson||replaying)?2300:1350)
        }
        premium=undefined
        board.highlight(parts.flatMap(w=>w.positions))
        status=e.ways+(e.ways===1?' winning way':' winning ways')+' · +'+units(e.amount)
        await pause(780)
        break
      }
      board.highlight(e.wins.flatMap(w=>w.positions))
      status=finalHit?e.ways+(e.ways===1?' winning way':' winning ways'):lesson?'Example win · No balance change':money(e.amount*roundBet/100)+' · '+e.ways+(e.ways===1?' way':' ways')
      if(!finalHit)hit=e
      audio.hit(e.ways,turbo&&(!lesson||replaying))
      await pause(finalHit?620:hit?885+(hit.wins.length-1)*55:820,!finalHit)
      if(!finalHit&&e.amount>=cfg.cap/20){
        hit=undefined
        runningAward=e.total
        await pause(920)
        runningAward=0
      }
      hit=undefined;break
    case 'secondChanceWipe':
      status='Second Chance · Scatter reels locked'
      board.highlight(e.locked,'ink')
      await pause(540)
      audio.play('wipe',turbo&&(!lesson||replaying))
      board.wipe(e.removed,speed(570))
      for(const i of e.removed)symbols[i]=-1
      await pause(570);break
    case 'secondChanceDrop':{
      audio.play('drop',turbo&&(!lesson||replaying));await settle(board.drop(e.moves,e.newCells,speed(500)))
      const result=symbols.slice()
      for(const [a,b] of e.moves)result[b]=symbols[a]
      for(const [i,v] of e.newCells)result[i]=v
      symbols=result
      if(result.filter(id=>id===9).length===2){
        react('miss')
        audio.scene('base')
      }
      break
    }
    case 'bonusTrigger':
      auto=0;tier=titles[e.tier]
      if(e.entryBoard){
        reveal++
        mult=[];board.setWilds(mult);symbols=[];status=tier;audio.play('spin',turbo&&(!lesson||replaying))
        await settle(board.show(e.entryBoard,speed(850),{entry:true}))
        symbols=e.entryBoard.slice()
      }
      board.highlight(e.scatterPositions);audio.play('scatter')
      status=e.scatterPositions.length+' Scatters · '+tier
      await pause(640);break
    case 'bonusStart':
      await intro(e)
      if(remaining<0)enterBonus(e)
      break
    case 'spinEnd':
      if(e.gained){
        status=twoWilds?'Two Wilds · +2 blood':e.gained===2?'Seal · +2 blood':'Wild · +1 blood'
        gathering=true
        board.collectBlood(e.gained,blood,speed(420));audio.collect(e.gained,turbo&&(!lesson||replaying))
        await pause(420)
        gathering=false
      }
      // The server balance already includes any extra spins. Display the
      // increase alongside the removal, without adding the award twice.
      if(banishNext)retriggerBalance=e.remaining
      else remaining=e.remaining
      blood=e.blood
      if(e.gained&&!banishNext)await pause(565)
      break
    case 'banish': {
      remaining=retriggerBalance
      removed=e.removed
      status='Wild summoned next spin'
      const quick=turbo&&(!lesson||replaying)
      audio.ceremony('upgrade',true,quick)
      await new Promise<void>(resolve=>{
        finishBanish=resolve
        banishing=e
      })
      banishing=undefined
      break
    }
    case 'maxWin':
      break
    case 'bonusEnd':
      summary=tier+' · '+e.spinsPlayed+' free spins played'
      break
    case 'finalWin': {
      chasing=false
      // A non-paying last reveal can leave the entire total already visible.
      if(e.steps && subtotal===e.amount)countFrom=subtotal
      if(lesson){
        audio.scene('base')
        if(replaying){
          summary=titles[replayMode]+' replay · No balance change'
          await showAward(e)
        }
        status='Example only · No balance change';break
      }
      const recap=remaining>=0
      if(e.steps)auto=0
      if(e.steps||recap||e.showResult){
        if(!e.steps)audio.ceremony('return',false,turbo)
        status=recap?tier+' complete':'Round complete'
        await showAward(e)
      }else if(e.presentation==='credit'||e.presentation==='win'){
        audio.play('win')
      }
      win=e.amount
      status=summary&&!recap?summary+' · '+formatWin(e.amount):win?'Round total · '+formatWin(win):'No win'
      if(!e.steps&&!recap&&!e.showResult)await pause(win?210:115)
      audio.scene('base')
      remaining=-1
      break
    }
   }
 }
 async function playBook(events:Event[]){
   countFrom=0
   const final=events.at(-1)
   // Finish the final hit's count inside the major award, so the total
   // never jumps backwards after an earlier reveal has already paid.
   const types=events.map(e=>e.type)
   const last=final?.type==='finalWin'&&final.steps?types.lastIndexOf('winInfo'):-1
   const lastBoard=Math.max(types.lastIndexOf('reveal'),types.lastIndexOf('secondChanceDrop'))
   for(const [i,e] of events.entries())await present(e,i===last&&last>lastBoard,types[i+1]==='banish')
 }
 async function replayMax(key:'feature'|'six'|'triple'){
   if(busy||!ready)return
   audio.unlock();modal='';busy=true;lesson=true;replaying=true;focusSymbol=-1
   const lastBet=roundBet
   roundBet=bet;subtotal=0;spin=0;summary=''
   try{
     replayMode=key==='feature'?'feature':'super'
     const data=await request<{featureReplay:Round,bonusExamples:Record<'six'|'triple',Round>}>('lesson')
     const book=key==='feature'?data.featureReplay:data.bonusExamples[key]
     await playBook(book.events)
     board.setWilds([]);board.show(cfg.opening,0);board.finish();symbols=cfg.opening.slice();mult=[]
   }catch(err){fail(err)}
   remaining=-1;removed=0;blood=0;respins=false;premium=undefined
   roundBet=lastBet;subtotal=0;summary='';replaying=false;lesson=false;busy=false
 }
 async function previewAward(max=false){
   if(busy||!ready)return
   audio.unlock();modal='';focusSymbol=-1;busy=true;lesson=true
   status=max?'Max win preview · No balance change':'Win preview · No balance change'
   countFrom=0;summary='Example only · No balance change'
   try{
     const data=await request<{exampleAward:Extract<Event,{type:'finalWin'}>,maximumAward:Extract<Event,{type:'finalWin'}>}>('lesson')
     await showAward(max?data.maximumAward:data.exampleAward)
   }catch(err){fail(err)}
   summary='';lesson=false;busy=false
 }
 async function walkthrough(drop=false){
   if(busy||!ready)return
   audio.unlock();modal='';busy=true;lesson=true;focusSymbol=-1;subtotal=0
   try{
     const events=drop?previewDrop.events as Event[]:(await request<{lesson:Round}>('lesson')).lesson.events
     for(const e of events)await present(e)
     await pause(1250)
     board.setWilds([]);board.show(cfg.opening,0);board.finish();symbols=cfg.opening.slice();mult=[]
   }catch(err){fail(err)}
   lesson=false;busy=false
 }
 async function watch(){
   if(!recording||busy||!ready)return
   audio.unlock()
   busy=true;win=0;focusSymbol=-1;summary='';subtotal=0;spin=0;mult=[]
   try{
     await playBook(recording.events)
     watched=true
     status=titles[recording.mode]+' · '+units(win)+' total'
   }catch(err){fail(err)}
   busy=false
 }
 async function play(mode:Mode=choice,resume?:Round){
   if(replayOnly)return
   if(busy||!ready||!resume&&balance<bet*cfg.costs[mode])return
   const price=bet*cfg.costs[mode]
   if(!resume)audio.unlock()
   busy=true;modal=''
   try{
     do{
       if(!resume&&balance<price){auto=0;break}
       if(auto&&auto!==Infinity)auto--
       focusSymbol=-1;summary='';subtotal=0;win=0;mult=[];spin=0;status='Dropping symbols'
       const wallet=resume?{balance:credits,round:resume}:await request('play',{mode,bet})
       credits=wallet.balance
       const round=wallet.round!
       roundBet=round.bet
       roundCost=round.bet*cfg.costs[round.mode]
       await playBook(round.events)
       if(round.active??round.payout>0)credits=(await request('end')).balance
       if(!round.payout)board.highlight([])
       if(round.payout>=round.bet*10||balance<price)auto=0
       if(auto)await pause(520)
     }while(auto)
   }catch(err){fail(err)}
   busy=false
 }
 function fail(err:unknown){cue=undefined;audio.scene('base');console.error(err);error=true;ready=false;auto=0}
 function keydown(e:KeyboardEvent){
   if(e.repeat&&(e.code==='Space'||e.key==='Enter')){e.preventDefault();return}
   if(e.key==='Escape'){modal='';auto=0;return}
   if(e.code==='Space'&&!modal&&!(e.target instanceof HTMLButtonElement)){
     e.preventDefault();busy?interrupt():replayOnly?watch():play()
   }
 }
 onMount(()=>{
   async function init(){
     if(replayOnly){
       const replay=await loadRecording()
       cfg=replay.config;recording=replay.recording
       if(premiumStudy){
         originalNames=cfg.names
         cfg={...cfg,names:[...studyNames,...originalNames.slice(4)]}
       }
       roundBet=recording.amount;roundCost=recording.cost
       status=titles[recording.mode]+' · Recorded round'
     }else{
       cfg=sessionConfig(await request<Config>('auth'))
       sessionStorage.vigil=cfg.session;credits=cfg.balance
       level=initialLevel(cfg)
     }
     board=await createBoard(host,cfg.opening,reelStop,anticipation,premiumStudy)
     symbols=cfg.opening.slice()
     ready=true
     if(cfg.round)await play(cfg.round.mode,cfg.round)
   }
   init().catch(fail)
   return ()=>{board?.destroy();audio.destroy()}
 })
</script>

<svelte:window onkeydown={keydown}/>
<main class={{poster:true,entering:!!entrance,marking:!!shot&&!shot.seal,free:remaining>=0,superMode:remaining>=0&&tier===titles.super,chasing,replaying,bonus:remaining>=0||respins,playing:busy,celebrating:!!award?.steps}} inert={!!modal}>
 <Marquee/>
 <Wordmark {reveal} {shot} {gathering} {cue} column={tense} free={remaining>=0} playing={busy} win={!!hit}/>
 {#if shot}
   {#key shot}
     <InkFlight {shot} onimpact={()=>{contact?.();contact=undefined}} ondone={()=>{shot=undefined}}/>
   {/key}
 {/if}
 {#if entrance}
    <Ceremony spins={entrance.remaining} superMode={entrance.tier==='super'}
      quick={turbo&&(!lesson||replaying)} playCue={audio.ceremony} covered={()=>{if(entrance)enterBonus(entrance)}} done={ceremonyDone}/>
 {/if}
 <nav>
   <span class="demo">{replayOnly?'Replay':'Demo'}</span>
   {#if premiumStudy}
     <div class="art-choice" role="group" aria-label="Premium artwork">
       <button aria-pressed={!studyArt} disabled={!ready||busy} onclick={()=>selectArt(false)}>Original</button>
       <button aria-pressed={studyArt} disabled={!ready||busy} onclick={()=>selectArt(true)}>New</button>
     </div>
   {/if}
   {#if !replayOnly}
   <button class="learn" disabled={!ready||busy} onclick={()=>walkthrough()}><i class="sprite s8"></i> Wild guide</button>{/if}
   <button class="round" aria-label="Sound" aria-pressed={sound} onclick={()=>{sound=audio.toggle()}}><Icon name={sound?'sound':'mute'}/></button>
   {#if !replayOnly}<button class="round" aria-label="Rules" disabled={!ready||busy} onclick={()=>modal='rules'}><Icon name="info"/></button>{/if}
 </nav>
 <section class="scene">
   {#if remaining>=0&&!award&&tier===titles.super}<BloodMeter {blood} {removed} quick={turbo&&(!lesson||replaying)}/>{/if}
   {#if banishing}
     <Banish symbol={banishing.symbol} name={cfg.names[banishing.symbol]} quick={turbo&&(!lesson||replaying)} impact={()=>audio.play('banish')} done={finishBanish}/>
   {/if}
   <header>
     {#if remaining>=0&&!award}
       <SpinCounter {remaining} {removed} {tier} />
     {:else if respins}
       <div class="round-info">
         <b>{replaying?'Max replay':lesson?'Free example':'Blood Respins'}</b>
         <div class="tracker">{replaying?'Feature Spin':lesson?'Wild guide':'Sticky Wilds'} · Reveal {spin}/8</div>
       </div>

     {/if}
   </header>
   <div class="board">
     <div class="canvas" bind:this={host}></div>
     {#if tense>=0}
       {#key tense}<div class={['anticipation',{short:tense===0||tense===4}]} data-reel={tense+1} style:left={tense*20+'%'}></div>{/key}
     {/if}
     <Frame/>
     {#if hit}
       <HitAmounts {hit} board={symbols} format={lesson?(n)=>money(n*bet/100):formatWin} quick={turbo&&(!lesson||replaying)}/>
     {/if}
     {#if chasing&&stopped>=0}
       {#key stopped}<div aria-hidden="true" class={['slam-stop',{short:stopped===0||stopped===4}]} style:left={stopped*20+'%'}></div>{/key}
     {/if}
     {#each cells as pos,i}
       {#if symbols[i]===8&&mult[i]&&melting!==i}
         <span class="screen-reader" data-multiplier={mult[i]} aria-label={'Mask Wild on reel '+(pos.c+1)+' at '+mult[i]+'×'}>{mult[i]}×</span>
       {:else if symbols[i]>8}
         <span class={['badge',{scatter:symbols[i]===9,seal:symbols[i]===10}]} style:left={pos.x/7+'%'} style:top={pos.y/4.6+'%'}>
           {symbols[i]===9?'Scatter':'BLOOD +2'}
         </span>
       {/if}
       {#if ready&&!busy}
         <button class="inspect" aria-label={'Inspect '+(cfg.names[symbols[i]]??['Wild','Scatter','Seal'][symbols[i]-8])} style:left={pos.x/7+'%'} style:top={pos.y/4.6+'%'}
           onpointerenter={()=>board.inspect(i)} onfocus={()=>board.inspect(i)}
           onclick={()=>focusSymbol=focusSymbol===symbols[i]?-1:symbols[i]}></button>
       {/if}
     {/each}
     {#if runningAward}
       <div class="run-total" aria-live="polite"><span>Round total</span><b>{units(runningAward)}</b></div>
     {/if}
     {#if banner||!ready}
       <div class="banner"><h2>{error?(replayOnly?'Replay unavailable':'Connection interrupted'):banner||'Loading Masque of Blood'}</h2>
       {#if error}<span>{replayOnly?'Check the replay link and try again.':'Reload to recover an unfinished round.'}</span><button onclick={()=>location.reload()}>Reload</button>{:else}<span>{detail}</span>{/if}</div>
     {/if}
   </div>
   <div class={['status',{quiet:focusSymbol<0&&!busy&&choice==='base'&&balance>=cost&&status.startsWith('576')}]} aria-live="polite">
     {#if premium}
       {#key premium.symbol}
         <div class="cap-part" data-symbol={premium.symbol}>
           <b>{cfg.names[premium.symbol]}</b><span>{premium.ways} {premium.ways===1?'way':'ways'}</span>
           <strong>+{units(premium.amount)}</strong>
         </div>
       {/key}
     {:else if chasing}
       <div class="progress" aria-label="Running win in base units">
         <b>{units(subtotal)}</b>
         <i><span style:width={subtotal/cfg.cap*100+'%'}></span></i>
         <span>Max {units(cfg.cap)}</span>
       </div>
     {:else if tense>=0}Two Scatters · Reel {tense+1}
     {:else if hit}
       {#if lesson}Example · {money(hit.amount*bet/100)} · No balance change
       {:else if hit.wins.length>1}{hit.wins.length} symbols · {formatWin(hit.amount)}
       {:else}{cfg.names[hit.wins[0].symbol]} · {hit.wins[0].length} reels{/if}
     {:else if ready&&!busy&&!replayOnly&&balance<cost}
       Low balance · {money(cost)} required
     {:else if focusSymbol>=0&&!busy}
       {#if focusSymbol<8}
         {cfg.names[focusSymbol]} · {cfg.pays[focusSymbol].map((p,i)=>(i+3)+' reels '+p/100+'×').join(' · ')}
       {:else if focusSymbol===8}Mask Wild · Matches paying symbols · Merge to 16×
       {:else if focusSymbol===9}Scatter · 2 retry · 3 Regular · 4 Super
       {:else}Wax Seal · Adds 2 drops of blood{/if}
     {:else if choice!=='base'&&!busy}
       {balance<cost?'Low balance':status==='No win'?'No win':status==='Press Spin to start'?'Spin to confirm':status} · {money(cost)} per spin
     {:else}{status}{/if}
   </div>
 </section>
 {#if award}
   <WinScreen extreme={!!award.showResult} kind={award.presentation} steps={award.steps??[]} milestones={award.milestones??[]} amount={award.amount} {countFrom}
     format={lesson?(n)=>money(n*bet/100):formatWin}
     price={replaying?'Example cost · '+money(bet*cfg.costs[replayMode]):lesson?'Example '+unit+' · '+money(bet):'Round cost · '+money(roundCost)}
     {summary} turbo={turbo&&(!lesson||replaying)} skip={skipCount}
     onstage={awardStage} ontick={(p)=>audio.tick(p)}
     onresolve={awardResolved}
     onskip={interrupt} ondone={endCount}/>
 {/if}
 <footer>
   <div class="controls">
     {#if replayOnly}
       {#if recording}
         <div class="meter balance" style:--length={money(bet).length}>Base {unit}<b>{money(bet)}</b></div>
         <div class="meter stake" style:--length={money(roundCost).length}>Price · {recording.multiplier}×<b>{money(roundCost)}</b></div>
       {/if}
     {:else}
     <Purchase compact {cfg} {bet} {balance} selected={choice} disabled={busy||!ready} onselect={selectMode} onopen={()=>modal='buy'}/>
     <div style:--length={cfg&&credits!==null?money(credits).length:4} class={['meter balance',{long:cfg&&credits!==null&&money(credits).length>12}]}>Balance<b>{#if credits===null}<span aria-label="Unlimited demo balance">∞ {social?(cfg.currency==='XGC'?'GC':'SC'):cfg.currency}</span>{:else}{cfg?money(credits):'—'}{/if}</b></div>
     <div class="stake">
       <button aria-label={'Lower '+unit} disabled={busy||level===0} onclick={()=>changeBet(-1)}><Icon name="minus"/></button>
       <div class="meter" style:--length={cfg?money(bet).length:4}>{social?'Play':'Bet'}<b>{cfg?money(bet):'—'}</b></div>
       <button aria-label={'Raise '+unit} disabled={busy||!ready||level>=cfg.levels.length-1} onclick={()=>changeBet(1)}><Icon name="plus"/></button>
     </div>
     {/if}
     <div style:--length={cfg?money(win*roundBet/100).length:4} class={['meter win',{paid:win>0,long:cfg&&money(win*roundBet/100).length>12}]}>Win<b>{cfg?money(win*roundBet/100):'—'}</b></div>
     <button class="quick round" aria-label="Turbo" aria-pressed={turbo} title={turbo?'Turn Turbo off':'Turn Turbo on'} onclick={()=>turbo=!turbo}><Icon name="turbo"/></button>
     {#if busy}
       <button class="spin" aria-label={auto?'Stop autoplay':wake?advanceText:'Playing'} disabled={!auto&&!wake} onclick={interrupt}>
         {#if auto}<Icon name="stop"/>{:else if wake}<span class="skip">{advanceText}</span>{:else}<Icon name="spin"/>{/if}
       </button>
     {:else if replayOnly}
       <button class="spin replay-button" disabled={!ready} aria-label={watched?'Play again':'Play replay'} onclick={watch}>
         <span class="skip">{watched?'Play again':'Play'}</span>
       </button>
     {:else}
       <button class="spin" disabled={!ready||balance<cost} aria-label="Spin" title={choice!=='base'&&cfg?'Confirm '+titles[choice]+' for '+money(cost):undefined} onclick={()=>play()}><Icon name="spin"/></button>
     {/if}
     {#if !replayOnly}<button class="auto round" aria-label="Autoplay" aria-pressed={!!auto} title={auto===Infinity?'Stop infinite autoplay':auto?'Stop · '+auto+' spins queued':'Autoplay'} disabled={!ready||!autoAllowed||busy&&!auto} onclick={toggleAuto}>
       {#if auto}{auto===Infinity?'∞':auto}{:else}<Icon name="auto"/>{/if}
     </button>{/if}
   </div>
 </footer>
</main>
{#if modal==='buy'}
 <Purchase {cfg} {bet} {balance} selected={choice} onselect={selectMode} onclose={()=>modal=''}/>
{:else if modal}
 <div class="shade">
  <div class={['modal',{autoplay:modal==='auto'}]} role="dialog" aria-modal="true" aria-label={modal}>
   <button class="close" aria-label="Close" onclick={()=>modal=''}><Icon name="close"/></button>
   {#if modal==='rules'}
     <h2>Rules & wins</h2>
     <p>Local demo · {credits===null?'Unlimited balance':'Virtual balance'}. A win can be smaller than the round price. All modes end at {units(cfg.cap)} the base {unit}.</p>
     <p>Match the same symbol from the first reel across 3–5 consecutive reels. Each matching combination is one way. Only the longest match per symbol counts. Two masks at 2× and 4× give 5× together on a way.</p>
     <h3>Practice without changing your balance</h3>
     <button class="primary" onclick={()=>walkthrough()}>Play free Wild guide</button>
     <button class="primary" onclick={()=>walkthrough(true)}>Preview two Scatters</button>
     <button class="primary" onclick={()=>previewAward()}>Preview big win</button>
     <button class="primary" onclick={()=>previewAward(true)}>Preview max win</button>
     <button class="primary" onclick={()=>replayMax('feature')}>Watch full max round</button>
     {#if cfg.bonusExamples}
       <button class="primary" onclick={()=>replayMax('six')}>Watch six-Wild Super</button>
       <button class="primary" onclick={()=>replayMax('triple')}>Watch three 16× Wilds</button>
     {/if}
     <div class="special"><i class="sprite s8"></i><p><b>Porcelain Mask · Sticky Wild</b> substitutes for paying symbols on reels 2–5. A new mask directly above or below melts into it before scoring. The locked mask doubles from 1× to 2×, 4×, 8× and 16×. A new symbol fills the gap. Beside a 16× it sticks separately. Otherwise the upper neighbor wins a tie.</p></div>
     <div class="special"><i class="sprite s9"></i><p><b>Scatter</b> · Two eyes lock their entire reels. The other three reels break and refill once. Only ways using new symbols can win again. Three eyes trigger Regular, four trigger Super. A selected bonus opens with its Scatters. That reveal has no award and uses no free spin.</p></div>
     <div class="special"><i class="sprite s10"></i><p><b>Regular and Super</b> start with 10 free spins and a Wild on the first spin. {#if cfg.bonusExamples}Two new Wilds can land together on different reels on later spins. {/if}Wilds stay for the bonus. Only Super has a blood vial. Each new Wild adds one drop, including a merge. A Wax Seal adds two. Three drops remove the lowest symbol from future spins, add two spins and summon a Wild on the next spin. Extra drops carry over. Diamond goes first, then Club, then Spade. After all three are gone the vial stops filling.</p></div>
     <p>A base or enhanced Wild starts respins. Feature Spin opens with two sticky 2× Wilds. Each reveal with a new Wild earns another reveal, even on a merge. End on a miss or after eight reveals. Sticky Wilds clear between rounds. Extreme is a single reveal with three 16× Wilds and no Diamonds, Clubs or Spades.</p>
     <p>Select a feature, then press Spin to confirm the displayed price. Each further Spin repeats that mode until you clear it or change the base amount. Autoplay is available in Base and Bonus Enhancer. Each enhanced spin costs {cfg.costs.enhancer}× the base amount.</p>
     <h3>Controls</h3>
     <p>Use − and + to choose a base amount from {money(cfg.levels[0])} to {money(cfg.levels.at(-1)!)}. Use × to clear a selected feature. Reset demo starts a new session.</p>
     <p>Spin or Space starts a round. The lightning bolt toggles Turbo. The circular play icon opens Autoplay. Sound toggles audio. Tap any idle symbol for details. Click or tap anywhere while a win counts up to show the final amount. Once a maximum win is shown, tap anywhere or press Continue to close it. Stop cancels remaining automatic spins.</p>
     <p>Halfway to the maximum, any further drops slow down and show the running total. The meter tracks awards already won and does not predict another hit.</p>
     <p>The mask button opens features. Bonus Enhancer increases the frequency of free spins. Big, Mega and Epic begin at 25×, 100× and 250× the full round price. Extreme has its own scale. The result screen opens at 500× base, including returns below its {cfg.costs.extreme.toLocaleString('en-US')}× price. Big, Mega and Epic start at 3,000×, 5,000× and 10,000× base. The maximum award takes priority.</p>
     <h3>Round price and theoretical return</h3>
     <table class="returns"><thead><tr><th>Mode</th><th>Price</th><th>RTP</th><th>Max / price</th></tr></thead><tbody>
       {#each modeNames as mode}
         <tr><td>{titles[mode]}</td><td>{cfg.costs[mode]}×</td><td>{(100*audit[mode].rtp).toFixed(2)}%</td><td>{(cfg.cap/100/cfg.costs[mode]).toLocaleString('en-US',{maximumFractionDigits:2})}×</td></tr>
       {/each}
     </tbody></table>
     <p>Prices are multiples of the base {unit}. The maximum is shown relative to the full price, rounded to two decimals. RTP is a long-run theoretical average. Outcomes vary. Demo units have no monetary value.</p>
     <p>Highest to lowest · Base units per way</p>
     <table class="paytable"><thead><tr><th>Symbol</th><th>3</th><th>4</th><th>5</th></tr></thead><tbody>
     {#each cfg.names as name,i}<tr><td><i class={'sprite s'+i}></i>{name}</td>{#each cfg.pays[i] as p}<td>{p/100}×</td>{/each}</tr>{/each}
     </tbody></table>
     <p>For entertainment only. Malfunctions void all plays and wins. A stable connection is required. If disconnected, reload to complete any open round. The display is illustrative. The demo server determines and settles the result.</p>
     <button class="primary" disabled={busy} onclick={()=>{sessionStorage.removeItem('vigil');location.reload()}}>Reset demo</button>
   {:else}
     <h2>Autoplay</h2>
     <p>{titles[choice]} · <b>{money(cost)} per spin</b> · {cfg.costs[choice]}× base</p>
     <div class="auto-counts" role="group" aria-label="Number of spins">
       {#each autoCounts as n}
         <button aria-pressed={autoLimit===n} aria-label={n===Infinity?'Infinite spins':n===0?'0 spins · Off':n+' spins'} onclick={()=>autoLimit=n}>{n===Infinity?'∞':n}</button>
       {/each}
     </div>
     <p aria-live="polite">
       {#if balance<cost}Low balance · {money(cost)} needed for one spin.
       {:else if !autoLimit}Autoplay is off. Choose a spin count.
       {:else if autoLimit===Infinity}<b>Infinite spins</b> · No total spending limit
       {:else}<b>{autoLimit} spins</b> · Up to {money(autoLimit*cost)} total{/if}
     </p>
     <button class="primary" disabled={!autoLimit||balance<cost} onclick={startAuto}>Start autoplay</button>
     <p>Stops on free spins, sticky respins, a return of 10× base or more, low balance or connection loss. Press Stop or Esc to finish after the current round.</p>
   {/if}
  </div>
 </div>
{/if}

<style>
 .cap-part{display:flex;align-items:center;justify-content:center;gap:.65em;white-space:nowrap;line-height:1}
 .cap-part b{letter-spacing:.025em;color:#ffe4b6}
 .cap-part span{font-size:.85em;color:#efe2da;border-inline:1px solid #f76a5eaa;padding:0 .7em}
 .cap-part strong{font:italic 900 1.28em/1 var(--display);color:white;text-shadow:.045em .065em #cc0724,0 .1em .18em black}
 @media(prefers-reduced-motion:no-preference){
   .cap-part{animation:cap-credit .23s cubic-bezier(.16,1,.3,1) both}
   @keyframes cap-credit{from{opacity:0;transform:translateY(.4em) scale(.93)}}
 }
</style>
