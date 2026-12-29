<script lang="ts">
 import {onMount} from 'svelte'
 import type {CountStep,Presentation} from './types'
 import {createBurst,type Level} from './winBurst'
 type Props={
   extreme:boolean,kind:Presentation,steps:CountStep[],milestones:number[],amount:number,countFrom:number,summary:string,price:string,
   format:(n:number)=>string,turbo:boolean,skip:boolean,
   onstage:(kind:Level)=>void,ontick:(progress:number)=>void,
   onresolve:()=>void,ondone:()=>void,onskip:()=>void
 }
 let {extreme,kind,steps,milestones,amount,countFrom,summary,price,format,turbo,skip,onstage,ontick,onresolve,ondone,onskip}:Props=$props()
 const titles={return:'Round total',credit:'Round total',win:'Round total',big:'Big win',mega:'Mega win',epic:'Epic win',maximum:'Maximum win'}
 let stage=$state<Level>()
 let shown=$state(0),finished=$state(false),exiting=$state(false)
 let drawingIn=$state(false)
 let grand=$derived(steps.length>0)
 let canvas=$state<HTMLCanvasElement>()!
 let fastForward=false
 $effect(()=>{
   if(finished&&skip&&!fastForward&&kind!=='maximum')ondone()
 })
 onMount(()=>{
   let frame=0,timer:ReturnType<typeof setTimeout>,exitTimer:ReturnType<typeof setTimeout>
   const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
   const fx=grand?createBurst(canvas):undefined
   const speed=turbo?.52:1
   const last=steps.length-1
   let index=-1,start=performance.now(),lastTick=start,from=countFrom
   let resolved=false,impactAt=0
   // Capture before the HUD. One tap skips a count, a second tap dismisses
   // a completed maximum. Neither gesture can activate the control underneath.
   function skipClick(event:MouseEvent){
     if(event.button!==0||(resolved&&kind!=='maximum'))return
     if(event.detail===0&&event.target instanceof Element&&event.target.closest('button'))return
     event.preventDefault()
     event.stopImmediatePropagation()
     if(resolved)ondone()
     else onskip()
   }
   function close(delay:number){
     timer=setTimeout(()=>{
       exiting=true
       exitTimer=setTimeout(ondone,reduced?0:190)
     },delay)
   }
   function activate(i:number,now:number){
     index=i;start=now;from=shown
     stage=steps[i][0]
     onstage(stage)
   }
   function resolve(now:number){
     if(resolved)return
     impactAt=now
     drawingIn=false
     resolved=true;finished=true;shown=amount
     onresolve()
     if(kind!=='maximum')close(fastForward?550:turbo?960:1680)
   }
   function draw(now:number){
     // The server owns the eligible titles and every activation threshold.
     // Skipping completes this presentation and never advances a later spin.
     if(skip&&!fastForward&&!resolved){
       fastForward=true
       if(index!==last)activate(last,now)
       resolve(now)
     }
     let charge=0
     // Only an awarded maximum gets this break in the rhythm. The stage cue
     // ducks the mixer, then resolve starts the hit, crown and debris together.
     if(!resolved&&stage==='maximum'){
       drawingIn=true
       charge=1
       if(now-start>=(turbo?230:450))resolve(now)
     }else if(!resolved){
       const elapsed=now-start
       const approach=kind==='maximum'&&index===last-1
       const duration=(approach?2650:index===-1?520:stage==='big'?2080:stage==='mega'?2360:2830)*speed
       const delay=index<0?0:310*speed
       const p=Math.max(0,Math.min(1,(elapsed-delay)/duration))
       const target=index===last?amount:milestones[index+1]
       const easing=approach?p*(.56+.44*p):p*(1.48-.48*p)
       if(approach){
         charge=Math.max(0,(p-.62)/.38)
         drawingIn=charge>0
       }
       // The last increment and the actual resolved amount land on impact.
       if(!approach||p<1)shown=p===1?target:from+Math.floor((target-from)*easing)
       if(p>0&&p<1&&now-lastTick>70){ontick(p);lastTick=now}
       if(index<last&&p===1)activate(index+1,now)
       else if(index===last&&(from===amount?elapsed>=590:p===1))resolve(now)
     }
     if(stage==='maximum'&&resolved)fx?.draw(stage,(now-impactAt)/1000)
     else if(stage||charge>0)fx?.draw(stage??'maximum',(now-start)/1000,false,charge)
     if(!resolved||now-(stage==='maximum'?impactAt:start)<3350)frame=requestAnimationFrame(draw)
   }
   if(grand)window.addEventListener('click',skipClick,true)
   if(!grand){
     shown=amount;finished=true;close(turbo?1450:2400)
   }else if(reduced){
     activate(last,start);fx?.draw(steps[last][0],1,true);resolve(start)
   }else{
     shown=countFrom
     const active=milestones.filter(mark=>mark<=countFrom).length-1
     if(active>=0)activate(active,start)
     frame=requestAnimationFrame(draw)
   }
   return ()=>{
     window.removeEventListener('click',skipClick,true)
     cancelAnimationFrame(frame);clearTimeout(timer);clearTimeout(exitTimer);fx?.destroy()
   }
 })
