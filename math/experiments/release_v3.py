"""Package the tested v3 snapshot separately from the live math."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
from hashlib import sha256
import balance_v3 as build

OUT=build.DEST
UPLOAD=build.ROOT/'Masque-of-Blood-v3-Tables.zip'


def report():
    integrity=json.loads((OUT/'integrity.json').read_text())
    raw=json.loads((OUT/'results.json').read_text())
    diag=json.loads((OUT/'diagnostics.json').read_text())
    modes=raw['modes']
    assert raw['candidate_sha256']==build.digests(build.FIX)
    assert raw['control_sha256']==build.digests(build.CONTROL)
    assert sha256((OUT/'stats_summary.json').read_bytes()).hexdigest()==integrity['stats_summary_sha256']
    checks=integrity['modes']
    assert all(x['exact_rtp']=='483/500' for x in checks.values())
    def total(k):
        return sum(s[k] for s in checks.values())
    text=[]
    add=text.append
    add(f"""# Masque of Blood | Balance v3

## Local decision

The six exported modes pass the local integer, replay, settlement and SDK tests. Each mode has exactly 10,000,000,000,000 tickets and returns **483/500 of its purchase price** in expectation. Cross-mode RTP difference is zero. The maximum award is 30,000 base bets. Stake Studio has not reviewed this build.

Use **Play Masque of Blood - Balance v3.cmd** from the project root to preview on port 5191. The original and previous trials stay separate. Replay identifiers are version specific. Some cap paths changed, so use the v3 server for v3 examples.

## Integrity evidence

- {total('rows'):,} complete outcomes and {total('event_count'):,} events. Each CSV row matches its book by position, ID and payout. The row weights are positive integers. Both endpoints of every cumulative ticket interval select the correct row.
- {raw['tests']} regression tests passed, including independent enumeration of ways, sticky Wild behavior, bonus transitions, clipped awards and final payouts. {integrity['rejected_mutations']} negative cases were rejected.
- {total('wallet_cases'):,} exact debit and credit calculations across the six demo stake levels. These are arithmetic checks. Browser and API tests cover selected plays and replays separately.
- The bundled SDK's lookup, book, statistics, submission-limit and risk functions passed. The SDK produces [stats_summary.json](stats_summary.json). Its num_events field counts rows under the SDK calling convention. The actual event counts and integer totals are in [integrity.json](integrity.json).
- Each mode contains 20 distinct cap-ending grids and all 28 consecutive 1,000-base-bet intervals from 2,000 up to the cap. Coverage of an interval does not imply that every individual award is available.
- The generator uses seeded offline proposals and integer weights. Presentation reads the selected result. No player history, wallet state, session losses, animation or sound selects a book.

For each table let W be total weight, G the sum of weight times payout in hundredths of a base bet, and C the mode price. The audit checks **500 G = 483 x 100 C W** with integers. Rounding corrections use ordinary sub-price awards. Each mode's exact adjustment by ID is recorded in [results.json](results.json).

## Weighted results

Hit is any payout. Recovery includes break-even. Profit is strictly above price. Boards include entry boards and refills. SD is expressed in purchase prices.

| Mode | Price | Books | RTP % | Hit % | Recovery % | Profit % | Boards | SD | Cap one in |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|""")
    for m,d in modes.items():
        r=d['candidate']
        add(f"| {m} | {r['cost']}x | {checks[m]['rows']:,} | 96.60 | {r['hit_pct']:.2f} | {r['recovery_pct']:.2f} | {r['profit_pct']:.2f} | {r['boards']:.3f} | {r['sd_cost']:.3f} | {r['max_one_in']:,.0f} |")
    add("""
## Balance vs v2

Each pair is v2 to v3. Low includes zero and all returns below one tenth of price. Median is gross in base bets. Double means at least twice the entire price. Effective outcomes are the reciprocal of the chance that successive independent draws select the same ID.

| Mode | Low % | Recovery % | Double % | Median | Effective outcomes |
|---|---:|---:|---:|---:|---:|""")
    for m,d in modes.items():
        add('| '+m+' | '+' | '.join(f"{d['control'][k]:.2f} to {d['candidate'][k]:.2f}" for k in ('below_tenth_pct','recovery_pct','double_pct','median_base','effective_books'))+' |')
    add("""
**Remaining tradeoffs.** Base and Enhancer still have 79% zero returns. The highest-paying 0.1% of tickets supply 32.38% and 29.23% of their gross return respectively. Both exceed our 25% diagnostic threshold. That threshold is a design preference. The SDK's own risk limits passed. The Regular median fell from 60.4 to 60.0 base bets. Super lasts about 0.28 boards longer on average. On Feature and Extreme most hits still do not cover the full price.

## Opening Wild evidence

The original Regular buy had a pronounced low-payout pattern. The table compares the probability of returning under 10% of the bonus price conditional on the opening Wild reel. For triggered bonuses, the measure uses only the free-spin award against the corresponding purchase price. It is not a loss rate for the triggering Base or Enhancer spin.

