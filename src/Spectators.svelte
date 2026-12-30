<script lang="ts">
 import {onMount} from 'svelte'
 import {mountAudience} from './audience'
 import outlines from '../artwork/audience/walls.json'
 let {hall='/sprites/auditorium.webp',guests='/sprites/guests.webp'}:{hall?:string,guests?:string}=$props()
 let audience:HTMLDivElement
 onMount(()=>{
   let stop:(()=>void)|undefined,closed=false
   mountAudience(audience,guests).then(dispose=>{
     if(closed)dispose()
     else stop=dispose
   }).catch(error=>console.error('Audience failed to load',error))
   return ()=>{closed=true;stop?.()}
 })
 const candles=[
   [110,63],[117,60],[125,68],[111,157],[117,152],[125,161],[109,239],[117,233],[125,239],
   [595,65],[603,59],[611,62],[595,159],[603,152],[610,158],[595,238],[603,233],[611,238]
 ]
</script>

<svg class="architecture" viewBox="0 0 720 405" preserveAspectRatio="none" aria-hidden="true">
 <defs>
   <image id="hall" href={hall} width="720" height="405" preserveAspectRatio="none"/>
   <clipPath id="seat-windows" clipPathUnits="objectBoundingBox">
     <path transform="scale({1/720} {1/405})" d={outlines.join(' ')}/>
   </clipPath>
 </defs>
 <use href="#hall" transform="scale(1 .96)"/>
 <svg y="344" width="720" height="61" viewBox="0 358.33 720 46.67" preserveAspectRatio="none">
   <use href="#hall"/>
 </svg>
</svg>
<div class="company" bind:this={audience} aria-hidden="true"></div>
<svg class="illumination" viewBox="0 0 720 405" preserveAspectRatio="none" aria-hidden="true">
 <defs>
   <radialGradient id="candle">
     <stop stop-color="#ffcf8d" stop-opacity=".8"/><stop offset=".24" stop-color="#f68739" stop-opacity=".4"/><stop offset="1" stop-color="#ed270b" stop-opacity="0"/>
   </radialGradient>
   <linearGradient id="pit-shadow" x1="0" y1="0" x2="0" y2="1">
     <stop stop-color="#07111b" stop-opacity="0"/>
     <stop offset=".18" stop-color="#07111b" stop-opacity=".32"/>
     <stop offset=".54" stop-color="#171224" stop-opacity=".04"/>
     <stop offset="1" stop-color="#050309" stop-opacity=".76"/>
   </linearGradient>
 </defs>
 <g transform="scale(1 .96)">
   <path d={outlines.slice(0,2).join(' ')} fill="url(#pit-shadow)"/>
   <!-- Keep each distant group behind its actual columns and lights. -->
   <clipPath id="sconces">
     <path d="M159 142L166 146V173L159 175Z M154 156H171V177H154Z M552 144L560 141V176H552Z M546 157H565V176H546Z"/>
   </clipPath>
   <use href="#hall" clip-path="url(#sconces)"/>
   {#each candles as c,i}
     <g transform={'translate('+c.join(' ')+')'} style:--delay={-i*1.43+'s'} style:--period={1.8+(i%5)*.23+'s'}>
       <circle class="flame" r="12" fill="url(#candle)"/>
       <path class="wick" d="M0 1C-2 0 0-2 0-4C2-1 1 1 0 1" fill="#ffd08b"/>
     </g>
   {/each}
 </g>
</svg>

<style>
 .architecture,.illumination,.company{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
 .company{height:96%;clip-path:url(#seat-windows);filter:brightness(.89) saturate(.9);transition:filter 1s}
 .company :global(canvas){display:block;width:100%;height:100%}
 :global(.free) .company{filter:brightness(1.07)}
 .flame{animation:flicker var(--period) var(--delay) ease-in-out infinite;mix-blend-mode:screen}
 .wick{animation:wick var(--period) var(--delay) ease-in-out infinite;opacity:.8}
 @keyframes wick{0%,100%{transform:rotate(-6deg) scaleY(.76)}38%,64%{transform:rotate(10deg) scaleY(1.13)}53%{transform:rotate(-17deg) scaleY(.62)}}
 @keyframes flicker{0%,53%,59%,100%{opacity:.4}42%,55%,66%{opacity:.85}}
 @media(prefers-reduced-motion:reduce){.flame,.wick{animation:none}.company{transition:none}}
</style>
