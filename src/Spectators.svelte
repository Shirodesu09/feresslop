<script lang="ts">
 // Eye centres, eye spacing and the width of the costume in the print.
 const masks=[
  [44,112,13,35],[109,110,12,29],[174,111,12,30],[232,113,12,29],
  [294,114,11,27],[356,102,12,32],[425,109,12,30],[499,108,12,31],
  [556,111,11,26],[610,103,11,25],[674,114,13,39]
 ]
 // Seat coordinates are in the auditorium's 720 × 405 design space. Heights
 // vary within each box, with larger silhouettes closer to the stage.
 const boxes=[
  [42,157,.41,4], [77,151,.52,0],
  [159,191,.24,5],[193,207,.19,2],
  [539,208,.19,7],[558,195,.25,2],[581,194,.3,1],
  [639,153,.38,9],[662,141,.39,2],[686,151,.46,6],
  [42,294,.46,2],[75,286,.51,3],
  [646,279,.37,8],[688,282,.42,4],
  [634,295,.44,6],[665,291,.54,5],[686,300,.4,0]
 ]
 const stalls=[
   [124,297,.15,9],[143,296,.18,5],[162,293,.14,4],[191,299,.22,2],[221,302,.17,6],
   [495,295,.16,4],[553,293,.21,9],[579,284,.2,0],[596,289,.16,8],
   [605,308,.24,3],[581,303,.28,2],[558,311,.23,4],
   [541,310,.22,5],[524,309,.2,1],[475,311,.17,7],
   [159,307,.27,0],[183,300,.24,3],[210,314,.19,1]
 ]
 const candles=[[125,48],[132,56],[112,169],[120,161],[129,169],[317,61],[342,49],[379,49],[398,61],[590,52],[598,48],[600,161],[607,168],[592,171]]
</script>

