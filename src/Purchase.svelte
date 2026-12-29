<script lang="ts">
  import {formatAmount} from './session'
  import Icon from './Icon.svelte'
  import { titles, type Config, type Mode } from './types'

  type Props = {
    cfg: Config
    bet: number
    balance: number
    selected: Mode
    compact?: boolean
    disabled?: boolean
    onselect: (mode: Mode) => void
    onopen?: () => void
    onclose?: () => void
  }

  let { cfg, bet, balance, selected, compact = false, disabled = false, onselect, onopen, onclose }: Props = $props()

  // Selecting a mode never places a bet. The parent handles an explicit Spin.
  const offers: { mode: Exclude<Mode, 'base'>, icon: number, count: number, text: string }[] = [
    {mode: 'enhancer', icon: 9, count: 1, text: 'One spin with a higher chance of free spins.'},
    {mode: 'feature', icon: 8, count: 1, text: 'Two sticky 2× Wilds. Respin with each new Wild, up to 8 spins.'},
    {mode: 'regular', icon: 9, count: 3, text: '10 spins. A sticky Wild lands on spin one. Merge up to 16×.'},
    {mode: 'super', icon: 9, count: 4, text: '10 spins. Fill the vial to remove a low symbol, add 2 spins and summon a Wild.'},
    {mode: 'extreme', icon: 0, count: 1, text: 'One spin. Three 16× Wilds. Diamond, Club and Spade removed.'}
  ]

  function price(mode: Mode) {
    return formatAmount(bet*cfg.costs[mode], cfg)
  }

  function show(dialog: HTMLDialogElement) {
    dialog.showModal()
    return () => dialog.close()
  }
</script>

