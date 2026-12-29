"""Free, fixed-order demonstrations. No wallet, weights or paid-game imports beyond math."""
from itertools import product
from pathlib import Path
import json
import sys

from generate import CAP, EW, REELS, WS, evaluate

# Legacy paytable for this archived study only.
PAYS = [[50,200,1000],[35,125,600],[25,90,400],[20,65,250],
        [12,40,120],[10,30,90],[8,25,70],[6,20,50]]

ONE = [1] * 18
REEL = [r for r, cells in enumerate(REELS) for _ in cells]
OUTPUT = Path(__file__).with_suffix('.json')


def grid(text):
    reels = text.split()
    assert [len(r) for r in reels] == list(map(len, REELS))
    return [WS if s == 'S' else int(s) for r in reels for s in r]


def positions(wins):
    return sorted({i for w in wins for i in w['positions']})


def score(board, values=()):
    mult = ONE.copy()
    for cell, value in values:
        mult[cell] = value
    return evaluate(board, ONE, mult, pays=PAYS)


def change(board, cells, symbol):
    result = board.copy()
    for i in cells:
        result[i] = symbol
    return result


class Demo:
    def __init__(self, board):
        self.events = [dict(type='reveal', board=board)]
        self.total = 0

    def transform(self, marked, title, cells, board, values, name):
        self.events.append(dict(type='mark', positions=marked, label=title))
        self.events.append(dict(type='impact', positions=cells, board=board,
                                values=values, label=name))

    def pay(self, wins, board, factor=None):
        if wins:
            raw = sum(w['amount'] for w in wins) * (factor if factor is not None else 1)
            amount = min(CAP-self.total, raw)
            assert amount > 0
            self.total += amount
            event = dict(type='pay', positions=positions(wins), amount=amount,
                         total=self.total, ways=sum(w['ways'] for w in wins))
            substitutions = [[i,w['symbol']] for w in wins for i in w['positions'] if board[i] == EW]
            if substitutions:
                event['substitutions'] = substitutions
            if factor is not None:
                event['factor'] = factor
            if raw > amount:
                event['rawAmount'] = raw
            self.events.append(event)

    def finish(self):
        self.events.append(dict(type='finalWin', amount=self.total))
        return dict(events=self.events, payoutMultiplier=self.total)


def strike(text, drops=()):
    board = grid(text)
    demo = Demo(board)
    lit = positions(score(board))
    if lit:
        cells = [i for i, _ in drops]
        assert 1 <= len(cells) <= 3 and len(set(cells)) == len(cells)
        assert set(cells) <= set(lit) and all(v in (2, 3, 5) for _, v in drops)
        demo.transform(lit, 'Winning ways', cells, board, drops, 'Black Rain')
        demo.pay(score(board, drops), board)
    else:
        assert not drops
    return demo.finish()


def echo(text, held=(), follow=None):
    board = grid(text)
    demo = Demo(board)
    wins = score(board)
    demo.pay(wins, board)
    if wins:
        assert 1 <= len(held) <= 3 and set(held) <= set(positions(wins))
        reels = {REEL[i] for i in held}
        assert 0 not in reels and len(reels) == len(held)
        demo.transform(held, 'Winning cells', held, change(board, held, EW),
                       [[i, 1] for i in held], 'Afterimage')
        second = change(grid(follow), held, EW)
        demo.events.append(dict(type='reveal', board=second, held=held))
        demo.pay(score(second), second)
    else:
        assert not held and follow is None
    return demo.finish()


def press_allowed(wins, reel, symbol):
    # Never stamp over another symbol's paying path through the marked reel.
    return all(w['length'] <= reel or w['symbol'] == symbol for w in wins)


def stamp(demo, board, source, factor=None):
    assert board.count(WS) == 1
    seal = board.index(WS)
    reel, symbol = REEL[seal], board[source]
    assert 1 <= reel <= 3 and REEL[source] == reel-1 and symbol < 8
    assert EW not in board[:3] and all(board[i] != EW for i in REELS[reel])
    assert press_allowed(score(board), reel, symbol)
    cells = list(REELS[reel])
    stamped = change(board, cells, symbol)
    demo.transform([seal, source], 'Seal and source', cells, stamped, [], 'Overprint')
    demo.pay(score(stamped), stamped, factor)


