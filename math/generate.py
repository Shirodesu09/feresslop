"""Offline weighted demo. Run python math/generate.py with Python 3.14."""
from pathlib import Path
from random import Random
from math import prod, log, log1p, exp
from compression import zstd
import json

OUT = Path(__file__).resolve().parent / 'fixtures'
REELS = [range(3), range(3,7), range(7,11), range(11,15), range(15,18)]
EW, SC, WS = 8,9,10
CAP = 3_000_000
# Every paid way is a positive integer number of tenths before masks, clipping or weighting.
PAID_PAYS = [[80,200,1000],[70,130,600],[60,90,400],[50,70,250],
             [40,60,120],[30,50,90],[20,40,70],[10,30,50]]
STARTERS = (2,2)
WILD_CAP = 16
BANISH = (7,6,5)
WEIGHTS = (5,7,8,10,13,15,18,20)
NAMES = ['Drowned Crown','Blood Moth','Blood Chalice','Gallery Key','Heart','Spade','Club','Diamond']
COSTS = dict(base=1, enhancer=3, feature=20, regular=100, super=250, extreme=1000)
OPENING = [1,4,3, 5,2,6,7, 0,8,1,4, 6,3,9,5, 2,7,0]


def evaluate(board, copies, mult, fresh=None, *, pays=PAID_PAYS):
    """Subtract paths entirely composed of survivors after a wipe."""
    wins = []
    for s in sorted(set(board[:3]) & set(range(8))):
        groups = []
        for reel in REELS:
            match = [i for i in reel if board[i] in (s,EW)]
            if not match:
                break
            groups.append(match)
        length = len(groups)
        if length < 3:
            continue

        def score(exclude):
            a = [sum(copies[i] for i in g if i not in exclude) for g in groups]
            b = [sum(copies[i]*(mult[i]-1) for i in g if i not in exclude) for g in groups]
            ways = prod(a)
            return ways, ways + sum(x*prod(a[:j]+a[j+1:]) for j,x in enumerate(b))

        ways, value = score(set())
        positions = [i for g in groups for i in g]
        if fresh is not None:
            old, units = score(fresh)
            ways -= old
            value -= units
            positions = [i for g in groups for i in g if i in fresh or
                         any(j in fresh for other in groups if other is not g for j in other)]
        if ways:
            wins.append(dict(symbol=s,length=length,ways=ways,positions=positions,
                             amount=value*pays[s][length-3]))
    return wins


def clip(wins, left):
    total = sum(w['amount'] for w in wins)
    if total <= left:
        return total
    for w in wins:
        w['rawAmount'] = w['amount']
        w['amount'] = w['rawAmount'] * left // total
    order = sorted(wins, key=lambda w: -(w['rawAmount'] * left % total))
    for w in order[:left-sum(w['amount'] for w in wins)]:
        w['amount'] += 1
    return left


