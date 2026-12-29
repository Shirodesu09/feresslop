"""Price audit. NumPy simulates counts of independent LUT draws in one batch."""
from collections import Counter
from compression import zstd
import argparse
import hashlib
import importlib.util
import json
from math import sqrt
from pathlib import Path
import numpy as np

def metrics(rows,cost,seed):
    hits=covered=boards=merges=upgrades=gross=squares=0
    hist=Counter()
    caps=set()
    for w,b in rows:
        p=b['payoutMultiplier']
        hist[p]+=w
        gross+=w*p
        squares+=w*p*p
        hits+=w*(p>0)
        covered+=w*(p>=100*cost)
        events=b['events']
        boards+=w*sum(e['type'] in ('reveal','secondChanceDrop') or 'entryBoard' in e for e in events)
        merges+=w*any(e['type']=='wildMerge' for e in events)
        upgrades+=w*any(e['type']=='banish' for e in events)
        if p==3000000:
            caps.add(tuple(next(e['board'] for e in reversed(events) if e['type']=='reveal')))
    mass=sum(hist.values())
    ordered=sorted(hist)
    median=0
    running=0
    for p in ordered:
        running+=hist[p]
        if running*2>=mass:
            median=p
            break
    bands=len({p//100000 for p in ordered if 200000<=p<3000000})
    assert len(caps)==20 and abs(gross/mass/cost-96.6)<.00001
    sd=sqrt(squares/mass-(gross/mass)**2)/(cost*100)
    draws=20_000_000
    counts=np.random.default_rng(seed).multinomial(draws,[hist[p]/mass for p in ordered])
    p=np.array(ordered)
    sampled=float(counts@p)/draws/cost
    width=1.96*sd*100/sqrt(draws)
    return dict(cost=cost,rtp=round(gross/mass/cost,7),hit=round(100*hits/mass,3),
        recovery=round(100*covered/mass,3),median=median/100,mean_boards=round(boards/mass,3),
        merge=round(100*merges/mass,3),upgrade=round(100*upgrades/mass,3),sd=round(sd,3),
        bands=bands,cap_grids=len(caps),seed=seed,draws=draws,sampled_rtp=round(sampled,4),
        ci95=[round(sampled-width,4),round(sampled+width,4)],
        sampled_hit=round(100*int(counts[p>0].sum())/draws,4),
        sampled_recovery=round(100*int(counts[p>=cost*100].sum())/draws,4))

def fixtures(root,m):
    lut=(root/m['weights']).read_text().splitlines()
    data=zstd.decompress((root/m['events']).read_bytes()).splitlines()
    for i,(row,book) in enumerate(zip(lut,data,strict=True)):
        j,w,p=map(int,row.split(','))
        b=json.loads(book)
        assert i==j==b['id'] and p==b['payoutMultiplier'] and w>0
        yield w,b

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parent)
    args=parser.parse_args()
    root=args.root/'fixtures'
    code=args.root/'generate.py'
    spec=importlib.util.spec_from_file_location('model',code)
    model=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(model)
    report={'generator_sha256':hashlib.sha256(code.read_bytes()).hexdigest(),'modes':{},'controls':{}}
    for i,m in enumerate(json.loads((root/'index.json').read_text())['modes']):
        name=m['name']
        values=metrics(fixtures(root,m),m['cost'],74213+i)
        assert values['bands']==28
        print(name,values,flush=True)
        report['modes'][name]=values
    # Same price, funding, seed streams and fitter. Change only the named lever.
    for mode,pair in [('feature',(8,4)),('super',model.STARTERS),('extreme',model.STARTERS)]:
        # For the feature control change starters. For Super and Extreme keep
        # all eight paying symbols available, retaining all other rules.
        model.Round.remove_lows=mode=='feature'
        books,weights=model.build_mode(mode,pair)
        stats=metrics(zip(weights,books,strict=True),model.COSTS[mode],84312+len(report['controls']))
        report['controls'][mode]=stats
        print('control',mode,stats,flush=True)
    (args.root/'pricing.json').write_text(json.dumps(report,indent=2)+'\n')
