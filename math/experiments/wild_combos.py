from collections import Counter
from random import Random
from compression import zstd
import json
import numpy as np
from wild_pool import CACHE, g, REEL, paths


def key(book):
    first=next(e for e in book['events'] if e['type']=='reveal')
    return ''.join(str(REEL[i]+1) for i,x in enumerate(first['board']) if x==g.EW)


def proposals(mode):
    CACHE.mkdir(exist_ok=True)
    seed=91000000 if mode=='feature' else 92000000
    counts=Counter()
    price=g.COSTS[mode]*100
    with zstd.open(CACHE/(mode+'-combos.zst'),'wb') as f:
        for n in range(25000):
            b=g.Round(Random(seed+n)).play(mode,mode)
            p=b['payoutMultiplier']
            if p>=5*price:
                continue
            cat=sum(p>=a*price for a in (1e-6,.1,.25,.5,.75,1,1.5,2,3))
            pair=key(b)
            quotas=(80,65,150,180,135,110,165,100,70,40)
            if counts[pair,cat]>=quotas[cat]:
                continue
            counts[pair,cat]+=1
            f.write((json.dumps(b,separators=(',',':'))+'\n').encode())
    print(mode,sum(counts.values()),flush=True)
    for pair in sorted(set(k for k,i in counts)):
        print(pair,[counts[pair,i] for i in range(10)],flush=True)


def caps(mode,books):
    """Keep the same cap tickets, fill missing opening combinations."""
    from collections import defaultdict
    groups=defaultdict(list)
    seen=set()
    for b in books:
        if b['payoutMultiplier']==g.CAP:
            assert paths.eligible(b,seen)
            groups[key(b)].append(b['id'])
    quota=(dict(zip(('23','24','25','34','35','45'),(3,3,4,3,3,4))) if mode=='feature'
           else dict.fromkeys(('234','235','245','345'),5))
    spare=[i for k,n in quota.items() for i in groups[k][n:]]
    log=[]
    for offset in range(30000):
        if not spare:
            break
        seed=(93000000 if mode=='extreme' else 94000000)+offset
        b=g.Round(Random(seed),upper=True).play(mode,mode)
        k=key(b)
        if b['payoutMultiplier']!=g.CAP or len(groups[k])>=quota[k] or not paths.eligible(b,seen):
            continue
        b['id']=spare.pop()
        groups[k].append(b['id'])
        books[b['id']]=b
        log.append((b['id'],seed))
    assert not spare
    return log


def append(mode,books,w):
    f=CACHE/(mode+'-combos.zst')
    if not f.exists():
        proposals(mode)
    with zstd.open(f) as stream:
        for line in stream:
            b=json.loads(line)
            b['id']=len(books)
            books.append(b)
            w.append(0)


def stats(mode,books,w):
    labels=np.array(list(map(key,books)))
    price=g.COSTS[mode]*100
    x=np.array([b['payoutMultiplier'] for b in books])/price
    turns=np.array([sum(e['type']=='reveal' for e in b['events']) for b in books])
    first=np.array([b['events'][4]['type']=='winInfo' for b in books])
    def metrics(mask):
        a=np.where(mask,w,0)
        u=a/a.sum()
        order=np.argsort(x)
        med=x[order[np.searchsorted(u[order].cumsum(),.5)]]
        return dict(share=100*a.sum()/sum(w),zero=100*u@(x==0),low=100*u@(x<.1),
                    quarter=100*u@(x<.25),half=100*u@(x>=.5),recovery=100*u@(x>=1),
                    profit=100*u@(x>1),double=100*u@(x>=2),five=100*u@(x>=5),
                    mean=100*u@x,median=med,boards=u@turns,effective=1/(u@u),
                    max_book_pct=100*u.max(),caps=int(sum(mask&(x==g.CAP/price))),
                    opener_paid_pct=100*u@first)
    return {k:metrics(labels==k) for k in sorted(set(labels))}|{'all':metrics(x>=0)}


def fit(mode,books,w,zero,spread):
    labels=np.array(list(map(key,books)))
    price=g.COSTS[mode]*100
    p=[b['payoutMultiplier'] for b in books]
    total=sum(w)
    gross=sum(v*num for v,num in zip(p,w))
    x=np.array(p)/price
    old=np.array(w)/total
    keys=sorted(set(labels))
    count=len(keys)
    # Retain the existing double-price frequency and a small recovery
    # advantage for naturally well-connected starters. Preserve the
    # actual upper tickets. Within each interval tilt to a target mean.
    baseline=old[x>=1].sum()
    double=old[x>=2].sum()
    new=old.copy()
    for k,low,offset in zip(keys,zero,spread,strict=True):
        mask=labels==k
        high=mask&(x>=5)
        target=(gross/total/price+offset)/count-old[high]@x[high]
        ids=np.flatnonzero(mask&(x<5))
        y=x[ids]
        group=(y>0).astype(int)+(y>=1)+(y>=2)
        if mode=='feature':
            recovery=baseline+(.04 if k=='23' else .002)
        else:
            recovery=baseline+(.012 if k in ('234','235') else -.003)
        quotas=np.array([low,1-recovery-low,recovery-double,double-count*old[high].sum()])/count
        bias=np.interp(y,[0,.1,.25,.5,.8,1.1,1.45,1.9,2.5,3.5,5],
                       [1,.7,1,1,1,1.3,1,.8,.6,.26,.11])
        if mode=='extreme':
            bias*=np.interp(y,[0,.2,.5,.85,1.2,1.5,2,3,5],[.5,.35,.75,1.35,1.8,.85,.6,.26,.2])
        if mode=='feature' and k=='23':
            bias[y<.25]=0.5
        lo,hi=-30,30
        for _ in range(70):
            s=(lo+hi)/2
            a=bias*np.exp(s*np.log1p(y))
            a*=quotas[group]/np.bincount(group,a)[group]
            if a@y<target:
                lo=s
            else:
                hi=s
        assert abs(a@y-target)<1e-10
        new[ids]=a
    assert abs(new.sum()-1)<1e-10 and abs(new@x-gross/total/price)<1e-10
    final=[max(1,round(float(q)*total)) for q in new]
    # Exact mass and EV rounding with ordinary partial awards.
    pool={v:i for i,v in enumerate(p) if 0<v<price and final[i]>1_000_000}
    final[max(pool.values(),key=final.__getitem__)]+=total-sum(final)
    low=min(a for a in pool if a+10 in pool)
    for l,h in [(min(pool),max(pool)),(low,low+10)]:
        d=(gross-sum(v*num for v,num in zip(p,final)))//(h-l)
        final[pool[l]]-=d
        final[pool[h]]+=d
    assert sum(final)==total and sum(v*num for v,num in zip(p,final))==gross and min(final)>0
    assert all(a==b for a,b,v in zip(final,w,x) if v>=5)
    return final


CONFIG={'feature':([0,.05,.04,.03,.015,.06],[.10,0,-.02,-.02,-.03,-.03]),
        'extreme':([0,0,.13,.13],[.04,.03,-.035,-.035])}