def press(text, source):
    board = grid(text)
    demo = Demo(board)
    stamp(demo, board, source)
    return demo.finish()


def examples():
    small = '534 7124 0471 1032 312'
    miss = '456 0123 4567 1234 567'
    two = '547 7463 4175 6302 051'
    long = '236 2462 6312 5670 620'
    return dict(
        strike=[
            strike('405 0620 7013 3401 506', [[3,5],[8,3],[16,2]]),
            strike(small, [[6,2]]),
            strike(miss),
            strike(two, [[1,3],[9,2]]),
            strike(long, [[5,5],[10,2]]),
        ],
        echo=[
            echo('405 0627 7013 3401 516', [3,8,13], '003 6254 7062 4531 070'),
            echo(small, [6], '456 0123 7546 0123 247'),
            echo(miss),
            echo(two, [7], '456 0123 6457 0231 765'),
            echo(long, [5,12], '231 4716 5217 0123 174'),
        ],
        press=[
            press('405 0627 7S13 3481 506', 3),
            press('534 7124 0S71 1032 312', 6),
            press('456 0S23 0123 1234 567', 1),
            press('547 7463 5175 6S02 051', 9),
            press('236 2462 6312 5S70 620', 7),
        ])


def physical_paths(board, values, substitutions=None):
    """Independently enumerate actual paths to check additive local boosts."""
    paid, ways, seen = 0, 0, set()
    for symbol in set(board[:3]):
        groups = []
        for reel in REELS:
            cells = [i for i in reel if board[i] in (symbol, EW)]
            if not cells:
                break
            groups.append(cells)
        if len(groups) >= 3:
            for path in product(*groups):
                paid += PAYS[symbol][len(path)-3] * (1 + sum(values.get(i, 1)-1 for i in path))
                ways += 1
                seen.update(path)
                if substitutions is not None:
                    substitutions.update((i, symbol) for i in path if board[i] == EW)
    return paid, ways, sorted(seen)


def verify(lab):
    assert set(lab) == {'strike', 'echo', 'press'}
    for mode, demo in lab.items():
        assert len(demo) == 5 and len({str(b) for b in demo}) == 5
        for b in demo:
            events = b['events']
            total = 0
            values = {}
            assert events[0]['type'] == 'reveal' and events[-1]['type'] == 'finalWin'
            for n, e in enumerate(events):
                kind = e['type']
                if kind in ('reveal','impact'):
                    board = e['board']
                    assert len(board)==18 and all(0 <= x < 8 for x in board[:3])
                    if kind == 'impact':
                        assert events[n-1]['type'] == 'mark'
                        values = dict(e['values'])
                    elif n:
                        assert mode == 'echo' and e['held'] == events[n-1]['positions']
                        assert all(board[i] == EW for i in e['held'])
                if kind == 'pay':
                    subs = set()
                    assert (e['amount'], e['ways'], e['positions']) == physical_paths(board, values, subs)
                    assert sorted(map(tuple, e.get('substitutions', []))) == sorted(subs)
                    total += e['amount']
                    assert total == e['total']
                if kind == 'finalWin':
                    assert n == len(events)-1 and total == e['amount'] == b['payoutMultiplier'] <= CAP
            if events[-2]['type'] != 'pay':
                assert physical_paths(board, values)[0] == 0
            assert sum(e['type'] == 'reveal' for e in events) <= (2 if mode == 'echo' else 1)