{#snippet guest(seat:number[], i:number)}
 <g transform={'translate('+seat[0]+' '+seat[1]+') scale('+seat[2]+')'}>
  <g class={['guest',{peering:i===15||i===8||i===23,restless:i%3===0}]}
     style:--delay={-(i*7.31%19)+'s'} style:--time={13+(i*11%10)+'s'} style:--lean={(i%2?1:-1)*(4+i%6)+'deg'}>
   <path d="M-43 93Q-33 41-18 32L-12 18 10 18 20 31Q31 34 43 93Z" fill="#090609"/>
   <g class="turn" style:--toward={seat[0]<360?'1':'-1'}>
   <g clip-path="url(#guest-cut)">
    <use href="#masqueraders" x={-masks[seat[3]][0]} y={-masks[seat[3]][1]}/>
   </g>
   <g class="look">
     {#each [-1,1] as side}
       <ellipse cx={masks[seat[3]][2]*side} cy="0" rx="5" ry="2.3" fill="#d50615"/>
       <ellipse cx={masks[seat[3]][2]*side} cy="0" rx="2.7" ry="1.3" fill="#ff402e"/>
     {/each}
   </g>
   </g>
  </g>
 </g>
{/snippet}

<svg class="architecture" viewBox="0 0 720 405" preserveAspectRatio="none" aria-hidden="true">
 <defs>
   <image id="hall" href="/sprites/auditorium.webp" width="720" height="405" preserveAspectRatio="none"/>
   <image id="masqueraders" href="/sprites/guests.webp" width="720" height="240" preserveAspectRatio="none"/>
   <clipPath id="guest-cut">
     <path d="M-30 -96H30V-42L26 -22 28 5 22 27 34 45 27 82H-30L-34 46 -22 25 -29 -4 -27 -32Z"/>
   </clipPath>
   <clipPath id="boxes">
     <path d="M28 83L92 87 98 204Q74 183 23 188Z M128 133L202 153 202 237 127 214Z
      M510 163L587 136 588 218Q549 231 510 236Z M628 94L696 87 705 188Q665 184 625 205Z
      M19 248L90 270 89 328 21 325Z M629 253L702 235 698 326 630 324Z"/>
   </clipPath>
   <clipPath id="front-row">
     <path d="M116 230H610V317L585 320 580 327Q563 319 557 331Q540 325 536 337L494 340 474 341H255Q195 337 180 335Q168 324 158 327Q149 319 139 324L120 316Z"/>
   </clipPath>
   <clipPath id="carvings">
     <path d="M10 190Q72 181 103 202L111 268 19 254Z M607 206Q645 180 714 188V241L613 270Z
       M674 288L701 283 696 344 664 349Z M10 276L49 283 58 348 9 349Z M0 322H93V356H0Z
       M611 322L660 322 697 313 715 315V359H611Z"/>
   </clipPath>
   <radialGradient id="candle">
     <stop stop-color="#ffcf8d" stop-opacity=".8"/><stop offset=".24" stop-color="#f68739" stop-opacity=".4"/><stop offset="1" stop-color="#ed270b" stop-opacity="0"/>
   </radialGradient>
 </defs>
 <use href="#hall"/>
 <g clip-path="url(#boxes)" class="boxes">
   {#each boxes as seat,i}{@render guest(seat,i)}{/each}
 </g>
 <g clip-path="url(#front-row)" class="stalls">
   {#each stalls as seat,i}{@render guest(seat,i+boxes.length)}{/each}
 </g>
 <use href="#hall" clip-path="url(#carvings)"/>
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
 .boxes{opacity:.71}.stalls{opacity:.55}
 .guest{transform-origin:0 38px;animation:listen var(--time) var(--delay) ease-in-out infinite}
 .guest.restless{animation-name:tilt}
 .guest.peering{animation-name:rise}
 .look{opacity:0;animation:open var(--time) var(--delay) infinite}
 .turn{transform-origin:0 25px;animation:whisper var(--time) var(--delay) ease-in-out infinite}
 .flame{animation:flicker var(--period) var(--delay) ease-in-out infinite;mix-blend-mode:screen}
 .wick{animation:wick var(--period) var(--delay) ease-in-out infinite;opacity:.8}
 @keyframes whisper{
   0%,21%,42%,100%{transform:none}
   26%,35%{transform:translateX(calc(var(--toward) * 4px)) rotate(calc(var(--toward) * 8deg)) scaleX(.88)}
   38%{transform:translateY(3px) rotate(calc(var(--toward) * -4deg))}
 }
 @keyframes wick{0%,100%{transform:rotate(-6deg) scaleY(.76)}38%,64%{transform:rotate(10deg) scaleY(1.13)}53%{transform:rotate(-17deg) scaleY(.62)}}
 :global(.free) .boxes,:global(.free) .stalls{opacity:1}
 :global(.free) .look{animation-name:blink}
 :global(.free) .guest.peering{animation-name:tilt}
 @keyframes listen{0%,60%,100%{transform:translateY(1px)}65%,79%{transform:translateY(-5px) rotate(var(--lean))}}
 @keyframes tilt{0%,15%,44%,100%{transform:rotate(0deg)}24%,40%{transform:rotate(var(--lean)) translateY(-7px)}}
 @keyframes rise{0%,14%,80%,100%{transform:translateY(109px)}26%,41%{transform:translateY(4px)}51%,68%{transform:translateY(-3px) rotate(var(--lean))}}
 @keyframes open{0%,33%,54%,100%{opacity:0}38%,50%{opacity:.9}}
 @keyframes blink{0%,35%,39%,100%{opacity:1}37%{opacity:.05}}
 @keyframes flicker{0%,53%,59%,100%{opacity:.4}42%,55%,66%{opacity:.85}}
 @media(prefers-reduced-motion:reduce){.guest,.look,.flame,.turn,.wick{animation:none}:global(.free) .look{opacity:.8}}
</style>
