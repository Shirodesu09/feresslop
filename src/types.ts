export const titles = {base:'Base',enhancer:'Bonus Enhancer',feature:'Feature Spin',regular:'Regular Bonus',super:'Super Bonus',extreme:'Extreme Spin'}
export type Mode = keyof typeof titles
export type Pair = [number,number]
export type Presentation='return'|'credit'|'win'|'big'|'mega'|'epic'|'maximum'
export type CountStep=[Extract<Presentation,'big'|'mega'|'epic'|'maximum'>,number]
export type Event =
 | {type:'reveal',summoned?:boolean,phase:Mode,spin:number,board:number[],startMultiplicity:number,held:number[],wilds:Pair[]}
 | {type:'wildLock',position:number,value:number,besideMax:boolean}
 | {type:'wildMerge',source:number,target:number,value:number,replacement:number}
 | {type:'respinStart',feature:boolean,maxReveals:number}
 | {type:'respinEnd',reason:string,spinsPlayed:number,amount:number}
 | {type:'secondChanceWipe',removed:number[],locked:number[]}
 | {type:'secondChanceDrop',moves:Pair[],newCells:Pair[]}
 | {type:'winInfo',amount:number,total:number,ways:number,wins:{symbol:number,positions:number[],amount:number,ways:number,length:number}[]}
 | {type:'maxWin',amount:number}
 | {type:'finalWin',amount:number,presentation:Presentation,steps?:CountStep[],milestones?:number[],showResult?:boolean}
 | {type:'bonusTrigger',tier:Mode,scatterPositions:number[],entryBoard?:number[]}
 | {type:'bonusStart',tier:Mode,remaining:number}
 | {type:'spinEnd',gained:number,blood:number,remaining:number}
 | {type:'banish',symbol:number,removed:number,extraSpins:number}
 | {type:'bonusEnd',reason:string,spinsPlayed:number,amount:number}
export type Round = {active?:boolean,events:Event[],mode:Mode,bet:number,payout:number}
export type Wallet = {balance:number|null,round:Round|null}
export type Config = Wallet & {bonusExamples?:boolean,session:string,currency:string,decimals:number,displayDecimals?:number,social?:boolean,jurisdiction?:{socialCasino?:boolean},levels:number[],defaultBetLevel?:number,minBet?:number,maxBet?:number,stepBet?:number,featureWilds:number[],names:string[],pays:number[][],costs:Record<Mode,number>,opening:number[],cap:number}
export async function request<T=Wallet>(path:string,args:object={}):Promise<T>{
 const res=await fetch('/demo/'+path,{method:'POST',body:JSON.stringify({session:sessionStorage.vigil,...args})})
 if(!res.ok)throw Error('Demo connection interrupted')
 return res.json()
}
