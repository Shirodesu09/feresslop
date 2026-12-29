<script lang="ts">
 // Stroke the 700 × 460 reel aperture once. Each run has a slightly different
 // width, a dry outer edge and sparse cutouts in the painted surface.
 const corners=[
   [121,54],[128,5],[136,-3],[263,-2],[412,-3],[562,-3],[570,4],[582,52],
   [589,54],[693,54],[704,71],[703,194],[704,297],[703,393],[692,407],
   [580,406],[574,411],[566,454],[560,463],[408,462],[289,463],[135,463],
   [128,456],[121,413],[114,407],[9,408],[-4,396],[-3,273],[-4,177],
   [-3,75],[8,54]
 ]
 const rim='M'+corners.join('L')+'Z'
 const separators=[[140,2,456],[280,2,456],[420,2,456],[560,2,456]]
 const line=(x:number,y:number)=>x.toFixed(1)+' '+y.toFixed(1)
 function stroke([x,y]:number[],[endX,endY]:number[],index:number){
   const length=Math.hypot(endX-x,endY-y)
   const angle=Math.atan2(endY-y,endX-x)*180/Math.PI
   let bristles='',scuffs='',flecks=''
   for(let i=0;i<length;i+=3){
     const n=index*367+i
     const side=n%2===0?-1:1
     const tip=side*(3.4+((n*11)%17)*.13)
     const w=.42+(n*23%13)*.12
     const span=1+(n*19%15)
     bristles+='M'+line(i,tip)+'l'+line(span,w*.36)+'l'+line(1-span,-w*side)+'Z'
     if(n%5<2){
       const y0=side*((n*31)%23)*.175
       scuffs+='M'+line(i,y0)+'l'+line(.4,-w*.69)+'l'+line(1+span*.28,w*.35)+'Z'
     }
     if(n%7<3){
       flecks+='M'+line(i,tip+side*((n*47)%19)*.18)+'l'+line(w,.2)+'l'+line(-w*.55,w)+'Z'
     }
   }
   return {transform:'translate('+x+' '+y+') rotate('+angle+')',bristles,scuffs,flecks}
 }
 const strokes=corners.map((point,i)=>stroke(point,corners[(i+1)%corners.length],i))
</script>

<svg class="frame" viewBox="0 0 700 460" preserveAspectRatio="none" aria-hidden="true" fill="#fff5e5">
 <g fill="none" stroke-linejoin="round">
   <path d={rim} stroke="#050303" stroke-width="10"/>
   <path d={rim} stroke="#fff5e5" stroke-width="6.6"/>
   {#each separators as [x,top,bottom],i}
     <path d={'M'+x+' '+top+'q'+(i%2?-.8:.7)+' 113 0 225T'+x+' '+bottom} stroke="#fff7ed" stroke-width="2.1"/>
   {/each}
 </g>
 {#each strokes as brush}
   <g transform={brush.transform}>
     <path d={brush.bristles}/>
     <path d={brush.flecks}/>
     <path d={brush.scuffs} fill="#090603"/>
   </g>
 {/each}
 <!-- Long bristles where the brush lifted and doubled back. -->
 <path d="M132 -8L168 -8 143 -7 125 2ZM232 -8L313 -9 350 -7 282 -6ZM293 -10L306 -10 309 -9 285 -9ZM407 -8L484 -7 444 -6ZM531 -9L557 -8 569 -3 551 -7ZM-8 110L-7 171 -10 187ZM-8 208L-10 288 -8 262ZM710 118L708 193 707 151ZM709 332L710 369 708 395ZM19 414L86 412 55 414ZM181 469L288 468 244 470 209 469ZM409 468L501 470 530 469 466 468ZM549 467L562 468 571 461 566 468Z"/>
 <path fill="#090603" d="M147 -4L188 -5 205 -4 178 -4ZM228 -1L347 -1 279 -2ZM456 0L492 -2 553 -1ZM-4 138L-4 177 -6 156ZM701 223L702 275 703 220ZM177 461L195 462 254 461ZM334 464L366 462 392 463ZM466 461L560 461 499 462Z"/>
 <g fill="#ff0014">
   <!-- Ink catches on the upper shoulders just outside the first and last columns. -->
   <path d="M102 57Q118 56 121 52L126 37Q123 50 130 53Q135 54 134 61L135 75C136 81 130 82 130 75Q132 55 125 56L118 57Q113 57 114 63C115 68 110 68 111 63Q112 56 102 57Z"/>
   <path d="M576 38L582 50Q583 55 594 57Q585 56 587 72C588 81 581 81 583 72C585 57 580 57 579 54ZM699 65L701 88 697 71Z"/>
   <!-- Lower paint pools stay on the projecting shelves, clear of the HUD. -->
   <path d="M6 408L15 410Q19 408 21 412L24 411Q25 416 28 411L33 413Q34 409 39 411C42 413 45 406 52 408Q43 411 44 421C44 426 40 425 41 421Q42 414 39 414C34 414 36 440 38 451C40 464 29 464 31 452Q35 418 31 417Q28 416 29 431C30 439 25 439 26 431C28 417 23 413 22 422C22 425 18 425 19 421Q21 412 14 413Z"/>
   <path d="M651 408Q660 409 665 411L668 409 671 410Q674 416 678 410Q682 412 684 409Q689 412 696 406C686 414 694 427 689 428S691 414 684 415Q679 414 682 441C684 449 687 462 681 464C676 466 674 458 676 448Q680 417 675 416C672 415 674 424 671 424S672 415 667 415Q663 415 664 432C666 440 658 440 660 431Q664 411 654 410Z"/>
   <path d="M126 42L127 34 127 41ZM8 413L11 413 10 415ZM14 416L16 416 15 419ZM19 408L21 407 20 410ZM34 411L36 406 37 410ZM662 408L665 406 664 410ZM681 409L682 406 683 409ZM692 413L694 411 693 415Z"/>
 </g>
 <path fill="#fff4e6" d="M131 76l1-3 .4 4ZM32 455l1-4 .5 6ZM27 433l.6-2 .4 2ZM584 76l.4-3 .4 3ZM677 457l1-4 .4 6ZM661 434l1-3 .2 4Z"/>
 {#each [34,679] as x,i}
   <g transform={'translate('+x+' '+(i?459:455)+')'}>
     <path class="run" style:animation-delay={i?'-3.7s':'0s'} fill="#ff0014"
       d="M-2 -5Q-1 1 -3 6C-8 17 8 17 3 6Q1 1 2 -5Z"/>
   </g>
 {/each}
</svg>
<style>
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
