"""Generate the free four-board Overprint example, separate from the paid pools."""
import json
from pathlib import Path

from lab import CAP, EW, REELS, WS, Demo, grid, physical_paths, stamp

OUTPUT = Path(__file__).with_name('overprint-cap.json')
FACTORS = (1, 2, 4, 8)
# Each fixed example gives a source cell and a pre-stamp board. S = seal, 8 = Mask.
SCENE = (
    ('334 5S17 3837 3534 335', 1),
    ('222 2282 5S71 6242 226', 4),
    ('151 1611 1171 65S2 181', 7),
    ('000 4S67 0800 0001 050', 2),
)


def bonus(scene=SCENE):
    assert len(scene) == len(FACTORS)
    for step, ((text, source), factor) in enumerate(zip(scene, FACTORS)):
        board = grid(text)
        if step == 0:
            demo = Demo(board)
        else:
            demo.events.append(dict(type='reveal', board=board))
        demo.events[-1].update(factor=factor, remaining=len(scene)-step-1)
        stamp(demo, board, source, factor)
        if demo.total == CAP:
            break
    return demo.finish()


def verify(book):
    """Reconstruct every stamp, enumerate physical paths, verify the payout ledger."""
    events = iter(book['events'])
    total = 0
    for step, factor in enumerate(FACTORS):
        reveal, mark, impact = next(events), next(events), next(events)
        assert reveal['type'] == 'reveal' and reveal['factor'] == factor
        assert reveal['remaining'] == len(FACTORS)-step-1
        board = reveal['board'].copy()
        assert len(board) == 18 and board.count(WS) == 1 and EW not in board[:3]
        assert mark['type'] == 'mark' and impact['type'] == 'impact' and impact['values'] == []
        seal, source = mark['positions']
        assert board[seal] == WS and 0 <= board[source] < 8
        reel = next(r for r in range(1,4) if seal in REELS[r])
        assert source in REELS[reel-1] and impact['positions'] == list(REELS[reel])
        for i in REELS[reel]:
            assert board[i] != EW
            board[i] = board[source]
        assert impact['board'] == board
        subs = set()
        subtotal, ways, cells = physical_paths(board, {}, subs)
        if subtotal:
            pay = next(events)
            assert pay['type'] == 'pay' and pay['factor'] == factor
            assert sorted(map(tuple,pay.get('substitutions', []))) == sorted(subs)
            assert pay['ways'] == ways and pay['positions'] == cells
            raw = subtotal * factor
            amount = min(raw, CAP-total)
            assert pay['amount'] == amount
            assert pay.get('rawAmount') == (raw if raw > amount else None)
            total += amount
            assert pay['total'] == total
        if total == CAP:
            break
    assert list(events) == [dict(type='finalWin', amount=total)]
    assert total == book['payoutMultiplier'] <= CAP


def main():
    book = bonus()
    encoded = json.dumps(book, separators=(',', ':'))
    verify(json.loads(encoded))
    pays = [e for e in book['events'] if e['type'] == 'pay']
    assert len(pays) == 4 and all(e.get('substitutions') and 'rawAmount' not in e for e in pays)
    assert book['payoutMultiplier'] == CAP
    # Exercise a real overflow and an ordinary loss without writing either as a playable example.
    overflow = bonus([('000 4S67 0800 0000 000', 2)]*4)
    verify(overflow)
    assert len(overflow['events']) == 13 and overflow['events'][-2]['rawAmount'] > overflow['events'][-2]['amount']
    miss = bonus([('456 0S23 0123 1234 567', 1)]*4)
    verify(miss)
    assert miss['payoutMultiplier'] == 0
    OUTPUT.write_text(encoded, encoding='utf-8')
    print(OUTPUT.name, [(e['ways'], e['factor'], e['amount']/100) for e in pays])


if __name__ == '__main__':
    main()