class Round:
    # Disabled only by the offline matched-control audit.
    remove_lows = True
    def __init__(self, rng, starters=STARTERS, upper=False):
        self.r = rng
        self.events = []
        self.total = 0
        self.mult = [1]*18
        self.sticky = {}
        self.pool = 8
        self.starters = starters
        self.upper = upper

    def emit(self, kind, **data):
        self.events.append(dict(index=len(self.events),type=kind,**data))

    def settle(self, fresh=None):
        wins = evaluate(self.board,self.copies,self.mult,fresh,pays=PAID_PAYS)
        if not wins:
            return False
        amount = clip(wins,CAP-self.total)
        self.total += amount
        self.emit('winInfo',wins=wins,amount=amount,total=self.total,ways=sum(w['ways'] for w in wins))
        if self.total == CAP:
            self.emit('maxWin',amount=CAP)
        return True

    def paint(self, phase, spin, arrivals=None, balloons=0, seal=False, summoned=False):
        r = self.r
        b = self.board = r.choices(range(self.pool),weights=WEIGHTS[:self.pool],k=18)
        # Sample existing symbols in correlated stacks. No amount is injected.
        if self.upper and phase == 'extreme':
            symbol = r.choice((0,0,1,2))
            for reel in REELS:
                for i in r.sample(reel,r.randint(1,len(reel))):
                    b[i] = symbol
        elif self.upper and phase in ('feature','regular','super') and r.random()<(.68 if phase=='feature' else .42):
            symbol = r.choice((0,0,1,2))
            for reel in REELS:
                size = r.choice([len(reel),len(reel)-1,len(reel)-2])
                for i in r.sample(reel,size):
                    b[i]=symbol
        elif phase in ('regular','super'):
            # Correlated stacks make high awards possible in short features.
            if r.random()<.085:
                symbol = r.randrange(self.pool)
                span = r.choice((3,4,4,5,5,5))
                for reel in REELS[:span]:
                    size = r.choice((1,1,2,2,2,3))
                    for i in r.sample(reel,size):
                        b[i] = symbol
        arrivals = arrivals or {}
        for i in self.sticky.keys() | arrivals.keys():
            b[i] = EW
        for reel in r.sample(REELS,balloons):
            b[r.choice(reel)] = SC
        if seal:
            b[r.choice([i for i in range(18) if b[i]!=EW])] = WS
        self.copies = [1]*18
        self.emit('reveal',phase=phase,spin=spin,board=b.copy(),startMultiplicity=1,
                  held=list(self.sticky),wilds=list(self.sticky.items()))
        if summoned:
            self.events[-1]['summoned'] = True
        for i,v in arrivals.items():
            self.land(i,v)
        self.mult = [self.sticky.get(i,1) for i in range(18)]
        return self.settle()

    def land(self, i, value):
        reel = next(g for g in REELS[1:] if i in g)
        neighbors = [j for j in (i-1,i+1) if j in reel and j in self.sticky]
        # A capped neighbor always protects the new mask. Otherwise prefer the upper one.
        if neighbors and all(self.sticky[j]<WILD_CAP for j in neighbors):
            j = neighbors[0]
            self.sticky[j] = min(WILD_CAP,self.sticky[j]*2)
            self.board[i] = self.r.randrange(self.pool)
            self.emit('wildMerge',source=i,target=j,value=self.sticky[j],replacement=self.board[i])
        else:
            self.sticky[i] = value
            self.emit('wildLock',position=i,value=value,besideMax=bool(neighbors))

    def incoming(self):
        free = [i for i in range(3,18) if i not in self.sticky]
        near = [i for g in REELS[1:] for i in g if i in free and
                any(j in self.sticky and j in g for j in (i-1,i+1))]
        return self.r.choice(near if near and self.r.random()<.68 else free)

    def respins(self, phase, demo=False):
        paid = phase=='feature'
        anchors = self.r.sample(REELS[1:],2 if paid else 1)
        seeds = {self.r.choice(g):self.starters[n] if paid else 1 for n,g in enumerate(anchors)}
        if demo:
            seeds = {8:1}
        self.emit('respinStart',maxReveals=8,feature=paid)
        for spin in range(1,9):
            if spin==1:
                arrivals = seeds
            elif demo:
                arrivals = {9:1} if spin<=6 else {}
            else:
                arrivals = {self.incoming():1} if self.r.random()<.52 else {}
            self.paint(phase,spin,arrivals)
            if self.total==CAP or not arrivals:
                break
        reason = 'maxWin' if self.total==CAP else 'spinLimit' if spin==8 else 'noWild'
        self.emit('respinEnd',reason=reason,spinsPlayed=spin,amount=self.total)

    def wipe(self, convert):
        locked = [i for i,s in enumerate(self.board) if s==SC]
        open_reels = [g for g in REELS if all(i not in g for i in locked)]
        assert len(locked)==2 and len(open_reels)==3
        removed = [i for g in open_reels for i in g]
        self.emit('secondChanceWipe',removed=removed,locked=locked)
        for i in removed:
            self.board[i] = self.r.randrange(8)
            self.mult[i] = self.copies[i] = 1
        if convert:
            self.board[self.r.choice(self.r.choice(open_reels))] = SC
        self.emit('secondChanceDrop',moves=[],newCells=[[i,self.board[i]] for i in removed])
        self.settle(set(removed))

    def free_spins(self, tier, scatters):
        super_mode = tier=='super'
        self.emit('bonusTrigger',tier=tier,scatterPositions=scatters)
        self.emit('bonusStart',tier=tier,remaining=10)
        spin,remaining,blood,initial = 0,10,0,self.total
        removed = 0
        called = True
        while remaining:
            spin += 1
            remaining -= 1
            active = super_mode and removed<len(BANISH)
            action = 0 if called else self.r.random()
            # Enrich rare upper-tail candidates. All round rules still apply.
            if self.upper and not called and self.r.random()<.28:
                action = 0
            seal = active and .32<=action<.44
            land = action<.32 and len(self.sticky)<15
            arrivals = {self.incoming():1} if land else {}
            self.paint(tier,spin,arrivals,seal=seal,summoned=called)
            if self.total==CAP:
                break
            gained = (2 if seal else int(land)) if active else 0
            blood += gained
            called = blood>=3
            if called:
                remaining += 2
                removed += 1
                blood = blood-3 if removed<len(BANISH) else 0
                if self.remove_lows:
                    self.pool -= 1
            self.emit('spinEnd',remaining=remaining,gained=gained,blood=blood)
            if called:
                self.emit('banish',symbol=BANISH[removed-1],removed=removed,extraSpins=2)
        reason = 'maxWin' if self.total==CAP else 'complete'
        self.emit('bonusEnd',reason=reason,spinsPlayed=spin,amount=self.total-initial)

    def play(self, mode, kind):
        if kind in ('regular','super'):
            scatters = []
            if mode in ('base','enhancer'):
                via_wipe = kind=='regular' and self.r.random()<.40
                self.paint(mode,0,balloons=2 if via_wipe else 3 if kind=='regular' else 4)
                if via_wipe:
                    self.wipe(True)
                scatters = [i for i,s in enumerate(self.board) if s==SC]
            self.free_spins(kind,scatters)
        elif kind in ('sticky','feature','tutorial'):
            self.respins(mode,kind=='tutorial')
        elif kind=='extreme':
            if self.remove_lows:
                self.pool -= len(BANISH)
            seeds = {self.r.choice(g):16 for g in self.r.sample(REELS[1:],3)}
            self.paint(mode,0,seeds)
        else:
            self.paint(mode,0,balloons=2 if kind=='wipe' else int(self.r.random()<.22))
            if kind=='wipe':
                self.wipe(False)
        self.emit('finalWin',amount=self.total,**final_display(self.total,mode))
        return dict(id=0,events=self.events,payoutMultiplier=self.total,criteria=kind)


