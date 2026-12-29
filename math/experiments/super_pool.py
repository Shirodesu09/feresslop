"""Independent offline streams for legal bonus proposals, two arrivals and board draws."""
import json
from random import Random
import paths_probe as paths
import generate as g
from wild_pool import REEL


class SuperPool(g.Round):
    def __init__(self,action,placement,grids=None):
        super().__init__(Random(action))
        self.positions=Random(placement)
        self.grids=grids
        self.trace=[]

    def additions(self, pair):
        actions=self.r
        self.r=self.positions
        try:
            first=super().incoming()
            if pair:
                other=[i for i in range(3,18) if i not in self.sticky and REEL[first]!=REEL[i]]
                if other:
                    return dict.fromkeys(sorted([first,self.r.choice(other)]),1)
            return {first:1}
        finally:
            self.r=actions

    def paint(self,phase,spin,arrivals,seal=False,summoned=False):
        actions=self.r
        if self.grids is None:
            self.board=[0]*18
            self.r=Random(spin)
            for i,value in arrivals.items():
                self.land(i,value)
        else:
            seed,stack=self.grids[spin-1]
            self.r=Random(seed)
            self.upper=stack
            super().paint(phase,spin,arrivals,seal=seal,summoned=summoned)
        self.r=actions
        self.trace.append((tuple(arrivals),self.sticky.copy(),self.pool,seal))

    def free_spins(self,tier,scatters):
        assert tier=='super'
        self.emit('bonusTrigger',tier=tier,scatterPositions=scatters)
        self.emit('bonusStart',tier=tier,remaining=10)
        remaining,blood,removed,called=10,0,0,True
        for spin in range(1,17):
            remaining-=1
            # Proposal probabilities only. The exported tickets govern frequencies.
            action=0 if called else self.r.random()
            seal=removed<3 and .60<=action<.73
            arrivals=self.additions(not called and action<.19) if action<.60 and len(self.sticky)<15 else {}
            self.paint(tier,spin,arrivals,seal=seal,summoned=called)
            if self.total==g.CAP:
                break
            gained=(2 if seal else len(arrivals)) if removed<3 else 0
            blood+=gained
            called=blood>=3
            if called:
                remaining+=2
                removed+=1
                self.pool-=1
                blood=blood-3 if removed<3 else 0
            self.emit('spinEnd',remaining=remaining,gained=gained,blood=blood)
            if called:
                self.emit('banish',symbol=g.BANISH[removed-1],removed=removed,extraSpins=2)
            if not remaining:
                break
        self.emit('bonusEnd',reason='maxWin' if self.total==g.CAP else 'complete',spinsPlayed=spin,amount=self.total)


def profile(run):
    return [''.join(str(REEL[i]+1) for i in cells) or ('S' if seal else '-') for cells,_,_,seal in run.trace]


def search():
    for want,cell in [(14,4),(15,12)]:
        for action in range(50000):
            run=SuperPool(action,1)
            run.play('super','super')
            seq=profile(run)
            if len(seq)==16 and sum(len(e[0]) for e in run.trace)==want and 'S' in seq and seq.count('-')>=2 and len(seq[-1])==1 and seq[-1].isdigit() and seq.index('-')<7:
                print(action,seq)
                break
        found=0
        for pos in range(500000):
            if Random(pos).choice(range(3,18))!=cell: continue
            run=SuperPool(action,pos)
            run.play('super','super')
            l=run.sticky
            if len(l)!=(6 if want==14 else 3) or list(l.values()).count(16)!=(2 if want==14 else 3):continue
            if len(set(REEL[i] for i in l))<min(4,len(l)):continue
            print(action,pos,profile(run),l,flush=True)
            found+=1
            if found==6:break

ROUTES={'six':(1,2463),'triple':(13,100682)}


def finish_options(label):
    # Draw the final reveal using the same upper pool sampler. Retain real
    # two-premium boards with weight on both paying symbols.
    run=SuperPool(*ROUTES[label])
    run.play('super','super')
    cells,locks,pool,seal=run.trace[-1]
    choices={}
    for seed in range(200000,260000):
        r=g.Round(Random(seed),upper=True)
        r.sticky=run.trace[-2][1].copy()
        r.pool=pool
        r.paint('super',16,dict.fromkeys(cells,1))
        if not 1200000<=r.total<=2050000:continue
        wins=r.events[-1]['wins']
        if {w['symbol'] for w in wins}!={0,1}:continue
        if not all(w['length']==5 and w['amount']>=100000 for w in wins):continue
        choices.setdefault(g.CAP-r.total,seed)
    return choices


def find_grids(label):
    choices=finish_options(label)
    print(label,len(choices),'finishes',flush=True)
    dry=SuperPool(*ROUTES[label])
    dry.play('super','super')
    cells,locks,pool,seal=dry.trace[-2]
    prior_options={}
    for seed in range(40000):
        r=g.Round(Random(seed),upper=True)
        r.sticky=dry.trace[-3][1].copy()
        r.pool=pool
        r.paint('super',15,dict.fromkeys(cells,1))
        if 2000<r.total<850000:
            prior_options.setdefault(r.total,seed)
    for seed in range(3000):
        rng=Random(18000000+seed)
        boards=[(rng.randrange(10**8),rng.random()<.20) for _ in range(15)]
        run=SuperPool(*ROUTES[label],boards+[(0,False)])
        b=run.play('super','super')
        if len(run.trace)<16:continue
        hits=[]
        for e in b['events']:
            if e['type']=='reveal':hits.append(0)
            if e['type']=='winInfo':hits[-1]=e['amount']
        prior=sum(hits[:14])
        if max(hits[:14])>1080000 or prior<650000:continue
        if sum(a>b for a,b in zip(hits[:13],hits[1:14]))<4:continue
        for gross,last in choices.items():
            if gross-prior in prior_options:
                return seed,prior_options[gross-prior],last
    raise ValueError(label)


def make(label,index,prefix,penultimate,last):
    rng=Random(18000000+prefix)
    boards=[(rng.randrange(10**8),rng.random()<.2) for _ in range(15)]
    run=SuperPool(*ROUTES[label],boards[:14]+[(penultimate,True),(last,True)])
    b=run.play('super','super')
    b['id']=index
    g.purchased_entry(b,'super')
    b=json.loads(json.dumps(b))
    g.validate(b)
    hits=[e for e in b['events'] if e['type']=='winInfo']
    assert b['payoutMultiplier']==g.CAP and paths.eligible(b,set())
    assert {w['symbol'] for w in hits[-1]['wins']}=={0,1}
    assert all(set(run.sticky)<=set(w['positions']) for w in hits[-1]['wins'])
    assert all('rawAmount' not in w for e in hits for w in e['wins'])
    print(label,profile(run),run.sticky,[e['amount']/100 for e in hits],hits[-1]['wins'],flush=True)
    return b
