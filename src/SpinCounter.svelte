<script lang="ts">
  let {remaining, tier, removed}: {
    remaining: number
    removed: number
    tier: string
  } = $props()

</script>

<div class="tracker" data-remaining={remaining} aria-live="polite" aria-atomic="true">
  <div class="layout">
    <div class="tier">{tier}</div>
    <div class="figure">
      {#if remaining===0}
        <span class="last">Final spin</span>
      {:else}
        {#key remaining}<strong>{remaining}</strong>{/key}
        <span>{remaining===1?'Spin':'Spins'} <br/>left</span>
      {/if}
    </div>
    <div class="boost">
      {#if removed}
        {#each [7,6,5].slice(0,removed) as id}
          <i class={'sprite s'+id} aria-hidden="true"></i>
        {/each}
        <span class="screen-reader">{removed} removed</span>
      {:else}
        <span>Sticky Wilds</span>
      {/if}
    </div>
  </div>
</div>

<style>
  .tracker {width:100%;height:100%;container-type:size}
  .layout {
    display:grid;
    width:100%;height:100%;
    grid-template-areas:"tier" "figure" "boost";
    grid-template-columns:100%;
    grid-template-rows:16% 52% 32%;
    align-items:center;
    font:900 8cqw/1 var(--display);
    font-variant-numeric:tabular-nums;
    text-align:center;
    text-transform:uppercase;
    color:var(--cream);
    text-shadow:0 .06em .07em black;
    -webkit-text-stroke:.12em black;
    paint-order:stroke fill;
  }
  .tier {
    grid-area:tier;
    font-size:10.5cqw;
    letter-spacing:.025em;
    white-space:nowrap;
  }
  .figure {
    grid-area:figure;
    display:flex;
    align-items:center;
    justify-content:center;
    gap:5cqw;
    transform:rotate(-4deg);
  }
  strong {
    font:italic 900 50cqw/.85 var(--display);
    letter-spacing:.02em;
    -webkit-text-stroke:.09em #000;
    animation:stamp .23s cubic-bezier(.18,.7,.2,1);
  }
  .figure span {
    position:relative;
    isolation:isolate;
    color:#050505;
    -webkit-text-stroke:0;
    text-shadow:none;
    font:italic 900 16cqw/.83 var(--display);
    padding:4cqw 3cqw;
  }
  .figure .last {font-size:19cqw;line-height:1;white-space:nowrap;padding-inline:7cqw}
  .figure span::before {
    content:"";position:absolute;inset:0 -1.6cqw;
    z-index:-1;
    background:var(--red);
    clip-path:polygon(4% 11%,16% 8%,10% 5%,64% 3%,59% 5%,98% 0,93% 14%,100% 11%,94% 29%,96% 25%,95% 58%,99% 55%,93% 84%,99% 82%,90% 93%,55% 97%,59% 94%,0 100%,6% 84%,0 86%,4% 70%,0 73%,4% 51%,1% 55%,5% 26%,1% 26%);
  }
  .boost {grid-area:boost;display:flex;align-items:center;justify-content:center;gap:5cqw;transform:rotate(-4deg)}
  .boost i {width:16cqw;aspect-ratio:1;position:relative;animation:stamp .38s ease-out}
  .boost i::after{content:'';position:absolute;top:40%;width:128%;height:17%;left:-14%;background:#ff1427;box-shadow:0 0 2cqw #000;transform:rotate(-37deg)}
  .boost span {font-size:10cqw;white-space:nowrap}
  @keyframes stamp {from {transform:scale(1.1) rotate(-3deg)}}
  @container (max-width:150px) {.tier {font-size:12.5cqw}}
  @media (prefers-reduced-motion:reduce) {strong {animation:none}}
</style>
