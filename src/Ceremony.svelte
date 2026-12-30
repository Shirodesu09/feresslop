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
   <div class="origin" aria-hidden="true">
     <div class="seal"><i class="sprite s10"></i></div>
     {#if phase>=1}
       <div class="halo"></div>
       <div class="flash"></div>
       {#each Array(38) as _,i}
         <div class="ray" style:--a={(i*137.51)+'deg'} style:--reach={(25+(i*37%29))+'cqw'} style:--delay={(i%6*34)+'ms'}>
           <i></i>
         </div>
       {/each}
     {/if}
   </div>
   <div class="emblem">
    <div class={['plaque',{open:phase>=1}]}>
     <img src="/sprites/seal-reveal.webp" alt=""/>
     {#if phase>=1}
       <i class="shine"></i>
       <div class="tier">{superMode?'Super':'Regular'} Bonus</div>
       {#each [[49.6,15],[19.5,27],[86,49],[68,79],[9,65],[52,82]] as pos,i}
        <i class="star" style:left={pos[0]+'%'} style:top={pos[1]+'%'} style:--delay={i*267+'ms'}></i>
       {/each}
     {/if}
     {#if phase>=2}
       <div class="numbers"><b>{spins}</b><span>Free Spins</span></div>
       <div class="rule">{superMode?'Sticky Wilds · Banish low symbols':'Sticky Wilds'}</div>
     {/if}
    </div>
   </div>
 {/if}
</div>

<style>
 .ceremony{position:absolute;inset:0;pointer-events:none;z-index:4;overflow:hidden;isolation:isolate;--glow:#af092b;--gold:#f3eee1}
 .ceremony:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 52% 47%,#270307c9,#080208b0 58%,#07020886);animation:veil calc(.76s * var(--pace)) both}
 .ceremony[data-phase="4"]:before{display:none}
 .royal{--glow:#ff061d;--gold:#ffe7ca}
 .origin{position:absolute;left:54%;top:42%;width:0;height:0}
 .seal{position:absolute;translate:-50% -50%;width:min(14cqw,23cqh);aspect-ratio:1;filter:drop-shadow(0 0 1.4cqw var(--glow));animation:offer calc(.55s * var(--pace)) both}
 .seal i{width:100%;height:100%}
 .ceremony:not([data-phase="0"]) .seal{opacity:0;transition:opacity calc(.12s * var(--pace))}
 .halo,.flash{position:absolute;translate:-50% -50%;border-radius:50%;aspect-ratio:1}
 .halo{width:89cqw;background:repeating-conic-gradient(from 0deg,#ffdf961c 0deg,transparent 3deg 9deg,#fb183824 10deg 11deg,transparent 14deg 22deg);mask-image:radial-gradient(black 24%,transparent 67%);animation:light calc(3s * var(--pace)) both}
 .flash{width:54cqw;background:radial-gradient(ellipse,#fff3cd,#ffc467aa 9%,var(--glow) 26%,transparent 67%);animation:blast calc(.72s * var(--pace)) both}
 .ray{position:absolute;transform:rotate(var(--a))}
 .ray i{display:block;width:.64cqw;height:1.2cqw;background:linear-gradient(110deg,#fff9c4 23%,#e39831 41%,#fffddf 64%,#984108 65%);clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);animation:shard calc(2.05s * var(--pace)) calc(var(--delay) * var(--pace)) cubic-bezier(.13,.69,.27,1) both}
 .ray:nth-child(3n) i{background:linear-gradient(90deg,#88000b,#ff4759,#ad0006)}
 .emblem{width:min(61cqw,115cqh);position:absolute;left:50%;top:46%;translate:-50% -50%;aspect-ratio:1.5;container-type:inline-size}
 .plaque{position:absolute;inset:0;visibility:hidden;filter:drop-shadow(0 1.4cqw 1.2cqw #030102)}
 img{display:block;width:100%}
 .open{visibility:visible;animation:unfold calc(.64s * var(--pace)) cubic-bezier(.21,.7,.18,1) both}
 .breaking .emblem{animation:withdraw calc(.4s * var(--pace)) cubic-bezier(.62,0,.87,.36) both}
 .tier,.numbers,.rule{position:absolute;left:0;width:100%;display:flex;align-items:center;justify-content:center;text-transform:uppercase;white-space:nowrap}
 .tier{top:34.5%;height:10%;font:900 4.3cqw/1 'Cinzel',serif;letter-spacing:.065em;color:var(--gold);text-shadow:0 .25cqw #720800;animation:engrave calc(.46s * var(--pace)) calc(.17s * var(--pace)) both}
 .tier:before,.tier:after{content:'';height:.12cqw;width:6cqw;background:linear-gradient(90deg,transparent,#ffcd6d);margin:0 1.7cqw}
 .tier:after{transform:rotate(180deg)}
 .numbers{top:44%;height:20%;gap:1.6cqw;filter:drop-shadow(0 .48cqw 0 #630714) drop-shadow(0 .28cqw .27cqw black);animation:land calc(.45s * var(--pace)) cubic-bezier(.17,.77,.23,1.1) both}
 .numbers b,.numbers span{background:linear-gradient(#fcf4db 18%,#fffef9 37%,#d6dae5 52%,#8a8391 55%,#f7eee5 76%);background-clip:text;color:transparent}
 .numbers b{font:900 15cqw/1 'Barlow Condensed',sans-serif;letter-spacing:.012em}
 .numbers span{font:900 6.7cqw/1.28 'Cinzel',serif;letter-spacing:-.045em;padding-top:.68cqw}
 .rule{top:64%;height:7%;color:#fff5dd;font:600 3cqw/1 var(--display);letter-spacing:.095em;animation:engrave calc(.38s * var(--pace)) calc(.14s * var(--pace)) both}
 .shine{position:absolute;inset:0;mask:url(/sprites/seal-reveal.webp) center / contain no-repeat;background:linear-gradient(108deg,transparent 40%,#ffecae44 49%,transparent 56%) 100% 0/280% 100%;animation:sweep calc(1.25s * var(--pace)) calc(.37s * var(--pace)) both}
 .star{position:absolute;width:6%;aspect-ratio:1;translate:-50% -50%;background:#fffad9;clip-path:polygon(50% 0,56% 43%,100% 50%,56% 57%,50% 100%,44% 57%,0 50%,44% 43%);animation:glint calc(.74s * var(--pace)) calc((.48s + var(--delay)) * var(--pace)) both}
 @keyframes offer{0%{transform:scale(.14) rotate(-66deg);opacity:0}65%{transform:scale(1.1) rotate(5deg)}100%{transform:scale(.89)}}
 @keyframes veil{from{opacity:0}}
 @keyframes blast{from{transform:scale(.12)}to{opacity:0;transform:scale(1.42)}}
 @keyframes light{0%{opacity:0}18%{opacity:1}100%{transform:rotate(27deg);opacity:.48}}
 @keyframes shard{0%{transform:translateX(4cqw) rotate(0deg);opacity:0}16%{opacity:1}100%{transform:translateX(var(--reach)) rotate(425deg);opacity:0}}
 @keyframes unfold{0%{transform:translate(6%,-8%) scale(.22);clip-path:inset(0 43%);opacity:0}35%{clip-path:inset(0 16%);opacity:1}72%{transform:scale(1.055);clip-path:inset(0)}100%{transform:none;clip-path:inset(0)}}
 @keyframes land{0%{transform:scale(1.55);opacity:0}65%{transform:scale(.95)}100%{transform:none}}
 @keyframes engrave{from{opacity:0;transform:translateY(35%)}}
 @keyframes glint{0%,100%{opacity:0;transform:rotate(-28deg) scale(.08)}42%{opacity:1;transform:scale(1)}}
 @keyframes sweep{from{background-position:100% 0}to{background-position:0 0}}
 @keyframes withdraw{to{transform:scale(.84) translateY(12%);opacity:0}}
 @media(orientation:portrait){.origin{left:50%;top:44%}.emblem{width:99cqw;top:45%}.seal{width:30cqw}.rule{font-size:3.25cqw}.halo{width:165cqw}}
 @media(prefers-reduced-motion:reduce){.ceremony *,.ceremony:before{animation:none!important;transition:none!important}.origin,.shine,.star{display:none}}
</style>
