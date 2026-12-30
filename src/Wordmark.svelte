<script lang="ts">
 import {onMount} from 'svelte'
 import type {Cast} from './cast'
 import type {ReelCue} from './reactions'
 import Spectators from './Spectators.svelte'
 import Platform from './Platform.svelte'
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
   }).catch(error=>{console.error('Performer failed to load',error);fallback=true})
   return ()=>{closed=true;dispose?.()}
 })
</script>

<div class="print" aria-hidden="true">
  <div class="house"><Spectators/></div>
  <div class="shadows"></div>
  <div class="haze"></div>
  <div class="lights"></div>
  <div class="footlights"></div>
  <div class="confetti">
   {#each Array(23) as _,i}
    <i style:left={(i*37)%101+'%'} style:animation-delay={-i*2.27+'s'} style:animation-duration={7+i%7+'s'}></i>
   {/each}
  </div>
</div>
  <div class={['performer',{fallback}]} aria-hidden="true" data-reaction={cue?.kind} data-reel={column>=0?column+1:undefined} bind:this={performer}>
   <Platform/>
   <span class="hand" bind:this={hand}></span>
  </div>
{#if !playing&&!fallback}
  <button class="summon" aria-label="Summon a blood moth" onclick={()=>invitation++}></button>
{/if}
<h1 class="screen-reader">Masque of Blood · 576 ways</h1>
<style>
 .print,.print div{position:absolute;inset:0;pointer-events:none}
 .print{isolation:isolate;overflow:hidden;z-index:-1;background:#070503}
 .house{filter:brightness(.92);transition:filter .9s,transform 2s ease-out;transform-origin:63% 56%}
 .shadows{background:linear-gradient(90deg,#0b020943,transparent 28%,transparent 80%,#09020825),radial-gradient(ellipse 17% 50% at 12% 51%,#0803079c,transparent),linear-gradient(#02061038,transparent 16%,transparent 72%,#0303086e)}
 .haze{background:radial-gradient(ellipse 31% 19% at 23% 73%,#236c993b,transparent),linear-gradient(180deg,transparent 54%,#121d361c 70%,transparent 85%);opacity:.8;transition:opacity 1.2s}
 .lights{background:radial-gradient(ellipse 11% 35% at 13% 40%,#ff322528,transparent),linear-gradient(116deg,transparent 17%,#77c6ff1c 22%,transparent 26%),radial-gradient(ellipse 15% 27% at 98% 63%,#ff631c14,transparent);mix-blend-mode:screen;animation:flame 9s ease-in-out infinite alternate}
 .footlights{background:radial-gradient(ellipse at 13% 89%,#da102629,transparent 21%),linear-gradient(transparent 75%,#03020642 84%,#030206b8 100%)}
 /* Preserve the Spine canvas ratio. Its transparent left gutter lets the
    train sit near the edge without narrowing her face on taller screens. */
 .performer{position:absolute;pointer-events:none;z-index:-1;left:-1.55%;width:min(56.5cqh,33cqw);aspect-ratio:1280/1854;bottom:5.8%;transform-origin:40% 94%}
 .performer :global(canvas){position:relative;z-index:1;width:100%;height:100%;display:block;filter:drop-shadow(.15cqw .12cqw .24cqw #000);transform-origin:40% 94%;transition:transform .46s cubic-bezier(.17,.8,.29,1)}
 .performer.fallback:after{content:'';position:absolute;inset:0;background:url(/sprites/arlequina-still.webp) center / 100% 100% no-repeat}
 :global(.celebrating) .performer{z-index:3}
 /* Keep the dais on the floor. The award close-up pivots at the soles. */
 :global(.celebrating) .performer :global(canvas){transform:scale(1.055)}
 @media(orientation:portrait){
   :global(.celebrating) .performer :global(canvas){transform:scale(1.045)}
 }
 .hand{position:absolute;inset:0;pointer-events:none;transform:translate(82%,22%)}
 .summon{position:absolute;left:4%;top:18%;width:20%;height:60%;border-radius:45%;pointer-events:auto}
 .summon:enabled:is(:hover,:active){filter:none;transform:none}
 @media(orientation:portrait){.summon{left:5%;top:6%;width:min(17dvh,40%);height:22%}}
 @media(prefers-reduced-motion:reduce){.summon{display:none}}
 .confetti i{position:absolute;top:-3%;width:.34cqw;height:.65cqw;background:#ef001c;clip-path:polygon(50% 0,100% 59%,48% 100%,0 30%);animation:fall 9s linear infinite}
 .confetti i:nth-child(even){background:#fcf0cf}
 :global(.free) .house{filter:saturate(1.18) brightness(1.22);transform:scale(1.02);transform-origin:50% 83%}
 :global(.free) .haze{background:linear-gradient(125deg,#e0001577,#bb002b99 50%,#ff092088);mix-blend-mode:multiply;opacity:.95}
 :global(.free) .lights{background:radial-gradient(ellipse at 15% 43%,#ff071955,transparent 33%),radial-gradient(ellipse at 85% 64%,#fd001c55,transparent 30%)}
 :global(.free) .performer :global(canvas){filter:drop-shadow(.4cqw 0 1cqw #f4072780)}
 :global(.marking) .performer,:global(.entering) .performer{z-index:1}
 :global(.marking) .performer :global(canvas),:global(.entering) .performer :global(canvas){filter:drop-shadow(.45cqw 0 1.2cqw #ff0019bb)}
 @keyframes flame{0%,44%{opacity:.5}53%{opacity:.74}62%{opacity:.56}100%{opacity:1}}
 @keyframes fall{0%{transform:translate(0,0);opacity:0}20%,64%{opacity:.75}55%{transform:translate(2cqw,45cqh) rotate(220deg)}100%{transform:translate(-2cqw,98cqh) rotate(570deg);opacity:0}}
 @media(orientation:portrait){
  .performer{top:2%;bottom:auto;height:29.5%;width:auto;left:2%}
  .print .house{height:34%;width:100%;mask-image:linear-gradient(black 87%,transparent)}
  .print{background:radial-gradient(ellipse at 5% 58%,#4809144d,transparent 34%),radial-gradient(ellipse at 94% 59%,#3a06154d,transparent 37%),linear-gradient(#070611 28%,#100b17 48%,#08050b 73%,#040206)}
  .lights{background:radial-gradient(ellipse at 21% 21%,#ebd2ae3a,transparent 29%)}
  .footlights{background:linear-gradient(transparent 60%,#0006 78%,#030206d9 94%)}
  .confetti i{width:.8cqw;height:1.4cqw}
 }
 @media(orientation:portrait) and (min-aspect-ratio:2/3){.print .house{height:31.5%}.performer{height:27.5%;left:3%}}
 @media(orientation:landscape) and (max-width:850px){.performer{bottom:7.7%}}
 @media(prefers-reduced-motion:reduce){.lights,.confetti i{animation:none}.house,.performer :global(canvas){transition:none}.confetti{display:none}:global(.celebrating) .performer :global(canvas){transform:none}}
</style>

