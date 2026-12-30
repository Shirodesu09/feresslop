<script lang="ts">
 // Mirror the shoulders around the 700 × 460 aperture. The same contour
 // closes the black backing behind the canvas and guides every metal rail.
 const rim='M141 -3H559L570 7 578 43Q580 54 591 54H690L704 68V392L690 406H591Q580 406 578 417L570 453 559 463H141L130 453 122 417Q120 406 109 406H10L-4 392V68L10 54H109Q120 54 122 43L130 7Z'
 const ends=['','translate(0 460) scale(1 -1)']
 const sides=['','translate(700 0) scale(-1 1)']
</script>

<svg class="backing" viewBox="0 0 700 460" preserveAspectRatio="none" aria-hidden="true">
 <defs>
   <linearGradient id="reel-velvet" x1="0" y1="0" x2="0" y2="1">
     <stop stop-color="var(--upper)"/>
     <stop offset=".45" stop-color="#09080c"/>
     <stop offset="1" stop-color="var(--lower)"/>
   </linearGradient>
 </defs>
 <path d={rim} fill="url(#reel-velvet)"/>
</svg>

<svg class="frame" viewBox="0 0 700 460" preserveAspectRatio="none" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <defs>
   <linearGradient id="cast-silver" gradientUnits="userSpaceOnUse" x1="-12" y1="51" x2="98" y2="174" spreadMethod="reflect">
     <stop stop-color="#e9e6dc"/><stop offset=".14" stop-color="#96969c"/>
     <stop offset=".37" stop-color="#4c4c57"/><stop offset=".55" stop-color="#adaeb2"/>
     <stop offset=".67" stop-color="#f4ecd9"/><stop offset=".8" stop-color="#9b9da4"/>
     <stop offset="1" stop-color="#565661"/>
   </linearGradient>
   <linearGradient id="frame-leaf" x2=".35" y2="1">
     <stop stop-color="#f4ebd7"/><stop offset=".33" stop-color="#a3a4ab"/>
     <stop offset=".6" stop-color="#474653"/><stop offset=".83" stop-color="#cbc9c7"/>
     <stop offset="1" stop-color="#66636d"/>
   </linearGradient>
   <linearGradient id="frame-ivory" x2="0" y2="1">
     <stop stop-color="#d6d2c7"/><stop offset=".19" stop-color="#f4f0e9"/>
     <stop offset=".49" stop-color="#a09fa7"/><stop offset=".79" stop-color="#e0ded9"/>
     <stop offset="1" stop-color="#c4bdb2"/>
   </linearGradient>
   <radialGradient id="frame-ruby" cx=".4" cy=".3" r=".75">
     <stop stop-color="#ff7360"/><stop offset=".28" stop-color="#ff0925"/>
     <stop offset=".74" stop-color="#960018"/><stop offset="1" stop-color="#370009"/>
   </radialGradient>
 </defs>

 <!-- Dark keyline, silver bevel, recessed enamel and a milled centre. -->
 <g fill="none">
   <path d={rim} stroke="#070205" stroke-width="15"/>
   <path d={rim} stroke="url(#cast-silver)" stroke-width="12.3"/>
   <path d={rim} stroke="#12121a" stroke-width="9.3"/>
   <path d={rim} stroke="url(#frame-ivory)" stroke-width="7.1"/>
   <path d={rim} stroke="#25242c" stroke-width="5.5"/>
   <path d={rim} stroke="#07070c" stroke-width="3.6"/>
   <path d={rim} stroke="url(#cast-silver)" stroke-width="2.3" stroke-dasharray=".65 4.8"/>
 </g>

 <defs>
   <!-- A faceted garnet in a lozenge setting. -->
   <g id="frame-garnet">
     <path d="M0 -13Q3 -6 9 0Q3 6 0 13Q-3 6 -9 0Q-3 -6 0 -13Z" fill="url(#frame-leaf)" stroke="#0e0c13" stroke-width="1.7"/>
     <path d="M0 -9 5.7 0 0 9 -5.7 0Z" fill="url(#frame-ruby)" stroke="#4a0a07" stroke-width="1.4"/>
     <path d="M0 -7.5 -4 0 -1 -3Z" fill="#ffe9bb"/>
     <path d="M4 0 0 7.5 1 3Z" fill="#ff5a47"/>
   </g>
   <!-- Mirrored acanthus scrolls carved into the shoulder of the box. -->
   <g id="frame-scroll">
     <path d="M2 5C13 0 15 -12 29 -10Q39 -9 48 -3Q34 -6 28 -1Q22 5 10 4L3 8Z"
       fill="#191821" stroke="#07070b" stroke-width="3"/>
     <path d="M2 5C13 0 15 -12 29 -10Q39 -9 48 -3Q34 -6 28 -1Q22 5 10 4L3 8Z"
       fill="#0c0c13" stroke="url(#frame-leaf)" stroke-width="1.6"/>
     <path d="M4 5C11 2 17 -8 24 -7C29 -7 29 0 24 1Q19 2 20 -3Q21 0 24 -1C27 -3 23 -7 18 -2Q12 5 4 5ZM29 -7Q35 -8 42 -5Q34 -6 29 -3Z" fill="url(#frame-leaf)"/>
     <path d="M7 1C22 -15 10 -18 9 -11Q8 -8 13 -9C8 -3 3 -10 8 -15Q15 -21 18 -13Q20 -7 7 1Z"
       fill="url(#frame-leaf)" stroke="#272530" stroke-width=".7"/>
     <path d="M5 1Q6 -7 1 -15Q-2 -5 5 1Z" fill="url(#frame-leaf)" stroke="#23222c"/>
   </g>
   <g id="frame-pin">
     <path d="M-6 1L-3 10 0 21 3 10 6 1Z" stroke="#0e0e14" fill="url(#frame-leaf)" stroke-width="1.3"/>
     <path d="M0 3L2 8 0 14 -2 8Z" fill="#191821"/>
     <path d="M-4 2H4" stroke="#ffefd0" stroke-width="1.5"/>
   </g>
   <g id="frame-corner">
     <path d="M-9 98Q-7 65 -18 47Q2 58 35 49Q6 55 4 76Q1 89 -9 98Z"
       fill="#0e0c12" stroke="#07060a" stroke-width="2"/>
     <path d="M-9 98Q-7 65 -18 47Q2 58 35 49Q6 55 4 76Q1 89 -9 98Z"
       fill="none" stroke="url(#frame-leaf)" stroke-width="1.8"/>
     <path d="M-14 51Q2 62 25 53Q6 54 -2 72L-8 91Q-5 62 -14 51Z"
       fill="url(#frame-leaf)" stroke="#777580" stroke-width=".8"/>
     <path d="M6 74C1 67 14 55 20 62C24 67 17 71 15 66C21 66 15 58 10 67Q8 71 6 74Z"
       fill="url(#frame-leaf)" stroke="#16131a"/>
     <use href="#frame-garnet" transform="translate(-3 63) rotate(-36) scale(.82)"/>
   </g>
   <g id="frame-shoulder">
     <use href="#frame-scroll" transform="translate(121 53) scale(-.97 1)"/>
     <use href="#frame-scroll" transform="translate(121 53) rotate(-77) scale(.86 .82)"/>
     <use href="#frame-garnet" transform="translate(120 52) rotate(43)"/>
   </g>
   <g id="frame-pendant">
     <path d="M-15 -1Q-5 -4 -2 2C0 8 -3 10 -2 17C-1 24 -7 28 -6 34C-5 42 6 41 6 34C6 29 1 25 1 18C1 8 2 5 5 4C7 4 9 4 10 7C11 10 8 13 11 15C16 16 13 10 13 8Q12 3 20 -1Q9 3 3 -1Q-4 -5 -15 -1Z"
       fill="url(#frame-ruby)" stroke="#37010d" stroke-width="1.2"/>
     <path d="M-2 27Q-7 33 -3 36L-3 32ZM-2 3Q-1 8 -2 13Q1 5 -2 3Z" fill="#ffe6bf"/>
   </g>
 </defs>

 {#each [140,280,420,560] as x}
   <path d={'M'+x+' 1v458'} stroke="#2c2932" stroke-width="3"/>
   <!-- Give the gradient a finite width even on a perfectly vertical shaft. -->
   <rect x={x-.77} y="1" width="1.54" height="458" fill="url(#frame-ivory)"/>
 {/each}

 {#each ends as end}
   <g transform={end}>
     {#each [140,280,420,560] as x}
       <use href="#frame-pin" x={x}/>
     {/each}
     {#each sides as side}
       <g transform={side}>
         <use href="#frame-corner"/>
         <use href="#frame-shoulder"/>
         <use href="#frame-scroll" transform="translate(350 -3) scale(.94 .64)"/>
         {#each [210,490] as x}
           <!-- One alternating half of each engraved diamond chain. -->
           <path d={'M'+(x-21)+' -3l9 -3 4 3 -4 3Z'} fill="url(#frame-leaf)" stroke="#1a181e"/>
         {/each}
       </g>
     {/each}
     {#each [210,490] as x}
       <path d={'M'+x+' -8l5 5 -5 5 -5 -5Z'} fill="#0d0c11" stroke="#d5c8ac" stroke-width="1.1"/>
     {/each}
     <use href="#frame-garnet" transform="translate(350 -3) scale(1.1 .94)"/>
   </g>
 {/each}
 {#each sides as side,i}
   <g transform={side}>
     <use href="#frame-scroll" transform="translate(-4 230) rotate(-90) scale(.96 .7)"/>
     <use href="#frame-scroll" transform="translate(-4 230) rotate(-90) scale(-.96 .7)"/>
     <use href="#frame-garnet" transform="translate(-4 230) scale(1.08 1.15)"/>
     <g transform="translate(48 410)">
       <use href="#frame-pendant"/>
       <g transform="translate(0 37)">
         <path class="run" style:animation-delay={i?'-3.7s':'0s'} fill="url(#frame-ruby)"
           d="M-2 -5Q-1 1 -3 6C-8 17 8 17 3 6Q1 1 2 -5Z"/>
       </g>
     </g>
   </g>
 {/each}
</svg>
<style>
 .backing{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:-1;--upper:#050509;--lower:#040407}
 :global(.free) .backing{--upper:#1b0006;--lower:#220106}
 .run{transform-origin:0 0;animation:drip 7.6s ease-in infinite}
 @keyframes drip{
   0%,42%{transform:scale(.2,.04);opacity:0}
   52%{opacity:1}
   78%{transform:scale(1,.86)}
   81%{transform:translateY(4px) scale(.71,1.25)}
   86%,100%{transform:translateY(39px) scale(.8,1);opacity:0}
 }
 @media(prefers-reduced-motion:reduce){.run{display:none}}
</style>
