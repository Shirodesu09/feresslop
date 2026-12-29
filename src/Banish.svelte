<script lang="ts">
  import {onMount,untrack} from 'svelte'

  let {symbol,name,quick,impact,done}:{
    symbol:number,name:string,quick:boolean,impact:()=>void,done:()=>void
  }=$props()

  // Snapshot speed so a Turbo toggle mid-cut cannot restart or truncate it.
  const duration=untrack(()=>quick?1050:1900)
  onMount(()=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    // The knife reaches the symbol at 30% of the CSS timeline.
    const cut=setTimeout(impact,reduced?0:duration*.30)
    const timer=setTimeout(done,reduced?Math.min(duration,1450):duration)
    return ()=>{clearTimeout(cut);clearTimeout(timer)}
  })

  // The two clips share the same torn edge. The actual reel texture sits
  // under both pieces, including its transparent perimeter.
  const cut='0% 66%,24% 57%,32% 58%,29% 54%,47% 52%,51% 46%,57% 48%,71% 41%,73% 43%,100% 32%'
  const clips=['polygon('+cut+',100% 0%,0% 0%)','polygon('+cut+',100% 100%,0% 100%)']
  const spray=Array.from({length:24},(_,n)=>{
    const angle=n*2.39996
    const radius=.58+(n*7%13)/32
    return {
      x:Math.cos(angle)*radius*49+'cqw',
      y:Math.sin(angle)*radius*28+'cqw',
      tilt:angle+'rad',
      size:.3+(n*11%8)*.12+'cqw'
    }
  })
</script>

