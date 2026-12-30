// A signed-distance sheet with viscous necks. Negative samples are inside
// the liquid. Smooth unions let bulges meet, and let a drop pinch free,
// without drawing the outline of one lobe through the next one.
const clamp=(u:number)=>Math.max(0,Math.min(1,u))
const smooth=(v:number)=>{const u=clamp(v);return u*u*(3-2*u)}
const sin=Math.sin,cos=Math.cos
const frac=(u:number)=>u-Math.floor(u)
const wave=(x:number,p:number)=>.076*sin(7.1*x+p)+.055*cos(15*x-p*.63)+.023*sin(32*x+.55*p)
const band=(v:number)=>Math.max(0,1-Math.abs(v))

// A compact lighting table for the flowing film. Two angular coordinates
// describe the surface facing the warm footlights and cool house lights.
// Narrow reflections sit inside a broader, dark band of reflected velvet.
function lighting(royal:boolean){
  const lut=new Uint8ClampedArray(256*256*4)
  for(let j=0,i=0;j<256;j++){
    const y=(j-128)/92
    for(let k=0;k<256;k++,i+=4){
      const x=(k-128)/92
      const f=x*.67+y*.45
      const depth=smooth(.53+f*.68)
      const hot=band((x+.23*y-.74)/.28)**2
      const dark=band((x-.35-.21*y)/.31)
      const reflect=band((x-.12*y+.68)/.24)*smooth(.45+y*.92)
      const light=band((x-.12*y+.7)/.069)**2*smooth(.19+y*1.18)
      const gold=band((f-.69)/.045)**2*smooth(x*2-1.18)
      lut[i]=39+147*depth+19*y+hot*55-34*dark+66*reflect+204*light+156*gold
      lut[i+1]=1+hot*6+reflect*4+105*light+(royal?102:53)*gold
      lut[i+2]=11+8*depth+6*reflect+93*light+36*gold
      lut[i+3]=255
    }
  }
  return lut
}

