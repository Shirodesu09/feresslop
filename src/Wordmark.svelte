<script lang="ts">
 import {onMount} from 'svelte'
 import type {Cast} from './cast'
 import type {ReelCue} from './reactions'
 import Spectators from './Spectators.svelte'
 import {mountPerformer} from './performer'
 let {free,shot,reveal,gathering,playing,cue,column,win}:{
   free:boolean,reveal:number,shot:Cast|undefined,gathering:boolean,playing:boolean,cue:ReelCue|undefined,column:number,win:boolean
 }=$props()
 let performer:HTMLDivElement,hand:HTMLSpanElement
 let fallback=$state(false),invitation=$state(0)
 onMount(()=>{
   let dispose:(()=>void)|undefined,closed=false
   mountPerformer(performer,hand,()=>({free,shot,reveal,gathering,playing,cue,column,win,invitation})).then(stop=>{
     if(closed)stop();else dispose=stop
   }).catch(()=>fallback=true)
   return ()=>{closed=true;dispose?.()}
 })
</script>

<div class="print" aria-hidden="true">
  <div class="house"><Spectators/></div>
  <div class="shadows"></div>
  <div class="haze"></div>
  <div class="lights"></div>
  <div class="footlights"></div>
  <div class="contact"></div>
  <div class="confetti">
   {#each Array(23) as _,i}
    <i style:left={(i*37)%101+'%'} style:animation-delay={-i*2.27+'s'} style:animation-duration={7+i%7+'s'}></i>
   {/each}
  </div>
</div>
  <div class={['performer',{fallback}]} aria-hidden="true" data-reaction={cue?.kind} data-reel={column>=0?column+1:undefined} bind:this={performer}>
   <span class="hand" bind:this={hand}></span>
  </div>
{#if !playing&&!fallback}
  <button class="summon" aria-label="Summon a blood moth" onclick={()=>invitation++}></button>
{/if}
<h1 class="screen-reader">Masque of Blood · 576 ways</h1>
<style>
 .print,.print div{position:absolute;inset:0;pointer-events:none}
 .print{isolation:isolate;overflow:hidden;z-index:-1;background:#070503}
 .house{filter:saturate(.75) brightness(1.21);transition:filter .9s,transform 2s ease-out;transform-origin:63% 56%}
 .shadows{background:linear-gradient(108deg,#18091a88,transparent 43%,#10061542),linear-gradient(180deg,#09041024 0%,transparent 24%,#160d252e 74%,#0f070a55);mix-blend-mode:screen}
 .haze{background:radial-gradient(ellipse at 21% 38%,#1913262e,transparent 34%),linear-gradient(0deg,#1e080e00 0%,#8b142238 24%,transparent 45%);opacity:.8;transition:opacity 1.2s}
 .lights{background:radial-gradient(ellipse at 17% 59%,#ede0db25,transparent 24%),radial-gradient(ellipse at 93% 73%,#f454270e,transparent 26%),linear-gradient(108deg,transparent 16%,#ebd2ae12 21%,transparent 25%);mix-blend-mode:screen;animation:flame 9s ease-in-out infinite alternate}
 .footlights{background:radial-gradient(ellipse at 16% 86%,#d3162830,transparent 21%),linear-gradient(transparent 72%,#0003 82%,#030205e0 100%)}
 .print .contact{inset:auto auto 5% 0;width:29%;height:10%;background:radial-gradient(ellipse,#080102ee 14%,#080102a8 36%,transparent 69%);transform:rotate(-3deg)}
 .performer{position:absolute;pointer-events:none;z-index:-1;left:.2%;width:28.5%;top:11%;height:81%;right:auto;bottom:auto;filter:drop-shadow(.24cqw .35cqw .38cqw #000);transform-origin:50% 95%}
 .performer :global(canvas){width:100%;height:100%;display:block}
 .performer.fallback{background:url(/sprites/hostess.webp) center 80% / 88.28% 91.43% no-repeat}
 :global(.celebrating) .performer{
   z-index:3;transform:translateX(1.5%) scale(1.08);filter:drop-shadow(0 0 1.5cqw #59020d);
 }
 .performer{transition:transform .46s cubic-bezier(.17,.8,.29,1)}
 @media(orientation:portrait){
   :global(.celebrating) .performer{
     transform-origin:50% 0;transform:translate(9%,1%) scale(1.38);
     mask-image:linear-gradient(#000 56%,transparent 88%);
   }
 }
 .hand{position:absolute;inset:0;pointer-events:none;transform:translate(82%,22%)}
 .summon{position:absolute;left:4%;top:18%;width:20%;height:60%;border-radius:45%;pointer-events:auto}
 .summon:enabled:is(:hover,:active){filter:none;transform:none}
 @media(orientation:portrait){.summon{left:5%;top:6%;width:min(17dvh,40%);height:22%}}
 @media(prefers-reduced-motion:reduce){.summon{display:none}}
 .confetti i{position:absolute;top:-3%;width:.34cqw;height:.65cqw;background:#ef001c;clip-path:polygon(50% 0,100% 59%,48% 100%,0 30%);animation:fall 9s linear infinite}
 .confetti i:nth-child(even){background:#fcf0cf}
 :global(.free) .house{filter:saturate(1.14) brightness(1.45);transform:scale(1.035)}
 :global(.free) .haze{background:linear-gradient(125deg,#e00015a1,#bb002baa 50%,#ff0920aa);mix-blend-mode:multiply;opacity:.95}
 :global(.free) .lights{background:radial-gradient(ellipse at 15% 43%,#ff071955,transparent 33%),radial-gradient(ellipse at 85% 64%,#fd001c55,transparent 30%)}
 :global(.free) .performer{filter:drop-shadow(.4cqw 0 1cqw #f40727aa)}
 :global(.marking) .performer,:global(.entering) .performer{filter:drop-shadow(.5cqw 0 1.4cqw #ff0019)}
 @keyframes flame{0%,44%{opacity:.5}53%{opacity:.74}62%{opacity:.56}100%{opacity:1}}
 @keyframes fall{0%{transform:translate(0,0);opacity:0}20%,64%{opacity:.75}55%{transform:translate(2cqw,45cqh) rotate(220deg)}100%{transform:translate(-2cqw,98cqh) rotate(570deg);opacity:0}}
 @media(orientation:portrait){
  .performer{top:2%;height:29.5%;width:20.35dvh;left:2%}
  .house{height:48%;width:auto;right:-7%;left:auto;aspect-ratio:1.5;mask-image:linear-gradient(black 80%,transparent)}
  .print{background:linear-gradient(180deg,transparent 28%,#120815 52%,#050204ad 100%),url('/sprites/auditorium.webp') 45% 90%/auto 80% no-repeat}
  .print .contact{width:40%;height:4%;bottom:auto;top:29%}
  .lights{background:radial-gradient(ellipse at 21% 21%,#ebd2ae3a,transparent 29%)}
  .footlights{background:linear-gradient(transparent 60%,#0009 78%,#030206d9 94%)}
  .confetti i{width:.8cqw;height:1.4cqw}
 }
 @media(orientation:portrait) and (min-aspect-ratio:2/3){.house{width:110%;aspect-ratio:auto}.print .contact{top:27%}.performer{height:27.5%;width:19dvh;left:3%}}
 @media(prefers-reduced-motion:reduce){.lights,.confetti i{animation:none}.house{transition:none}.confetti{display:none}}
</style>
