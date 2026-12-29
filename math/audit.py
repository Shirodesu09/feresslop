"""Read actual on-disk books and integer LUTs. Simulate offline draws only."""
from generate import OUT, CAP, validate
from compression import zstd
from itertools import accumulate
from bisect import bisect_right
from math import sqrt
import json
from random import Random

def audit(m, draws=2_000_000):
    rng=Random(7351)
    rows=[list(map(int,l.split(','))) for l in (OUT/m['weights']).read_text().splitlines()]
    books=zstd.decompress((OUT/m['events']).read_bytes()).splitlines()
    assert len(books)==len(rows)
    results=[]
    weights=[]
    for i,line in enumerate(books):
        b=json.loads(line)
        validate(b)
        idx,w,pay=rows[i]
        assert idx==i==b['id'] and w>0 and b['payoutMultiplier']==pay
        events=b['events']
        bonus=next((e for e in events if e['type']=='bonusEnd'),None)
        assert not bonus or bonus['amount']>0
        results.append((pay,int(pay>0),int(bool(bonus)),int(pay==CAP),
                        sum(e['type']=='reveal' for e in events),int(any(e['type']=='wildMerge' for e in events)),
                        int(pay>=100*m['cost'])))
        weights.append(w)
    cumulative=list(accumulate(weights))
    total=cumulative[-1]
    def mean(j):
        return sum(w*r[j] for w,r in zip(weights,results))/total
    cost=m['cost']*100
    rtp=mean(0)/cost
    assert abs(rtp-.966)<.000001
    if m['name']=='base':
        assert abs(mean(1)-.21)<.000001
    sums=[0]*7
    for _ in range(draws):
        row=results[bisect_right(cumulative,rng.randrange(total))]
        for j,x in enumerate(row):
            sums[j]+=x
    return dict(books=len(rows),rtp_pct=round(rtp*100,7),hit_pct=round(mean(1)*100,5),
                break_even_or_better_pct=round(mean(6)*100,3),free_spins_pct=round(mean(2)*100,5),
                max_win=CAP/100,cap_probability=mean(3),mean_reveals=round(mean(4),3),
                merge_pct=round(mean(5)*100,3),sd_cost_units=round(sqrt(sum(w*(r[0]/cost-rtp)**2 for w,r in zip(weights,results))/total),4),
                sample=dict(draws=draws,rtp_pct=round(sums[0]*100/cost/draws,4),hit_pct=sums[1]*100/draws,
                            free_spin_bonuses=sums[2],caps=sums[3],merges=sums[5]))

if __name__=='__main__':
    stats={}
    for m in json.loads((OUT/'index.json').read_text())['modes']:
        stats[m['name']]=audit(m)
        print(m['name'],stats[m['name']],flush=True)
    (OUT.parent/'audit.json').write_text(json.dumps(stats,indent=2))
