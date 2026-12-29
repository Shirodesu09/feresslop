"""Fit v3 free spins to the same v2 route ticket and payout totals."""
from compression import zstd
from random import Random
import json
import numpy as np

import wild_pool as pool
from wild_pool import g, paths, CONTROL, CACHE, ROUTES, REEL, inspect
from unittest.mock import patch


def caps(mode,tier,books):
    # Retain the maximum possible number of the same caps and preserve every
    # cap ticket. Provide both free-spin tiers with access from all four reels.
    limit = [5]*4 if mode==tier else ([3,3,2,2] if tier=='regular' else [2,2,3,3])
    positions = {r:[] for r in range(4)}
    used = set()
    for i,b in enumerate(books):
        if b['payoutMultiplier']>=200000:
            assert paths.eligible(b,used)
        if b['payoutMultiplier']==g.CAP and b['criteria']==tier:
            positions[REEL[inspect(b)[0]]-1].append(i)
    extra = [i for r,ids in positions.items() for i in ids[limit[r]:]]
    changed = []
    for i in extra:
        r=next(j for j in range(4) if len(positions[j])<limit[j])
        for offset in range(30000):
            seed = 81000000 + ROUTES.index((mode,tier))*100000 + offset
            b=g.Round(Random(seed),upper=True).play(mode,tier)
            if b['payoutMultiplier']!=g.CAP or REEL[inspect(b)[0]]!=r+1 or not paths.eligible(b,used):
                continue
            b['id']=i
            if mode==tier:
                g.purchased_entry(b,mode)
            books[i]=b
            positions[r].append(i)
            changed.append((i,seed))
            break
        else:
            raise ValueError('Insufficient cap proposals')
    return changed


def append_pool(mode,tier,books,weights):
    f=CACHE/f'{mode}-{tier}.zst'
    if not f.exists():
        pool.generate(ROUTES.index((mode,tier)))
    with zstd.open(f) as stream:
        for row in stream:
            b=json.loads(row)
            if mode!=tier and b['payoutMultiplier']<=100*g.COSTS[mode]:
                continue
            b['id']=len(books)
            if mode==tier:
                g.purchased_entry(b,mode)
            books.append(b)
            weights.append(0)


def features(books,tier):
    return np.array([(*inspect(b),i,b['payoutMultiplier']) for i,b in enumerate(books)
                     if b['criteria']==tier],dtype=np.int64).T