| Bonus and build | Reel 2 % | Reel 3 % | Reel 4 % | Reel 5 % | Largest payout CDF gap in pp |
|---|---:|---:|---:|---:|---:|""")
    for key in ('regular_regular','super_super','base_regular','base_super','enhancer_regular','enhancer_super'):
        for ver in ('original','v2','v3'):
            a=diag[ver][key]
            label=key.replace('_',' / ') if key.split('_')[0]!=key.split('_')[1] else key.split('_')[0]+' buy'
            add(f"| {label} {ver} | "+' | '.join(f"{r['low_pct']:.2f}" for r in a['all'])+f" | {a['max_pairwise_cdf_gap_pp']:.2f} |")
    add("""
The last column compares the entire distribution. It measures the largest difference between two reels in the chance of paying at most a given amount across every possible cutoff. Zero would mean the distributions matched at every payout.

The generator expands legal round proposals and scores the actual Wild positions. Additional proposal streams sample smaller awards and winning paths that reach the opening cell. The weighted fit spreads payout bands across the 15 possible cells, accounts for opening hits and misses, and keeps the total weight and weighted gross of each natural bonus route. The project separately checks genuine connected wins, not just where the artwork appears.

The design reduces the signal without making outcomes independent of visible game progress. A fifth-reel Wild still needs a five-reel connection. It contributes to fewer paid spins than an earlier Wild. A second Wild, a merge, the size of the first win and subsequent removals can still affect conditional probabilities. [Diagnostics](diagnostics.json) include second arrivals, opening misses, small and large first wins, all cells and sparse subgroups. Small subgroups can still be uneven.

### Other opening combinations

Feature with starters on reels 4 and 5 now returns zero on 6% of those rounds, down from 31.15% in v2. Its reels 2 and 3 guarantee a paying connection. Feature recovery for that pair declines from 60.78% to 40.48% as recovery for the 4 and 5 pair rises from 23.96% to 36.68%. Extreme is a single reveal. Triples including both reels 2 and 3 cannot pay zero. The other two triples still have a 13% zero rate. These structural differences remain deliberate. Weighted recovery is slightly higher for the naturally connected combinations. Upper ticket weights at five times price and above were retained for these two modes.

### Compare actual v3 replays

Once the local v3 launcher is running, these review links replay existing reel-5 opening rounds without placing a bet. Examples are illustrative. The tables above describe the weighted probabilities.
""")
    for mode in ('regular','super'):
        examples=diag['v3'][mode+'_'+mode]['examples']
        add('- '+mode.title()+' — '+', '.join(f"[{key.replace('_',' ')} #{v['id']}](http://127.0.0.1:5191/?replay=true&mode={mode}&event={v['id']})" for key,v in examples.items()))
    add("""
## Sampled checks

Twenty million seeded draws per mode using a multinomial count of independent draws from that mode. Standard error is in percentage points. The approximate normal intervals can be imprecise for very rare caps. The exact tables establish the RTP.

| Mode | Sample RTP % | SE | Approximate 95% interval % | Sample hit % | Sample recovery % | Sample SD |
|---|---:|---:|---:|---:|---:|---:|""")
    for m,d in modes.items():
        r=d['candidate']['sample']
        a,b=r['approx_ci95_pct']
        add(f"| {m} | {r['rtp_pct']:.3f} | {r['se_pp']:.3f} | {a:.3f} to {b:.3f} | {r['hit_pct']:.3f} | {r['recovery_pct']:.3f} | {r['sd_cost']:.3f} |")
    add("""
## Verify in the workspace

Run from the project root with Python 3.14, NumPy 2 and zstandard 0.26.0 available for the vendored SDK. The clean rebuild creates a temporary proposal pool from seeds and uses the hash-checked v2 fixture set. It compares the new tables, books and results with the existing v3 snapshot. Stop the v3 server before the browser test. The original launcher is unchanged.

~~~powershell
python -B math/experiments/rebuild_v3.py
python -B math/experiments/integrity_v3.py
python -B math/experiments/wild_diagnostics.py
node tests/balance-v2.mjs v3
python -B math/experiments/release_v3.py
~~~

The two archives serve different purposes. The review archive includes this report and diagnostics. The tables archive contains only index.json and the six referenced CSV and compressed JSONL pairs. The local limits and tests cannot establish live server behavior, external RNG fairness or platform approval.""")
    (OUT/'README.md').write_text('\n'.join(text)+'\n',encoding='utf8')


def release():
    if not __debug__:
        raise RuntimeError('Assertions required')
    report()
    build.package()
    files=['index.json']
    for m in json.loads((build.FIX/'index.json').read_text())['modes']:
        files.extend([m['weights'],m['events']])
    assert len(set(files))==13
    tmp=UPLOAD.with_suffix('.tmp')
    with ZipFile(tmp,'w',compression=ZIP_DEFLATED) as z:
        for name in files:
            z.write(build.FIX/name,name)
    with ZipFile(tmp) as z:
        assert z.testzip() is None and z.namelist()==files
        assert all(z.read(name)==(build.FIX/name).read_bytes() for name in files)
    tmp.replace(UPLOAD)
    print('Verified',UPLOAD,build.ARCHIVE)


if __name__=='__main__':
    release()
