"""Isolated second pass over the Balance v1 integer tables. Python 3.14, NumPy 2."""
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile, ZIP_DEFLATED
import json
import shutil
import unittest

import numpy as np
import balance as v1
from price_trials import reprice
from compression import zstd

PRICE = 2

ROOT = Path(__file__).resolve().parent
DEST = ROOT/'balance_v2'
FIX = DEST/'fixtures'
ARCHIVE = ROOT/'Masque-of-Blood-Balance-v2.zip'
# Enhancer coefficients for the two winning bands, two discounts, partials, and taper end.
ENHANCER = {'mild': (2,2.5,.45,.45,1,5), 'selected': (3,5,.50,.50,1,5),
            'unprotected': (8,12,.7,.65,2,0)}
# Extreme coefficients for two boosts and two reductions, relative to v1.
EXTREME = {'mild': (.58,.20,.36,.19), 'selected': (.74,.25,.45,.23),
           'strong': (.95,.30,.56,.28)}


def enhancer(books, weights, params):
    a,b,c,d,e,limit = params
    def gate(x):
        return np.clip((limit-x)/1.5,0,1) if limit else np.ones_like(x)
    def preference(x):
        bump = v1.bump
        curve = (1+a*bump(x,1.20,.17))*(1+b*bump(x,2.25,.17))
        curve *= (1-c*bump(x,.80,.17))*(1-d*bump(x,.06,.55))*(1+e*bump(x,.57,.13))
        return curve**gate(x)
    pay = [book['payoutMultiplier'] for book in books]
    for kind in ('plain','wipe'):
        ids = [i for i,book in enumerate(books) if book['criteria']==kind and pay[i]>0]
        v1.refit(weights,pay,ids,100*v1.g.COSTS["enhancer"],preference,taper=gate)


