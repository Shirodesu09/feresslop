from generate import *
from itertools import combinations, product
import unittest
from tail_audit import verify_display


def enumerate_awards(board,copies,locked,fresh,limit):
    """Slow independent path enumeration, including cap proration and tie order."""
    wins = []
    for symbol in sorted(set(board[:3]) - {SC, EW, WS}):
        groups = []
        for reel in REELS:
            group = [i for i in reel if board[i] == symbol or board[i] == EW]
            if not group:
                break
            groups.append(group)
        if len(groups) < 3:
            continue
        amount = ways = 0
        cells = set()
        for path in product(*groups):
            if fresh is not None and fresh.isdisjoint(path):
                continue
            count = prod(copies[i] for i in path)
            ways += count
            cells.update(path)
            amount += count*(1+sum(locked.get(i,1)-1 for i in path))
        if ways:
            wins.append(dict(symbol=symbol,length=len(groups),ways=ways,positions=sorted(cells),
                             amount=amount*PAID_PAYS[symbol][len(groups)-3]))
    gross = sum(w['amount'] for w in wins)
    if gross > limit:
        remainder = []
        for i,w in enumerate(wins):
            w['rawAmount'] = w['amount']
            w['amount'], frac = divmod(w['amount']*limit, gross)
            remainder.append((-frac,i))
        for _,i in sorted(remainder)[:limit-sum(w['amount'] for w in wins)]:
            wins[i]['amount'] += 1
    return wins


