"""Deterministic offline max paths. Reuse Round for transitions, scoring and clipping."""
from random import Random
import json
from pathlib import Path
import paths_probe as paths
import generate as g
import super_pool

SOURCE=Path(__file__).resolve().parent/'balance_v3'/'fixtures'
# Cells are column-major. Repeat a donor position only after its prior merge.
# Anchors, donor cells, final crown counts on each reel, and approximate beats
# in base units for the search. The paytable determines all actual awards.
PLANS={
 'feature':('feature',0,[4,16,15,5,8,17,3,15,12],(2,2,2,2,1),
            [48,180,540,1200,2430,4500,8250]),
 'six':('super',10,5,33760,200061),
 'triple':('super',16,26,7513,210982),
}


def proposals(locks,pool,aim,rng):
    """Generate stacks from the currently legal symbols, score every physical way."""
    mult=[locks.get(i,1) for i in range(18)]
    options={}
    for _ in range(5500):
        grid=rng.choices(range(pool),weights=g.WEIGHTS[:pool],k=18)
        premium=rng.randrange(min(pool,4))
        if rng.random()<.85:
            for col in g.REELS:
                for cell in rng.sample(col,rng.randint(1,len(col))):
                    grid[cell]=premium
        for cell in locks:
            grid[cell]=g.EW
        wins=g.evaluate(grid,[1]*18,mult)
        p=sum(x['amount'] for x in wins)
        if .45*aim*100<=p<=1.6*aim*100:
            options.setdefault(p,grid)
    if not options:
        raise ValueError((locks,pool,aim))
    return options


def design(label):
    mode,idx,cells,counts,beats=PLANS[label]
    if mode=='super':
        return PLANS[label][2:]
    maker=g.Round(Random(11))
    maker.board=[0]*18
    feature=mode=='feature'
    rng=Random(100000000+idx)
    states=[]
    for n,pos in enumerate(cells):
        maker.land(pos,2 if feature and n<2 else 1)
        if not feature or n>0:
            states.append(maker.sticky.copy())
    last=states[-1]
    grid=[g.EW]*18
    for reel,n in zip(g.REELS,counts):
        free=[i for i in reel if i not in last]
        for j,i in enumerate(free):
            grid[i]=int(j>=n)
    final=g.evaluate(grid,[1]*18,[last.get(i,1) for i in range(18)])
    remaining=g.CAP-sum(x['amount'] for x in final)
    assert len(states)==len(beats)+1 and remaining>=g.CAP//2
    scale=remaining/(sum(beats)*100)
    offers=[proposals(locks,8 if feature else 8-min(n//3,3),beat*scale,rng)
            for n,(locks,beat) in enumerate(zip(states,beats))]
    # Match three varying beats against the rest. Keep the buildup rising and
    # land exactly at the cap with both final symbols paid in full.
    aims=[b*scale*100 for b in beats]
    take=[min(o,key=lambda p:abs(p-aim)) for o,aim in zip(offers,aims)]
    best=None
    for j in range(len(offers)-2):
        target=remaining-sum(take)+take[j]+sum(take[-2:])
        for a in offers[-2]:
            for b in offers[-1]:
                c=target-a-b
                if c not in offers[j]:
                    continue
                trial=take.copy()
                trial[j]=c
                trial[-2:]=[a,b]
                if not all(x<y for x,y in zip(trial,trial[1:])):
                    continue
                loss=sum((p/aim-1)**2 for p,aim in zip(trial,aims))
                if best is None or loss<best[0]:
                    best=(loss,trial)
    if not best:
        raise ValueError((label,remaining,take,[len(o) for o in offers]))
    return [o[p] for o,p in zip(offers,best[1])]+[grid]


class ProposalStream:
    """Feed an offline high-outcome proposal to the normal state machine."""
    def __init__(self,mode,cells,boards):
        self.boards=iter(boards)
        self.starters=iter(cells[:2])
        self.first=[next(col for col in g.REELS if i in col) for i in cells[:2]]
        self.mode=mode

    def sample(self,cols,k):
        if not k: return []
        assert self.mode=='feature' and k==2 and len(set(self.first))==2
        assert all(col in cols for col in self.first)
        return self.first

    def choice(self,col):
        pos=next(self.starters)
        assert pos in col
        return pos

    def random(self):
        # A new arrival on each reveal, no extra stack or seal roll.
        return .15

    def choices(self,symbols,weights,k):
        self.board=next(self.boards)
        assert k==len(self.board) and all(s in symbols or s==g.EW for s in self.board)
        return [0 if s==g.EW else s for s in self.board]

    def randrange(self,stop):
        value=self.board[self.donor]
        assert 0<=value<stop
        return value


class CrownRound(g.Round):
    def incoming(self):
        pos=next(self.positions)
        assert 3<=pos<18 and pos not in self.sticky
        self.r.donor=pos
        return pos


def generate(label,boards):
    mode,idx,cells,_,_=PLANS[label]
    if mode=='super':
        return super_pool.make(label,idx,*boards)
    game=CrownRound(ProposalStream(mode,cells,boards))
    game.positions=iter(cells[2:] if mode=='feature' else cells)
    b=game.play(mode,mode)
    b['id']=idx
    b=json.loads(json.dumps(b))
    g.validate(b)
    assert b['payoutMultiplier']==g.CAP and paths.eligible(b,set())
    assert len([e for e in b['events'] if e['type']=='reveal'])==len(boards)
    hits=[e for e in b['events'] if e['type']=='winInfo']
    assert all('rawAmount' not in w for e in hits for w in e['wins'])
    assert {w['symbol'] for w in hits[-1]['wins']}=={0,1}
    assert all(set(game.sticky)<=set(w['positions']) for w in hits[-1]['wins'])
    assert all(a['amount']<z['amount'] for a,z in zip(hits,hits[1:]))
    print(label,game.sticky,[e['amount']/100 for e in hits],flush=True)
    return b


if __name__=='__main__':
    from test_math import Tests
    out={}
    for label,(mode,idx,*_) in PLANS.items():
        boards=design(label)
        b=generate(label,boards)
        Tests().replay(b,mode)
        out[label]=boards
    Path(__file__).with_name('crown_boards.json').write_text(json.dumps(out,indent=1)+'\n')