MAJOR_TIERS = ((25,'big'),(100,'mega'),(250,'epic'))
EXTREME_TIERS = ((3000,'big'),(5000,'mega'),(10000,'epic'))

def reached_tiers(amount,cost,mode=None):
    # Ordinary thresholds use round price. Extreme tiers use base units.
    scale,levels=(100,EXTREME_TIERS) if mode=='extreme' else (cost*100,MAJOR_TIERS)
    tiers=[(kind,multiple*scale) for multiple,kind in levels
           if multiple*scale<=amount and multiple*scale<CAP]
    if amount==CAP:
        tiers.append(('maximum',CAP))
    return tiers


def count_steps(amount,cost,mode=None):
    # Absolute display checkpoints; milestones are the corresponding activation amounts.
    steps=reached_tiers(amount,cost,mode)
    if steps:
        steps[-1]=(steps[-1][0],amount)
    return steps

def presentation(amount,cost,mode=None):
    tiers=reached_tiers(amount,cost,mode)
    if tiers:
        return tiers[-1][0]
    if amount>=200*cost:
        return 'win'
    return 'credit' if amount>100*cost else 'return'


def final_display(amount,mode):
    cost=COSTS[mode]
    display=dict(presentation=presentation(amount,cost,mode))
    steps=count_steps(amount,cost,mode)
    if steps:
        display.update(steps=steps,milestones=[v for _,v in reached_tiers(amount,cost,mode)])
    if mode=='extreme' and amount>=50_000:
        display['showResult']=True
    return display


def purchased_entry(book,mode):
    # A non-paying trigger reveal. Use an independent stream so adding this
    # presentation cannot change the free spins or the weights of later books.
    rng=Random(733000+book['id']+COSTS[mode]*10000)
    count=3 if mode=='regular' else 4
    positions=sorted(rng.choice(g) for g in rng.sample(REELS,count))
    while True:
        board=rng.choices(range(8),k=18)
        for i in positions:
            board[i]=SC
        if not evaluate(board,[1]*18,[1]*18,pays=PAID_PAYS):
            break
    trigger=book['events'][0]
    assert trigger['type']=='bonusTrigger' and not trigger['scatterPositions']
    trigger.update(entryBoard=board,scatterPositions=positions)