def fit(features,weights,tier,activity=True):
    cell,band,amount,first,paid,uses,spins,arrival,ids,p = features
    unit = g.COSTS[tier]*100
    mass = sum(weights[i] for i in ids)
    gross = sum(weights[i]*int(v) for i,v in zip(ids,p))
    initial = np.array([weights[i] for i in ids])/mass
    mask = p<200000
    reel = (cell-3)//4
    fixed = np.where(mask,0,initial)
    ratios = np.array([4,4,4,3])/15
    # Preserve the conditional mean including the protected upper books.
    target = ratios*gross/mass/unit - np.bincount(reel,fixed*p/unit)
    reel,cell,band,first,paid,uses,spins,arrival,x,indices = [
        arr[mask] for arr in (reel,cell-3,band,first,paid,uses,spins,arrival,p/unit,ids)]
    band_mass = np.bincount(band,initial[mask])
    if activity:
        # Keep recovery and upper band shares. Move some near-dead results to
        # genuine low/mid awards, no blanket minimum win.
        moved = max(0.,band_mass[0]-(.025 if tier=='regular' else .045))
        band_mass[0]-=moved
        band_mass[1]+=.65*moved
        band_mass[2]+=.35*moved
        if tier=='regular':
            # Offset the extra exact break-evens in the larger proposal pool.
            band_mass[4]-=.002
            band_mass[5]+=.002
    # Each physical cell, including the three on reel five, receives an equal
    # share of each award band. All proposals remain possible.
    group = band*15+cell
    quotas = np.repeat(band_mass/15,15)
    assert np.all(np.bincount(group)>0)
    q = np.ones(len(x))
    if activity:
        q *= np.exp(np.choose(reel,[.035,.035,.135,.235])*(uses-0.63*spins))
        q *= np.where(uses==0,.08,1.)
        if tier=='regular':
            q *= np.where(band==3,np.exp(1.3*(x-.62)),1.)
    # Retain a positive relationship between the opening spin paying and final
    # results, but keep this relationship comparable across reels.
    stage = np.searchsorted([1,3,4,6],band,side='left')
    key = (stage*4+reel)*2+(first>0)
    early = np.array([.647,.73,.78,.82,.86])
    pair = (np.bincount(np.searchsorted([1,3,4,6],np.arange(len(band_mass))),band_mass)[:,None]*ratios).ravel()
    timing = (pair[:,None]*np.repeat(np.stack((1-early,early),axis=1),4,axis=0)).ravel()
    assert np.all(np.bincount(key,minlength=len(timing))>0)
    # Alternate proportional fits with a within-band log tilt on each reel.
    u=np.log1p(x)
    for step in range(180):
        if activity:
            q *= (timing/np.bincount(key,q))[key]
        q *= (quotas/np.bincount(group,q))[group]
        error = target-np.bincount(reel,q*x)
        if max(abs(error))<1e-12 and (not activity or max(abs(np.bincount(key,q)-timing))<1e-11):
            break
        centered = u-(np.bincount(group,q*u)/quotas)[group]
        derivative = np.bincount(reel,q*centered*x)
        q *= np.exp(np.clip(error/derivative,-3,3)[reel]*centered)
    else:
        raise ValueError((tier,error))
    tickets = [max(1,round(float(v)*mass)) for v in q]
    for i,n in zip(indices,tickets):
        weights[i]=n
    # Settle integer rounding inside the same payout band.
    pay = {int(i):int(v) for i,v in zip(ids,p)}
    candidates = {pay[i]:int(i) for i,k in zip(indices,band) if k==2 and weights[i]>5000}
    low=min(a for a in candidates if a+10 in candidates)
    weights[max(candidates.values(),key=weights.__getitem__)]+=mass-sum(weights[i] for i in ids)
    for a,b in [(min(candidates),max(candidates)),(low,low+10)]:
        rem = gross-sum(pay[i]*weights[i] for i in ids)
        diff=rem//(b-a)
        weights[candidates[a]]-=diff
        weights[candidates[b]]+=diff
    assert sum(weights[i] for i in ids)==mass and min(weights[i] for i in ids)>0
    assert sum(pay[i]*weights[i] for i in ids)==gross


def evaluate(features,weights,tier):
    cell,band,amount,first,paid,uses,spins,arrival,ids,p = features
    w=np.array([weights[i] for i in ids],dtype=float)
    r=(cell-3)//4+2
    unit=g.COSTS[tier]*100
    def metrics(sel):
        prob=w[sel].sum()/w.sum()
        if not prob:
            return None
        q=w*sel/(w.sum()*prob)
        def mean(v):
            return float(q@v)
        def pct(v):
            return 100*mean(v)
        def cond(v,test):
            return pct(v&test)/mean(test) if mean(test)>0 else None
        return dict(share_pct=100*prob,books=int(sum(sel)),effective=1/mean(q),
                    gross_base=mean(p)/100,bonus_base=mean(amount)/100,
                    low_pct=pct(band==0),below_quarter_pct=pct(band<=1),
                    recovery_pct=pct(amount>=unit),double_pct=pct(amount>=unit*2),
                    first_paid_pct=pct(first>0),mean_wild_uses=mean(uses),unused_pct=pct(uses==0),
                    mean_paid_spins=mean(paid),mean_spins=mean(spins),cap_grids=int(sum(sel&(p==g.CAP))),
                    miss_recovery_pct=cond(amount>=unit,first==0),hit_recovery_pct=cond(amount>=unit,first>0),
                    miss_low_pct=cond(band==0,first==0),hit_low_pct=cond(band==0,first>0),
                    trigger_recovery_pct=cond(amount>=unit,p>amount),
                    no_more_wild_pct=pct(arrival==0))
    return dict(all=metrics(w>0),reels=[metrics(r==j) for j in range(2,6)],
                cells=[metrics(cell==j) for j in range(3,18)])
