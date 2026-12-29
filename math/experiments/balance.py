"""Run with Python 3.14 + NumPy 2. Builds only experiments/balance_v1."""
from collections import Counter
from compression import zstd
from hashlib import sha256
import json
import math
from pathlib import Path
import shutil
import unittest
from unittest.mock import patch

import numpy as np
import paths_probe as paths
import generate as g
import stake_check
import test_math
import test_pace

ROOT = Path(__file__).resolve().parent
DEST = ROOT / 'balance_v1'
FIX = DEST / 'fixtures'
DRAWS = 20_000_000
# Multipliers on the prior before fitting. Last number scales subcap 5x+ awards.
PARAMETERS = {'feature': (.50, .38, 1.), 'super': (.50, .38, 1.), 'extreme': (.30, .38, .85)}


def bump(x, center, width):
    return np.exp(-.5 * (np.log(np.maximum(x, 1e-9) / center) / width)**2)


def refit(weights, pay, ids, unit, preference, shift=0, taper=None):
    """Fit two moments, then close integer residuals without changing any payout."""
    old = [weights[i] for i in ids]
    p = [pay[i] for i in ids]
    mass = sum(old)
    gross = sum(a*b for a,b in zip(old,p)) + shift
    target = gross / (unit*mass)
    x = np.array(p)/unit
    y = np.array(old)/mass * preference(x)
    u = np.log1p(x)
    gate = np.ones_like(x) if taper is None else taper(x)
    # Newton iteration on log weights. Taper avoids a jump at the protected tail.
    for _ in range(30):
        delta = np.array([1-y.sum(), target-y@x])
        if max(abs(delta)) < 1e-13:
            break
        z = y*gate
        a,b = np.linalg.solve([[z.sum(), z@u], [z@x, (z*u)@x]], delta)
        y *= np.exp(gate*(a+b*u))
    else:
        raise ValueError('moment fit failed')
    tickets = [max(1,round(float(q)*mass)) for q in y]
    # Use ordinary awards for rounding. Never touch the cap or protected tail.
    pool = {p[i]:i for i in range(len(p)) if gate[i] == 1 and tickets[i] > 1_000_000}
    small = next(v for v in sorted(pool) if v+10 in pool)
    tickets[max(pool.values(),key=tickets.__getitem__)] += mass-sum(tickets)
    for lo,hi in [(min(pool),max(pool)), (small,small+10)]:
        diff = gross-sum(a*b for a,b in zip(tickets,p))
        move = diff//(hi-lo)
        tickets[pool[lo]] -= move
        tickets[pool[hi]] += move
    assert sum(tickets)==mass and min(tickets)>0
    assert sum(a*b for a,b in zip(tickets,p))==gross
    for i,n in zip(ids,tickets,strict=True):
        weights[i] = n


def naturals(books, weights, strength):
    pay = [b['payoutMultiplier'] for b in books]
    for route in ('regular','super'):
        ids = [i for i,b in enumerate(books) if b['criteria']==route and pay[i]<200000]
        refit(weights,pay,ids,100*g.COSTS[route],lambda x: 1+strength*bump(x,1.15,.85))


def enhance(books, weights, transfer):
    """Move a specified number of base bets per sticky round into plain hits."""
    pay = [b['payoutMultiplier'] for b in books]
    sticky = [i for i,b in enumerate(books) if b['criteria']=='sticky']
    shift = 100*transfer*sum(weights[i] for i in sticky)
    ids = [i for i,b in enumerate(books) if b['criteria']=='plain' and pay[i]]
    refit(weights,pay,ids,300,lambda x: (1+3*bump(x,1.55,.30))*(1-.25*np.exp(-.5*(x/.12)**2)),shift)
    refit(weights,pay,[i for i in sticky if pay[i]],300,lambda x: 1+bump(x,1.7,.40),-shift)


