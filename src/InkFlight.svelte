<script lang="ts">
 import {onMount} from 'svelte'
 import {cells} from './board'
 import type {Cast} from './cast'
 let {shot,onimpact,ondone}:{shot:Cast,onimpact?:()=>void,ondone?:()=>void}=$props()
 let canvas:HTMLCanvasElement
 const clamp=(x:number)=>Math.max(0,Math.min(1,x))
 const tau=Math.PI*2
 const frac=(x:number)=>x-Math.floor(x)

 onMount(()=>{
   const ctx=canvas.getContext('2d')
   const root=canvas.closest('main')!
   const hand=root.querySelector<HTMLElement>('.performer .hand')!
   const grid=root.querySelector<HTMLElement>('.board')!
   const {cell,seal,duration,started,variant,power,side}=shot
   const dest=cells[cell]
   const reduced=matchMedia('(prefers-reduced-motion: reduce)')
   let w=0,h=0,ox=0,oy=0,tx=0,ty=0,scale=1,frame=0,hit=false
   function measure(){
     if(!ctx)return
     const box=canvas.getBoundingClientRect(),b=grid.getBoundingClientRect()
     w=box.width;h=box.height;ox=box.x;oy=box.y
     const dpr=Math.min(devicePixelRatio,1.75,1800/w)
     canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
     ctx.setTransform(dpr,0,0,dpr,0,0)
     scale=Math.min(1.65,Math.max(.56,b.width/740))*power
     tx=dest?b.x-ox+b.width*dest.x/700:w*(w<h?.5:.54)
     ty=dest?b.y-oy+b.height*dest.y/460:h*(w<h?.44:.42)
   }
   const observer=new ResizeObserver(measure)
   observer.observe(root);measure()
   const cream='#ffdeb0',red='#f20a26',black='#190008'
   const trails=shot.merge?1:variant===4?4:variant===2?3:2
   const speed=duration<460?.6:1
   const seed=variant*17+cell*5
   function render(now:number){
     const u=clamp((now-started)/duration)
     const impact=clamp((now-started-duration)/(365*speed))
     if(!hit&&u>=1){hit=true;onimpact?.()}
     if(impact>=1){ondone?.();return}
     frame=requestAnimationFrame(render)
     if(!ctx)return
     ctx.clearRect(0,0,w,h)
     if(reduced.matches)return
     // Read the moving palm every frame, including recoil and screen rotation.
     const palm=hand.getBoundingClientRect()
     const x=palm.left-ox,y=palm.top-oy
     const dx=tx-x,dy=ty-y,d=Math.max(1,Math.hypot(dx,dy))
     const nx=-dy/d,ny=dx/d
     const time=u+impact*.55
     const p=clamp((time-.22)/.78)
     const head=p*p*(1.8-.8*p)
     const tail=clamp((time-.84)/.48)**1.95
     const amp=Math.min(d*.29,145*scale)*(shot.merge?.6:1)
     // A low surge, a hooked upsweep, a split lash or an opening spiral.
     function point(t:number,branch=0){
       const envelope=Math.sin(Math.PI*t)
       const phase=t*tau-time*4.4
       const arc=[-.59,.82,-.34,-.97,.64][variant]
       const ripple=[.18,.28,.32,.12,.3][variant]*Math.sin(phase+1.35*variant+t*2.2)
       const split=branch===0?0:(branch%2?-1:1)*(.22+.14*branch)*Math.sin(phase*1.36+branch*.74)
       const shift=envelope*amp*(side*(arc+ripple)+split)
       const curl=envelope*Math.sin(phase*1.8)*amp*(variant===2?.26:.09)
       return {x:x+dx*t+nx*shift+dx/d*curl,y:y+dy*t+ny*shift+dy/d*curl}
     }
     function bead(px:number,py:number,r:number,color:string,stretch=1,angle=0){
       if(r<=.02||!ctx)return
       ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(px,py,r*stretch,r,angle,0,tau);ctx.fill()
     }
     function bloom(px:number,py:number,r:number,alpha:number){
       if(!ctx||r<1)return
       const light=ctx.createRadialGradient(px,py,0,px,py,r)
       light.addColorStop(0,'rgba(255,45,24,'+alpha+')')
       light.addColorStop(.34,'rgba(245,0,25,'+alpha*.64+')')
       light.addColorStop(1,'transparent')
       ctx.fillStyle=light;ctx.fillRect(px-r,py-r,r*2,r*2)
     }
     const charge=clamp(u/.2)*(1-clamp((time-.33)/.36))
     bloom(x,y,(18+39*charge)*scale,charge*.97)
     for(let i=0;i<9&&charge>0;i++){
       const a=tau*i/9+time*6,ring=(13+23*frac(i*.64))*(1-.55*charge)*scale
       bead(x+Math.cos(a)*ring,y+Math.sin(a)*ring*.7,charge*(1+i%3)*scale,i%4?red:cream,2,a+1.5)
     }
     if(head>tail+.001){
       for(let j=trails-1;j>=0;j--){
         const start=Math.min(head,tail+j*.008)
         const end=Math.max(start,head-.018*j*Math.sin(Math.PI*head))
         const edges:number[][]=[]
         for(let k=0;k<=48;k++){
           const q=k/48,t=start+(end-start)*q
           const a=point(t,j),b=point(t+.001,j),angle=Math.atan2(b.y-a.y,b.x-a.x)
           const pulse=1+.24*Math.sin(33*t-10*time+j)+.14*Math.cos(57*t-21*time)
           const radius=scale*(j?2.4:8)*pulse*Math.sin(Math.PI*q)**.67*(.33+q)*Math.min(1,(end-start)*6)
           edges.push([a.x,a.y,-Math.sin(angle)*radius,Math.cos(angle)*radius])
         }
         // Draw the tapered body, a dark edge and a fine specular streak.
         for(const [high,low,colour] of [[1.4,-1.4,black],[1,-1,j?'#d90024':red],[.57,.32,j?'#ff7052':'#ffb177']] as const){
           ctx.beginPath()
           for(const [px,py,a,b] of edges)ctx.lineTo(px+a*high,py+b*high)
           for(let k=48;k>=0;k--){
             const [px,py,a,b]=edges[k];ctx.lineTo(px+a*low,py+b*low)
           }
           ctx.closePath();ctx.fillStyle=colour;ctx.fill()
         }
       }
       const tip=point(head),prev=point(head-.018),angle=Math.atan2(tip.y-prev.y,tip.x-prev.x)
       const r=(1-impact)*scale*(5+power*3)*(shot.merge?.76:1)
       bloom(tip.x,tip.y,6*r,.77)
       ctx.save()
       ctx.translate(tip.x,tip.y);ctx.rotate(angle)
       ctx.fillStyle=red;ctx.strokeStyle=black;ctx.lineWidth=1.45*scale
       ctx.beginPath();ctx.moveTo(-3.4*r,0)
       ctx.bezierCurveTo(-1.1*r,-.14*r,-.36*r,-r,.55*r,-r)
       ctx.bezierCurveTo(2*r,-r,2*r,r,.55*r,r)
       ctx.bezierCurveTo(-.36*r,r,-1.1*r,.14*r,-3.4*r,0)
       ctx.fill();ctx.stroke()
       bead(.54*r,-.42*r,r*.19,cream,2.8,-.2)
       ctx.restore()
       for(let j=0;j<32;j++){
         const t=frac((j+seed)*.61803),age=head-t
         if(age<0||t<tail*.88||age>.52)continue
         const pt=point(t),a=j*2.4
         const f=age*scale
         bead(pt.x+Math.cos(a)*89*f,pt.y+Math.sin(a)*86*f+112*f*age,(1-age/.52)*scale*(1+j%4),j%4?red:cream,1.7,a)
       }
     }
     if(hit&&!shot.merge){
       bloom(tx,ty,scale*(32+impact*97),.87*(1-impact))
       for(let j=0;j<(seal?43:25);j++){
         const a=(j+seed)*2.39996
         const r=scale*(7+(1-(1-impact)**3)*(23+frac(j*.7143)*76))
         const size=(1-impact)*scale*(1.5+j%5)
         const px=tx+Math.cos(a)*r,py=ty+Math.sin(a)*r+scale*54*impact**2
         bead(px,py,size,j%4?red:cream,2.5-impact,a)
       }
     }
   }
   frame=requestAnimationFrame(render)
   return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
 })
</script>

<canvas bind:this={canvas} class="cast-fx" data-variant={shot.variant} aria-hidden="true"></canvas>
<style>
 canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
</style>
