"""Build Balance v3 from v2 with Python 3.14 and NumPy 2."""
import json
from hashlib import sha256
import shutil
import unittest
from unittest.mock import patch
from zipfile import ZipFile, ZIP_DEFLATED
from compression import zstd
import numpy as np

import wild_fit as wild
import wild_combos as combos
from wild_pool import CONTROL, ROOT, g, paths, ROUTES, CACHE
import balance_v2 as v2
from balance import digests, stake_check, test_math, test_pace

DEST=ROOT/'balance_v3'
FIX=DEST/'fixtures'
ARCHIVE=ROOT/'Masque-of-Blood-Balance-v3.zip'


def reconcile(mode,books,w):
    """Remove v2 rounding dust using only ordinary outcomes below price."""
    total=10**13
    price=100*g.COSTS[mode]
    pay=[b['payoutMultiplier'] for b in books]
    pool={p:i for i,p in enumerate(pay) if 0<p<price and w[i]>100000
          and (mode not in ('base','enhancer') or books[i]['criteria']=='plain')}
    prior=w.copy()
    if mode in ('base','enhancer'):
        zero=next(i for i,b in enumerate(books) if b['criteria']=='plain' and not pay[i])
        w[zero]+=total*79//100-sum(n for n,p in zip(w,pay) if not p)
    w[max(pool.values(),key=w.__getitem__)]+=total-sum(w)
    low=min(a for a in pool if a+10 in pool)
    goal=total*price*483//500
    for a,b in [(min(pool),max(pool)),(low,low+10)]:
        move=(goal-sum(p*n for p,n in zip(pay,w)))//(b-a)
        w[pool[a]]-=move
        w[pool[b]]+=move
    assert min(w)>0 and sum(w)==total
    assert sum(p*n for p,n in zip(pay,w))*500==total*price*483
    assert sum(n for p,n in zip(pay,w) if p==g.CAP)==total*g.COSTS[mode]//8000000
    if mode in ('base','enhancer'):
        assert sum(n for n,p in zip(w,pay) if p)==total*21//100
    return {str(i):n-t for i,(n,t) in enumerate(zip(w,prior)) if n!=t}


def stream_mode(m):
    mode=m['name']
    seed=31122026+list(g.COSTS).index(mode)
    tiers=[k for name,k in ROUTES if name==mode]
    with patch.object(g,'OUT',CONTROL):
        books,w=paths.read(mode)
    control=v2.measure(mode,books,w,seed)
    changes={}
    for tier in tiers:
        old=wild.evaluate(wild.features(books,tier),w,tier)
        changed=wild.caps(mode,tier,books)
        wild.append_pool(mode,tier,books,w)
        a=wild.features(books,tier)
        simple=w.copy()
        wild.fit(a,simple,tier,activity=False)
        wild.fit(a,w,tier)
        candidate=wild.evaluate(a,w,tier)
        changes[tier]=dict(control=old,band_only=wild.evaluate(a,simple,tier),
                           candidate=candidate,cap_replacements=changed)
        for key in ['low_pct','recovery_pct','hit_recovery_pct','miss_recovery_pct']:
            vals=[d[key] for d in candidate['reels']]
            assert max(vals)-min(vals)<.5,(mode,tier,key,vals)
        assert candidate['reels'][-1]['mean_wild_uses']>old['reels'][-1]['mean_wild_uses']
        assert candidate['all']['effective']>old['all']['effective']
        assert all(r['cap_grids'] for r in candidate['reels'])
        print(mode,tier,changed,'effective',round(candidate['all']['effective']),flush=True)
    combinations={}
    if not tiers:
        combinations['control']=combos.stats(mode,books,w)
        combinations['cap_replacements']=combos.caps(mode,books)
        combos.append(mode,books,w)
        w=combos.fit(mode,books,w,*combos.CONFIG[mode])
    correction=reconcile(mode,books,w)
    if not tiers:
        combinations['candidate']=combos.stats(mode,books,w)
    candidate=v2.measure(mode,books,w,seed)
    assert candidate['bands']==28 and candidate['cap_grids']==control['cap_grids']
    assert candidate['hit_pct']>=control['hit_pct']-1e-7
    assert candidate['recovery_pct']>=control['recovery_pct']-1e-7
    assert candidate['double_pct']>=control['double_pct']-1e-7
    if mode in ('base','enhancer'):
        for kind in ('regular','super'):
            for field in ('gross','tickets'):
                assert candidate['routes'][kind][field]==control['routes'][kind][field]
    print(mode,'tickets reconciled',correction,flush=True)
    with zstd.open(FIX/m['events'],'wb') as output, (FIX/m['weights']).open('w',encoding='ascii') as lut:
        for i,(b,n) in enumerate(zip(books,w,strict=True)):
            assert b['id']==i and n>0
            output.write((json.dumps(b,separators=(',',':'))+'\n').encode())
            lut.write(f"{i},{n},{b['payoutMultiplier']}\n")
    del books,w
    with patch.object(stake_check,'DATA',FIX):
        audit=stake_check.audit(m)
    for key in ('rtp_pct','hit_pct','sd_cost','recovery_pct','median_base'):
        assert abs(audit[key]-candidate[key])<1e-8,key
    assert audit['distinct_cap_grids']==20 and audit['bands_2k_to_30k']==28
    assert all(v<=lim for v,lim in audit['risk_value_limit'].values())
    return dict(control=control,candidate=candidate,placement=changes,combinations=combinations,rounding=correction,audit=audit)


