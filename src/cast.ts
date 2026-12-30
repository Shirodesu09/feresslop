import {cells} from './board'

// Canvas and WebGL have independent RAF callbacks. Whichever runs first
// samples the hand once for both renderers at the same browser timestamp.
export const samplePerformer=new WeakMap<HTMLElement,(now:number)=>void>()

export type Cast={
  cell:number,variant:number,power:number,side:number,
  started:number,duration:number,seal:boolean,merge:boolean
}

// This is a visual cue. Only the supplied destination and the current
// gesture affect its trajectory. There is no random outcome selection here.
export function planCast(cell:number,source:number,value:number,order:number,quick:boolean):Cast{
  const dest=cells[cell],seal=cell<0
  const variant=seal?(value>1?4:3):(order+dest.c+dest.row)%3
  const power=seal?(value>1?1.45:1.15):value===16?1.35:value===8?1.25:value===4?1:.8
  const merge=source>=0
  const duration=seal?550:merge?435+dest.c*22:525+dest.c*34+variant*36
  return {cell,merge,variant,power,side:source<cell?-1:1,seal,started:performance.now(),duration:duration*(quick?.6:1)}
}
export function gesture(cast:Cast,now:number){
  const age=(now-cast.started)/cast.duration
  const bell=(v:number)=>Math.exp(-v*v)
  const aim=cast.seal?-.62:(cells[cast.cell].y-230)/173
  // The elbow leads. Fingers unfurl after the projectile leaves her palm.
  return {age,aim,flick:bell((age-.66)/.17),wind:bell((age-.19)/.13),reach:bell((age-.56)/.225),
    sweep:cast.side*[.1,-.17,.25,-.06,.15][cast.variant],force:cast.power}
}