</script>

{#if grand}
 <div class={['backdrop',{exiting}]} data-stage={stage??'count'} aria-hidden="true">
   <canvas bind:this={canvas}></canvas>
 </div>
{/if}
<div class={['award',{grand,finished,exiting,drawingIn,receipt:extreme&&!grand}]} data-tier={kind} data-stage={stage??'count'} role="status"
 aria-label={titles[kind]+' '+format(amount)+' '+summary}>
 {#if grand}
   {#each steps as step}
     <img class={['art',step[0],{live:stage===step[0]&&(stage!=='maximum'||finished)}]} src={'/sprites/award-'+step[0]+'.webp'} alt="" decoding="async"/>
   {/each}
   {#key stage}
     {#if stage&&stage!=='maximum'}<div class="cut" aria-hidden="true"></div>{/if}
   {/key}
 {:else}
   {#if extreme}
     <div class="proof"><i class="sprite s0"></i><span>Extreme Spin</span></div>
     <h2>{kind==='return'?'Round return':'Round win'} · {(amount/100).toLocaleString('en-US')}×</h2>
   {:else}<h2>Round total</h2>{/if}
 {/if}
 <div class="figure">
   <strong style:--digits={Math.max(6,format(amount).length)} aria-hidden="true">{format(shown)}</strong>
   {#if summary}<div class="caption">{summary}</div>{/if}
   <small>{price}</small>
   {#if extreme&&!grand&&kind==='return'}<small class="partial">Below round price</small>{/if}
 </div>
</div>

<style>
 .award{--size:8.5cqw;position:absolute;inset:0;pointer-events:none;z-index:3;text-align:center;color:var(--cream);text-transform:uppercase;isolation:isolate;animation:appear .2s both}
 .award:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse closest-side at 50% 46%,#000e 10%,#000a 68%,transparent 140%);z-index:-2}
 .grand{--size:11.7cqw}
 .grand:before{display:none}
 .backdrop{position:absolute;inset:0;z-index:2;pointer-events:none;animation:appear .2s both;background:radial-gradient(ellipse at 50% 45%,#000e 0%,#0009 55%,#0004 86%)}
 .backdrop[data-stage=epic]{background:#080304d4}
 .backdrop[data-stage=maximum]{background:radial-gradient(ellipse at 50% 45%,#34020af7,#050103f7 68%)}
 .exiting{animation:out .19s ease-in both}
 canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
 .art{position:absolute;bottom:50%;left:50%;width:46%;max-height:47%;object-fit:contain;object-position:center bottom;visibility:hidden;transform:translateX(-50%);filter:drop-shadow(0 .48cqw 0 #000)}
 .art.live{visibility:visible}
 .big.live{animation:slam .39s cubic-bezier(.16,.8,.26,1.2) both;width:40%}
 .mega.live{animation:unfurl .53s cubic-bezier(.22,.8,.24,1.15) both}
 .epic.live{width:51%;animation:slice .42s cubic-bezier(.13,.8,.24,1.08) both}
 .drawingIn .art.live{animation:drawIn .93s cubic-bezier(.7,0,.94,.55) both}
 .drawingIn strong{transform:scale(.88);transition:transform .7s ease-in}
 .maximum.live{width:67%;bottom:51%;max-height:48%;transform-origin:50% 74%;animation:coronation .65s cubic-bezier(.21,.85,.32,1.1) both}
 .cut{position:absolute;top:37%;left:-10%;width:120%;height:13%;background:#fff6e3;clip-path:polygon(0 49%,92% 8%,48% 33%,100% 27%,0 71%);animation:cut .34s ease-out both}
 [data-stage=mega] .cut{background:var(--red);rotate:18deg}
 [data-stage=epic] .cut{rotate:-15deg}
 .figure{position:absolute;top:41%;left:0;width:100%;display:grid;justify-items:center;line-height:1}
 .grand .figure{top:49%}
 .grand.finished[data-stage=maximum] .figure{top:48.5%;animation:quake .44s ease-out}
 strong{font:italic 900 10cqw/.98 var(--display);letter-spacing:-.025em;white-space:nowrap;font-variant-numeric:tabular-nums;paint-order:stroke fill;-webkit-text-stroke:.11em #060304;text-shadow:.03em .05em #090507,.044em .073em #f90920}
 .figure strong{font-size:min(var(--size),calc(120cqw / var(--digits)))}
 .finished.grand strong{animation:lock .45s ease-out}
 .finished.grand[data-stage=maximum] strong{
   color:#fff8e8;font-size:min(14cqw,calc(164cqw / var(--digits)));
   text-shadow:.03em .05em #000,.043em .067em #ff001c,.066em .086em #120202;
   animation:impact .59s cubic-bezier(.13,.78,.23,1) both;
 }
 .finished.grand[data-stage=maximum] .caption{margin-top:.5em}
 .finished.grand[data-stage=maximum] :is(.caption,small){animation:reveal .32s .2s ease-out both}
 small,.caption,h2{position:relative;isolation:isolate;padding:.15em .85em .25em;letter-spacing:.025em;font:800 1.55cqw/1 var(--display);margin-top:.28em}
 .caption{font-size:1.95cqw}
 small:before,.caption:before,h2:before{content:'';position:absolute;inset:0;z-index:-1;background:#060203;clip-path:polygon(3% 6%,100% 0,97% 40%,100% 90%,0 100%,4% 64%,0 34%)}
 h2{position:absolute;top:28%;left:50%;transform:translateX(-50%) rotate(-4deg);font:italic 900 4.4cqw/1 var(--display);white-space:nowrap;color:#050102;margin:0}
 h2:before{background:#fff5df}
 @keyframes slam{from{transform:translate(-50%,12%) scale(1.65) rotate(-9deg);opacity:0}65%{transform:translate(-50%,0) scale(.91)}}
 @keyframes unfurl{from{transform:translate(-50%,9%) scale(.28,.71);opacity:0}70%{transform:translate(-50%,-2%) scale(1.09,.94)}}
 @keyframes slice{from{transform:translate(-65%,13%) rotate(-12deg);clip-path:inset(0 100% 0 0)}70%{clip-path:inset(0)}}
 @keyframes drawIn{from{transform:translateX(-50%)}70%{transform:translate(-50%,5%) scale(.84)}to{transform:translate(-50%,42%) scale(.18);opacity:0}}
 @keyframes coronation{from{transform:translate(-50%,19%) scale(.23) rotate(-9deg)}33%{transform:translate(-50%,3%) scale(1.15) rotate(2deg)}60%{transform:translate(-50%,0) scale(.96)}}
 @keyframes impact{from{transform:scale(.67) rotate(-3deg)}32%{transform:scale(1.1) rotate(-1deg)}63%{transform:scale(.98)}to{transform:scale(1)}}
 @keyframes quake{24%{transform:translate(0,1.6cqh)}32%{transform:translate(-.5cqw,-.8cqh)}48%{transform:translate(.4cqw,.55cqh)}70%{transform:translate(-.2cqw,-.18cqh)}}
 @keyframes reveal{from{transform:translateY(50%);opacity:0}}
 @keyframes lock{from{transform:scale(1.16)}55%{transform:scale(.98)}}
 @keyframes cut{0%{transform:translateX(-105%) rotate(-8deg)}45%{transform:translateX(0) rotate(-8deg)}100%{transform:translateX(106%) rotate(-8deg)}}
 @keyframes out{to{opacity:0;transform:scale(1.04)}}
 /* Leave the performer visible to the left of the award on wide screens. */
 @media(orientation:landscape){
   .grand .art{left:61%}
   .grand .figure{left:22%;width:78%}
   .grand .figure strong{font-size:min(11cqw,calc(128cqw / var(--digits)))}
   .grand.finished[data-stage=maximum] strong{font-size:min(12.5cqw,calc(141cqw / var(--digits)))}
   .grand .maximum.live{width:61%;max-height:43%}
 }
 @media(orientation:portrait){
   .grand .art{left:50%;max-height:32%}
   .grand .art.maximum.live{max-height:33%;width:91%}

   .grand,.award{--size:17cqw}
   .art.big.live{width:83%}.art.mega.live{width:92%}.art.epic.live,.art.maximum.live{width:99%}
   .grand .figure,.grand[data-stage=maximum] .figure{top:50%}
   .finished.grand[data-stage=maximum] strong{font-size:min(20cqw,calc(176cqw / var(--digits)))}
   .finished.grand[data-stage=maximum] .figure{top:49%}
   .figure strong{font-size:min(17cqw,calc(172cqw / var(--digits)))}
   .caption{font-size:4.8cqw}small{font-size:4cqw}
   h2{top:32%;font-size:8cqw}
   .award:before{background:#000b}
 }
 @media(prefers-reduced-motion:reduce){.award,.award *{animation:none!important;transition:none!important}.cut{display:none}}
 .receipt:before{background:radial-gradient(ellipse at 50% 45%,#020202ed 15%,#06010190 45%,transparent 73%)}
 .receipt:after{content:'';position:absolute;inset:34% 19% 35%;z-index:-1;transform:rotate(-3deg);background:#ff0521;clip-path:polygon(4% 24%,27% 14%,15% 15%,91% 4%,84% 13%,100% 8%,94% 30%,96% 23%,91% 50%,97% 39%,92% 69%,98% 66%,85% 78%,91% 75%,32% 96%,39% 86%,0 97%,8% 70%,1% 81%,5% 57%,0 59%,7% 34%);animation:drag .38s cubic-bezier(.25,.92,.32,1.12) both}
 .receipt strong{text-shadow:.03em .055em #070406}
 .receipt .partial{margin-top:.35em}
 .receipt .figure strong{font-size:min(8.2cqw,calc(94cqw / var(--digits)))}
 .proof{position:absolute;top:7%;left:50%;transform:translateX(-50%) rotate(-3deg);display:flex;align-items:center;gap:1cqw;font:italic 900 4.9cqw/1 var(--display);white-space:nowrap;text-shadow:.15em .1em black;animation:proof .34s ease-out}
 .proof .sprite{width:11cqw;height:11cqw}
 .receipt h2{top:29%;font-size:3.2cqw}
 .receipt .figure{top:42%}
 .receipt .figure small{font-size:2.4cqw}
 .receipt .figure .partial{font-size:1.7cqw;color:#e6dbd0}
 @keyframes drag{from{transform:translateX(-18%) rotate(-9deg) scaleX(.1);opacity:0}to{transform:rotate(-3deg);opacity:1}}
 @keyframes proof{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
 @media(orientation:portrait){
   .receipt:after{inset:38% -6% 43%}
   .receipt .figure strong{font-size:min(16cqw,calc(157cqw / var(--digits)))}
   .proof{top:22%;font-size:8.4cqw}.proof .sprite{width:18cqw;height:18cqw}
   .receipt h2{top:34%;font-size:5.7cqw}.receipt .figure{top:44%}
   .receipt .figure small{font-size:5cqw}.receipt .figure .partial{font-size:3.9cqw}
 }
</style>
