import unittest
from random import Random

from pace import inspect, quantile, donor_delta, CAP, EW
from generate import COSTS, final_display, Round
from tail_audit import verify_display, winning_grids


class PaceTests(unittest.TestCase):
    def test_display_boundaries(self):
        for mode,cost in COSTS.items():
            for boundary in (0, 100*cost, 200*cost, 2500*cost, 10000*cost, 25000*cost, CAP,50000,300000,500000,1000000):
                for payout in (boundary-1, boundary, boundary+1):
                    if 0 <= payout <= CAP:
                        final = dict(type='finalWin',amount=payout,**final_display(payout,mode))
                        final['steps']=[list(step) for step in final.get('steps',[])]
                        verify_display(final,cost,payout,mode)

    def test_extreme_partial_receipt(self):
        self.assertNotIn('showResult', final_display(49999,'extreme'))
        self.assertEqual(final_display(50000,'extreme'),dict(presentation='return',showResult=True))
        self.assertEqual(final_display(150001,'extreme'),dict(presentation='credit',showResult=True))
        self.assertNotIn('showResult', final_display(50000,'feature'))

    def test_reject_wrong_intermediate_checkpoint(self):
        final = dict(type='finalWin', amount=131_000, presentation='mega',
                     steps=[['big',1000],['mega',131_000]],milestones=[25000,100000])
        # The last amount and label agree, but a 25x-price step must be 25,000.
        with self.assertRaises(AssertionError):
            verify_display(final,10,131_000)
        final['steps'][0][1]=25_000
        final['milestones'][1]=25_000
        with self.assertRaises(AssertionError):
            verify_display(final,10,131_000)

    def test_terminal_grid_after_move_and_refill(self):
        events = [dict(type='reveal',board=[1,2,3,EW]),
                  dict(type='wildMerge',source=3,replacement=4),
                  dict(type='winInfo'),
                  dict(type='secondChanceDrop',moves=[[0,1],[1,2],[2,3]],newCells=[[0,5]]),
                  dict(type='winInfo')]
        self.assertEqual(list(winning_grids(events)),[(1,2,3,4),(5,1,2,3)])

    def test_ticket_quantile(self):
        self.assertEqual(quantile({20:1,0:19},95),0)
        self.assertEqual(quantile({20:1,0:19},96),20)

    def test_echo_only_adds_ways_on_covered_reel(self):
        # One 3-reel crown win through a doubled mask. An echo adds one 1x path.
        board = [1]*18
        board[:3] = [0,2,3]
        board[3:5] = [EW,EW]
        board[7] = 0
        reveal = dict(board=board,wilds=[[3,1]],startMultiplicity=1)
        merge = dict(source=4,target=3,value=2)
        self.assertEqual(donor_delta(reveal,merge,2,320),160)
        board[7] = 1
        self.assertEqual(donor_delta(reveal,merge,2,0),0)

    def test_opening_pair_and_summary(self):
        for pair in ((8,8),(8,4),(4,4)):
            for seed in range(50):
                b=Round(Random(seed),pair).play('feature','feature')
                self.assertEqual(tuple(e['value'] for e in b['events'][2:4]),pair)
                counts, other = inspect(b,COSTS['feature']*100)
                self.assertEqual(counts['summary'],1)
                self.assertEqual(counts['major'],int(b['payoutMultiplier'] >= COSTS['feature']*2500))
                self.assertLessEqual(other,CAP)
                self.assertLessEqual(counts['boards'],8)


if __name__ == '__main__':
    unittest.main()