export function bloodWash(royal:boolean){
  // The game frame is aspect fitted. Position outside its clipping context
  // so even the landscape margins and the bottom row of controls are covered.
  const paper=document.createElement('canvas')
  paper.className='blood-wash'
  paper.setAttribute('aria-hidden','true')
  paper.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:80'
  document.body.appendChild(paper)
  const g=paper.getContext('2d',{alpha:true})!
  let w=0,h=0,unit=0,pixels:ImageData
  const lut=lighting(royal)
  const packed=new Uint32Array(lut.buffer)
  const cell=8
  let field:Float32Array,slope:Float32Array,output:Uint32Array,stride=0
  let boundary:Float32Array,normals:Float32Array
  let last=-1
  function size(){
    // The simulation grid and its upload are bounded even on HiDPI displays.
    const k=Math.min(1,720/Math.max(innerWidth,innerHeight),Math.sqrt(206000/(innerWidth*innerHeight)))
    w=paper.width=Math.max(4,Math.ceil(innerWidth*k))
    h=paper.height=Math.max(4,Math.ceil(innerHeight*k))
    unit=Math.min(w,h)
    field=new Float32Array(w*h)
    boundary=new Float32Array(w)
    normals=new Float32Array(w)
    stride=2*(Math.ceil(w/cell)+1)
    slope=new Float32Array(stride*(Math.ceil(h/cell)+1))
    pixels=g.createImageData(w,h)
    output=new Uint32Array(pixels.data.buffer)
  }

  // Curl the reflected streaks into the current. Advect both coordinates
  // continuously through the fully covered frame. Interpolate the slopes,
  // not the final highlights, so the moving glints remain sharp.
  function current(ms:number,first:number,end:number){
    const t=ms*.001
    const drift=royal?1.47:0
    const start=Math.floor(first/cell),stop=Math.min(slope.length/stride,Math.ceil(end/cell)+1)
    for(let j=start,i=start*stride;j<stop;j++){
      const y=(j*cell-h*(.94*t+.38*t*t))/unit
      for(let k=0;k<stride;k+=2){
        const x=k*cell/(unit*2)+drift
        const swirl=sin(6.2*x+4.1*y-2.8*t)+.33*cos(11*x-9*y+1.7*t)
        const u=x+.062*swirl+.018*sin(24*x+11*y+swirl)
        const v=y+.13*sin(5.9*x-4*t)+.021*cos(31*u+9*y)
        const ridge=16*u+3.4*v+.31*sin(8*v+2*t)
        const ripple=39*u-6.8*v+1.15*cos(9*v-3*u)
        slope[i++]=128+45*cos(7.2*u+2.4*v)+35*sin(ridge)+27*sin(ripple)+12*cos(81*u+18*v)
        slope[i++]=128+57*sin(4.3*v-3.8*u)+36*cos(11*v+9*u)+20*cos(ripple)+12*sin(19*u+31*v)
      }
    }
  }

  // Elliptical pools, connecting threads and flying beads share one surface.
  // Blend only a bounded patch around each, avoiding full-frame masks.
  function union(cx:number,cy:number,rx:number,ry:number,soft:number,sign=1){
    if(rx<.82||ry<.82)return
    // Air holes expose a liquid meniscus on their outside, whereas a
    // positive bead only needs the narrow shadow beyond its silhouette.
    const pad=soft+Math.max(.68,unit/460)*(sign<0?31:4)
    const y0=Math.max(0,Math.floor(cy-ry-pad)),y1=Math.min(h,Math.ceil(cy+ry+pad))
    const x0=Math.max(0,Math.floor(cx-rx-pad)),x1=Math.min(w,Math.ceil(cx+rx+pad))
    const r=Math.min(rx,ry),kx=r/rx,ky=r/ry,invSoft=.25/soft
    const limit=(r+pad)*(r+pad)
    for(let y=y0;y<y1;y++){
      const outer=Math.abs(y-cy)-ry
      // Air pockets are rounded slots cut by the receding surface. Their
      // circular ends keep a continuous specular arc even on narrow runs.
      const b=sign<0?Math.max(0,outer+rx):(y-cy)*ky
      const b2=b*b,by2=b2*ky*ky
      let idx=y*w+x0
      for(let x=x0;x<x1;x++,idx++){
        const a=(x-cx)*kx
        const u2=a*a+b2
        if(u2>=limit)continue
        const z=field[idx]*sign
        if(z<=-soft&&u2>=r*r)continue
        const u=Math.sqrt(u2)
        // Use the local ellipse normal rather than the short radius alone.
        // Even a thin, long filament therefore ends in a soft, curved tip.
        // The normal approximation underestimates distances past the tips
        // of tall ellipses. Bound it by the enclosing box so the reflection
        // fades before the end of this patch.
        const d=sign<0?u-r:Math.max(outer,Math.abs(x-cx)-rx,
          (u-r)*Math.max(.001,u)/Math.max(.001,Math.sqrt(a*a*kx*kx+by2)))
        if(d>=pad)continue
        const v=Math.max(soft-Math.abs(z-d),0)
        field[idx]=sign*(Math.min(d,z)-v*v*invSoft)
      }
    }
  }

  function draw(ms:number){
    last=ms
    if(ms<=0||ms>=914){g.clearRect(0,0,w,h);return}
    const exit=ms>=419
    const t=clamp(exit?(ms-419)/495:ms/373)
    const travel=exit?-.21+1.67*t*(.77+.23*t):-.23+1.46*t*(.71+.29*t)
    const phase=(royal?2.18:0)+ms*.003
    const frequency=.75+.54*w/h
    const stroke=Math.max(.68,unit/460)
    const span=Math.min(unit*.14,h*.1)
    // Skip rows which cannot contain liquid or even a detached bead.
    const first=exit?Math.max(0,Math.floor(h*travel-unit*.52)-5):0
    const end=exit?h:Math.max(0,Math.min(h,Math.ceil(h*travel+unit*1.10)+5))
    if(first>0)output.fill(0,0,first*w)
    if(end<h)output.fill(0,end*w)
    current(ms,first,end)
    for(let x=0;x<w;x++){
      const u=x/w*frequency
      const yEdge=h*travel+unit*wave(u,phase)
      const gradient=unit*frequency/w*(.54*cos(7.1*u+phase)-.825*sin(15*u-phase*.63)+.736*cos(32*u+.55*phase))
      normals[x]=(exit?-1:1)/Math.sqrt(1+gradient*gradient)
      boundary[x]=yEdge
    }
    for(let y=first,i=first*w;y<end;y++)for(let x=0;x<w;x++,i++)field[i]=(y-boundary[x])*normals[x]

    const n=Math.min(32,Math.round(7+7*w/h))
    for(let i=0;i<n;i++){
      const seed=i+(exit?15:1)+(royal?23:0)
      const wide=frac(seed*.618),delay=frac(seed*.417)
      const x=w*((i+.5+.39*sin(7.78*seed)) / n)+unit*.017*sin(phase*1.7+seed)
      const anchor=h*travel+unit*wave(x/w*frequency,phase)
      const wet=exit?smooth(t/.18):smooth(t/.27)
      const r=unit*(.011+.052*wide*wide)*wet
      const length=unit*(.071+.35*delay+.059*cos(phase*1.2+2*seed))*wet
      if(exit){
        // Holes in the top of the receding film open into one another.
        // Small remnants lag behind, accelerating down after the sheet.
        const air=r*(.81+1.45*t)
        union(x,anchor+length*.1,air,air+.40*length,air*.87,-1)
        const f=clamp((t-.1-delay*.34)/.53)
        const size=r*.45*Math.sin(f*Math.PI)
        const thread=unit*f*(1-f)
        union(x-.67*r,anchor-thread*1.22,size,size*(1.1+1.25*f),1.7*stroke)
        union(x+.57*r,anchor-thread*.91,size*.41,size*.76,stroke)
        continue
      }
      const split=smooth((t-.28-.49*wide)/.24)
      const drift=sin(seed*14.29+phase)*r*.56
      const neck=r*(.67-.65*split)
      const head=anchor+length
      // A broad shoulder feeds a suspended pool. When the throat collapses
      // the bead continues its fall, without carrying the shoulder with it.
      union(x,anchor,r*1.54,r*1.34,r*.9)
      union(x+.32*drift,anchor+length*(.43-.27*split),neck,length*(.59-.42*split),r*.6)
      const tear=head+unit*.31*split*split
      const radius=r*(.61+.29*delay)*(1-.23*split)
      union(x+drift,tear,radius,radius*(1.22+.74*sin(Math.PI*split)),r*.34)
      // Off-centre satellites accelerate through the opening.
      const age=clamp((t-.07-.32*delay)/.57)
      const bead=r*(.18+.12*delay)*sin(age*Math.PI)
      union(x-drift-r*1.7,anchor+length*1.05+age*age*span,bead,bead*1.59,1.5*stroke)
      union(x+drift+2.37*r,anchor+.68*length+age*age*span,bead*.51,bead*.87,stroke)
    }

    const rgba=pixels.data
    for(let y=first,i=first*w;y<end;y++){
      const row=Math.floor(y/cell)*stride
      const f=(y%cell)/cell
      let a=0,b=0,da=0,db=0
      for(let x=0;x<w;x++,i++){
        if(x%cell===0){
          const k=row+x/cell*2
          a=slope[k]*(1-f)+slope[k+stride]*f
          b=slope[k+1]*(1-f)+slope[k+stride+1]*f
          da=(slope[k+2]*(1-f)+slope[k+stride+2]*f-a)/cell
          db=(slope[k+3]*(1-f)+slope[k+stride+3]*f-b)/cell
        }else{a+=da;b+=db}
        const distance=field[i]/stroke,p=i*4
        if(distance>=3.1){output[i]=0;continue}
        if(distance>0){
          rgba[p]=23;rgba[p+1]=1;rgba[p+2]=9
          rgba[p+3]=255*Math.min(1,(3.1-distance)*.62)
          continue
        }
        const color=(a|0)+((b|0)<<8)
        if(distance<=-29){output[i]=packed[color];continue}
        const m=color*4
        let red=lut[m],green=lut[m+1],blue=lut[m+2]
        if(distance>-29){
          const nx=field[i+(x<w-1?1:0)]-field[i-(x>0?1:0)]
          const ny=field[i+(y<h-1?w:0)]-field[i-(y>0?w:0)]
          const face=clamp(.34-.35*nx-.28*ny+(a-128)*.002)
          const edge=clamp((distance+29)/20)
          const light=band((distance+2.5+3*face)/1.85)*face
          const gold=band((distance+2.45)/1.6)*(1-face)
          const vein=band((distance+7)/5)
          const core=band((distance+16)/11)
          red+=edge*(34-red*.55+68*vein-51*core)+246*light+159*gold
          green+=light*192+gold*35
          blue+=light*144+gold*20
        }
        rgba[p]=red;rgba[p+1]=green;rgba[p+2]=blue;rgba[p+3]=255
      }
    }
    g.putImageData(pixels,0,0)
  }
  function resize(){size();if(last>=0)draw(last)}
  size()
  window.addEventListener('resize',resize)
  return {draw,destroy(){window.removeEventListener('resize',resize);paper.remove()}}
}
