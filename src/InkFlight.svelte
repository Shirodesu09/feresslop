<script lang="ts">
 import {onMount} from 'svelte'
 import {cells} from './board'
 import {samplePerformer,type Cast} from './cast'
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
   const cream='#fff0c6',red='#fa0024',wine='#850013',black='#1e0009'
   const speed=duration<460?.6:1
   const seed=variant*17+cell*5
   const merge=shot.merge
   const ease=(v:number)=>clamp(v)**2*(3-2*clamp(v))

   // A single liquid profile for the projectile, spray and the droplets that
   // get pulled into the fist. The trailing point always follows the tangent.
   function drop(px:number,py:number,r:number,angle:number,stretch:number){
     if(!ctx||r<.18)return
     ctx.save()
     ctx.translate(px,py);ctx.rotate(angle);ctx.scale(r,r)
     ctx.beginPath();ctx.moveTo(-stretch,0)
     ctx.bezierCurveTo(-stretch*.35,-.1,-1,-1,0,-1)
     ctx.bezierCurveTo(1.4,-1,1.4,1,0,1)
     ctx.bezierCurveTo(-1,1,-stretch*.35,.14,-stretch,0)
     if(r>2){
       ctx.strokeStyle=black;ctx.lineWidth=.28;ctx.stroke()
       ctx.fillStyle=wine;ctx.fill()
       ctx.beginPath();ctx.ellipse(0,-.16,.96,.78,0,0,tau)
     }
     ctx.fillStyle=red;ctx.fill()
     if(r>1.6){
       ctx.beginPath();ctx.ellipse(.14,-.55,.52,.14,.24,0,tau)
       ctx.fillStyle=cream;ctx.fill()
     }
     ctx.restore()
   }
   function glint(px:number,py:number,r:number,angle:number){
     if(!ctx||r<.4)return
     ctx.save()
     ctx.translate(px,py);ctx.rotate(angle)
     const k=.08*r
     ctx.beginPath();ctx.moveTo(-r,0)
     ctx.quadraticCurveTo(-k,-k,0,-r*.73)
     ctx.quadraticCurveTo(k,-k,r,0)
     ctx.quadraticCurveTo(k,k,0,r*.73)
     ctx.quadraticCurveTo(-k,k,-r,0)
     ctx.fillStyle=cream;ctx.fill();ctx.restore()
   }
   function bloom(px:number,py:number,r:number,alpha:number){
     if(!ctx||r<1||alpha<=0)return
     const light=ctx.createRadialGradient(px,py,0,px,py,r)
     light.addColorStop(0,'rgba(255,76,25,'+alpha+')')
     light.addColorStop(.36,'rgba(248,0,30,'+alpha*.62+')')
     light.addColorStop(1,'rgba(216,0,22,0)')
     ctx.fillStyle=light;ctx.fillRect(px-r,py-r,2*r,2*r)
   }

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
     samplePerformer.get(hand)?.(now)
     const palm=hand.getBoundingClientRect()
     const x=palm.left-ox,y=palm.top-oy
     const dx=tx-x,dy=ty-y,d=Math.max(1,Math.hypot(dx,dy))
     const nx=-dy/d,ny=dx/d,bearing=Math.atan2(dy,dx)
     const time=u+impact*.55
     const size=Math.min(scale,d/215)
     const charge=ease(u/.17)*(1-ease((u-.29)/.23))
     if(charge>0){
       bloom(x,y,64*scale,charge*.96)
       // Loose drops spiral inward, then the fingertips cut across the light.
       for(let i=0;i<13;i++){
         const a=i*2.4+u*5
         const draw=ease((u-.012*(i%5))/.29)
         const r=scale*(1-draw)*(19+frac(i*.643)*41)
         drop(x+Math.cos(a)*r,y+Math.sin(a)*r*.82,charge*(1+i%3)*scale,a+2.65,3.1)
       }
       drop(x,y,charge*scale*10,bearing,1.12)
       glint(x,y,scale*(7*charge+26*Math.exp(-(((u-.33)/.07)**2))),bearing+.2)
     }

     // Tighten the line on release, then let the severed tail chase the tip.
     const p=clamp((u-.285)/.715)
     const head=p*(.54+p*(1.13-.67*p))
     const tail=ease((time-.795)/.44)
     const amp=Math.min(d*.25,130*scale)*(merge?.78:1)
     const arch=[-.59,.82,-.34,-.97,.64][variant]
     const pitch=[.18,.28,.32,.12,.3][variant]
     function point(t:number){
       const phase=t*tau-time*5.1
       const shift=amp*Math.sin(Math.PI*t)*side*(arch+pitch*Math.sin(phase+1.35*variant+2.2*t))
       return {x:x+dx*t+nx*shift,y:y+dy*t+ny*shift}
     }
     if(head>tail+.001){
       const span=head-tail
       const flow=Math.min(1,span*d/(64*scale))
       const tip=point(head),prev=point(head-.005)
       const angle=Math.atan2(tip.y-prev.y,tip.x-prev.x)
       const radius=(1-ease(impact/.36))*size*(10+power*2)*(merge?.8:1)
       bloom(tip.x,tip.y,5*radius,.87)
       // Sample the moving spine once. Two thinner filaments rotate around
       // it, crossing in front only on the near half of their revolution.
       const n=Math.max(28,Math.ceil(span*d/6))
       const edges:{x:number,y:number,nx:number,ny:number,width:number,twist:number,phase:number,r:number}[]=[]
       for(let i=0;i<=n;i++){
         const q=i/n,t=tail+span*q
         const a=point(t),b=point(t+.002)
         const angle=Math.atan2(b.y-a.y,b.x-a.x)
         const phase=t*9.7-time*8.4+variant
         const pulse=.95+.17*Math.sin(t*24-time*21)+.10*Math.sin(t*46-time*38)
         const swell=Math.sin(q*Math.PI)**.64
         const r=size*flow*swell
         edges.push({x:a.x,y:a.y,nx:-Math.sin(angle),ny:Math.cos(angle),
           width:r*(merge?9:12)*pulse*(.47+q),
           twist:Math.sin(phase)*r*(merge?18:26),phase,r})
       }
       // Offset both edges independently to cut tapered reflections into
       // the lacquer. Broken ivory lines catch light only on the crests.
       function ribbon(branch:number,high:number,low:number,color:string,front=false){
         if(!ctx)return
         ctx.beginPath()
         for(const edge of [high,low]){
           for(let k=0;k<=n;k++){
             const pt=edges[edge===high?k:n-k]
             const depth=branch*Math.cos(pt.phase)
             const offset=branch*pt.twist+(branch
               ?pt.r*edge*(front?Math.max(0,depth):1)*2.7
               :pt.width*edge)
             ctx.lineTo(pt.x+pt.nx*offset,pt.y+pt.ny*offset)
           }
         }
         ctx.closePath();ctx.fillStyle=color;ctx.fill()
       }
       const strands=merge?[1]:[-1,1]
       for(const s of strands){
         ribbon(s,1.48,-1.48,black)
         ribbon(s,1,-1,red)
       }
       ribbon(0,1.28,-1.28,black)
       ribbon(0,1.09,-1.09,red)
       ribbon(0,.94,-.93,wine)
       ribbon(0,.35,-.82,red)
       ribbon(0,-.45,-.72,'#ff7547')
       ribbon(0,.74,.58,'#43000e')
       for(const s of strands){
         ribbon(s,1.5,-1.5,black,true)
         ribbon(s,1,-1,red,true)
         ribbon(s,-.25,-.68,'#ffbd83',true)
       }
       for(let i=1;i<n;i++){
         const pt=edges[i]
         const shine=Math.sin(pt.phase*2.32)
         if(shine<.16)continue
         ctx.beginPath()
         ctx.ellipse(pt.x-pt.nx*pt.width*.61,pt.y-pt.ny*pt.width*.61,
           span*d/n*.8,pt.width*.13*shine,Math.atan2(-pt.nx,pt.ny),0,tau)
         ctx.fillStyle=cream;ctx.fill()
       }
       drop(tip.x,tip.y,radius,angle,Math.min(4,1+flow*3))
       glint(tip.x+Math.sin(angle)*radius*.62,tip.y-Math.cos(angle)*radius*.62,
         radius*(.82+.35*Math.sin(18*time)),angle+.4)
       // The spray falls behind the main stroke with an increasing sag.
       for(let j=0;j<Math.min(56,d/8);j++){
         const t=frac((j+seed)*.61803),age=(head-t+impact*.65)/.53
         if(age<0||age>1||t<tail*.88)continue
         const pt=point(t),a=2.17*j+seed
         const f=age*size
         const px=pt.x+Math.cos(a)*37*f,py=pt.y+Math.sin(a)*48*f+49*f*age
         if(j%7===0)glint(px,py,size*6*Math.sin(age*Math.PI),a)
         else drop(px,py,(1-age)*size*(1+j%4),a,2.9-age)
       }
     }
     if(hit){
       // Keep the source mask legible when it starts its own merge animation.
       const s=scale*(merge?.6:1)
       const fade=1-ease(impact/(merge?.55:1))
       const spread=1-(1-impact)**3
       bloom(tx,ty,s*(38+spread*70),.92*fade)
       glint(tx,ty,s*66*(1-ease(impact/.44)),bearing+.24)
       for(let j=0;j<(merge?13:seal?39:26)&&fade>0;j++){
         const a=(j+seed)*2.39996
         const r=s*(6+spread*(23+frac(j*.7143)*76))
         const px=tx+Math.cos(a)*r,py=ty+Math.sin(a)*r+s*54*impact**2
         if(j%5===0)glint(px,py,s*9*fade,a)
         else drop(px,py,s*(1.3+j%5)*fade,a,1.3+4.1*(1-spread))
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