<div class="banish" role="status" aria-label={name+' removed. Two extra free spins.'}
  style:--time={duration+'ms'} data-symbol={symbol}>
  <div class="stage" aria-hidden="true">
    <svg class="swipe" viewBox="0 0 640 280" preserveAspectRatio="none">
      <path fill="#1a0006" d="M4 209L90 139 55 135 440 49 432 40 617 22 569 81 636 63 583 121 641 108 530 173 574 189 254 222 85 267 131 209Z"/>
      <path fill="var(--red)" d="M0 180L83 149 51 146 250 89 214 82 345 69 358 60 572 23 507 46 622 35 576 65 633 61 538 108 584 99 563 120 635 99 588 137 451 162 556 157 383 194 376 185 348 201 302 196 126 232 176 207 63 237 114 198 32 222 83 183 13 201 67 167Z"/>
      <path fill="var(--red)" d="M52 134L286 65 209 95ZM384 48L530 13 507 29ZM600 147L362 215 516 185ZM40 259L92 232 262 203ZM137 119L99 60 164 100ZM531 158L579 219 511 169Z"/>
      <path fill="#110207" d="M14 204L165 143 99 159 295 89 196 130 236 127 139 167ZM346 169L532 84 514 100 612 70 453 148 483 127Z"/>
      <path fill="var(--cream)" d="M22 156L228 91 171 117ZM417 182L615 127 532 156ZM244 78L356 50 321 63Z"/>
    </svg>
    <div class="relic">
      {#each clips as clip,i}
        <div class={['piece',{lower:i===1}]}>
          <i class={'sprite s'+symbol} style:clip-path={clip}></i>
        </div>
      {/each}
    </div>
    <div class="slash"></div>
    {#each spray as drop,i}
      <i class={['spray',{bone:i%3===0}]} style:--x={drop.x} style:--y={drop.y}
        style:--tilt={drop.tilt} style:--size={drop.size}></i>
    {/each}
    <div class="stamp">
      <strong>{name} removed</strong>
      <b>+2 free spins</b>
    </div>
  </div>
</div>

<style>
  .banish{position:absolute;inset:0;z-index:3;pointer-events:none;isolation:isolate;
    background:radial-gradient(ellipse,#070104 10%,#070104e0 48%,#0c00049c 67%,transparent 81%);
    animation:veil var(--time) both}
  .stage{position:absolute;inset:0;animation:impact var(--time) both}
  .relic{position:absolute;left:50%;top:50%;width:31cqw;height:31cqw;margin:-15.5cqw;
    animation:call var(--time) both}
  .piece{position:absolute;inset:0;--dx:33cqw;--dy:-4cqw;--tilt:23deg;
    filter:drop-shadow(0 .45cqw .12cqw #080204) drop-shadow(0 0 .45cqw #ff0026);
    animation:split var(--time) both}
  .lower{--dx:-33cqw;--dy:4cqw;--tilt:-21deg}
  .piece i{display:block;width:100%;height:100%}
  .swipe{position:absolute;left:1%;width:98%;height:67%;top:16.5%;
    animation:blood var(--time) both}
  .slash{position:absolute;left:6%;top:46%;height:8%;width:88%;
    clip-path:polygon(0 55%,43% 12%,31% 27%,65% 0,54% 26%,100% 45%,71% 66%,75% 72%,41% 88%,27% 100%,33% 78%);
    background:var(--cream);transform-origin:50% 50%;animation:knife var(--time) both}
  .spray{position:absolute;top:50%;left:50%;width:var(--size);height:var(--size);
    background:var(--red);border-radius:70% 35% 42% 60%;animation:fleck var(--time) both}
  .bone{background:var(--cream);border-radius:0;clip-path:polygon(0 24%,100% 0,60% 100%)}
  .stamp{position:absolute;left:0;top:50%;width:100%;display:grid;justify-items:center;
    font:italic 900 7.8cqw/.94 var(--display);text-transform:uppercase;white-space:nowrap;
    transform:translateY(-50%) rotate(-6deg);animation:hit var(--time) both}
  strong{font-weight:900;letter-spacing:-.018em;paint-order:stroke fill;
    -webkit-text-stroke:.13em #050305;color:var(--cream);text-shadow:.36cqw .73cqw #090206}
  b{font-size:5.5cqw;font-weight:900;position:relative;color:#0b0203;padding:.27em .7em .36em;
    margin-top:.65cqw;transform:rotate(2deg);animation:award var(--time) both}
  b:before{content:'';position:absolute;inset:0;z-index:-1;background:var(--cream);
    clip-path:polygon(2% 9%,87% 1%,84% 5%,99% 0,97% 21%,100% 15%,96% 80%,99% 91%,44% 94%,46% 91%,2% 100%,4% 69%,0 82%,3% 18%,0 21%)}
  @keyframes veil{0%,100%{opacity:0}11%,89%{opacity:1}}
  @keyframes call{
    0%{opacity:0;transform:translate(36cqw,-35cqw) rotate(32deg) scale(.16);animation-timing-function:cubic-bezier(.15,.67,.23,1)}
    8%{opacity:1}19%{transform:scale(1.09)}25%{transform:scale(.96)}30%,100%{transform:scale(1)}
  }
  @keyframes impact{
    0%,29%,42%,100%{transform:none}31%{transform:translate(-.76cqw,.88cqw)}
    34%{transform:translate(.69cqw,-.51cqw)}37%{transform:translate(-.28cqw,.26cqw)}
  }
  @keyframes knife{
    0%,25%{opacity:0;transform:rotate(-19deg) translateX(-52%) scaleX(0)}
    30%{opacity:1;transform:rotate(-19deg)}
    39%,100%{opacity:0;transform:rotate(-19deg) translateX(44%) scale(.3,.08)}
  }
  @keyframes split{
    0%,29%{transform:none;animation-timing-function:cubic-bezier(.12,.73,.19,1)}
    55%{transform:translate(var(--dx),var(--dy)) rotate(var(--tilt)) scale(.7);opacity:.96}
    89%{opacity:.78}
    100%{transform:translate(calc(var(--dx)*1.13),calc(var(--dy) + 5cqw)) rotate(calc(var(--tilt)*1.5)) scale(.55);opacity:0}
  }
  @keyframes blood{
    0%,28%{transform:scale(.23,.09);opacity:0}35%{transform:scale(1.09,1.14);opacity:1}
    43%,86%{transform:none;opacity:1}100%{transform:scale(1.14,.25);opacity:0}
  }
  @keyframes fleck{
    0%,29%{opacity:0;transform:rotate(var(--tilt)) scale(0)}
    30%{opacity:1;transform:rotate(var(--tilt)) scale(4,.8);animation-timing-function:cubic-bezier(.15,.61,.27,1)}
    60%{opacity:1;transform:translate(var(--x),var(--y)) rotate(var(--tilt))}
    86%,100%{opacity:0;transform:translate(calc(var(--x)*1.13),calc(var(--y) + 8cqw)) rotate(90deg) scale(2,.4)}
  }
  @keyframes hit{
    0%,33%{opacity:0;transform:translateY(-50%) rotate(-12deg) scale(1.48)}
    39%{opacity:1;transform:translateY(-50%) rotate(-5deg) scale(.94)}
    45%,90%{opacity:1;transform:translateY(-50%) rotate(-6deg)}
    100%{opacity:0;transform:translateY(-50%) rotate(-6deg) scale(1.1)}
  }
  @keyframes award{
    0%,39%{opacity:0;transform:translateY(-4cqw) scale(.52)}
    46%{opacity:1;transform:scale(1.08) rotate(4deg)}
    53%,100%{transform:rotate(2deg)}
  }
  @media(prefers-reduced-motion:reduce){
    .banish,.banish *{animation:none}
    .spray,.slash{display:none}
    .piece{transform:translate(var(--dx),var(--dy)) rotate(var(--tilt)) scale(.7)}
  }
</style>
