"""Generate paired arrivals on compatible Regular and Super free-spin paths."""
from collections import Counter
from random import Random
import json
from wild_pool import REEL,g


class BoardDraw:
    def __init__(self,grid,refills):
        self.grid=grid
        self.refills=iter(refills)

    def choices(self,symbols,weights,k):
        assert len(self.grid)==k
        values=[s if s!=g.EW else 0 for s in self.grid]
        assert all(s in symbols for s in values)
        return values

    def random(self):
        return .7

    def sample(self,cols,k):
        assert not k
        return []

    def randrange(self,stop):
        n=next(self.refills)
        assert 0<=n<stop
        return n


def regenerate(pair,previous,pool,amounts,first,rng):
    """Rescore two adjacent spins. The same locks, ledger and vial must
    be reached before resuming the rest of the original award trajectory."""
    (a,wa,ea),(b,wb,eb)=pair
    def source(e):
        return e.get('position',e.get('source'))
    cells=sorted([source(wa),source(wb)])
    both=int(not first)
    sample=int(first)
    active=ea['gained']==1
    # Moving a banish earlier would change the next summon and legal symbols.
    if first and active and eb['blood']==ea['blood']-2:
        return None
    q=g.Round(rng)
    q.pool=pool
    q.sticky=dict(a['wilds'])
    q.total=previous
    grid=pair[both][0]['board'].copy()
    original=pair[both][1]
    refills=[]
    for event in sorted((wa,wb),key=source):
        if event['type']=='wildMerge':
            refills.append(event['replacement'] if event is original else grid[source(event)])
    before=q.sticky.copy()
    # The double spin uses both legally available cells on distinct reels.
    q.r=BoardDraw(grid,refills)
    q.paint(a['phase'],pair[both][0]['spin'],dict.fromkeys(cells,1))
    if q.total-previous!=amounts[both]:
        return None
    double=q.events
    after=q.sticky.copy()
    quiet=g.Round(rng)
    quiet.sticky=after if first else before
    quiet.pool=pool
    quiet.total=previous+amounts[0] if first else previous
    need=quiet.total+amounts[sample]
    start=quiet.total
    # Solve a legal quiet spin from the same symbol pool. Never copy an award.
    natural=pair[sample][0]['board'].copy()
    donor=pair[sample][1]
    if donor['type']=='wildMerge':
        natural[source(donor)]=donor['replacement']
    elif not first:
        natural[source(donor)]=rng.randrange(pool)
    for attempt in range(64):
        quiet.events=[]
        quiet.total=start
        quiet.r=rng if attempt else BoardDraw(natural,[])
        quiet.paint(a['phase'],pair[sample][0]['spin'])
        if quiet.total==need:
            break
    else:
        return None
    e1=dict(ea)
    e2=dict(eb)
    if active:
        e1.update(gained=2*int(first),blood=ea['blood']+(1 if first else -1))
        e2.update(gained=2*int(not first))
    if first:
        return double+[e1]+quiet.events+[e2]
    for e in double:
        if e['type']=='winInfo':
            e['total']+=amounts[0]
    return quiet.events+[e1]+double+[e2]


def propose(b,seed):
    if b['criteria'] not in ('regular','super'):
        return False
    events=b['events']
    possibilities=[]
    prev=None
    pool=8
    total=0
    for e in events:
        if e['type']=='winInfo':
            total+=e['amount']
        if e['type']=='banish':
            pool-=1
        if e['type']!='reveal' or e['phase']!=b['criteria']:
            continue
        i=e['index']
        w=events[i+1]
        if e.get('summoned') or w['type'] not in ('wildLock','wildMerge'):
            prev=None
            continue
        end=events[i+2+int(events[i+2]['type']=='winInfo')]
        if end['type']!='spinEnd':
            prev=None
            continue
        now=(e,w,end)
        if prev:
            left=prev[1].get('position',prev[1].get('source'))
            right=w.get('position',w.get('source'))
            if REEL[left]!=REEL[right]:
                possibilities.append(((prev,now),prior,pool,(total-prior,sum(x['amount'] for x in events[i:end['index']] if x['type']=='winInfo'))))
        prev=now
        prior=total
    rng=Random(seed)
    rng.shuffle(possibilities)
    for pair,prior,pool,amounts in possibilities:
        for first in rng.sample([True,False],2):
            out=regenerate(pair,prior,pool,amounts,first,rng)
            if out is None:
                continue
            start=pair[0][0]['index']
            end=pair[1][2]['index']+1
            # The sum of the two awards and the event count are invariant.
            assert len(out)==end-start
            for j,e in enumerate(out,start):
                e['index']=j
            events[start:end]=out
            return True
    return False


def audit(b,summary,w):
    tier=b['criteria']
    if tier not in ('regular','super'):
        return
    c=summary.setdefault(tier,Counter())
    c['tickets']+=w
    pair=False
    locked={}
    for e in b['events']:
        if e['type']=='reveal' and e['phase']==tier:
            assert dict(e['wilds'])==locked
            incoming=[j for j,s in enumerate(e['board']) if s==g.EW and j not in locked]
            assert len(incoming)<=2
            c['spin_tickets']+=w
            if len(incoming)==2:
                assert len(set(REEL[i] for i in incoming))==2 and not e.get('summoned')
                c['paired_spin_tickets']+=w
                pair=True
        if e['type'] in ('wildMerge','wildLock'):
            pos=e.get('position',e.get('source'))
            adj=[n for n in [pos-1,pos+1] if n in locked and REEL[n]==REEL[pos]]
            merge=bool(adj) and all(locked[j]<16 for j in adj)
            if len(adj)==2:
                c['between_merge_up' if merge else 'between_lock']+=1
            assert merge==(e['type']=='wildMerge')
            if merge:
                assert e['target']==adj[0]
                locked[adj[0]]=e['value']
            else:
                locked[pos]=e['value']
    if pair:
        c['paired_books']+=1
        c['paired_tickets']+=w
        c['paired_covered']+=w*(b['events'][-2]['amount']>=100*g.COSTS[tier])
        c['paired_caps']+=int(b['payoutMultiplier']==g.CAP)