def extreme(books, weights, params):
    pay = [book['payoutMultiplier'] for book in books]
    price = 100*v1.g.COSTS['extreme']
    ids = [i for i,p in enumerate(pay) if price//2<p<10*price]
    w = np.array([weights[i] for i in ids],dtype=float)
    w /= w.sum()
    def preference(x):
        # Both ends fade into the untouched distribution. Two broad bands absorb
        # the probability and gross payout residuals of the proposed changes.
        gate = np.clip((x-.5)/.18,0,1)*np.clip((10-x)/1.4,0,1)
        def bell(center,width):
            return np.exp(-.5*((x-center)/width)**2)*gate
        a,b,c,d = params
        delta = a*bell(2.46,.32)+b*bell(5.85,.91)-c*bell(1.68,.25)-d*bell(8.4,1)
        basis = np.stack([bell(.71,.1),bell(1.16,.155)])
        moments = np.stack([w,w*x])
        correction = np.linalg.solve(moments@basis.T,-moments@delta)
        ratio = 1+delta+correction@basis
        assert min(ratio)>0
        return ratio
    v1.refit(weights,pay,ids,price,preference)


def measure(mode, books, weights, seed=None):
    s = v1.summary(mode,books,weights,seed)
    s['cost'] = v1.g.COSTS[mode]
    s['bonus_pct'] = sum(s['routes'].get(k,{}).get('chance_pct',0) for k in ('regular','super'))
    price = 100*v1.g.COSTS[mode]
    pay = [book['payoutMultiplier'] for book in books]
    for key,threshold in [('one_half',price*3//2),('triple',price*3),('ten',price*10)]:
        s[key+'_pct'] = 100*sum(w for w,p in zip(weights,pay) if p>=threshold)/s['weight']
    if mode=='enhancer':
        sticky = sorted((p,w) for p,w,b in zip(pay,weights,books) if b['criteria']=='sticky')
        mass = sum(w for p,w in sticky)
        s['sticky_effective_books'] = mass**2/sum(w*w for p,w in sticky)
        cum = 0
        for p,w in sticky:
            cum += w
            if 2*cum>=mass:
                s['sticky_median_base'] = p/100
                break
    return s


def verify(mode, books, before, after, base, trial):
    if mode=='enhancer':
        assert base['weight']==trial['weight'] and trial['bands']==28
        assert abs(trial['rtp_pct']-96.6)<1e-8 and abs(trial['hit_pct']-21)<1e-8
        assert trial['cap_grids']==base['cap_grids'] and trial['cap_weight']==1250000*PRICE
        for kind in ('sticky','wipe'):
            for key in ('tickets','gross'):
                assert trial['routes'][kind][key]==base['routes'][kind][key]
        assert all(a==b for book,a,b in zip(books,before,after) if book['criteria']=='sticky')
        assert trial['sticky_effective_books']==base['sticky_effective_books']
        for k in ('regular','super'):
            assert abs(trial['routes'][k]['mean_base']-base['routes'][k]['mean_base'])<1e-5
        assert trial['recovery_pct']>base['recovery_pct'] and trial['profit_pct']>base['profit_pct']
        assert trial['double_pct']>base['double_pct'] and trial['below_tenth_pct']<base['below_tenth_pct']
        return
    for key in ('weight','gross','cap_weight','bands','cap_grids','hit_pct','routes'):
        assert base[key]==trial[key],(mode,key)
    assert min(after)>0 and trial['bands']==28
    for b,old,new in zip(books,before,after,strict=True):
        p = b['payoutMultiplier']
        if mode!='extreme' or p<=50000 or p>=1000000:
            assert old==new,(mode,b['id'])
    if mode=='extreme':
        for k in ('recovery_pct','profit_pct','double_pct'):
            assert trial[k]>base[k],(mode,k)
        for k in ('median_base','half_pct','five_pct'):
            assert trial[k]>=base[k],(mode,k)
        assert trial['effective_books']>=.97*base['effective_books']
        assert trial['five_pct']>base['five_pct'] and trial['double_pct']>5.7


def build(m, seed):
    mode = m['name']
    with patch.object(v1.g,'OUT',v1.FIX):
        books,old = v1.paths.read(mode)
    with patch.dict(v1.g.COSTS,enhancer=3):
        control = measure(mode,books,old,seed)
    variants = {}
    new = old.copy()
    if mode=='enhancer':
        for price in (2,3,5):
            with patch.dict(v1.g.COSTS,enhancer=price):
                priced = reprice(books,old,price)
                variants[f'{price}x_price_only'] = measure(mode,books,priced)
                for label,params in ENHANCER.items():
                    weights = priced.copy()
                    enhancer(books,weights,params)
                    stats = measure(mode,books,weights,seed if label=='selected' else None)
                    assert abs(stats['rtp_pct']-96.6)<1e-8 and min(weights)>0
                    assert stats['routes']==variants[f'{price}x_price_only']['routes']
                    variants[f'{price}x_{label}'] = stats
                    if label=='selected' and price==PRICE:
                        new = weights
        # Rebuild only the price-dependent display fields after ticket selection.
        for b in books:
            e = b['events'][-1]
            assert e['type']=='finalWin'
            b['events'][-1] = dict(index=e['index'],type='finalWin',amount=e['amount'],
                                   **v1.g.final_display(e['amount'],mode))
        raw = ''.join(json.dumps(b,separators=(',',':'))+'\n' for b in books).encode()
        (FIX/m['events']).write_bytes(zstd.compress(raw))
        books = list(map(json.loads,raw.splitlines()))
    if mode=='extreme':
        for label,params in EXTREME.items():
            weights = old.copy()
            extreme(books,weights,params)
            if label=='selected':
                new = weights
            else:
                variants[label] = measure(mode,books,weights)
    if mode in ('enhancer','extreme'):
        rows = ''.join(f"{b['id']},{w},{b['payoutMultiplier']}\n" for b,w in zip(books,new,strict=True))
        (FIX/m['weights']).write_text(rows,encoding='ascii')
    with patch.object(v1.g,'OUT',FIX):
        saved_books,saved = v1.paths.read(mode)
    assert saved==new and saved_books==books
    candidate = measure(mode,saved_books,saved,seed)
    verify(mode,books,old,saved,control,candidate)
    with patch.object(v1.stake_check,'DATA',FIX):
        audit = v1.stake_check.audit(m)
    assert audit['distinct_cap_grids']==20 and all(v<=limit for v,limit in audit['risk_value_limit'].values())
    for key in ('hit_pct','recovery_pct','rtp_pct','sd_cost','median_base'):
        assert abs(audit[key]-candidate[key])<1e-9
    print(mode,*[round(candidate[k],5) for k in ('rtp_pct','hit_pct','recovery_pct','double_pct','five_pct')],flush=True)
    return dict(control=control,candidate=candidate,alternatives=variants,audit=audit)


def main():
    if not __debug__:
        raise RuntimeError('Use Python with assertions enabled')
    assert FIX.resolve()==ROOT/'balance_v2'/'fixtures'
    current = v1.digests(v1.g.OUT)
    first = v1.digests(v1.FIX)
    v1_report = json.loads((v1.DEST/'results.json').read_text())
    assert first==v1_report['candidate_sha256'] and current==v1_report['control_sha256']
    shutil.copytree(v1.FIX,FIX,dirs_exist_ok=True)
    shutil.copyfile(v1.DEST/'anticipation-example.json',DEST/'anticipation-example.json')
    modes = json.loads((FIX/'index.json').read_text())['modes']
    next(m for m in modes if m['name']=='enhancer')['cost']=PRICE
    (FIX/'index.json').write_text(json.dumps(dict(modes=modes)))
    rules = json.loads((FIX/'rules.json').read_text())
    rules['costs']['enhancer']=PRICE
    (FIX/'rules.json').write_text(json.dumps(rules))
    with patch.dict(v1.g.COSTS,enhancer=PRICE), patch.object(v1.test_math,'OUT',FIX):
        results = {m['name']:build(m,30122026+i) for i,m in enumerate(modes)}
        suite = unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(mod)
                                  for mod in (v1.test_math,v1.test_pace))
        tests = unittest.TextTestRunner().run(suite)
        assert tests.wasSuccessful()
    final = v1.digests(FIX)
    assert set(final)==set(first)
    assert {k for k in final if final[k]!=first[k]}=={'index.json','rules.json','enhancer.csv','enhancer.jsonl.zst','extreme.csv'}
    assert current==v1.digests(v1.g.OUT) and first==v1.digests(v1.FIX)
    report = dict(control_sha256=first,candidate_sha256=final,original_sha256=current,
                  parameters=dict(enhancer=ENHANCER,extreme=EXTREME),numpy=np.__version__,
                  tests=tests.testsRun,modes=results)
    (DEST/'results.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
    with ZipFile(ARCHIVE.with_suffix('.tmp'),'w',compression=ZIP_DEFLATED) as z:
        for f in sorted(FIX.iterdir()):
            z.write(f,f.relative_to(DEST))
        for name in ['results.json','anticipation-example.json','README.md']:
            if (DEST/name).is_file():
                z.write(DEST/name,name)
    with ZipFile(ARCHIVE.with_suffix('.tmp')) as z:
        assert z.testzip() is None
        for name in final:
            assert z.read('fixtures/'+name)==(FIX/name).read_bytes()
    ARCHIVE.with_suffix('.tmp').replace(ARCHIVE)


if __name__=='__main__':
    main()