def validate(book):
    events = book['events']
    assert len(events)<=128 and len(json.dumps(book))<65536
    assert [e['index'] for e in events]==list(range(len(events)))
    assert events[-1]['type']=='finalWin'
    total = 0
    for e in events:
        if e['type']=='winInfo':
            assert e['amount']==sum(w['amount'] for w in e['wins'])
            total += e['amount']
            assert total==e['total']<=CAP
        if e['type']=='reveal':
            assert len(e['board'])==18 and e['spin']<=16
    assert events[-1]['amount']==total==book['payoutMultiplier']



# Probability, desired average gross payout in base bets, number of distinct books.
# Plain boards are split by hit so that after counting all features the base hits 21%.
def groups(mode):
    if mode not in ('base','enhancer'):
        return [(mode,1,None,6000 if mode=='super' else 3000)]
    enhanced = mode=='enhancer'
    # Keep the natural Super contribution fixed as its buy price changes.
    return [('regular',1/60 if enhanced else 1/300,COSTS['regular']*.966,650),
            ('super',(.9 if enhanced else .15)/COSTS['super'],COSTS['super']*.966,450),
            ('sticky',.016,12,1150),('wipe',.024,1,700)]


def weight_pool(pool, mass, target, cost=1, recovery=0, score_scale=1):
    # Exponential tilt of log(1+payout), preserving positive integer tickets.
    payouts = [b['payoutMultiplier']/100 for b in pool]
    # In Super use price units so one unusually tiny result cannot absorb
    # a large fraction of the available tickets during mean fitting.
    scores = [log1p(p/score_scale) for p in payouts]
    # A broad preference around 1.65 times price, without a spike at breakeven.
    prior = [1+recovery*exp(-.5*(log(p/cost/1.65)/.49)**2) if p else 1 for p in payouts]
    if not target:
        return [round(mass/len(pool))]*len(pool)
    lo,hi = -20,20
    for _ in range(60):
        k = (lo+hi)/2
        raw = [p*exp(k*s) for p,s in zip(prior,scores)]
        mean = sum(w*x for w,x in zip(raw,payouts))/sum(raw)
        if mean < target:
            lo=k
        else:
            hi=k
    assert abs(mean-target)<.000001,(target,mean)
    unit = mass/sum(raw)
    return [max(1,round(w*unit)) for w in raw]


# Each tuple is the first 1,000-base-unit bucket, books per bucket, and
# fraction of the entire mode price reserved for all sub-cap upper books.
UPPER = dict(base=(2,6,.018), enhancer=(2,6,.022), feature=(1,12,.035),
             regular=(2,8,.022), super=(2,12,.054), extreme=(5,16,.175))
RECOVERY = dict(base=1.5, enhancer=3, feature=3, regular=2.4, super=5, extreme=3)
SCALE = 10**13
CAP_PATHS = 20


def upper_pool(mode, starters):
    first, count, budget = UPPER[mode]
    kind = 'super' if mode in ('base','enhancer') else mode
    bins = {i:[] for i in range(first,31)}
    seen = set()
    # Each candidate has its own random stream. A change to a mask merge in
    # one trial cannot move the start of the next trial's random sequence.
    seed = 3_000_000+list(COSTS).index(mode)*100_000
    for n in range(100_000):
        b = Round(Random(seed+n), starters, upper=True).play(mode, kind)
        p = b['payoutMultiplier']
        bucket = p//100_000
        if bucket < first or len(bins[bucket]) >= (CAP_PATHS if p==CAP else count):
            continue
        if p==CAP:
            overflow = sum(w.get('rawAmount',w['amount'])-w['amount']
                           for e in b['events'] if e['type']=='winInfo' for w in e['wins'])
            # Cap only on a decisive final award or a genuine multi-hit ascent.
            hits = [e['amount'] for e in b['events'] if e['type']=='winInfo']
            if hits[-1]<CAP*.4 and (hits[-1]<CAP*.1 or sum(p>=CAP*.1 for p in hits)<3):
                continue
            if overflow > CAP//10:
                continue
        # No duplicate last grid, and no repeated reveal within a high path.
        grids = [tuple(e['board']) for e in b['events'] if e['type']=='reveal']
        if grids[-1] in seen or len(set(grids))!=len(grids):
            continue
        seen.add(grids[-1])
        bins[bucket].append(b)
        if len(seen) == count*(30-first)+CAP_PATHS:
            break
    else:
        raise ValueError((mode, {k:len(v) for k,v in bins.items()}))
    caps = bins.pop(30)
    cap_mass = SCALE*COSTS[mode]/8_000_000
    weights = [round(cap_mass/CAP_PATHS)]*CAP_PATHS
    tail = [b for group in bins.values() for b in group]
    payouts = [b['payoutMultiplier']/100 for b in tail]
    raw = [(p/(first*1000))**-2.65 for p in payouts]
    unit = SCALE*COSTS[mode]*budget/sum(w*p for w,p in zip(raw,payouts))
    weights.extend(max(1,round(w*unit)) for w in raw)
    return caps+tail, weights