def package():
    temporary=ARCHIVE.with_suffix('.tmp')
    with ZipFile(temporary,'w',compression=ZIP_DEFLATED) as z:
        for f in sorted(FIX.iterdir()):
            z.write(f,f.relative_to(DEST))
        for name in ('results.json','anticipation-example.json','README.md','diagnostics.json','stats_summary.json','integrity.json'):
            if (DEST/name).exists():
                z.write(DEST/name,name)
    with ZipFile(temporary) as z:
        assert z.testzip() is None
        for f in FIX.iterdir():
            assert z.read('fixtures/'+f.name)==f.read_bytes()
    temporary.replace(ARCHIVE)


def main():
    if not __debug__:
        raise RuntimeError('Enable assertions')
    assert FIX.resolve()==ROOT/'balance_v3'/'fixtures'
    before=digests(CONTROL)
    original=digests(g.OUT)
    ref=json.loads((CONTROL.parent/'results.json').read_text())
    assert before==ref['candidate_sha256'] and original==ref['original_sha256']
    shutil.copytree(CONTROL,FIX,dirs_exist_ok=True)
    shutil.copyfile(CONTROL.parent/'anticipation-example.json',DEST/'anticipation-example.json')
    modes=json.loads((FIX/'index.json').read_text())['modes']
    costs=json.loads((FIX/'rules.json').read_text())['costs']
    with patch.dict(g.COSTS,costs),patch.object(test_math,'OUT',FIX):
        results={m['name']:stream_mode(m) for m in modes}
        suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(mod)
                                 for mod in (test_math,test_pace))
        tests=unittest.TextTestRunner().run(suite)
        assert tests.wasSuccessful()
    final=digests(FIX)
    assert set(before)==set(final)
    assert {f for f in final if before[f]!=final[f]}=={name+ext for name in costs for ext in ('.csv','.jsonl.zst')}
    assert original==digests(g.OUT) and before==digests(CONTROL)
    report=dict(control_sha256=before,candidate_sha256=final,original_sha256=original,
                tests=tests.testsRun,modes=results,numpy=np.__version__,
                proposal_sha256={f.name:sha256(f.read_bytes()).hexdigest() for f in sorted(CACHE.glob('*.zst'))})
    (DEST/'results.json').write_text(json.dumps(report,indent=2,allow_nan=False)+'\n')
    print('Trial ready for independent audit.')


if __name__=='__main__':
    main()
