<script lang="ts"></script>
<div class="marquee" aria-hidden="true">
 <div class="emblem-art">
  <img src="/sprites/masque-of-blood.webp" alt="" />
  <span class="gold"></span>
  <i></i><i></i><i></i>
 </div>
</div>
<style>
 .marquee{pointer-events:none;position:absolute;right:4.25%;top:9.4%;width:15.1%;height:19%;display:grid;place-items:center;transition:opacity .45s,transform .6s}
 .marquee:before{content:'';position:absolute;inset:-26% -18%;background:radial-gradient(ellipse closest-side,#180c09e8,#160506aa 49%,transparent);pointer-events:none}
 .emblem-art{position:relative;width:100%}
 img{width:100%;display:block;filter:drop-shadow(0 3px 2px black) drop-shadow(0 0 10px #67000b99)}
 .gold{position:absolute;inset:0;mask:url('/sprites/masque-of-blood.webp') center/contain no-repeat}
 .gold:before{content:'';position:absolute;inset:0 0 42%;background:linear-gradient(112deg,transparent 40%,#ffebad5c 47%,#fff9dfc9 50%,transparent 56%);animation:skim 11.7s ease-in-out -4.1s infinite}
 i{position:absolute;left:19%;top:25%;width:12%;aspect-ratio:1;opacity:0;background:#fff6c8;clip-path:polygon(50% 0%,56% 43%,100% 50%,56% 56%,50% 100%,44% 56%,0 50%,44% 43%);animation:spark 11.7s ease-in-out -4.1s infinite}
 i:nth-of-type(2){left:44%;top:2%;width:14%;animation-delay:-3.85s}
 i:nth-of-type(3){left:81%;top:28%;animation-delay:-3.55s}
 @keyframes skim{0%,49%{transform:translateX(-80%);opacity:0}52%,61%{opacity:.88}65%,100%{transform:translateX(80%);opacity:0}}
 @keyframes spark{0%,53%,59%,100%{transform:rotate(-25deg) scale(.1);opacity:0}55%{transform:rotate(9deg) scale(1);opacity:1}}
 @media(prefers-reduced-motion:reduce){.gold,i{display:none}}
 :global(.bonus) .marquee,:global(.entering) .marquee{opacity:0;transform:translateY(-4%)}
 @media(orientation:portrait){
   .marquee{width:min(41vw,24dvh);right:6.5%;height:20%;top:9.5%}
 }
</style>
