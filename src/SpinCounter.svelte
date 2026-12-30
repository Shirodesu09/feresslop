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
      <svg class="plaque" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="counter-rim" x1=".1" y1="0" x2=".32" y2="1">
            <stop stop-color="#f2eadb"/><stop offset=".23" stop-color="#6c6b74"/>
            <stop offset=".54" stop-color="#b6b7bd"/><stop offset=".78" stop-color="#504f5c"/>
            <stop offset="1" stop-color="#ddd9d1"/>
          </linearGradient>
          <linearGradient id="counter-wine" x2="0" y2="1">
            <stop stop-color="#500d1b"/><stop offset=".41" stop-color="#230710"/>
            <stop offset=".78" stop-color="#100a11"/><stop offset="1" stop-color="#380511"/>
          </linearGradient>
        </defs>
        <path d="M100 4Q123 12 175 9Q177 23 192 24L190 41 198 50 190 59 192 76Q177 77 175 91Q123 88 100 96Q77 88 25 91Q23 77 8 76L10 59 2 50 10 41 8 24Q23 23 25 9Q77 12 100 4Z" stroke="#150408" stroke-width="7"/>
        <path d="M100 4Q123 12 175 9Q177 23 192 24L190 41 198 50 190 59 192 76Q177 77 175 91Q123 88 100 96Q77 88 25 91Q23 77 8 76L10 59 2 50 10 41 8 24Q23 23 25 9Q77 12 100 4Z" fill="url(#counter-wine)" stroke="url(#counter-rim)" stroke-width="3"/>
        {#each [false,true] as reverse}
          <g transform={reverse?'translate(0 100) scale(1 -1)':''}>
            <path d="M14 44L14 28Q25 26 29 15Q76 18 100 9Q124 18 171 15Q175 26 186 28V44" stroke="#aeabb0" stroke-width="1.5" fill="none"/>
            <path d="M70 10Q81 8 85 4L91 5 100 0 109 5 115 4Q119 8 130 10L108 9 100 15 92 9Z" fill="url(#counter-rim)" stroke="#131119"/>
            <path d="M100 2L106 7 100 12 94 7Z" fill="#f7112a" stroke="#59030c"/>
          </g>
        {/each}
      </svg>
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
  .tracker{width:100%;height:100%;container-type:size}
  .layout{
    display:grid;width:100%;height:100%;
    grid-template-areas:"tier" "figure" "boost";
    grid-template-columns:100%;
    grid-template-rows:16% 52% 32%;
    align-items:center;
    font:800 8cqw/1 var(--display);font-variant-numeric:tabular-nums;
    text-align:center;text-transform:uppercase;
    color:#fff9ee;text-shadow:0 .09em .13em #070205;
  }
  .tier,.boost{white-space:nowrap;paint-order:stroke fill;-webkit-text-stroke:.17em #0c0406}
  .tier{grid-area:tier;font-size:10.5cqw;letter-spacing:.045em;color:#f1e8dc}
  .figure{position:relative;isolation:isolate;grid-area:figure;align-self:stretch;display:flex;align-items:center;justify-content:center;gap:4cqw}
  .plaque{position:absolute;inset:2% 0;width:100%;height:96%;z-index:-1;filter:drop-shadow(0 1cqw 2cqw #000);overflow:visible}
  strong{font:900 min(43cqw,46cqh)/.84 var(--display);letter-spacing:-.035em;animation:stamp .23s cubic-bezier(.18,.7,.2,1)}
  .figure span{font:800 min(13cqw,15cqh)/.92 var(--display);letter-spacing:.018em;color:#f1ece5}
  .figure .last{font:900 17.5cqw/1 var(--display);white-space:nowrap;color:#fff9ed}
  .boost{grid-area:boost;display:flex;align-items:center;justify-content:center;gap:5cqw}
  .boost i{width:16cqw;aspect-ratio:1;position:relative;animation:stamp .38s ease-out}
  .boost i::after{content:'';position:absolute;top:43%;width:124%;height:12%;left:-12%;background:linear-gradient(#ff6262,#e90a28);box-shadow:0 0 2cqw #000;transform:rotate(-37deg)}
  .boost span{font-size:10cqw;letter-spacing:.04em}
  @keyframes stamp{from{transform:scale(1.1)}}
  @container (max-width:150px){.tier{font-size:11cqw}}
  @media(prefers-reduced-motion:reduce){strong,.boost i{animation:none}}
</style>
