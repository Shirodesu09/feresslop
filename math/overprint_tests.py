"""Read-only regression tests for the two free comparison files."""
import json
import unittest

import lab
import overprint as cap


class OverprintTests(unittest.TestCase):
    def test_comparison_books(self):
        cases = json.loads(lab.OUTPUT.read_text())
        self.assertEqual(cases, json.loads(json.dumps(lab.examples())))
        lab.verify(cases)
        first = cases['press'][0]
        reveal, _, impact, pay, final = first['events']
        self.assertEqual(pay['substitutions'], [[13, 0]])
        self.assertEqual(lab.physical_paths(reveal['board'], {})[0], 0)
        self.assertEqual(final['amount'], 4000)
        # Replacing the Mask with a nonmatching low breaks the five-reel win.
        no_mask = lab.change(impact['board'], [13], 7)
        self.assertLess(lab.physical_paths(no_mask, {})[0], final['amount'])

    def test_no_top_up(self):
        book = json.loads(cap.OUTPUT.read_text())
        self.assertEqual(book, cap.bonus())
        cap.verify(book)
        paid = [e for e in book['events'] if e['type']=='pay']
        self.assertEqual([e['amount'] for e in paid], [24000,153600,518400,2304000])
        self.assertEqual(sum(e['amount'] for e in paid), lab.CAP)
        self.assertTrue(all(e['substitutions'] and 'rawAmount' not in e for e in paid))

    def test_reject_display_mismatches(self):
        for key, value in [('factor',4), ('amount',0), ('substitutions',[]), ('ways',0)]:
            with self.subTest(key=key):
                book = cap.bonus()
                book['events'][3][key] = value
                with self.assertRaises(AssertionError):
                    cap.verify(book)

    def test_clip_and_stop(self):
        book = cap.bonus([('000 4S67 0800 0000 000', 2)]*4)
        cap.verify(book)
        paid = [e for e in book['events'] if e['type']=='pay']
        self.assertEqual(len(paid), 3)
        self.assertGreater(paid[-1]['rawAmount'], paid[-1]['amount'])
        self.assertEqual(paid[-1]['total'], lab.CAP)

    def test_no_forced_award(self):
        book = cap.bonus([('456 0S23 0123 1234 567', 1)]*4)
        cap.verify(book)
        self.assertEqual(book['payoutMultiplier'], 0)
        self.assertFalse(any(e['type']=='pay' for e in book['events']))


if __name__ == '__main__':
    unittest.main()