class Tests(unittest.TestCase):
    def test_rules(self):
        rules = json.loads((OUT/'rules.json').read_text())
        self.assertEqual(rules['wildCap'],16)
        self.assertEqual(rules['banish'],[7,6,5])
        self.assertEqual(tuple(rules['featureWilds']), STARTERS)
        self.assertEqual(rules['pays'], PAID_PAYS)
        self.assertEqual(rules['costs'], COSTS)
        self.assertEqual(rules['cap'], CAP)
        for row in PAID_PAYS:
            self.assertTrue(all(v>=10 and v%10==0 for v in row))
            self.assertTrue(row[0] < row[1] < row[2])
        for column in zip(*PAID_PAYS):
            self.assertEqual(sorted(set(column),reverse=True),list(column))
    def test_count_steps(self):
        self.assertEqual(count_steps(2499,1),[])
        self.assertEqual(count_steps(10000,1),[('big',2500),('mega',10000)])
        self.assertEqual(count_steps(CAP,COSTS["extreme"],'extreme'),[('big',300000),('mega',500000),('epic',1000000),('maximum',CAP)])
        self.assertEqual(count_steps(CAP,COSTS['super'])[-2][0],'mega')

    def test_additive_ways(self):
        # Compare aggregate formula with independent physical path enumeration.
        rng = Random(40)
        for _ in range(500):
            board = rng.choices(range(9),k=18)
            board[:3] = rng.sample(range(8),3)
            copies = rng.choices(range(1,5),k=18)
            mult = rng.choices(range(1,33),k=18)
            fresh = set(rng.sample(range(18),4))
            result = evaluate(board,copies,mult,fresh)
            expected = {}
            for s in board[:3]:
                groups = []
                for reel in REELS:
                    g = [i for i in reel if board[i] in [s,EW]]
                    if not g:
                        break
                    groups.append(g)
                if len(groups)<3:
                    continue
                for path in product(*groups):
                    if fresh.intersection(path):
                        value = PAID_PAYS[s][len(path)-3]*prod(copies[i] for i in path)
                        expected[s] = expected.get(s,0)+value*(1+sum(mult[i]-1 for i in path))
            self.assertEqual(expected,{w['symbol']:w['amount'] for w in result})

    def test_cap(self):
        wins = [dict(amount=17),dict(amount=11),dict(amount=12)]
        self.assertEqual(clip(wins,11),11)
        self.assertEqual([w['amount'] for w in wins],[5,3,3])
        r = Round(Random(8))
        r.total = CAP-3
        r.board = [0]*18
        r.copies = [4]*18
        r.settle()
        self.assertEqual(r.total,CAP)
        self.assertEqual(r.events[-1]['type'],'maxWin')

    def test_merge(self):
        b = json.loads((OUT/'tutorial.json').read_text())
        self.assertEqual([e['value'] for e in b['events'] if e['type']=='wildMerge'],[2,4,8,16])
        self.assertTrue(any(e.get('besideMax') for e in b['events']))
        r=Round(Random(1))
        r.sticky={6:2}
        r.board=[0]*18
        r.land(7,1)
        self.assertEqual(r.sticky,{6:2,7:1}) # across a reel boundary
        r.land(5,1)
        self.assertEqual(r.sticky[6],4)
        r.land(5,1)
        r.land(5,1)
        self.assertEqual(r.sticky[6],16)
        r.land(5,1)
        self.assertEqual(r.sticky[5],1)

    def test_full_reel_retry(self):
        # Every pair of Scatter positions, including bottom cells on either side.
        for a,b in combinations(REELS,2):
            protected=set(a)|set(b)
            for x,y in product(a,b):
                for convert in (False,True):
                    r=Round(Random(37*x+y))
                    r.board=[i%8 for i in range(18)]
                    r.copies=[1]*18
                    r.board[x]=r.board[y]=SC
                    old=r.board[:]
                    r.wipe(convert)
                    wipe,drop=r.events[:2]
                    self.assertEqual(wipe['locked'],[x,y])
                    self.assertEqual(wipe['removed'],sorted(set(range(18))-protected))
                    self.assertEqual(drop['moves'],[])
                    self.assertEqual(drop['newCells'],[[j,r.board[j]] for j in wipe['removed']])
                    self.assertTrue(all(r.board[j]==old[j] for j in protected))
                    self.assertEqual(r.board.count(SC),2+int(convert))

    def test_retry_walkthrough(self):
        b=json.loads((OUT.parent/'anticipation-example.json').read_text())
        self.assertEqual(b['events'][1]['locked'],[i for i,s in enumerate(b['events'][0]['board']) if s==SC])
        self.assertEqual(b['events'][1]['removed'],[*REELS[0],*REELS[2],*REELS[4]])
        self.assertEqual(b['criteria'],'wipe')
        self.assertEqual(len(b['events'][3]['wins']),2)
        self.replay(b,'base')

    def test_books(self):
        for m in json.loads((OUT/'index.json').read_text())['modes']:
            books = zstd.decompress((OUT/m['events']).read_bytes()).splitlines()
            rows = (OUT/m['weights']).read_text().splitlines()
            self.assertEqual(len(books),len(rows))
            mass=gross=hits=0
            bands,cap_boards=set(),set()
            for line,row in zip(books,rows):
                b = json.loads(line)
                validate(b)
                i,w,p=map(int,row.split(','))
                self.assertEqual([i,p],[b['id'],b['payoutMultiplier']])
                self.assertGreater(w,0)
                self.assertEqual(p%10,0)
                mass+=w
                gross+=w*p
                hits+=w*(p>0)
                bands.add(p//100000)
                if p==CAP:
                    grids = [tuple(e['board']) for e in b['events'] if e['type']=='reveal']
                    self.assertEqual(len(set(grids)),len(grids))
                    self.assertNotIn(grids[-1],cap_boards)
                    cap_boards.add(grids[-1])
                self.replay(b,m['name'])
            self.assertEqual(len(cap_boards), CAP_PATHS)
            self.assertTrue(set(range(2,30)) <= bands)
            self.assertLess(mass, 2**64)
            self.assertAlmostEqual(gross/(mass*100*m['cost']),.966,places=7)
            if m['name']=='base':
                self.assertAlmostEqual(hits/mass,.21,places=7)

    def replay(self,b,mode):
        locked={}
        paid=remaining=blood=0
        purged=set(BANISH) if mode=="extreme" else set()
        upgrade=False
        expect_call=False
        types=[e['type'] for e in b['events']]
        self.assertEqual(types.count('finalWin'),1)
        self.assertLessEqual(types.count('secondChanceWipe'),1)
        self.assertEqual(types.count('bonusStart'),types.count('bonusEnd'))
        self.assertEqual(b['events'][-1]['presentation'],presentation(b['payoutMultiplier'],COSTS[mode],mode))
        final=b['events'][-1]
        steps=final.get('steps',[])
        verify_display(final,COSTS[mode],b['payoutMultiplier'],mode)
        self.assertEqual(bool(steps),final['amount']>=(300000 if mode=='extreme' else 2500*COSTS[mode]) or final['amount']==CAP)
        if steps:
            self.assertEqual(steps[-1],[final['presentation'],final['amount']])
            self.assertTrue(all(a[1]<z[1] for a,z in zip(steps,steps[1:])))
        if mode in ('regular','super'):
            trigger=b['events'][0]
            entry=trigger['entryBoard']
            self.assertEqual(entry.count(SC),3 if mode=='regular' else 4)
            self.assertEqual(trigger['scatterPositions'],[i for i,s in enumerate(entry) if s==SC])
            self.assertFalse(evaluate(entry,[1]*18,[1]*18))
        for e in b['events']:
            kind=e['type']
            if kind=='bonusStart':
                remaining=10
                expect_call=True
                self.assertNotIn('factor',e)
                initial=paid
            if kind=='reveal':
                self.assertEqual(e.get('summoned',False),expect_call)
                if expect_call:
                    self.assertIn(e['phase'],('regular','super'))
                    self.assertEqual(e['board'].count(EW),len(locked)+1)
                    self.assertIn(types[e['index']+1],('wildLock','wildMerge'))
                board=e['board'].copy()
                self.assertTrue(purged.isdisjoint(board))
                if e['phase']!='super' or len(purged)==3:
                    self.assertNotIn(WS,board)
                self.assertEqual(e['startMultiplicity'],1)
                copies=[1]*18
                new_wilds=board.count(EW)-len(locked)
                seals=board.count(WS)
                fresh=None
                self.assertEqual(dict(e['wilds']),locked)
                self.assertTrue(all(board[j]==EW for j in locked))
                if e['spin']==1 and mode=='feature':
                    self.assertEqual(board.count(EW),2)
                    upcoming = b["events"][e["index"]+1:e["index"]+3]
                    self.assertEqual(tuple(x["value"] for x in upcoming),STARTERS)
                if mode=='extreme':
                    self.assertEqual(board.count(EW),3)
                    self.assertEqual([x['value'] for x in b['events'][1:4]], [16,16,16])
            if kind=='wildLock':
                self.assertEqual(board[e['position']],EW)
                locked[e['position']]=e['value']
            if kind=='wildMerge':
                a,z=e['source'],e['target']
                self.assertEqual(abs(a-z),1)
                self.assertTrue(any(a in g and z in g for g in REELS))
                self.assertEqual(board[a],EW)
                self.assertEqual(e['value'],2*locked[z])
                self.assertLessEqual(e['value'],16)
                self.assertNotIn(e['replacement'],purged)
                locked[z]=e['value']
                board[a]=e['replacement']
            if kind=='secondChanceWipe':
                eyes=[i for i,s in enumerate(board) if s==SC]
                self.assertEqual(e['locked'],eyes)
                self.assertEqual(len(eyes),2)
                protected=[g for g in REELS if set(g).intersection(eyes)]
                self.assertEqual(len(protected),2)
                replaced=[i for g in REELS if g not in protected for i in g]
                self.assertEqual(e['removed'],replaced)
                self.assertEqual(types[e['index']+1],'secondChanceDrop')
            if kind=='secondChanceDrop':
                self.assertEqual(types[e['index']-1],'secondChanceWipe')
                self.assertEqual(e['moves'],[])
                self.assertEqual([j for j,s in e['newCells']],replaced)
                fresh=set(replaced)
                for j,s in e['newCells']:
                    self.assertIn(s,[*range(8),SC])
                    board[j]=s
                self.assertEqual(board.count(SC),3 if b['criteria']=='regular' else 2)
                if board.count(SC)==3:
                    trigger=next(x for x in b['events'] if x['type']=='bonusTrigger')
                    self.assertEqual(trigger['scatterPositions'],[i for i,s in enumerate(board) if s==SC])
            if kind in ('reveal','secondChanceDrop','wildLock','wildMerge'):
                next_event=b['events'][e['index']+1]
                if next_event['type'] not in ('wildLock','wildMerge'):
                    wins=enumerate_awards(board,copies,locked,fresh,CAP-paid)
                    self.assertEqual(bool(wins),next_event['type']=='winInfo')
                    if wins:
                        self.assertEqual(next_event['ways'],sum(w['ways'] for w in wins))
                        self.assertEqual(wins,next_event['wins'])
                        paid+=sum(w['amount'] for w in wins)
            if kind=='spinEnd':
                self.assertGreater(remaining,0)
                remaining-=1
                active=b['criteria']=='super' and len(purged)<3
                gained=new_wilds+2*seals if active else 0
                blood+=gained
                upgrade=blood>=3
                expect_call=upgrade
                if upgrade:
                    remaining+=2
                    blood=blood-3 if len(purged)<2 else 0
                self.assertEqual(types[e['index']+1]=='banish',upgrade)
                self.assertEqual((remaining,blood,gained),(e['remaining'],e['blood'],e['gained']))
            if kind=='banish':
                self.assertTrue(upgrade)
                self.assertEqual(types[e['index']-1],'spinEnd')
                self.assertEqual(e['symbol'],[7,6,5][len(purged)])
                purged.add(e['symbol'])
                self.assertEqual((e['removed'],e['extraSpins']),(len(purged),2))
            if kind=='bonusEnd':
                if b['criteria']=='regular' and paid<CAP:
                    self.assertEqual(e['spinsPlayed'],10)
                self.assertLessEqual(e['spinsPlayed'],16)

                self.assertTrue(remaining==0 or paid==CAP)
                self.assertGreater(paid-initial,0)
                self.assertEqual(e['amount'],paid-initial)
            if kind=='respinEnd':
                self.assertLessEqual(e['spinsPlayed'],8)
                self.assertTrue(paid==CAP or e['spinsPlayed']==8 or not set(j for j,s in enumerate(e_board) if s==EW)-held)
            if kind=='reveal':
                e_board=e['board']
                held=set(e['held'])
        self.assertEqual(paid,b['payoutMultiplier'])


if __name__=='__main__':
    unittest.main()