def purchases(mode, books, weights, params):
    low, middle, upper = params
    price = 100*g.COSTS[mode]
    pay = [b['payoutMultiplier'] for b in books]
    ids = [i for i,v in enumerate(pay) if v<g.CAP]
    def taper(x):
        return np.clip((5-x)/2,0,1)
    def prior(x):
        # Broad preferences around partial and profitable outcomes, no break-even step.
        curve = (1-.20*bump(x,.82,.22))*(1+.33*bump(x,.37,.38))*(1+middle*bump(x,1.32,.28))
        curve *= 1-(1-low)*np.exp(-.5*(x/.13)**2)
        return upper**(1-taper(x))*curve**taper(x)
    refit(weights,pay,ids,price,prior,taper=taper)


def summary(mode, books, weights, seed=None):
    unit = 100*g.COSTS[mode]
    pay = [b['payoutMultiplier'] for b in books]
    total = sum(weights)
    gross = sum(p*w for p,w in zip(pay,weights))
    hist, group, returns, caps = Counter(), Counter(), Counter(), Counter()
    boards = 0
    for b,w,p in zip(books,weights,pay,strict=True):
        hist[p] += w
        kind = b['criteria']
        group[kind] += w
        returns[kind] += p*w
        if p==g.CAP:
            caps[kind] += 1
        boards += w*sum(e['type'] in ('reveal','secondChanceDrop') or 'entryBoard' in e for e in b['events'])
    def pct(limit):
        return 100*sum(w for p,w in hist.items() if p>=limit)/total
    rtp = gross/total/unit
    sd = math.sqrt(sum(w*(p/unit-rtp)**2 for p,w in hist.items())/total)
    remaining = total
    tail = 0
    for p in sorted(hist,reverse=True):
        take = min(remaining,1000*hist[p])
        remaining -= take
        tail += p*take
        if not remaining:
            break
    cumulative = 0
    for median in sorted(hist):
        cumulative += hist[median]
        if 2*cumulative >= total:
            break
    out = dict(weight=total,gross=gross,rtp_pct=100*rtp,sd_cost=sd,hit_pct=pct(1),
        zero_pct=100*hist[0]/total,below_tenth_pct=100-pct(unit//10),half_pct=pct(unit//2),
        recovery_pct=pct(unit),profit_pct=pct(unit+1),double_pct=pct(2*unit),five_pct=pct(5*unit),
        median_base=median/100,boards=boards/total,top_01_share_pct=tail/(10*gross),
        cap_grids=dict(caps),cap_weight=hist[g.CAP],max_one_in=total/hist[g.CAP],
        bands=len({p//100000 for p in hist if 200000<=p<g.CAP}),
        effective_books=total**2/sum(w*w for w in weights),repeat_next_pct=100*sum(w*w for w in weights)/total**2,
        routes={k:dict(tickets=w,gross=returns[k],chance_pct=100*w/total,mean_base=returns[k]/w/100,
                       rtp_points=100*returns[k]/unit/total) for k,w in group.items()})
    if seed is not None:
        counts = np.random.default_rng(seed).multinomial(DRAWS,np.array(weights)/total)
        x = np.array(pay)/unit
        mean = (counts@x)/DRAWS
        se = sd*100/math.sqrt(DRAWS)
        out['sample'] = dict(draws=DRAWS,seed=seed,rtp_pct=100*mean,se_pp=se,
            approx_ci95_pct=[100*mean-1.96*se,100*mean+1.96*se],
            sd_cost=math.sqrt(counts@((x-mean)**2)/DRAWS),
            hit_pct=100*int(counts[x>0].sum())/DRAWS,recovery_pct=100*int(counts[x>=1].sum())/DRAWS)
    return out


def check(mode, before, after):
    for key in ('weight','gross','cap_weight','bands'):
        assert before[key]==after[key],(mode,key)
    assert after['bands']==28 and sum(after['cap_grids'].values())==20
    if mode in ('base','enhancer'):
        assert after['cap_grids']=={'regular':10,'super':10}
        assert before['hit_pct']==after['hit_pct']
        for k,r in before['routes'].items():
            assert r['tickets']==after['routes'][k]['tickets']
            if k in ('regular','super'):
                assert r['gross']==after['routes'][k]['gross']
        assert after['top_01_share_pct']<before['top_01_share_pct']
    if mode in PARAMETERS or mode=='enhancer':
        for k in ('recovery_pct','profit_pct','half_pct'):
            assert after[k]>before[k],(mode,k)
        assert after['below_tenth_pct']<before['below_tenth_pct']
        assert after['double_pct']>=.70*before['double_pct']
        assert after['effective_books']>=.95*before['effective_books']


def run_mode(m,seed):
    name=m['name']
    books,weights=paths.read(name)
    control=summary(name,books,weights,seed)
    trials={}
    if name in ('base','enhancer'):
        paths.mix(name,books,weights)
        trials['routes_only']=summary(name,books,weights)
        naturals(books,weights,4)
        trials['plus_natural_fit']=summary(name,books,weights)
        if name=='enhancer':
            for n in (0,3,6):
                alt=weights.copy()
                enhance(books,alt,n)
                trials[f'transfer_{n}']=summary(name,books,alt)
            enhance(books,weights,4)
        data=''.join(json.dumps(b,separators=(',',':'))+'\n' for b in books).encode()
        (FIX/m['events']).write_bytes(zstd.compress(data))
    elif name in PARAMETERS:
        for tag,params in [('mild',(.6,.3,1.)),('strong',(.24,.32,.8)),('fixed_upper',(.30,.38,1.))]:
            alt=weights.copy()
            purchases(name,books,alt,params)
            trials[tag]=summary(name,books,alt)
        purchases(name,books,weights,PARAMETERS[name])
        if name=='feature':
            other,nums=g.build_mode('feature',(8,4))
            trials['8+4_control']=summary(name,other,nums)
            purchases(name,other,nums,PARAMETERS[name])
            trials['8+4_fitted']=summary(name,other,nums)
    after=summary(name,books,weights,seed)
    check(name,control,after)
    if name!='regular':
        (FIX/m['weights']).write_text(''.join(f"{b['id']},{w},{b['payoutMultiplier']}\n"
                                             for b,w in zip(books,weights,strict=True)))
    with patch.object(stake_check,'DATA',FIX):
        audit=stake_check.audit(m)
    assert audit['weight']==after['weight'] and abs(audit['rtp_pct']-after['rtp_pct'])<1e-10
    assert audit['distinct_cap_grids']==20 and all(v<=lim for v,lim in audit['risk_value_limit'].values())
    print(name,*[round(after[k],5) for k in ('hit_pct','recovery_pct','double_pct','median_base','boards','top_01_share_pct')],flush=True)
    return dict(control=control,candidate=after,alternatives=trials,audit=audit)


def digests(folder):
    return {p.name:sha256(p.read_bytes()).hexdigest() for p in sorted(folder.iterdir()) if p.is_file()}


def main():
    if not __debug__:
        raise RuntimeError('Run with assertions enabled')
    assert not FIX.is_symlink() and not DEST.is_symlink() and FIX.resolve()!=g.OUT.resolve()
    control=digests(g.OUT)
    shutil.copytree(g.OUT,FIX,dirs_exist_ok=True)
    shutil.copyfile(g.OUT.parent/'anticipation-example.json',DEST/'anticipation-example.json')
    modes=json.loads((FIX/'index.json').read_text())['modes']
    results={m['name']:run_mode(m,29122026+i) for i,m in enumerate(modes)}
    with patch.object(test_math,'OUT',FIX):
        suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(mod) for mod in (test_math,test_pace))
        tests=unittest.TextTestRunner().run(suite)
        assert tests.wasSuccessful()
    assert control==digests(g.OUT)
    report=dict(control_sha256=control,candidate_sha256=digests(FIX),parameters=PARAMETERS,
                tests=tests.testsRun,numpy=np.__version__,modes=results)
    (DEST/'results.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')


if __name__=='__main__':
    main()