def tally(board, extra=None):
    import numpy as np
    slots = np.array(REEL)
    # Vectorized scoring is cross-checked below against the live evaluator.
    n = len(board)
    count = np.zeros((n,5,11), dtype=np.int64)
    ix = (np.arange(n)[:,None], slots, board)
    np.add.at(count, ix, 1)
    ways = count[:,:,:8] + count[:,:,8:9]
    length = (ways > 0).cumprod(1).sum(1)
    active = np.arange(5)[None,:,None] < length[:,None,:]
    sizes = np.where(active, ways, 1)
    paths = sizes.prod(1)
    if extra is not None:
        drops = np.zeros_like(count)
        np.add.at(drops, ix, extra)
        paths += ((paths[:,None,:] // sizes)*drops[:,:,:8]*active).sum(1)
    values = np.array([[0,0,0,*p] for p in PAYS])[np.arange(8),length]
    return (paths * values).sum(1), length


def probe(draws=2_000_000, seed=5716):
    """Unweighted stress test on ordinary-symbol boards, separate from the demos."""
    import numpy as np
    rng = np.random.default_rng(seed)
    slots = np.array(REEL)
    # Ordinary symbol mix used by generate.Round.paint, without any features.
    cut = np.cumsum([5,7,8,10,13,15,18,20])

    def fresh(n):
        return np.searchsorted(cut, rng.integers(cut[-1], size=(n,18)), side='right')

    sums = dict(plain=0, strike=0, echo=0, hits=0, follow=0, forced=0,
                presses=0, before=0, after=0, bridges=0, old_hits=0)
    for start in range(0,draws,25_000):
        n = min(draws-start,25_000)
        board = fresh(n)
        first, lengths = tally(board)
        hit = first > 0
        sums['plain'] += int(first.sum())
        sums['hits'] += int(hit.sum())
        paid = board[hit]
        m = len(paid)
        row = np.arange(m)
        lens = lengths[hit][row[:,None], paid]
        lit = (lens >= 3) & (slots < lens)
        order = np.where(lit, rng.random(lit.shape), 2).argsort(1)[:,:3]
        extra = np.zeros_like(paid)
        k = rng.integers(1,4,size=(m,1))
        extra[row[:,None],order] = rng.choice([1,2,4],size=(m,3)) * (np.arange(3) < k)
        boosted, _ = tally(paid, extra)
        assert np.all(boosted > first[hit])
        sums['strike'] += int(boosted.sum())

        follow = fresh(m)
        eligible = np.arange(1,5) < lengths[hit].max(1)[:,None]
        k = rng.integers(1,np.minimum(3,eligible.sum(1))+1)
        ranks = np.where(eligible,rng.random(eligible.shape),2).argsort(1).argsort(1)
        chosen = ranks < k[:,None]
        for r, reel in enumerate(REELS[1:]):
            active = chosen[:,r]
            col = np.where(lit[:,reel],rng.random((m,len(reel))),2).argmin(1)
            follow[row[active],reel.start+col[active]] = EW
        second, _ = tally(follow)
        forced = chosen[:,0] & chosen[:,1]
        assert np.all(second[forced] > 0)
        sums['echo'] += int(first.sum()+second.sum())
        sums['follow'] += int((second > 0).sum())
        sums['forced'] += int(forced.sum())

        row = np.arange(n)
        reel = rng.integers(1,4,size=n)
        origin = np.array([0,0,3,7])[reel] + rng.integers(0,np.where(reel == 1,3,4))
        symbol = board[row,origin]
        edge = reel*4 - 1
        sealed = board.copy()
        sealed[row,edge+rng.integers(0,4,size=n)] = WS
        before, lens = tally(sealed)
        invalid = (lens >= 3) & (lens > reel[:,None]) & (np.arange(8) != symbol[:,None])
        allowed = ~invalid.any(1)
        stamped = sealed.copy()
        stamped[row[:,None],edge[:,None]+np.arange(4)] = symbol[:,None]
        after, _ = tally(stamped)
        assert np.all(after[allowed] >= before[allowed])
        sums['presses'] += int(allowed.sum())
        sums['before'] += int(before[allowed].sum())
        sums['after'] += int(after[allowed].sum())
        sums['bridges'] += int(((before == 0) & (after > 0) & allowed).sum())
        sums['old_hits'] += int(((before > 0) & allowed).sum())
        for group, amounts, deltas in [(board,first,None), (paid,boosted,extra),
                                      (follow,second,None), (sealed,before,None), (stamped,after,None)]:
            for i in range(min(10,len(group))):
                vals = [] if deltas is None else enumerate((deltas[i]+1).tolist())
                assert amounts[i] == sum(w['amount'] for w in score(group[i].tolist(), vals))
    return dict(draws=draws, seed=seed, **sums)


if __name__ == '__main__' and '--probe' in sys.argv:
    print(json.dumps(probe()))
elif __name__ == '__main__':
    data = examples()
    encoded = json.dumps(data, separators=(',', ':'))
    verify(json.loads(encoded))
    OUTPUT.write_text(encoded, encoding='utf-8')
    print(OUTPUT.name, len(encoded), 'bytes')
    for mode, demo in data.items():
        print(mode, [b['payoutMultiplier']/100 for b in demo])
