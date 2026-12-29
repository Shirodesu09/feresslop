"""Audit the exported v3 files with the vendored SDK and exact integer arithmetic.

Run with Python 3.14, NumPy and zstandard. No network or Studio connection.
"""
from bisect import bisect_right
from compression import zstd
from fractions import Fraction
from hashlib import sha256
from itertools import accumulate
import json
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parents[1]/'skills'/'math-sdk'))
from utils import rgs_verification as sdk
import balance_v3 as build
from balance import stake_check
from wild_pool import g

BET_LEVELS=(100,200,500,1000,2000,5000)

def transitions(book,mode):
    tier=book['criteria']
    if mode in ('base','enhancer'):
        assert tier in ('plain','sticky','wipe','regular','super')
    else:
        assert tier==mode
    events=book['events']
    kinds=[e['type'] for e in events]
    reveals=[e for e in events if e['type']=='reveal']
    bonus=tier in ('regular','super')
    respins=tier in ('feature','sticky')
    for kind in ('bonusTrigger','bonusStart','bonusEnd'):
        assert kinds.count(kind)==int(bonus)
    for kind in ('respinStart','respinEnd'):
        assert kinds.count(kind)==int(respins)
    if bonus:
        trigger=events[kinds.index('bonusTrigger')]
        start=kinds.index('bonusStart')
        assert trigger['index']==start-1
        assert events[start]['tier']==trigger['tier']==tier
        assert events[start]['remaining']==10 and events[-2]['type']=='bonusEnd'
        assert len(set(trigger['scatterPositions']))==(3 if tier=='regular' else 4)
        assert ('entryBoard' in trigger)==(tier==mode)
        spins=[e for e in reveals if e['phase']==tier]
        assert len(reveals)==len(spins)+int(mode!=tier)
        assert [r['spin'] for r in spins]==list(range(1,len(spins)+1))
        assert events[-2]['spinsPlayed']==len(spins)
        assert events[-2]['reason']==('maxWin' if 'maxWin' in kinds else 'complete')
        assert events[-2]['amount']==sum(e['amount'] for e in events[start:] if e['type']=='winInfo')
        assert kinds.count('banish')<=(3 if tier=='super' else 0)
    elif respins:
        assert kinds[0]=='respinStart' and kinds[-2]=='respinEnd'
        assert events[0]['maxReveals']==8 and events[0]['feature']==(mode=='feature')
        assert 1<=len(reveals)<=8
        assert [e['spin'] for e in reveals]==list(range(1,len(reveals)+1))
        assert events[-2]['amount']==book['payoutMultiplier']
        assert events[-2]['spinsPlayed']==len(reveals)
        reason='maxWin' if 'maxWin' in kinds else 'spinLimit' if len(reveals)==8 else 'noWild'
        assert events[-2]['reason']==reason
    else:
        assert len(reveals)==1 and reveals[0]['spin']==0
    assert all(r['phase']==mode or (bonus and r['phase']==tier) for r in reveals)
    for e in events:
        if e['type']=='winInfo':
            assert e['ways']==sum(a['ways'] for a in e['wins'])
            assert all(type(a['amount']) is int and a['amount']>=0 for a in e['wins'])


def reject_corruption(folder):
    from copy import deepcopy
    with zstd.open(folder/'regular.jsonl.zst') as stream:
        cap=json.loads(next(stream))
    row=(folder/'regular.csv').read_bytes().splitlines()[0]
    stake_check.check_row(row,cap,set())
    transitions(cap,'regular')
    cases=[]
    for column,value in [(0,b'9'),(1,b'0'),(1,b'-1'),(1,b'18446744073709551616'),
                         (2,b'3000000.0'),(2,b'3000010'),(2,b'2999990')]:
        fields=row.split(b',')
        fields[column]=value
        cases.append((b','.join(fields),cap,set()))
    cases.append((row,cap,{0}))
    for kind,key,value in [('bonusTrigger','tier','super'),('bonusStart','remaining',11),
                           ('bonusEnd','spinsPlayed',0),('winInfo','total',3000001),
                           ('winInfo','ways',0),('maxWin','amount',0),('finalWin','amount',0)]:
        bad=deepcopy(cap)
        next(e for e in bad['events'] if e['type']==kind)[key]=value
        cases.append((row,bad,set()))
    cases.append((row,dict(cap,events=cap['events'][:-1]),set()))
    for raw,book,seen in cases:
        try:
            stake_check.check_row(raw,book,seen)
            transitions(book,'regular')
        except (ValueError,AssertionError):
            continue
        raise AssertionError('Undetected mutation')
    return len(cases)


