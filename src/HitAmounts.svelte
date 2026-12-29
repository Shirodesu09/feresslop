<script lang="ts">
 import {cells} from './board'
 import type {Event} from './types'
 type Hit=Extract<Event,{type:'winInfo'}>
 let {hit,board,format,quick}:{
   hit:Hit,board:number[],format:(value:number)=>string,quick:boolean
 }=$props()

 // Each entry is one already-scored symbol group, including all its ways.
 // Anchor near a real paying symbol and leave a clear lane for adjacent wins.
 const labels=$derived.by(()=>{
   const placed:{x:number,y:number,amount:string,ways:number}[]=[]
   for(const w of hit.wins){
     if(w.amount<=0)continue
     const amount=format(w.amount)
     const targets=w.positions.map(i=>cells[i])
     const center=targets.reduce((n,p)=>n+p.x,0)/targets.length
     const anchors=w.positions.map(i=>{
       const {x,y}=cells[i]
       return {x:Math.max(109,Math.min(591,x)),y:Math.max(51,y-38),
         cost:Math.abs(x-center)+Math.abs(y-230)*.13+(board[i]===8?120:0)+(y<80?128:0)}
     })
     let best=Infinity,chosen=anchors[0]
     for(const a of anchors){
       for(const offset of [0,48,-48,95,-95]){
         const y=Math.max(51,Math.min(401,a.y+offset))
         const collision=placed.some(p=>Math.abs(p.x-a.x)<215&&Math.abs(p.y-y)<88)
         const score=a.cost+Math.abs(offset)*2+(collision?2000:0)
         if(score<best){best=score;chosen={...a,y}}
       }
     }
     placed.push({x:chosen.x,y:chosen.y,amount,ways:w.ways})
   }
   return placed
 })
</script>

{#each labels as label,i}
 <div class={['payout',{quick}]} style:left={label.x/7+'%'} style:top={label.y/4.6+'%'}
  style:--size={Math.min(6.9,51/label.amount.length)+'cqw'} style:--delay={quick?0:i*55+'ms'}>
  <div class="hit">
   <b>{label.amount}</b>
   <span>{label.ways} {label.ways===1?'way':'ways'}</span>
  </div>
 </div>
{/each}

<style>
 .payout{position:absolute;z-index:2;pointer-events:none;transform:translate(-50%,-50%);white-space:nowrap;text-align:center}
 .hit{display:flex;flex-direction:column;align-items:center;gap:0;animation:lift .87s var(--delay) both;isolation:isolate}
 b{font:italic 900 var(--size)/1 var(--display);font-variant-numeric:tabular-nums;letter-spacing:-.018em;color:#fff8df;paint-order:stroke fill;-webkit-text-stroke:.13em #090303;text-shadow:.035em .055em #030101,.055em .095em #fb031d;filter:drop-shadow(0 .17cqw .22cqw black)}
 span{font:italic 900 2.42cqw/1 var(--display);letter-spacing:.02em;color:white;background:#0a0305;clip-path:polygon(6% 9%,100% 0,94% 87%,0 100%);text-transform:uppercase;padding:.32cqw 1.6cqw .57cqw;transform:rotate(-3deg);margin-top:.26cqw}
 .quick .hit{animation-duration:.32s}
 @keyframes lift{
   0%{opacity:0;transform:translateY(3cqw) scale(.63)}
   15%{opacity:1;transform:translateY(.25cqw) scale(1.09)}
   27%{transform:translateY(0) scale(1)}
   78%{opacity:1;transform:translateY(-.66cqw)}
   100%{opacity:0;transform:translateY(-2.6cqw)}
 }
 @media (orientation:portrait),(max-height:500px){span{font-size:3cqw}}
</style>
