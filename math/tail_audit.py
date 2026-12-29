"""Replay HUD milestones and measure tail diversity from the read-only demo files."""
from collections import Counter
import json
import sys

from generate import CAP, OUT, validate
from pace import books, percent


def verify_display(final, cost, payout, mode=None):
    """Independent contract, without calling the generator's tier helpers."""
    assert final['type'] == 'finalWin'
    assert type(final['amount']) is int and final['amount'] == payout
    assert 0 <= payout <= CAP
    stake = cost * 100
    expected = []
    levels = (300000,500000,1000000) if mode=='extreme' else (25*stake,100*stake,250*stake)
    if mode=='extreme' and payout>=50000:
        assert final.get('showResult') is True
    else:
        assert 'showResult' not in final
    for name, price in zip(('big','mega','epic'),levels):
        if payout >= price:
            expected.append([name,price])
    if payout == CAP:
        expected = [step for step in expected if step[1] < CAP]
        expected.append(['maximum', CAP])
    assert final.get('milestones') == ([v for _,v in expected] if expected else None)
    if expected:
        expected[-1][1] = payout
        tier = expected[-1][0]
    else:
        tier = 'win' if payout >= 2 * stake else 'credit' if payout > stake else 'return'
    steps = final.get('steps', [])
    assert steps == expected and final['presentation'] == tier
    assert all(type(amount) is int for _, amount in steps)
    return len(steps)


def winning_grids(events):
    """Final symbol positions at each scoring event. Ignore badges and win amounts."""
    for e in events:
        if e['type'] == 'reveal':
            board = e['board'].copy()
        elif e['type'] == 'wildMerge':
            board[e['source']] = e['replacement']
        elif e['type'] == 'secondChanceDrop':
            old = board.copy()
            for source, target in e['moves']:
                board[target] = old[source]
            for i, symbol in e['newCells']:
                board[i] = symbol
        elif e['type'] == 'winInfo':
            yield tuple(board)


def mode_report(mode):
    hist, stages, book_gross = Counter(), Counter(), Counter()
    bands = {'near': [], 'cap': []}
    ruled_hits = total = 0
    progress, progress_weight, buckets = Counter(), Counter(), Counter()
    for weight, b in books(mode):
        validate(b)
        payout, events = b['payoutMultiplier'], b['events']
        assert sum(e['type'] == 'finalWin' for e in events) == 1
        assert [e['amount'] for e in events if e['type'] == 'maxWin'] == (
            [CAP] if payout == CAP else []
        )
        assert all('steps' not in e for e in events[:-1])
        stages[verify_display(events[-1], mode['cost'], payout, mode['name'])] += weight
        ruled_hits += weight * any(e['type'] == 'winInfo' for e in events)
        hist[payout] += weight
        buckets[payout//100_000] += 1
        wins = [e for e in events if e['type']=='winInfo']
        for level in (25,50,75):
            # A subsequent reveal must occur before the last award.
            if any(e['total']*100>=CAP*level and
                   any(next_e['type']=='reveal' for next_e in events[e['index']+1:wins[-1]['index']])
                   for e in wins[:-1]):
                progress[level, payout==CAP] += 1
                progress_weight[level] += weight
        assert b['id'] not in book_gross
        book_gross[b['id']] = weight * payout
        total += weight
        if payout * 10 >= CAP * 9:
            grids = tuple(winning_grids(events))
            assert grids
            bands['cap' if payout == CAP else 'near'].append((payout, grids))

    assert ruled_hits == total - hist[0]
    assert sum(stages.values()) == total
    gross = sum(book_gross.values())
    by_amount = Counter({p: w*p for p, w in hist.items() if p})
    def breakdown(rows):
        return dict(books=len(rows), distinct_amounts=len({p for p, _ in rows}),
                    distinct_last_winning_grids=len({grids[-1] for _, grids in rows}),
                    winning_grids=sum(len(grids) for _, grids in rows),
                    distinct_winning_grids=len({g for _, grids in rows for g in grids}))
    return dict(
        books=len(book_gross), hit_pct=percent(ruled_hits, total),
        step_count_pct={n:percent(stages[n], total) for n in range(5)},
        running_award_before_later_paid_reveal={
            level:dict(capped=progress[level,True],uncapped=progress[level,False],
                       pct=percent(progress_weight[level],total)) for level in (25,50,75)},
        per_1000_above_2000=[buckets[i] for i in range(2,30)],
        highest_below_cap_base_x=max(p for p in hist if p < CAP)/100,
        near=breakdown(bands['near']), cap=breakdown(bands['cap']),
        cap_share_of_payout_pct=percent(by_amount[CAP], gross),
        cap_rtp_points=percent(by_amount[CAP], total*mode['cost']*100),
        distinct_paid_amounts=len(by_amount),
        top_book_gross_pct=percent(max(book_gross.values()), gross),
        top_ten_books_gross_pct=percent(sum(v for _, v in book_gross.most_common(10)), gross),
        top_amount_base_x=by_amount.most_common(1)[0][0]/100,
        top_amount_gross_pct=percent(max(by_amount.values()), gross),
        top_ten_amounts_gross_pct=percent(sum(v for _, v in by_amount.most_common(10)), gross)
    )


if __name__ == '__main__':
    modes = json.loads((OUT/'index.json').read_text())['modes']
    report = json.dumps({m['name']: mode_report(m) for m in modes}, indent=2)
    if '--save' in sys.argv:
        (OUT.parent/'tail.json').write_text(report+'\n',encoding='utf-8')
    else:
        print(report)