def build_mode(mode, starters=STARTERS, recovery=None):
    cost = COSTS[mode]
    recovery = RECOVERY[mode] if recovery is None else recovery
    books,weights = upper_pool(mode,starters)
    tail_mass = sum(weights)/SCALE
    tail_ev = sum(w*b['payoutMultiplier'] for w,b in zip(weights,books))/100/SCALE
    seed = 10_000_000+list(COSTS).index(mode)*1_000_000
    def add(stream,kind,prob,target,count,hit=None):
        pool = []
        for n in range(100_000):
            b = Round(Random(seed+100_000*stream+n),starters).play(mode,kind)
            if hit is not None and bool(b['payoutMultiplier'])!=hit:
                continue
            if b['payoutMultiplier']>=UPPER[mode][0]*100_000:
                continue
            if kind in ('regular','super'):
                end = b['events'][-2]
                if end['amount']==0:
                    continue
            pool.append(b)
            if len(pool) == count:
                break
        assert len(pool)==count
        books.extend(pool)
        weights.extend(weight_pool(pool,prob*SCALE,target,cost,recovery,score_scale=cost if mode=='super' else 1))

    def residual():
        return (cost*.966*SCALE-sum(w*b['payoutMultiplier']/100 for w,b in zip(weights,books)))/SCALE

    for stream,(kind,p,t,n) in enumerate(groups(mode)):
        if t is None:
            p = 1-tail_mass
            t = residual()/p
        elif kind=='super':
            # Natural trigger odds and mean Super return include upper books.
            t = (p*t-tail_ev)/(p-tail_mass)
            p -= tail_mass
        add(stream,kind,p,t,n)
    if mode in ('base','enhancer'):
        paid = sum(w for w,b in zip(weights,books) if b['payoutMultiplier'])/SCALE
        p = .21-paid
        add(4,'plain',p,residual()/p,2200,True)
        add(4,'plain',1-sum(weights)/SCALE,0,4400,False)
    for i,b in enumerate(books):
        b['id']=i
        if mode in ('regular','super'):
            purchased_entry(b,mode)
        validate(b)
    return books,weights


def retry_example(books):
    # Demonstrate separated locks and two distinct awards without touching weights.
    for book in books:
        if book['criteria']!='wipe':
            continue
        events=book['events']
        if [e['type'] for e in events]!=['reveal','secondChanceWipe','secondChanceDrop','winInfo','finalWin']:
            continue
        a,b=events[1]['locked']
        if a in REELS[1] and b in REELS[3] and len(events[3]['wins'])==2 and all(w['symbol']<4 for w in events[3]['wins']):
            return book
    raise ValueError('No suitable Second Chance example')


def generate():
    OUT.mkdir(parents=True,exist_ok=True)
    modes = []
    for mode,cost in COSTS.items():
        books,weights = build_mode(mode)
        if mode=='base':
            example=retry_example(books)
            (OUT.parent/'anticipation-example.json').write_text(json.dumps(example,separators=(',',':')))
        events, lut = mode+'.jsonl.zst',mode+'.csv'
        data = ''.join(json.dumps(b,separators=(',',':'))+'\n' for b in books).encode()
        (OUT/events).write_bytes(zstd.compress(data))
        (OUT/lut).write_text(''.join(f"{b['id']},{w},{b['payoutMultiplier']}\n" for b,w in zip(books,weights)))
        modes.append(dict(name=mode,cost=cost,events=events,weights=lut))
        print(mode,len(books),flush=True)
    (OUT/'index.json').write_text(json.dumps(dict(modes=modes)))
    tutorial=Round(Random(17)).play('base','tutorial')
    validate(tutorial)
    (OUT/'tutorial.json').write_text(json.dumps(tutorial))
    (OUT/'rules.json').write_text(json.dumps(dict(names=NAMES,pays=PAID_PAYS,costs=COSTS,opening=OPENING,
                                                   cap=CAP,featureWilds=STARTERS,wildCap=WILD_CAP,banish=BANISH)))


if __name__=='__main__':
    generate()