def ledger(folder,m,expected):
    lut=folder/m['weights']
    book=folder/m['events']
    name=m['name']
    price=m['cost']
    dist,payouts,total,lower,upper=sdk.verify_lookup_format(str(lut))
    awards,events=sdk.verify_books_and_payout_mults(str(book))
    sdk.compare_payout_values(awards,payouts)
    stats=sdk.get_lut_statistics(name,dist,price,payouts,total,lower,upper,len(payouts))
    stats.name=name
    assert not sdk.get_risk_failures(stats)
    rows=[tuple(map(int,line.split(','))) for line in lut.read_text().splitlines()]
    limits=list(accumulate(w for i,w,p in rows))
    assert limits[-1]==total==10**13
    gross=hits=covered=cap=0
    seen=set()
    with zstd.open(book) as stream:
        for n,((i,w,p),line) in enumerate(zip(rows,stream,strict=True)):
            b=json.loads(line)
            assert n==i==b['id']
            stake_check.check_row(f'{i},{w},{p}'.encode(),b,seen)
            transitions(b,name)
            start=limits[n]-w
            assert bisect_right(limits,start)==bisect_right(limits,limits[n]-1)==n
            assert all(type(e['index']) is int for e in b['events'])
            assert all(type(e.get('amount',0)) is int and e.get('amount',0)>=0 for e in b['events'])
            paid=sum(e['amount'] for e in b['events'] if e['type']=='winInfo')
            assert paid==p==b['events'][-1]['amount']==b['payoutMultiplier']
            # Match the demo debit and credit in minor units, including fractional base multipliers.
            for bet in BET_LEVELS:
                debit=price*bet
                credit,rem=divmod(paid*bet,100)
                assert rem==0 and 100*(credit-debit)==(p-100*price)*bet
            assert max(p*BET_LEVELS[-1],debit,credit)<2**53
            gross+=p*w
            hits+=w*(p>0)
            covered+=w*(p>=price*100)
            cap+=w*(p==g.CAP)
    rtp=Fraction(gross,100*price*limits[-1])
    assert rtp==Fraction(483,500) and abs(float(rtp)-stats.rtp)<1e-12
    assert cap*8000000==price*limits[-1] and upper==g.CAP
    assert abs(stats.std-expected['sd_cost'])<1e-9
    assert abs(100*hits/total-expected['hit_pct'])<1e-8
    assert abs(100*covered/total-expected['recovery_pct'])<1e-8
    assert expected['gross']==gross and expected['weight']==limits[-1]
    print(name,len(rows),rtp,stats.std,flush=True)
    return stats,dict(rows=len(rows),event_count=events,tickets=limits[-1],weighted_gross=gross,
        exact_rtp=str(rtp),paying_tickets=hits,full_price_tickets=covered,cap_tickets=cap,
        wallet_cases=len(rows)*len(BET_LEVELS),ticket_endpoints=2*len(rows))


def run():
    if not __debug__:
        raise RuntimeError('Assertions required')
    folder=build.FIX
    results=json.loads((build.DEST/'results.json').read_text())
    assert build.digests(folder)==results['candidate_sha256']
    modes=json.loads((folder/'index.json').read_text())['modes']
    rules=json.loads((folder/'rules.json').read_text())
    assert 1<=len(modes)<=20 and len({m['name'].lower() for m in modes})==len(modes)
    assert {m['name']:m['cost'] for m in modes}==rules['costs']
    assert rules['cap']==g.CAP and rules['pays']==g.PAID_PAYS
    report={}
    stats=[]
    for m in modes:
        name=m['name']
        s,report[name]=ledger(folder,m,results['modes'][name]['candidate'])
        stats.append(s)
    assert not sdk.verify_submission_limits(stats)
    sdk.verify_studio_limits(stats)
    dest=build.DEST/'stats_summary.json'
    sdk.write_all_stats(stats,str(dest))
    reread=json.loads(dest.read_text())
    assert set(reread)==set(report) and all(o['rtp']==.966 for o in reread.values())
    out=dict(modes=report,rejected_mutations=reject_corruption(folder),
             risk_groups=list(sdk.RISK_CHECKS),sdk_sha256=sha256(Path(sdk.__file__).read_bytes()).hexdigest(),
             stats_summary_sha256=sha256(dest.read_bytes()).hexdigest(),bet_levels=BET_LEVELS,
             local_sdk='PASS',spread_percentage_points=0)
    (build.DEST/'integrity.json').write_text(json.dumps(out,indent=2)+'\n')


if __name__=='__main__':
    run()
