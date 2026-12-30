<script lang="ts">
 import {untrack} from 'svelte'
 let {blood,removed,quick}:{blood:number,removed:number,quick:boolean}=$props()
 const targets=['Diamond','Club','Spade']
 let previous=untrack(()=>removed)
 let full=$state(false)
 // The previous target stays in the sight until it breaks over the reels.
 const stage=$derived(full?removed-1:removed)
 const cleared=$derived(stage===targets.length)
 const filled=$derived(cleared||full?3:blood)
 $effect(()=>{
   const upgraded=removed>previous
   previous=removed
   full=upgraded
   if(upgraded){
     const timer=setTimeout(()=>full=false,untrack(()=>quick)?385:700)
     return ()=>clearTimeout(timer)
   }
 })
</script>

<div class={['blood-gauge',{full,cleared,rapid:quick}]} aria-label="Blood" role="meter" aria-valuemin="0" aria-valuemax="3"
 aria-valuenow={filled} aria-valuetext={cleared?'Diamond, Club and Spade removed':filled+' of 3 blood drops. Fill to remove '+targets[stage]+' and add two free spins.'}>
 <div class="name">{#if cleared}Cleared{:else}<b>+2</b> spins{/if}</div>
 <div class="vessel">
  <div class="glass" data-blood-vial>
    <div class="blood" style:transform={'translateX('+((filled-3)*33.33333)+'%)'}>
      <div class="meniscus"></div>
      {#each [14,29,37,52,66,78,92] as x,i}
        <i style:left={x+'%'} style:animation-delay={-i*.47+'s'}></i>
      {/each}
    </div>
    <div class="shine"></div>
    {#each [1,2] as j}<span style:left={j*100/3+'%'}></span>{/each}
  </div>
  <svg viewBox="0 0 500 58" preserveAspectRatio="none" aria-hidden="true">
   <defs>
    <linearGradient id="vial-silver" x2="0" y2="1">
     <stop stop-color="#585760"/><stop offset=".2" stop-color="#f3ebdb"/><stop offset=".47" stop-color="#a0a2ac"/><stop offset=".72" stop-color="#484955"/><stop offset="1" stop-color="#dedcd8"/>
    </linearGradient>
    <radialGradient id="vial-garnet" cx=".4" cy=".33" r=".73"><stop stop-color="#ff8e69"/><stop offset=".35" stop-color="#fd0326"/><stop offset=".8" stop-color="#8a001b"/><stop offset="1" stop-color="#42020c"/></radialGradient>
   </defs>
   <rect x="43" y="11" width="414" height="36" rx="16" fill="none" stroke="#09080d" stroke-width="7"/>
   <rect x="43" y="11" width="414" height="36" rx="16" fill="none" stroke="url(#vial-silver)" stroke-width="3.6"/>
   {#each [false,true] as mirrored}
    <g transform={mirrored?'translate(500 0) scale(-1 1)':''}>
     <path d="M62 11Q22 11 25 3Q15 17 33 22Q16 26 1 15Q7 27 18 29Q7 31 1 43Q16 32 33 36Q15 41 25 55Q22 47 62 47" fill="#131118" stroke="url(#vial-silver)" stroke-width="2.4"/>
     <path d="M62 6Q43 24 31 21L20 29L31 37Q43 34 62 52L55 35L73 29L55 23Z" fill="#0c0a0f" stroke="url(#vial-silver)" stroke-width="2.2"/>
     <path d="M18 29L40 17L58 29L40 41Z" fill="url(#vial-silver)" stroke="#18161c" stroke-width="1.4"/>
     <path d="M26 29L40 21L52 29L40 37Z" fill="url(#vial-garnet)" stroke="#4f0711" stroke-width="1.5"/>
     <path d="M32 28L40 23L37 27Z" fill="#fff4c9"/>
     <path d="M65 9Q88 2 112 9L95 4Q115 1 135 9M65 49Q88 56 112 49L95 54Q115 57 135 49" fill="url(#vial-silver)"/>
     <path d="M171 11L181 17L191 11 181 6ZM171 47L181 41L191 47 181 52Z" fill="url(#vial-silver)" stroke="#21212b"/>
    </g>
   {/each}
   <path d="M221 11Q238 8 250 1Q262 8 279 11L250 8Z M221 47Q238 50 250 57Q262 50 279 47L250 50Z" fill="url(#vial-silver)"/>
   {#each [111,250,389] as x,j}
     <g transform={'translate('+x+' 28)'}>
       <path d="M0-13C-1-7-9 0-9 5A9 9 0 0 0 9 5C9 0 1-7 0-13Z" fill={filled>j?'url(#vial-garnet)':'#140709'} stroke={filled>j?'#fff4dd':'#a59fa3'} stroke-width="2"/>
       <path d="M-4 1Q-7 6-3 8" stroke={filled>j?'#fff':'#74717d'} fill="none" stroke-width="2" stroke-linecap="round"/>
     </g>
   {/each}
  </svg>
 </div>
 <div class="reward" aria-hidden="true">
   {#if cleared}
     {#each [7,6,5] as id}<i class={'sprite s'+id}></i>{/each}
   {:else}
     Remove
     {#key stage}<i class={'sprite s'+(7-stage)} data-target={targets[stage]}></i>{/key}
   {/if}
 </div>
</div>

<style>
 .blood-gauge{position:absolute;bottom:101.8%;left:6%;width:88%;height:7.9cqw;pointer-events:none;display:grid;grid-template-columns:17% 64% 19%;align-items:center;z-index:2;filter:drop-shadow(0 .22cqw .35cqw #000)}
 .blood-gauge:before{content:"";position:absolute;inset:-14% -4%;z-index:-1;background:radial-gradient(ellipse,#050103fc 35%,#070204c9 58%,transparent 72%)}
 .name,.reward{font:800 2.8cqw/.95 var(--display);letter-spacing:.035em;text-transform:uppercase;text-shadow:0 .11em #060305;paint-order:stroke fill;-webkit-text-stroke:.16em #100309;white-space:nowrap;color:#fff8ea}
 b{color:#f1e4c9;font-weight:900}
 .vessel{position:relative;height:6.6cqw}
 svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
 .glass{position:absolute;inset:19% 8.4%;overflow:hidden;border-radius:50% / 13%;background:linear-gradient(#0a0105,#300d13 55%,#140309);box-shadow:0 0 0 .27cqw #0c0506}
 .blood{position:absolute;inset:0;background:linear-gradient(#7d0014,#fa001a 29%,#ff182a 55%,#ac0014 84%,#67000c);transition:transform .46s cubic-bezier(.16,.73,.21,1.06)}
 .meniscus{position:absolute;width:3.6cqw;right:-.48cqw;top:-35%;height:170%;background:#ef001b;border-radius:40% 67% 44% 55%;animation:tide 1.3s ease-in-out infinite alternate;box-shadow:inset -.3cqw 0 .32cqw #ff867b}
 .blood{will-change:transform}
 .blood-gauge[aria-valuenow="0"] .meniscus{opacity:0}
 .blood i{position:absolute;bottom:-18%;width:.3cqw;aspect-ratio:1;border:1px solid #ffd6ad88;border-radius:50%;animation:rise 2.5s infinite}
 .shine{position:absolute;inset:0;background:linear-gradient(#0009,#ffcbaa4d 14%,transparent 24% 64%,#25000042 83%,#f285594d)}
 .glass span{position:absolute;top:0;bottom:0;width:.3cqw;transform:translateX(-50%);background:linear-gradient(#dddde0,#5e5e66,#deceb8);box-shadow:0 0 .3cqw black}
 .reward{display:flex;align-items:center;justify-content:center;gap:.25cqw}
 .reward i{position:relative;width:6.3cqw;height:6.3cqw;animation:lock .33s ease-out}
 .cleared .reward i{width:5cqw;height:5cqw}
 .cleared .reward i:after{content:"";position:absolute;inset:44% -4%;background:var(--red);rotate:-42deg;box-shadow:0 .15cqw .1cqw #000}
 .full .vessel,.full .reward i{animation:pulse .64s ease-out;filter:drop-shadow(0 0 .6cqw #ed0e23)}
 .rapid.full .vessel,.rapid.full .reward i{animation-duration:.35s}
 @keyframes lock{from{opacity:0;transform:scale(1.45) rotate(12deg)}}
 @keyframes pulse{55%{transform:scale(1.04);filter:brightness(1.65) drop-shadow(0 0 1cqw red)}}
 @keyframes tide{to{transform:rotate(48deg) translateX(-.2cqw)}}
 @keyframes rise{to{transform:translate(.43cqw,-3.4cqw);opacity:0}}
 .blood-gauge.rapid .blood{transition-duration:.21s}
 @media(orientation:portrait){
   .blood-gauge{left:0;width:100%;height:10cqw;bottom:102%;grid-template-columns:19% 62% 19%}
   .vessel{height:8.1cqw}
   .name,.reward{white-space:normal;font-size:4cqw}
   .name b{display:block}
   .blood-gauge:not(.cleared) .reward{flex-direction:column;gap:0;font-size:3.5cqw}
   .reward i{width:7.1cqw;height:7.1cqw}
 }
 @media(orientation:landscape) and (max-height:440px){.name,.reward{font-size:3.2cqw}.blood-gauge{left:1%;width:95%;grid-template-columns:18% 62% 20%}}
 @media(prefers-reduced-motion:reduce){.blood-gauge *{animation:none!important;transition:none!important}}
</style>
