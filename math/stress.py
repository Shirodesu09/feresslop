"""Paired recovery-bias trials, sampling uncertainty and SDK-style risk metrics.

Requires NumPy. Only stress.json is written. The demo itself stays stdlib-only.
"""
from collections import Counter
import json
import numpy as np

from generate import OUT, build_mode
from pace import books


def rates(payouts, tickets, cost):
    """Use exact integer ticket sums before normalizing to percentages."""
    n = sum(tickets)
    gross = sum(p*w for p,w in zip(payouts,tickets))
    threshold = cost*100
    return dict(
        rtp_pct=round(gross/n/cost,7),
        hit_pct=round(100*sum(w for p,w in zip(payouts,tickets) if p>0)/n,7),
        recover_pct=round(100*sum(w for p,w in zip(payouts,tickets) if p>=threshold)/n,7),
        profit_pct=round(100*sum(w for p,w in zip(payouts,tickets) if p>threshold)/n,7),
    )


def risk(pay, weights, cost):
    """Match the local SDK's inclusive cuts, using base-bet x100 for pay."""
    total = sum(weights)
    hist = Counter()
    for p,w in zip(pay,weights):
        hist[p]+=w
    # Include the entire boundary payout at the 99.9th percentile, as in the SDK.
    extreme_mass = extreme_value = 0
    for p in sorted(hist,reverse=True):
        extreme_mass += hist[p]
        extreme_value += hist[p]*p
        if extreme_mass*1000 > total:
            break
    cvar = extreme_value/extreme_mass/100
    def liability(x):
        return sum(p*w for p,w in hist.items() if p>=x*100)/total/100
    etl40, etl10k = liability(40*cost), liability(10000)
    p5,p10,p25 = [sum(w for p,w in hist.items() if p>=x*100)/total for x in (5000,10000,25000)]
    assert p5<=.05 and p10<=.01 and p25<=.005 and max(pay)<50000*100
    assert cvar/cost<=700 and cvar<=50000
    assert etl40/cost<=.9 and etl10k/cost<=.8 and (etl40+etl10k)<=min(1.5*cost,10000)
    return dict(p5000_pct=p5*100,p10000_pct=p10*100,p25000_pct=p25*100,
                cvar_abs=cvar,cvar_stake=cvar/cost,etl40=etl40/cost,etl10k=etl10k/cost,
                etl_sum=(etl40+etl10k)/cost,etl_abs_sum=etl40+etl10k)


def repeat_risk(weights, counts=(20,50,100)):
    """Probability of repeating a book ID within n independent same-mode draws.

    distinct[k] is k! times the elementary symmetric polynomial of degree k.
    Adding a new book to a unique sequence gives k possible insertion slots.
    """
    total = sum(weights)
    distinct = [1.0]+[0.0]*max(counts)
    for w in weights:
        p = w/total
        for k in range(len(distinct)-1,0,-1):
            distinct[k] += k*p*distinct[k-1]
    return {n:round((1-distinct[n])*100,5) for n in counts}


def compare(m,seed,draws=20_000_000):
    """The control uses precisely the same book paths and EV budgets."""
    mode, cost = m['name'],m['cost']
    reference, neutral = build_mode(mode, recovery=0)
    pay, weights = [], []
    for (w,b),ref in zip(books(m),reference,strict=True):
        # JSON converts (cell, multiplier) tuples to arrays.
        assert b==json.loads(json.dumps(ref))
        pay.append(b['payoutMultiplier'])
        weights.append(w)
    del reference
    baseline, tuned = rates(pay,neutral,cost), rates(pay,weights,cost)
    assert abs(tuned['rtp_pct']-96.6)<1e-5 and abs(baseline['rtp_pct']-96.6)<1e-5
    assert tuned['recover_pct']>baseline['recover_pct']
    assert tuned['profit_pct']>baseline['profit_pct']
    assert all(p%10==0 for p in pay)
    p = np.asarray(weights)/sum(weights)
    units = np.asarray(pay)/(100*cost)
    sigma = float(np.sqrt(np.average((units-.966)**2,weights=p)))
    assert .6<=sigma<=60
    counts = np.random.default_rng(seed).multinomial(draws,p)
    simulation = rates(pay,counts.tolist(),cost)
    se = 100*sigma/np.sqrt(draws)
    point = simulation['rtp_pct']
    simulation.update(seed=seed, draws=draws,se_pp=float(se),caps=int(counts[units==30000/cost].sum()),
                      normal_95_pct=[round(float(point+k*se),5) for k in (-1.96,1.96)])
    return dict(neutral=baseline,tuned=tuned,sampled=simulation,risk=risk(pay,weights,cost),
                repeat_id_pct=repeat_risk(weights))


if __name__=='__main__':
    modes=json.loads((OUT/'index.json').read_text())['modes']
    report={}
    for i,m in enumerate(modes):
        r=compare(m,63840+i)
        report[m['name']]=r
        print(m['name'],r['neutral']['recover_pct'],'->',r['tuned']['recover_pct'],r['sampled'],flush=True)
    (OUT.parent/'stress.json').write_text(json.dumps(report,indent=2)+'\n')
