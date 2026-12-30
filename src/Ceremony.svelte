<script lang="ts">
 import {onMount,untrack} from 'svelte'
 import {bloodWash} from './bloodWash'
 let {spins,superMode,quick,playCue,covered,done}:{
   spins:number,superMode:boolean,quick:boolean,
   playCue:(action:'awaken'|'strike'|'reveal'|'depart',superMode:boolean,quick:boolean)=>void,covered:()=>void,done:()=>void
 }=$props()
 let phase=$state(0)
 const fast=untrack(()=>quick)
 const scale=fast?.6:1
 onMount(()=>{
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
   const times=[0,550,1100,3100,4020]
   const cues=['awaken','strike','reveal','depart'] as const
   let index=-1,frame=0,switched=false
   let wash:ReturnType<typeof bloodWash>|undefined
   const start=performance.now()
   function advance(now:number){
     const time=(now-start)/scale
     const next=time>=times[3]?3:time>=times[2]?2:time>=times[1]?1:0
     if(index!==next){
       index=next
       phase=next
       playCue(cues[next],superMode,fast)
     }
     if(next===3){
       wash??=bloodWash(superMode)
       // A slow frame can skip the hold. Always present one fully opaque
       // frame before the new board is allowed to show through.
       if(!switched&&time>=3500){
         wash.draw(400)
         switched=true
         phase=4
         covered()
       }else if(time>=times[4]){
         done()
         return
       }else wash.draw(time-times[3])
     }
     frame=requestAnimationFrame(advance)
   }
   if(reduced){
     phase=2;playCue('reveal',superMode,fast)
     const timer=setTimeout(()=>{covered();done()},fast?1450:2600)
     return ()=>clearTimeout(timer)
   }
   advance(start)
   return ()=>{cancelAnimationFrame(frame);wash?.destroy()}
 })
</script>

<div class={['ceremony',{royal:superMode,breaking:phase>=3}]} data-phase={phase} style:--pace={scale}
 role="status" aria-label={(superMode?'Super':'Regular')+' bonus, '+spins+' free spins with sticky Wilds'+(superMode?', remove low symbols':'')}>
 {#if phase<4}
 {#if phase>=1}
   <div class="fallout" aria-hidden="true">
     {#each Array(28) as _,i}
      <i style:left={19+(i*59%63)+'%'} style:top={14+(i*47%32)+'%'} style:--x={(i%2?-1:1)*(4+i*9%21)+'cqw'} style:--wait={i%7*40+'ms'}></i>
     {/each}
   </div>
 {/if}
 <div class="emblem">
   <img src="/sprites/seal-reveal.webp" alt="" class={{visible:phase>=1}}/>
   {#if phase>=2}
     <div class="numbers">
       <b>{spins}</b>
       <span>{superMode?'Banish low symbols':'Sticky Wilds'}</span>
     </div>
     <div class="tier">{superMode?'Super':'Regular'} Bonus</div>
   {/if}
 </div>
 {/if}
</div>
<style>
 .ceremony{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden;isolation:isolate}
 .ceremony:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 51% 44%,#0b0001ee,#0a0002b0 34%,transparent 71%);animation:veil calc(.58s * var(--pace)) both}
 .emblem{width:min(52cqw,94cqh);position:absolute;left:54%;top:42%;transform:translate(-50%,-50%);aspect-ratio:1.5;container-type:inline-size}
 img{width:100%;display:block;visibility:hidden;filter:drop-shadow(0 4px 3px #000)}
 img.visible{visibility:visible;animation:stamp calc(.58s * var(--pace)) cubic-bezier(.18,.82,.23,1.18) both}
 .numbers{position:absolute;inset:24% 29% 34%;display:flex;align-items:center;justify-content:center;flex-direction:column;transform:rotate(-5deg);animation:number calc(.48s * var(--pace)) cubic-bezier(.2,.86,.31,1.22) both}
 b{font:italic 900 24cqw/.84 var(--display);padding-right:2cqw;color:#fff5e0;paint-order:stroke fill;-webkit-text-stroke:1.6cqw #080201;text-shadow:.8cqw 1.1cqw black}
 span,.tier{background:var(--cream);color:#080405;text-transform:uppercase;font:italic 900 4.2cqw/1 var(--display);padding:.55cqw 2.4cqw 1cqw;clip-path:polygon(2% 8%,98% 0,96% 14%,100% 16%,95% 94%,0 100%,3% 77%,0 71%);white-space:nowrap}
 span{background:#080301;color:var(--cream);margin-top:1cqw;font-size:3.6cqw}
 .tier{position:absolute;top:99%;left:50%;transform:translateX(-50%) rotate(-3deg);font-size:4.5cqw;padding-inline:4cqw}
 .royal .tier{background:var(--red)}
 .royal span{background:#fff5de;color:black}
 .fallout{position:absolute;inset:0;overflow:hidden}
 .fallout i{position:absolute;width:.72cqw;height:1.32cqw;clip-path:polygon(50% 0,100% 45%,52% 100%,0 55%);background:var(--cream);animation:scatter calc(2.1s * var(--pace)) var(--wait) ease-out both}
 .fallout i:nth-child(3n){background:#fc001a}
 @keyframes scatter{0%{transform:scale(.1);opacity:0}26%{opacity:1;transform:translate(calc(var(--x)*.7),-10cqw) rotate(98deg)}100%{opacity:0;transform:translate(var(--x),32cqw) rotate(340deg)}}
 .ceremony:not(.breaking){mask-image:radial-gradient(ellipse 48% 58% at 52% 40%,black 65%,transparent 96%)}
 .ceremony[data-phase="4"]:before{display:none}
 @keyframes veil{from{opacity:0}}
 @keyframes stamp{0%{opacity:0;transform:scale(.23) rotate(12deg);clip-path:circle(8%)}70%{transform:scale(1.05) rotate(-2deg);clip-path:circle(80%)}100%{transform:none;clip-path:circle(80%)}}
 @keyframes number{from{transform:scale(2.6) rotate(10deg);opacity:0}}
 @media(orientation:portrait){.emblem{width:98cqw;top:44%;left:50%}.tier{font-size:6cqw}.numbers span{font-size:4.2cqw}}
 @media(orientation:portrait){.ceremony:not(.breaking){mask-image:linear-gradient(transparent 6%,black 26% 61%,transparent 75%)}}
 @media(prefers-reduced-motion:reduce){.fallout{opacity:.65}}
</style>
