"""Read-only audit of the shipped demo books and isolated mask experiments.

Run python math/pace.py with Python 3.14. Writes only pace.json. Payouts are
integer hundredths of one base stake throughout, including for purchased modes.
"""
from bisect import bisect_right
from collections import Counter
from compression import zstd
from itertools import accumulate
from math import sqrt
import json
from random import Random

from generate import CAP, COSTS, EW, OUT, PAID_PAYS, build_mode, evaluate, presentation, validate


DRAWS = 2_000_000
TIERS = ('return', 'credit', 'win', 'big', 'mega', 'epic', 'maximum')


def percent(n, d):
    return round(100*n/d, 7) if d else None


def quantile(hist, numerator, denominator=100):
    """Discrete inverse CDF on integer tickets, including exact boundaries."""
    target = sum(hist.values()) * numerator
    total = 0
    for value, mass in sorted(hist.items()):
        total += mass
        if total * denominator >= target:
            return value
    raise ValueError('invalid quantile')


def books(mode):
    rows = (OUT/mode['weights']).read_text().splitlines()
    packed = (OUT/mode['events']).read_bytes()
    for row, line in zip(rows, zstd.decompress(packed).splitlines(), strict=True):
        idx, weight, payout = map(int, row.split(','))
        b = json.loads(line)
        assert idx == b['id'] and weight > 0 and payout == b['payoutMultiplier']
        yield weight, b


def donor_delta(reveal, merge, factor, old):
    """Leave the 1x arriving mask on its source for this scoring step only."""
    board = reveal['board']
    wilds = dict(reveal['wilds'])
    source, target = merge['source'], merge['target']
    assert board[source] == board[target] == EW and source not in wilds
    assert merge['value'] == wilds[target]*2
    wilds[target] = merge['value']
    wins = evaluate(board, [reveal['startMultiplicity']]*18, [wilds.get(i, 1) for i in range(18)],pays=PAID_PAYS)
    echo = sum(w['amount'] for w in wins) * factor
    # The target already covers this reel, so no new match can start.
    assert echo >= old and bool(echo) == bool(old)
    return echo - old


