import sharp from 'sharp'

// Select the stage metal by hue, preserving garnets, blood, ivory and the
// black ink. Bake in the atlas so the game pays no per-frame filter cost.
export async function stageMetal(source,strength=1){
  const {data,info:{width,height}}=await source.ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const fade=(lo,hi,v)=>{
    const t=Math.min(1,Math.max(0,(v-lo)/(hi-lo)))
    return t*t*(3-2*t)
  }
  for(let p=0;p<data.length;p+=4){
    const r=data[p],g=data[p+1],b=data[p+2]
    if(r<=b+5||g<=b||g>r+5)continue
    const mask=fade(.16,.42,(g-b)/(r-b))*fade(6,48,r-b)*strength
    if(!mask)continue
    const y=.26*r+.65*g+.09*b
    const glint=fade(163,237,y)
    const mix=(original,value)=>Math.round(Math.min(255,original+(value-original)*mask))
    data[p]=mix(r,y*(.79+.27*glint))
    data[p+1]=mix(g,y*(.88+.16*glint))
    data[p+2]=mix(b,y*(1.025-.01*glint))
  }
  return sharp(data,{raw:{width,height,channels:4}})
}