{#if compact}
  {#if selected === 'base' || !cfg}
    <button class="buy emblem" {disabled} onclick={onopen} aria-haspopup="dialog" aria-label={cfg?.social?'Select feature':'Buy feature'} title={cfg?.social?'Select feature':'Buy feature'}>
      <svg class="stamp" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <circle cx="50" cy="50" r="44" stroke="currentColor" stroke-width="7"/>
        <circle cx="50" cy="50" r="49" stroke="currentColor" stroke-width="1.7"
          stroke-dasharray="45 3 8 2 1 3 19 9 2 4 1 3 38 7" />
        <path fill="currentColor" d="M10 30Q36-13 79 16Q45-5 10 30 M92 37Q98 65 76 82L80 75Q90 59 92 37 M17 75Q49 104 83 76Q61 109 17 75"/>
        <circle cx="50" cy="50" r="46" stroke="#090909" stroke-width="2" stroke-dasharray="20 19 2 5 1 13 7 3 2 4 28 58"/>
      </svg>
      <i class="sprite s8" aria-hidden="true"></i>
    </button>
  {:else}
    <div class="armed">
      <button class="buy active" {disabled} onclick={onopen} aria-haspopup="dialog"
        aria-label={'Change ' + titles[selected] + ', ' + price(selected) + ' per spin'}>
        <span>{titles[selected]}</span>
        <strong>{price(selected)}</strong>
      </button>
      <button class="clear" {disabled} aria-label="Return to base" title="Return to base" onclick={() => onselect('base')}>
        <Icon name="close"/>
      </button>
    </div>
  {/if}
{:else}
  <dialog {@attach show} aria-labelledby="purchase-title" aria-describedby="purchase-help" oncancel={onclose}>
    <div class="sheet">
      <button class="dismiss" aria-label="Close" onclick={onclose}><Icon name="close"/></button>
      <h2 id="purchase-title">Select a <em>feature</em></h2>
      <div class="terms">
        <span>Base {cfg.social?'play':'bet'} <b>{price('base')}</b></span>
        <span>Max payout <b>{(cfg.cap / 100).toLocaleString('en-US')}×</b> base {cfg.social?'play':'bet'}</span>
      </div>
      <div class="offers">
        {#each offers as offer (offer.mode)}
          <button class="option" disabled={disabled || balance < bet * cfg.costs[offer.mode]}
            aria-pressed={selected === offer.mode} onclick={() => onselect(offer.mode)}>
            <span class={'relic count-' + offer.count} aria-hidden="true">
              {#each Array(offer.count) as _}
                <i class={'sprite s' + offer.icon}></i>
              {/each}
            </span>
            <strong class="name">{titles[offer.mode]}</strong>
            <span class="description">{offer.text}</span>
            <span class="amount">
              <strong>{price(offer.mode)}</strong>
              <small>{cfg.costs[offer.mode]}× {cfg.social?'play':'bet'}{#if balance < bet * cfg.costs[offer.mode]}
                  <b> · Low balance</b>
                {:else if selected === offer.mode}
                  <b> · Selected</b>
                {/if}</small>
            </span>
          </button>
        {/each}
      </div>
      <p id="purchase-help">Each <b>Spin</b> starts the selected feature at the displayed price until you clear it or change the base amount.</p>
      <div class="actions">
        {#if selected !== 'base'}
          <button class="reset" onclick={() => onselect('base')}>Return to base</button>
        {/if}
      </div>
    </div>
  </dialog>
{/if}

<style>
  .buy, .armed, dialog {--ink:#060606; --paper:#fff7e8; --red:#ff122a}
  .emblem, .armed {grid-area:buy; place-self:center}
  .buy {display:grid; place-items:center; padding:0; border:0; background:none; gap:0}
  .emblem {
    position:relative;
    width:max(44px,min(7.1vw,12dvh));
    height:auto;
    aspect-ratio:1;
    border-radius:50%;
    background:var(--ink);
    color:var(--red);
  }
  .emblem .stamp {position:absolute;inset:0;width:100%;height:100%;filter:none}
  .emblem .sprite {position:relative; width:68%; height:68%; margin-top:3%}
  .emblem:hover:enabled {color:var(--paper);filter:none}
  .armed {
    display:flex;align-items:stretch;
    max-width:100%; min-width:0;
    background:var(--ink);
    color:var(--paper);
    font:900 clamp(13px,min(1.8vw,3.3dvh),34px)/1 var(--display);
  }
  .armed .active {
    color:inherit;
    width:auto;height:auto;min-height:44px;
    padding:.26em .4em;
    font:inherit;text-transform:uppercase;
    letter-spacing:0;min-width:0;overflow-wrap:anywhere;
    white-space:normal;
    font-variant-numeric:tabular-nums;
  }
  .active span {font-size:.74em;letter-spacing:.025em;font-style:italic}
  .active strong {font-weight:900}
  .armed .clear,.dismiss {
    width:max(44px,1.9em);height:auto;min-height:44px;
    flex-shrink:0;color:var(--paper);
  }
  .clear {background:radial-gradient(circle,#c3041b 53%,transparent 55%);border-radius:50%}
  .clear :global(svg) {width:45%;height:auto}
  .armed button:hover:enabled,.dismiss:enabled:hover {color:var(--ink);background:var(--paper);filter:none}
  dialog {
    --brush:polygon(1% 17%,10% 13%,7% 8%,68% 4%,63% 7%,98% 1%,95% 17%,100% 15%,98% 28%,95% 32%,96% 74%,99% 72%,95% 84%,98% 91%,39% 98%,43% 92%,0 100%,4% 78%,0 81%,3% 68%,1% 50%,4% 24%);
    width:100%;height:100dvh;max-width:none;max-height:none;
    margin:0; padding:0;
    border:0; background:var(--ink);color:var(--paper);
    overscroll-behavior:contain;
    scrollbar-width:thin;scrollbar-color:var(--red) var(--ink);
  }
  dialog::backdrop {background:#000}
  .sheet {
    position:relative;isolation:isolate;overflow:hidden;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    min-height:100%;
    padding:max(env(safe-area-inset-top),3dvh) 3vw max(env(safe-area-inset-bottom),1dvh);
    text-align:center;
    font:600 clamp(15px,min(1.65vw,2.8dvh),30px)/1.12 var(--display);
  }
  .sheet::before,.sheet::after {
    content:''; pointer-events:none; position:absolute;z-index:-1;
    width:23vw;aspect-ratio:1.26;
    background:url('/sprites/press-corner.webp') center/cover no-repeat;
    mask-image:linear-gradient(135deg,transparent 30%,black 58%);
  }
  .sheet::before {top:0;left:0;transform:rotate(180deg)}
  .sheet::after {bottom:0;right:0}
  .dismiss {
    position:absolute;top:max(2dvh,env(safe-area-inset-top));right:max(2vw,env(safe-area-inset-right));
    border:2px solid currentColor;border-radius:50%;aspect-ratio:1;background:var(--ink);
  }
  h2 {
    font:italic 900 clamp(34px,min(8vw,12dvh),144px)/.97 var(--display);
    letter-spacing:-.015em; transform:rotate(-2deg);
    margin:0 0 .17em; color:inherit;
    text-transform:uppercase;
  }
  h2 em {position:relative;isolation:isolate;color:var(--ink);padding:0 .18em}
  h2 em::before {
    content:'';position:absolute;inset:.07em -.07em -.02em;
    z-index:-1;background:var(--red);clip-path:var(--brush);
  }
  .terms {display:flex; flex-wrap:wrap;justify-content:center;gap:0 1em;margin:.7em 0 1em;color:#e2dbd1}
  .terms b {color:var(--paper);font-weight:900}
  .offers {
    width:min(94vw,182dvh);
    display:grid;grid-template-columns:repeat(5,minmax(0,1fr));
    border-block:2px solid var(--paper);background:var(--ink);
  }
  .offers .option {
    width:100%;height:auto;min-height:44px;
    display:grid; grid-template-rows:auto auto 1fr 4em; grid-template-columns:minmax(0,1fr);
    gap:.52em;
    padding:.9em .65em;
    color:inherit; background:var(--ink);
  }
  .option+.option {border-left:1px solid #fff7e883}
  .relic {
    display:grid; width:min(94%,18dvh);aspect-ratio:1;
    background:radial-gradient(circle,#ff0b23 23%,transparent 30%) center / 5px 5px;
    clip-path:circle(50%);
  }
  .relic .sprite {grid-area:1/1;width:100%;height:100%;filter:drop-shadow(0 2px 2px #000)}
  .count-3 .sprite {width:62%;height:62%}
  .count-3 .sprite:nth-child(2) {justify-self:end}
  .count-3 .sprite:nth-child(3) {place-self:end center}
  .count-4 {grid-template:1fr 1fr / 1fr 1fr}
  .count-4 .sprite {grid-area:auto}
  .name {
    font:italic 900 clamp(17px,min(2.28vw,4dvh),44px)/1 var(--display);
    text-transform:uppercase;
  }
  .description {align-self:start;color:#dfd9cf;max-width:23ch;text-wrap:balance}
  .amount {display:grid;place-items:center;width:100%;align-self:start; font-variant-numeric:tabular-nums}
  .amount strong {
    color:var(--ink);background:var(--paper);clip-path:var(--brush);
    padding:.19em .4em .27em;min-width:90%;max-width:100%;
    font:900 1.52em/1 var(--display);overflow-wrap:anywhere;
  }
  .amount small {font-size:.95em;margin-top:.16em;text-transform:uppercase;letter-spacing:.03em}
  .amount b {font-weight:900}
  .option:enabled:hover,.option[aria-pressed=true] {filter:none;background:#270205}
  .option:enabled:hover .amount strong,.option[aria-pressed=true] .amount strong {background:var(--red)}
  .option:disabled {opacity:.65}
  .option:active:enabled {transform:scale(.985)}
  #purchase-help {margin:1em auto .28em;font:inherit;color:inherit;text-wrap:balance}
  #purchase-help b {text-transform:uppercase;font-weight:900}
  .actions {display:flex;gap:1.8em;align-items:center;justify-content:center}
  .reset {
    color:var(--paper);font:italic 900 1em/1 var(--display);text-transform:uppercase;
    width:auto;height:auto;min-height:44px;display:flex;align-items:center;
    text-decoration:underline;text-decoration-color:var(--red);text-underline-offset:.23em;
    text-decoration-thickness:2px;
  }
  .reset:hover:enabled {text-decoration-color:var(--paper);filter:none}
  dialog button:focus-visible,.buy:focus-visible,.clear:focus-visible {
    outline:3px solid var(--paper);outline-offset:3px;z-index:1;
  }
  .offers .option:focus-visible {outline-offset:-4px}
  @media (orientation:portrait) {
    .emblem {width:max(44px,15vw)}
    .armed {font-size:clamp(14px,4.6vw,26px);flex-direction:column;align-items:center}
    .armed .active {width:100%;padding:.2em}
    .active span {font-size:.72em}
  }
  @media (orientation:landscape) and (max-height:310px) {
    .emblem {background:none}
    .emblem .stamp {width:77%;height:77%;inset:11.5%;background:var(--ink);border-radius:50%}
    .emblem .sprite {width:55%;height:55%}
    .armed .active {padding:.15em}
  }
  @media (max-aspect-ratio: 13/10), (max-width:700px) {
    .sheet {font-size:clamp(14px,min(3.9vw,2.5dvh),26px)}
    h2 {font-size:min(9.8vw,9dvh)}
    .terms {margin:.45em 0 .8em}
    .offers {
      grid-template-columns:minmax(0,1fr);
      width:min(94vw,1050px);
    }
    .offers .option {
      grid-template-columns:min(17vw,10dvh) minmax(0,1fr) 27%;
      grid-template-rows:auto auto;
      text-align:left;padding:.7em .3em;gap:.2em .6em;
    }
    .option+.option {border-left:none;border-top:1px solid #fff7e883}
    .relic {width:100%;grid-row:1/3}
    .name {font-size:1.25em;justify-self:start;align-self:end}
    .description {max-width:none;justify-self:start;text-wrap:pretty}
    .amount {grid-area:1/3/3/4;align-self:center;text-align:center}
    .amount strong {font-size:1.12em;min-width:100%;padding:.26em .4em .34em}
    .amount small {font-size:.85em}
    .actions {gap:1em}
    .dismiss {top:max(.5em,env(safe-area-inset-top));right:.5em}
  }
  @media (max-width:380px) and (orientation:portrait) {
    .offers .option {padding:.4em .24em;gap:.13em .4em;grid-template-columns:15vw minmax(0,1fr) 30%}
    .amount strong {font-size:1em}
    h2 {font-size:9vw}
  }
  @media (max-height:530px) {
    .sheet {font-size:13px;padding-block:5px}
    .terms {margin:.3em 0 .48em}
    .offers .option {padding:.35em;gap:.35em}
    #purchase-help {margin:.42em 0 0}
    .dismiss {top:5px;right:8px}
    .actions {margin-top:-2px}
  }
  @media (orientation:landscape) and (max-width:700px) and (max-height:400px) {
    .sheet {display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto;place-content:center;justify-items:center;padding:2px 3vw}
    h2 {font-size:4.7vw}
    .terms {margin:0 44px 0 0;column-gap:.6em}
    .offers {grid-column:1/-1;width:100%}
    .offers .option {padding:.14em .28em;gap:.05em .6em;grid-template-columns:38px minmax(0,1fr) 27%}
    .amount small {margin:0}
    #purchase-help {margin:0;grid-column:1/2}
    .actions {font-size:12px}
    .sheet::before,.sheet::after {display:none}
    .dismiss {right:4px;top:2px}
    .terms {min-height:44px}
  }
  @media (orientation:landscape) and (max-width:700px) and (max-height:290px) {
    .sheet {font-size:11px;grid-template-columns:1fr 1fr;gap:0;padding:1px 2vw}
    .offers {grid-template-columns:repeat(2,minmax(0,1fr));border-width:1px}
    .offers .option {
      position:relative;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;
      min-height:50px;gap:1px 3px;padding:3px 5px;
      border-top:1px solid #fff7e883;
    }
    .option:nth-child(even) {border-left:1px solid #fff7e883}
    .relic {display:none}
    .name {align-self:center;font-size:1.2em}
    .amount {grid-area:1/2;align-self:center;display:flex;flex-direction:row-reverse;gap:3px}
    .amount strong {min-width:0;font-size:1.07em;padding:.18em .36em .25em;white-space:nowrap}
    .amount small {font-size:1em;white-space:nowrap}
    .amount b {position:absolute;bottom:0;right:4px;font-size:10px}
    .option:disabled .description,.option[aria-pressed=true] .description {max-width:68%}
    .description {grid-column:1/-1;line-height:1.08}
    .actions {grid-area:2/2;align-self:end;min-height:50px;
      place-self:end stretch;border-left:1px solid #fff7e883;border-top:1px solid #fff7e883;
      z-index:1;font-size:11px;gap:.45em}
    .offers {grid-area:2/1/3/3}
    #purchase-help {grid-column:1/-1;padding:.4em 0}
  }
  @media (prefers-reduced-motion:reduce) {
    .buy,.clear,dialog button {transition:none}
    .buy:active:enabled,.clear:active:enabled,dialog button:active:enabled {transform:none}
  }
</style>