def inspect(book, stake, *, echo=True):
    """Extract counts. Each merge tracks whether its target is ever paid."""
    validate(book)
    events = book['events']
    payout = book['payoutMultiplier']
    mode=book['criteria']
    assert events[-1]['presentation'] == presentation(payout, stake//100,mode)
    assert sum(e['type'] == 'finalWin' for e in events) == 1
    assert sum(e['amount'] for e in events if e['type'] == 'winInfo') == payout
    counts = Counter()
    factor, delta = 1, 0
    for i, e in enumerate(events):
        kind = e['type']
        counts[kind] += 1
        if kind == 'reveal':
            reveal = e
        elif kind == 'bonusTrigger':
            counts['entry'] += int('entryBoard' in e)
        elif kind == 'banish':
            counts['upgrades'] += 1
            counts['fully_cleared'] = int(e['removed']==3)
        elif kind == 'wildLock':
            counts['beside_max'] += int(e['besideMax'])
        elif kind == 'wildMerge':
            assert events[i-1]['type'] == 'reveal'
            counts['built_16'] += int(e['value'] == 16)
            next_event = events[i+1]
            old = next_event['amount'] if next_event['type'] == 'winInfo' else 0
            for j in range(i+1, len(events)):
                if events[j]['type'] == 'winInfo' and any(
                    e['target'] in w['positions'] and w['amount'] for w in events[j]['wins']
                ):
                    counts['ever_paid'] += 1
                    counts['same_reveal_paid'] += int(j == i+1)
                    break
            if echo:
                delta += donor_delta(reveal, e, factor, old)
    counts['boards'] = counts['entry'] + counts['reveal'] + counts['secondChanceDrop']
    counts['summary'] = int(bool(counts['respinEnd'] or counts['bonusEnd']))
    counts['old_panel'] = int(bool(counts['summary'] or payout >= stake*2))
    counts['major'] = int(payout >= (300000 if mode=='extreme' else stake*25) or payout == CAP)
    counts['result'] = int(events[-1].get('showResult',False))
    return counts, min(payout + delta, CAP)


def simulate(weights, results, stake, seed, draws):
    """Independent draws from integer tickets, paired across donor comparisons."""
    cumulative = list(accumulate(weights))
    randbelow = Random(seed).randrange
    total = cumulative[-1]
    pay = alt = merges = major = 0
    for _ in range(draws):
        p, a, m, big = results[bisect_right(cumulative, randbelow(total))]
        pay += p
        alt += a
        merges += m
        major += big
    return dict(draws=draws, seed=seed, rtp_pct=percent(pay, draws*stake),
                echo_rtp_pct=percent(alt, draws*stake), merge_pct=percent(merges, draws),
                major_pct=percent(major, draws))


def audit(rows, cost, seed, *, echo=True, draws=DRAWS):
    stake = cost * 100
    weights, results = [], []
    occurrence, sums, tiers = Counter(), Counter(), Counter()
    hist, boards, sizes = Counter(), Counter(), Counter()
    gross = extra = better = 0
    for weight, b in rows:
        payout = b['payoutMultiplier']
        counts, other = inspect(b, stake, echo=echo)
        assert 0 <= payout <= other <= CAP
        assert (payout > 0) == (other > 0)
        weights.append(weight)
        results.append((payout, other, int(bool(counts['wildMerge'])), counts['major']))
        gross += weight*payout
        extra += weight*(other-payout)
        better += weight*(other > payout)
        hist[payout] += weight
        boards[counts['boards']] += weight
        sizes[len(b['events'])] += weight
        tiers[b['events'][-1]['presentation']] += weight
        for name, count in counts.items():
            sums[name] += weight*count
            occurrence[name] += weight*(count > 0)

    total = sum(weights)
    assert abs(gross/(total*stake)-.966) < 1e-7 and max(hist) == CAP
    assert sum(tiers.values()) == total
    assert occurrence['winInfo'] == total-hist[0]
    assert occurrence['major'] == sum(tiers[t] for t in TIERS[3:])
    def chance(name):
        return percent(occurrence[name], total)
    def mean(name):
        return round(sums[name]/total, 5)
    def above(limit):
        return sum(w for p, w in hist.items() if p >= limit)
    stats = dict(
        books=len(weights), effective_books=round(total**2/sum(w*w for w in weights), 1),
        most_likely_book_pct=percent(max(weights), total),
        rtp_pct=percent(gross, total*stake),
        sd_stakes=round(sqrt(sum(w*(p/stake-gross/total/stake)**2 for p,w in hist.items())/total), 5),
        hit_pct=percent(total-hist[0], total), partial_pct=percent(total-hist[0]-above(stake), total),
        break_even_or_better_pct=percent(above(stake), total),
        strictly_profitable_pct=percent(above(stake+1), total),
        payout_in_stakes={f'p{q}':round(quantile(hist, q)/stake, 5) for q in (50,90,95,99)},
        awards_from_150_to_400_base_bets_pct=percent(above(15_000)-above(40_001), total),
        gross_from_top_10x_pct=percent(sum(p*w for p,w in hist.items() if p >= 10*stake), gross),
        max_in_stakes=round(CAP/stake, 5), max_win_pct=percent(hist[CAP], total),
        tiers_pct={t:percent(tiers[t],total) for t in TIERS},
        at_least_2x_pct=percent(above(2*stake), total),
        major_pct=chance('major'), result_flag_pct=chance('result'), prior_panel_pct=chance('old_panel'),
        end_summary_pct=chance('summary'), mean_awards=mean('winInfo'),
        mean_boards=mean('boards'), p95_boards=quantile(boards, 95), max_boards=max(boards),
        p95_events=quantile(sizes, 95), max_events=max(sizes),
        bonus_pct=chance('bonusTrigger'), sticky_respin_pct=chance('respinStart'),
        upgrade_given_bonus_pct=percent(occurrence['upgrades'], occurrence['bonusTrigger']),
        fully_cleared_given_bonus_pct=percent(occurrence['fully_cleared'], occurrence['bonusTrigger']),
        merge_pct=chance('wildMerge'), mean_merges=mean('wildMerge'),
        built_16_pct=chance('built_16'), lock_beside_16_pct=chance('beside_max'),
        immediate_per_merge_pct=percent(sums['same_reveal_paid'], sums['wildMerge']),
        ever_per_merge_pct=percent(sums['ever_paid'], sums['wildMerge']),
        sample=simulate(weights, results, stake, seed, draws)
    )
    if echo:
        stats['donor_echo'] = dict(rtp_pct=percent(gross+extra, total*stake),
                                   improved_rounds_pct=percent(better, total),
                                   new_hits_pct=0)
    else:
        del stats['sample']['echo_rtp_pct']
    return stats


def candidates(pair):
    """Match the production generator, changing only the opening starter pair."""
    outcomes, weights = build_mode('feature', pair)
    yield from zip(weights, outcomes, strict=True)


def main():
    current, trials = {}, {}
    for i,m in enumerate(json.loads((OUT/'index.json').read_text())['modes']):
        name = m['name']
        stats = audit(books(m), m['cost'], 28370+i)
        current[name] = stats
        print(name, 'RTP', stats['rtp_pct'], 'echo', stats['donor_echo']['rtp_pct'], flush=True)
    for i, pair in enumerate(((8,8), (8,4), (4,4))):
        stats = audit(candidates(pair), COSTS['feature'], 68370+i, echo=False)
        trials['+'.join(map(str,pair))] = stats
        print(pair, 'RTP', stats['rtp_pct'], 'merge', stats['merge_pct'],
              'built 16',stats['built_16_pct'], 'cover',stats['break_even_or_better_pct'], flush=True)
    output = dict(current=current, feature_trials=trials)
    (OUT.parent/'pace.json').write_text(json.dumps(output, indent=2)+'\n', encoding='utf-8')


if __name__ == '__main__':
    main()
