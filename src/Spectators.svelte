<script lang="ts">
 import {onMount} from 'svelte'
 import {createAudience,page} from './audience'
 // Share one atlas between all 35 masks and their animated eye slots.
 let {hall='/sprites/auditorium.webp',guests='/sprites/guests.webp'}:{hall?:string,guests?:string}=$props()
 const {boxes,stalls,mount}=createAudience()
 let theatre:SVGSVGElement
 onMount(()=>mount(theatre))
 // The flame origins coincide with the three wicks on each wall bracket.
 const candles=[
   [110,63],[117,60],[125,68],[111,157],[117,152],[125,161],[109,239],[117,233],[125,239],
   [595,65],[603,59],[611,62],[595,159],[603,152],[610,158],[595,238],[603,233],[611,238]
 ]
</script>

{#snippet guest(member:typeof boxes[number])}
 <g class="guest" data-portrait={member.name}>
   <path d="M-155 -18 Q-170 46 -173 169 H173 Q170 46 155 -18Z" fill="#090609"/>
   <svg {...member.portrait} overflow="hidden">
     <use href="#masqueraders"/>
   </svg>
   <g class="look">
     {#each member.eyes as eye}
       <svg {...eye} overflow="hidden">
         <use href="#masqueraders"/>
       </svg>
     {/each}
   </g>
 </g>
{/snippet}

<svg class="architecture" bind:this={theatre} viewBox="0 0 720 405" preserveAspectRatio="none" aria-hidden="true">
 <defs>
   <image id="hall" href={hall} width="720" height="405" preserveAspectRatio="none"/>
   <image id="masqueraders" href={guests} width={page.width} height={page.height}/>
   <clipPath id="boxes">
     <path d="M21 108L80 83 90 118 93 170Q62 160 23 161Z
      M131 124L202 157V191Q169 179 130 162Z
      M512 148L591 114V160Q555 178 512 191Z
      M630 106L693 81 699 161Q654 160 627 170Z
      M23 265L82 241 91 284 90 318Q56 315 22 320Z
      M630 247L697 243 699 320Q666 315 630 318Z"/>
   </clipPath>
   <clipPath id="front-row">
     <path d="M116 230H610V317L585 320 580 327Q563 319 557 331Q540 325 536 337L494 340 474 341H255Q195 337 180 335Q168 324 158 327Q149 319 139 324L120 316Z"/>
   </clipPath>
   <radialGradient id="candle">
     <stop stop-color="#ffcf8d" stop-opacity=".8"/><stop offset=".24" stop-color="#f68739" stop-opacity=".4"/><stop offset="1" stop-color="#ed270b" stop-opacity="0"/>
   </radialGradient>
 </defs>
 <use href="#hall"/>
 <g clip-path="url(#boxes)" class="boxes">
   {#each boxes as member}{@render guest(member)}{/each}
 </g>
 <g clip-path="url(#front-row)" class="stalls">
   {#each stalls as member}{@render guest(member)}{/each}
 </g>
 {#each candles as c,i}
   <g transform={'translate('+c.join(' ')+')'} style:--delay={-i*1.43+'s'} style:--period={1.8+(i%5)*.23+'s'}>
     <circle class="flame" r="12" fill="url(#candle)"/>
     <path class="wick" d="M0 1C-2 0 0-2 0-4C2-1 1 1 0 1" fill="#ffd08b"/>
   </g>
 {/each}
</svg>

<style>
 .architecture{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
 .boxes,.stalls{transition:opacity 1.3s ease-in-out}
 .boxes{opacity:.84}.stalls{opacity:.66}
 .guest{pointer-events:none}
 .flame{animation:flicker var(--period) var(--delay) ease-in-out infinite;mix-blend-mode:screen}
 .wick{animation:wick var(--period) var(--delay) ease-in-out infinite;opacity:.8}
 @keyframes wick{0%,100%{transform:rotate(-6deg) scaleY(.76)}38%,64%{transform:rotate(10deg) scaleY(1.13)}53%{transform:rotate(-17deg) scaleY(.62)}}
 :global(.free) .boxes,:global(.free) .stalls{opacity:1}
 @keyframes flicker{0%,53%,59%,100%{opacity:.4}42%,55%,66%{opacity:.85}}
 @media(prefers-reduced-motion:reduce){.flame,.wick{animation:none}.boxes,.stalls{transition:none}}
</style>
