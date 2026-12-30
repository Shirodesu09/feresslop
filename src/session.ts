import rules from '../math/main/fixtures/rules.json'
import {titles,type Config,type Mode,type Event} from './types'
import artwork from '../artwork/masquerade/symbols.json'

const query=new URLSearchParams(location.search)
// A premium study is always a recording, including the short preview URL.
export const premiumStudy=query.get('premiums')==='study'
export const replayOnly=premiumStudy||query.get('replay')==='true'
const socialTokens=['XSC','XGC','XEC']
export const socialLaunch=query.get('social')==='true'||socialTokens.includes(query.get('currency')??'')
const suffix: Record<string,string>={XSC:'SC',XGC:'GC',XEC:'SC'}
const prefixes:Record<string,string>={USD:'$',EUR:'€',JPY:'¥',CAD:'CA$',MXN:'MX$'}
function locale(){
 try{return Intl.getCanonicalLocales(query.get('lang')||'en-US')[0]}catch{return 'en-US'}
}
const language=locale()

// Display precision is independent of the wallet scale. Win multipliers
// can add two more decimal places to the server's amount units.
export function formatAmount(value:number,cfg:Config){
 const code=cfg.currency
 const digits=code==='JPY'?0:code==='BTC'?6:cfg.displayDecimals??cfg.decimals
 const amount=(value/10**cfg.decimals).toLocaleString(language,{
   minimumFractionDigits:digits,maximumFractionDigits:Math.max(digits,cfg.decimals+2)
 })
 return prefixes[code]?prefixes[code]+amount:amount+' '+(suffix[code]??code)
}
export function sessionConfig(session:Config):Config{
 const {minBet=1,maxBet=Number.MAX_SAFE_INTEGER,stepBet=1}=session
 const levels=[...new Set(session.levels)].filter(v=>Number.isSafeInteger(v)&&v>0&&v>=minBet&&v<=maxBet&&v%stepBet===0).sort((a,b)=>a-b)
 if(!levels.length)throw Error('No valid play levels')
 const social=socialLaunch||session.jurisdiction?.socialCasino||socialTokens.includes(session.currency)
 const currency=social&&!socialTokens.includes(session.currency)?(query.get('currency')==='XSC'?'XSC':'XGC'):session.currency
 // Artwork labels belong to the client. Preserve the numeric ID and pay
 // table used by the server and the original recorded rounds.
 const names=session.names.map((name,i)=>artwork.symbols[i]?.name??name)
 return {...session,levels,currency,social,names}
}
export const classicNames=rules.names.slice(0,4)
export function initialLevel(cfg:Config){
 const index=cfg.levels.indexOf(cfg.round?.bet??cfg.defaultBetLevel??cfg.levels[0])
 return index>=0?index:Math.max(0,cfg.levels.indexOf(cfg.defaultBetLevel??cfg.levels[0]))
}

export type Recording={mode:Mode,events:Event[],amount:number,cost:number,multiplier:number}
export async function loadRecording():Promise<{config:Config,recording:Recording}>{
 const mode=(query.get('mode')??(premiumStudy?'base':null)) as Mode
 const id=query.get('event')??(premiumStudy?'4770':null)
 const game=query.get('game')||'masque'
 const version=query.get('version')||'1'
 if(!Object.hasOwn(titles,mode)||!id||![id,game,version].every(s=>/^[a-z0-9_-]+$/i.test(s)))throw Error('Invalid replay link')
 const server=query.get('rgs_url')||location.origin
 const base=new URL(server.includes('://')?server:'https://'+server)
 if(base.origin!==location.origin&&base.protocol!=='https:')throw Error('Invalid replay server')
 const url=new URL('/bet/replay/'+[game,version,mode,id].join('/'),base.origin)
 const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error('Replay unavailable')
 const data=await res.json()
 const events:Event[]=data.state
 const end=Array.isArray(events)?events.at(-1):undefined
 if(end?.type!=='finalWin'||!Number.isSafeInteger(end.amount)||end.amount<0||
    !Number.isFinite(data.payoutMultiplier)||end.amount/100!==data.payoutMultiplier||
    !Number.isFinite(data.costMultiplier)||data.costMultiplier<=0||
    events.reduce((sum,e)=>sum+(e.type==='winInfo'?e.amount:0),0)!==end.amount)
    throw Error('Inconsistent replay')
 const raw=Number(query.get('amount'))
 const amount=Number.isSafeInteger(raw)&&raw>0&&Number.isSafeInteger(raw*data.costMultiplier)?raw:1_000_000
 const requested=(query.get('currency')||'CR').toUpperCase()
 const currency=/^[A-Z]{2,5}$/.test(requested)?requested:'CR'
 // A recorded math version can have a different mode price from the local build.
 const costs={...rules.costs,[mode]:data.costMultiplier}
 const config=sessionConfig({...rules,costs,session:'',levels:[amount],balance:null,round:null,decimals:6,displayDecimals:2,currency})
 return {config,recording:{mode,amount,events,cost:amount*data.costMultiplier,multiplier:data.costMultiplier}}
}
