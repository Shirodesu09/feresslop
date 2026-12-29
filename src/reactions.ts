import type {Level} from './winBurst'

// The performer only receives the last visible cue, never the pending book.
export type CueName='watch'|'third'|'miss'|'merge'|'catch'|'lock'|'crown'|Level
export type ReelCue={kind:CueName,at:number,column:number,row:number,power:number,quick:boolean}
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const pulse=(t:number,peak:number,width:number)=>Math.exp(-(((t-peak)/width)**2))

// Use the presentation clock. No timers, promises or callbacks can outlive
// an interrupted performance. A fast eye movement leads the larger gestures.
export function reaction(cue:ReelCue|undefined,now:number){
  const kind=cue?.kind
  const t=cue?Math.max(0,(now-cue.at)*.001)*(cue.quick?1.63:1):0
  const power=cue?.power??0
  const watch=kind==='watch'?1:0
  const third=kind==='third'?1-ease((t-.31)/.42):0
  const miss=kind==='miss'?1-ease(t/.44):0
  const follow=watch+miss+third
  const startle=watch?pulse(t,.115,.112):0
  const release=kind==='miss'?pulse(t,.31,.22):0
  const surprise=kind==='third'?pulse(t,.19,.155):0
  const hook=kind==='merge'?power*(ease(t/.21)-ease((t-.27)/.19)):0
  const recoil=kind==='catch'?power*(pulse(t,.12,.107)-.24*pulse(t,.32,.10)):0
  const lock=kind==='lock'?pulse(t,.13,.127):0
  const rank=kind==='big'?1:kind==='mega'?2:kind==='epic'?3:kind==='crown'?4:0
  const charge=kind==='maximum'?ease(t/.26):0
  const fan=rank?(.52+.12*rank):0
  const laugh=fan*(pulse(t,.28,.17)+.67*pulse(t,.61,.14)+.32*pulse(t,.91,.13))
  const present=fan*(.75+.25*Math.cos(t*2.3))
  const hit=fan*pulse(t,.22,.145)
  const target=kind==='merge'||kind==='catch'||kind==='lock'?1-ease((t-.25)/.52):0
  return {follow,startle,release,surprise,hook,recoil,lock,rank,charge,laugh,present,hit,
    age:t,aim:target*(cue?.row??0),target,eye:kind==='watch'?ease(t/.27):kind==='miss'?1-ease(t/.25):third,
    crown:rank===2||rank===3?1:rank?ease(t/.24):kind==='maximum'?1-charge:0}
}

// A short exponential follow keeps shoulders and gaze continuous on interrupt.
export function makeResponse(){
  const rig={lean:0,dip:0,chin:0,arm:0,wrist:0,pupil:0,raise:0,grin:0}
  return (c:ReturnType<typeof reaction>,dt:number,column:number,portrait:boolean,quiet:boolean)=>{
    const {follow,startle,release,surprise,hook,recoil,lock,charge,present,laugh,hit,target,aim}=c
    const move=(key:keyof typeof rig,value:number,rate=14)=>{
      rig[key]=quiet?0:rig[key]+(value-rig[key])*(1-Math.exp(-rate*dt))
    }
    const watch=follow*(.8+column*.07)
    move('lean',watch+.32*lock+.28*target-.69*hook-.45*release-.76*present-.39*recoil+.35*charge)
    move('dip',.67*watch+.53*charge-startle-.75*surprise+release+.55*hook-.68*recoil-.72*hit-.22*present)
    move('chin',.078*watch-.115*startle+.16*release-.195*surprise+.085*hook+.092*aim-.116*recoil
      -.124*present-.091*laugh+.069*charge+(portrait?.095:0)*(follow+target))
    move('arm',-.128*watch-.143*startle+.175*release-.158*surprise-.24*hook+.14*recoil
      -.205*present-.12*hit+.127*charge+.083*aim,17)
    move('wrist',.136*watch-.18*startle+.18*release-.19*surprise-.35*hook+.31*recoil
      -.16*hit+.115*present+.19*charge,21)
    move('pupil',follow*(.15+.086*column)+target*.41+.18*present-.21*release,32)
    move('raise',.45*watch+startle+surprise-.49*release+recoil+hit+.57*lock,21)
    move('grin',.37*watch+.78*surprise+.38*lock+.65*recoil+.55*present+1.05*laugh-.43*release,19)
    return rig
  }
}
