"""Regression checks against v3 and exhaustive sandwich placement checks."""
from compression import zstd
from itertools import product
from random import Random
import json
import unittest
from zipfile import ZipFile

import paired
from wild_pool import g,ROOT

MAIN=ROOT.parent/'main'
DATA=MAIN/'fixtures'
V3=ROOT/'balance_v3'/'fixtures'


class MainGameTests(unittest.TestCase):
    def test_between(self):
        for col in g.REELS[1:]:
            for i in list(col)[1:-1]:
                for up,down in product((1,2,4,8,16),repeat=2):
                    with self.subTest(position=i,above=up,below=down):
                        r=g.Round(Random(1))
                        r.board=[0]*18
                        r.sticky={i-1:up,i+1:down}
                        r.land(i,1)
                        if 16 in (up,down):
                            self.assertEqual(r.sticky,{i-1:up,i:1,i+1:down})
                            self.assertTrue(r.events[0]['besideMax'])
                        else:
                            self.assertEqual(r.sticky,{i-1:up*2,i+1:down})
                            self.assertEqual(r.events[0]['target'],i-1)

    def test_real_events_and_ticket_parity(self):
        r=json.loads((MAIN/'results.json').read_text())
        for mode in json.loads((DATA/'index.json').read_text())['modes']:
            name=mode['name']
            self.assertEqual((DATA/mode['weights']).read_bytes(),(V3/mode['weights']).read_bytes())
            summary={}
            with zstd.open(DATA/mode['events']) as stream,zstd.open(V3/mode['events']) as control, (DATA/mode['weights']).open() as lut:
                for new,old,row in zip(stream,control,lut,strict=True):
                    b=json.loads(new)
                    paired.audit(b,summary,int(row.split(',')[1]))
                    if new!=old:
                        base=json.loads(old)
                        self.assertEqual((base['id'],base['payoutMultiplier']),(b['id'],b['payoutMultiplier']))
                        if b['payoutMultiplier']!=g.CAP:
                            def wins(events):
                                return [e['amount'] for e in events if e['type']=='winInfo']
                            self.assertEqual(wins(b['events']),wins(base['events']))
                    if name=='super' and b['id'] in (10,16):
                        ev=b['events']
                        spins=[e for e in ev if e['type']=='reveal']
                        arrivals=[e['board'].count(g.EW)-len(e['held']) for e in spins]
                        self.assertIn(0,arrivals)
                        self.assertIn(2,arrivals)
                        self.assertTrue(any(g.WS in e['board'] for e in spins))
                        hits=[e for e in ev if e['type']=='winInfo']
                        self.assertGreaterEqual(sum(a['amount']>z['amount'] for a,z in zip(hits,hits[1:])),4)
                        self.assertTrue(all('rawAmount' not in w for h in hits for w in h['wins']))
                        self.assertEqual({w['symbol'] for w in hits[-1]['wins']},{0,1})
            self.assertEqual(summary,r['wilds'].get(name,{}))
            for tier,count in summary.items():
                self.assertGreater(count['paired_books'],0)
                self.assertGreater(count['paired_covered'],0)
                self.assertLess(count['paired_covered'],count['paired_tickets'])

    def test_archive(self):
        with ZipFile(ROOT.parents[1]/'Masque-of-Blood-Main-Tables.zip') as z:
            self.assertEqual(len(z.namelist()),13)
            for name in z.namelist():
                self.assertEqual(z.read(name),(DATA/name).read_bytes())


if __name__=='__main__':
    unittest.main()
