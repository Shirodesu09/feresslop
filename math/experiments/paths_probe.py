"""Unweighted route feasibility and in-memory matched ticket trial, Python 3.14."""
from collections import Counter
from compression import zstd
import json
from pathlib import Path
from random import Random
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import generate as g


CAP = g.CAP

LIMIT = 12_000


def read(mode):
    books = list(map(json.loads, zstd.decompress((g.OUT / (mode+'.jsonl.zst')).read_bytes()).splitlines()))
    rows = [tuple(map(int,r.split(','))) for r in (g.OUT/(mode+'.csv')).read_text().splitlines()]
    assert len(books)==len(rows)
    for (i,w,p),b in zip(rows,books):
        assert w>0 and b['id']==i and b['payoutMultiplier']==p
    return books, [w for i,w,p in rows]


def eligible(b, seen):
    events = b['events']
    if b['payoutMultiplier']==CAP:
        hits = [e['amount'] for e in events if e['type']=='winInfo']
        overflow = sum(w.get('rawAmount',w['amount'])-w['amount']
                       for e in events if e['type']=='winInfo' for w in e['wins'])
        if overflow>CAP//10 or (hits[-1]<CAP*.4 and (hits[-1]<CAP*.1 or sum(p>=CAP*.1 for p in hits)<3)):
            return False
    grids = [tuple(e['board']) for e in events if e['type']=='reveal']
    if grids[-1] in seen or len(set(grids))!=len(grids):
        return False
    seen.add(grids[-1])
    return True


def probe(mode, route, seed, seen, limit=LIMIT):
    from test_math import Tests
    replay = Tests().replay
    bins = Counter()
    raw = Counter()
    peak = 0
    picks = []
    for i in range(limit):
        b = g.Round(Random(seed+i),upper=True).play(mode,route)
        p = b['payoutMultiplier']
        peak = max(peak,p)
        bucket = p//100_000
        if bucket<2:
            continue
        raw[bucket]+=1
        if not eligible(b,seen):
            continue
        bins[bucket]+=1
        if bins[bucket] <= (10 if bucket==30 else 3):
            g.validate(b)
            replay(json.loads(json.dumps(b)),mode)
            picks.append((seed+i,b))
    return dict(seed=seed,attempts=limit,peak_base=peak/100,raw_2k_plus=sum(raw.values()),
                raw_caps=raw[30],eligible_caps=bins[30],eligible_bands=len(bins)-int(30 in bins),
                eligible_by_band=dict(sorted(bins.items())),selected_seeds=[s for s,b in picks]),picks


def totals(books, weights, ids):
    return sum(weights[i] for i in ids),sum(weights[i]*books[i]['payoutMultiplier'] for i in ids)


def mix(mode, books, weights, seeds=None):
    """Replace half of each upper band in-place, preserving exact trigger mass and EV."""
    assert mode in ('base','enhancer') and len(books)==len(weights)
    if seeds is None:
        seeds=json.loads((HERE/'paths_probe.json').read_text())[mode]['regular']['selected_seeds']
    def ids(route):
        return [i for i,b in enumerate(books) if b['criteria']==route]
    def pay(i):
        return books[i]['payoutMultiplier']
    before={r:totals(books,weights,ids(r)) for r in ('regular','super')}
    bands={n:[] for n in range(2,31)}
    for i,b in enumerate(books):
        if pay(i)>=200_000:
            assert b['criteria']=='super'
            bands[pay(i)//100_000].append(i)
    assert all(len(v)==(20 if n==30 else 6) for n,v in bands.items())
    upper=[i for n,v in bands.items() if n!=30 for i in v]
    _,gross=totals(books,weights,upper)
    for seed in seeds:
        b=g.Round(Random(seed),upper=True).play(mode,'regular')
        i=bands[b['payoutMultiplier']//100_000].pop()
        b['id']=books[i]['id']
        g.validate(b)
        books[i]=json.loads(json.dumps(b))
    assert all(len(v)==(10 if n==30 else 3) for n,v in bands.items())
    seen=set()
    for b in books:
        if b['payoutMultiplier']>=200_000:
            assert eligible(b,seen)
    # Match the generator's power-law allocation and retain every cap ticket.
    raw=[(pay(i)/200_000)**-2.65 for i in upper]
    scale=gross/sum(x*pay(i) for x,i in zip(raw,upper))
    for i,x in zip(upper,raw):
        weights[i]=max(1,round(scale*x))
    for route,(mass,ev) in before.items():
        indices=ids(route)
        ordinary=[i for i in indices if pay(i)<200_000]
        m,e=totals(books,weights,[i for i in indices if pay(i)>=200_000])
        fitted=g.weight_pool([books[i] for i in ordinary],mass-m,(ev-e)/(mass-m)/100,
                             g.COSTS[mode],g.RECOVERY[mode])
        for i,w in zip(ordinary,fitted,strict=True):
            weights[i]=w
        # Close integer rounding dust using a wide transfer then a 0.1x step.
        weights[max(ordinary,key=weights.__getitem__)]+=mass-m-sum(fitted)
        pairs={pay(i):i for i in ordinary}
        low=min(p for p in pairs if p+10 in pairs)
        for a,b in [(min(ordinary,key=pay),max(ordinary,key=pay)),(pairs[low],pairs[low+10])]:
            diff=ev-totals(books,weights,indices)[1]
            delta=diff//(pay(b)-pay(a))
            weights[a]-=delta
            weights[b]+=delta
        assert totals(books,weights,indices)==(mass,ev)
    assert min(weights)>0


def stats(mode,books,weights):
    w,p=totals(books,weights,range(len(books)))
    cost=g.COSTS[mode]*100
    metrics=Counter()
    for b,n in zip(books,weights):
        metrics['hit_pct']+=100*n*(b['payoutMultiplier']>0)
        metrics['recovery_pct']+=100*n*(b['payoutMultiplier']>=cost)
        metrics['boards']+=n*sum(e['type'] in ('reveal','secondChanceDrop') for e in b['events'])
        metrics['cap_pct']+=100*n*(b['payoutMultiplier']==CAP)
    return dict(rtp_pct=100*p/(w*cost),**{k:v/w for k,v in metrics.items()})


def run():
    report = dict(note="Unweighted generator proposals test feasibility only. Trial stats use full integer weights.")
    for mode,seed in [('base',40_000_000), ('enhancer',41_000_000)]:
        books,weights=read(mode)
        seen = {tuple([e for e in b['events'] if e['type']=='reveal'][-1]['board']) for b in books if b['payoutMultiplier']>=200_000}
        result = report[mode] = {}
        for route,offset in [('sticky',0),('regular',100_000)]:
            summary,picks = probe(mode,route,seed+offset,seen)
            result[route] = summary
            print(mode,route,len(picks),summary['peak_base'],summary['eligible_caps'],summary['eligible_bands'],flush=True)
        result['control']=stats(mode,books,weights)
        mix(mode,books,weights,result['regular']['selected_seeds'])
        result['trial']=stats(mode,books,weights)
        print(mode,result['control'],result['trial'],flush=True)
    (HERE/'paths_probe.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__=='__main__':
    run()
