"""Offline proposals for v3. Only complete scored rounds enter the trial."""
from pathlib import Path
from random import Random
from compression import zstd
from collections import Counter
from tempfile import gettempdir
import json
import sys

import paths_probe as paths
import generate as g

ROOT = Path(__file__).resolve().parent
CONTROL = ROOT/'balance_v2'/'fixtures'
CACHE = Path(gettempdir())/'masque-wild-v3'
ROUTES = [('regular','regular'),('super','super'),('base','regular'),('base','super'),
          ('enhancer','regular'),('enhancer','super')]
# Bonus awards as percentages of the corresponding purchase price.
BANDS = (10,25,50,75,100,150,200,300,500,800,2000)
REEL = {pos:r for r,reel in enumerate(g.REELS) for pos in reel}


class Proposal(g.Round):
    """Sample additional small, medium and connected paths before weighting.

    Opening cell is stratified. On some proposal streams draw several full
    legal boards with identical incoming Wilds. Score each through Round.paint.
    No changes to symbol pays, transition logic, or accepted event streams.
    """
    def __init__(self, seed, cell, style):
        super().__init__(Random(seed))
        self.cell = cell
        self.style = style

    def incoming(self):
        return self.cell if not self.sticky else super().incoming()

    def paint(self,phase,spin,*args,**kwargs):
        if not spin or self.style=='ordinary':
            return super().paint(phase,spin,*args,**kwargs)
        # Sample more full ways when the first Wild needs four or five reels.
        reach = REEL[self.cell]>=3
        connect = reach and self.r.random()<(.74 if self.style=='links' else .5)
        small = self.style=='small'
        draws = 1+int(small)+int(connect)*2
        if draws==1:
            return super().paint(phase,spin,*args,**kwargs)
        mark = len(self.events)
        start = self.total
        locks = self.sticky.copy()
        best = None
        for _ in range(draws):
            self.sticky = locks.copy()
            self.total = start
            del self.events[mark:]
            hit = super().paint(phase,spin,*args,**kwargs)
            used = any(self.cell in win['positions'] for event in self.events[mark:]
                       if event['type']=='winInfo' for win in event['wins'])
            score = (int(connect and used),start-self.total if small else 0)
            if best is None or score>best[0]:
                best=(score,hit,self.sticky,self.total,self.board,self.copies,self.mult,self.events[mark:])
            if not small and used:
                break
        _,hit,self.sticky,self.total,self.board,self.copies,self.mult,events=best
        self.events[mark:]=events
        return hit


def inspect(b):
    tier=b['criteria']
    events=b['events']
    start=next(i for i,e in enumerate(events) if e['type']=='bonusStart')
    cell=events[start+2]['position']
    spin=paid=uses=first=arrival=0
    for e in events[start+1:]:
        if e['type']=='reveal':
            spin+=1
        if e['type']=='winInfo':
            paid+=1
            uses+=int(any(cell in w['positions'] for w in e['wins']))
            if spin==1:
                first=e['amount']
        if e['type'] in ('wildMerge','wildLock') and spin>1 and not arrival:
            arrival=spin
    amount=events[-2]['amount']
    band=sum(amount>=t*g.COSTS[tier] for t in BANDS)
    return (cell,band,amount,first,paid,uses,spin,arrival)


def generate(index):
    mode,tier=ROUTES[index]
    rules=json.loads((CONTROL/'rules.json').read_text())
    g.COSTS.update(rules['costs'])
    seed=71000000+index*100000
    CACHE.mkdir(exist_ok=True)
    bins=Counter()
    name=CACHE/f'{mode}-{tier}.zst'
    target=[21,34,41,31,23,34,20,18,10,6,4]
    if mode==tier:
        target=[round(x*1.3) for x in target]
    # Existing 2,000x+ awards are protected in the fitting stage.
    needed=min(len(target),10 if tier=='super' else 11)
    with zstd.open(name,'wb') as stream:
        for i in range(13500):
            cell=3+i%15
            style=('ordinary','links','small','small','links','small')[i//15%6]
            b=Proposal(seed+i,cell,style).play(mode,tier)
            if b['payoutMultiplier']>=200000 or not b['events'][-2]['amount']:
                continue
            actual,band,*_=inspect(b)
            assert actual==cell
            if band>=needed or bins[cell,band]>=target[band]:
                continue
            bins[cell,band]+=1
            # Purchased entries depend on final book ID. Assigned in build.
            stream.write((json.dumps(b,separators=(',',':'))+'\n').encode())
    print(mode,tier,sum(bins.values()),[[min(bins[j,k] for j in range(3,18)),sum(bins[j,k] for j in range(3,18))] for k in range(needed)],flush=True)


if __name__=='__main__':
    for index in map(int,sys.argv[1:] or range(len(ROUTES))):
        generate(index)
