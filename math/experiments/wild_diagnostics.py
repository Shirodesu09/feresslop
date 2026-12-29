"""Independent ticket-weighted diagnostics for Balance v3. No random draws."""
from compression import zstd
import json
from collections import defaultdict
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parent
DEST=ROOT/'balance_v3'


def collect(folder, mode):
    groups=defaultdict(list)
    with zstd.open(folder/(mode+'.jsonl.zst')) as stream, (folder/(mode+'.csv')).open() as table:
        for line,row in zip(stream,table,strict=True):
            b=json.loads(line)
            i,w,p=map(int,row.split(','))
            assert i==b['id'] and p==b['payoutMultiplier']
            if b['criteria'] not in ('regular','super'):
                continue
            tier=b['criteria']
            cost=10000 if tier=='regular' else 25000
            spin=0
            starts=[]
            touches=[]
            won=[]
            credit=[]
            cash=0
            for e in b['events']:
                if e['type']=='reveal' and e['phase']==tier:
                    spin=e['spin']
                if not spin:
                    continue
                if e['type'] in ('wildLock','wildMerge'):
                    starts.append((spin,e.get('position',e.get('source'))))
                if e['type']=='winInfo':
                    cash+=e['amount']
                    won.append(spin)
                    credit.append(e['amount'])
                    if any(starts[0][1] in win['positions'] for win in e['wins']):
                        touches.append(spin)
                if e['type']=='bonusEnd':
                    assert e['amount']==cash
            assert starts[0][0]==1 and cash>0
            cell=starts[0][1]
            second=starts[1] if len(starts)>1 else (0,-10)
            groups[tier].append([w,i,cash/cost,cell,won[0],touches[0] if touches else 99,
                                 credit[0]/cost if won[0]==1 else 0,
                                 2+(second[1]-3)//4 if second[0] else 0,
                                 any(cell>=15 for _,cell in starts[1:]),p>cash,
                                 sum(v for s,v in zip(won,credit) if s<=3)/cost,spin])
    return groups


def metrics(rows):
    w,ids,y,cell,won,touch,first,second,later,entry,three,spins=np.array(rows).T
    reel=2+(cell-3)//4
    def stats(sel):
        n=w[sel].sum()
        if not n:
            return None
        part=w[sel]/n
        def pct(mask):
            return 100*float(part@mask[sel])
        return dict(share_pct=100*n/w.sum(),effective=float(1/(part@part)),low_pct=pct(y<.1),
                    below_quarter_pct=pct(y<.25),recovery_pct=pct(y>=1),double_pct=pct(y>=2),
                    no_pay_first_three_pct=pct(won>3),wild_used_by_three_pct=pct(touch<=3),
                    wild_unused_pct=pct(touch==99),last_reel_later_pct=pct(later==1),
                    remaining_after_three=float(part@(y-three)[sel]))
    def by_reel(mask):
        return [stats((reel==j)&mask) for j in range(2,6)]
    result={key:by_reel(mask) for key,mask in {
        'all':w>0,'first_miss':first==0,'first_low':(first>0)&(first<.02),
        'first_medium':(first>=.02)&(first<.1),'first_high':first>=.1,
        'blank_trigger':entry==0,'paid_trigger':entry==1,'first_three_missed':three==0,
        'another_fifth':later==1,'no_later_fifth':later==0}.items()}
    result['second_arrival_reel']=[stats(second==j) for j in range(2,6)]
    result['by_cell']=[stats(cell==c) for c in range(3,18)]
    # Compare full discrete conditional CDFs, including ties once per payout.
    _,rank=np.unique(y,return_inverse=True)
    cdf=[]
    for j in range(2,6):
        mass=np.bincount(rank,w*(reel==j))
        cdf.append(mass.cumsum()/mass.sum())
    result['max_pairwise_cdf_gap_pp']=float(100*np.ptp(cdf,axis=0).max())
    result['examples']={}
    for k,mask in [('recovers_after_miss',(first==0)&(y>=1)&(y<3)),
                   ('low',(y<.1)),('typical',(y>.5)&(y<1)),('fivefold',(y>=5)&(y<10))]:
        idx=np.flatnonzero((reel==5)&mask)
        if len(idx):
            j=idx[np.argmax(w[idx])]
            result['examples'][k]=dict(id=int(ids[j]),multiple=float(y[j]),first_use=int(touch[j]))
    return result


def main():
    out={}
    for version,folder in [('original',ROOT.parent/'fixtures'),('v2',ROOT/'balance_v2'/'fixtures'),('v3',DEST/'fixtures')]:
        out[version]={}
        for mode in ('regular','super','base','enhancer'):
            for tier,rows in collect(folder,mode).items():
                result=metrics(rows)
                out[version][mode+'_'+tier]=result
                print(version,mode,tier,round(result['max_pairwise_cdf_gap_pp'],2),
                      'reel5 first three missed/used',*[round(result['all'][3][k],2) for k in
                      ('no_pay_first_three_pct','wild_used_by_three_pct','wild_unused_pct')],flush=True)
    (DEST/'diagnostics.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')


if __name__=='__main__':
    main()
