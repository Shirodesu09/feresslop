# Masque of Blood | Balance v3

## Local decision

The six exported modes pass the local integer, replay, settlement and SDK tests. Each mode has exactly 10,000,000,000,000 tickets and returns **483/500 of its purchase price** in expectation. Cross-mode RTP difference is zero. The maximum award is 30,000 base bets. Stake Studio has not reviewed this build.

Use **Play Masque of Blood - Balance v3.cmd** from the project root to preview on port 5191. The original and previous trials stay separate. Replay identifiers are version specific. Some cap paths changed, so use the v3 server for v3 examples.

## Integrity evidence

- 69,713 complete outcomes and 1,817,356 events. Each CSV row matches its book by position, ID and payout. The row weights are positive integers. Both endpoints of every cumulative ticket interval select the correct row.
- 15 regression tests passed, including independent enumeration of ways, sticky Wild behavior, bonus transitions, clipped awards and final payouts. 16 negative cases were rejected.
- 418,278 exact debit and credit calculations across the six demo stake levels. These are arithmetic checks. Browser and API tests cover selected plays and replays separately.
- The bundled SDK's lookup, book, statistics, submission-limit and risk functions passed. The SDK produces [stats_summary.json](stats_summary.json). Its num_events field counts rows under the SDK calling convention. The actual event counts and integer totals are in [integrity.json](integrity.json).
- Each mode contains 20 distinct cap-ending grids and all 28 consecutive 1,000-base-bet intervals from 2,000 up to the cap. Coverage of an interval does not imply that every individual award is available.
- The generator uses seeded offline proposals and integer weights. Presentation reads the selected result. No player history, wallet state, session losses, animation or sound selects a book.

For each table let W be total weight, G the sum of weight times payout in hundredths of a base bet, and C the mode price. The audit checks **500 G = 483 x 100 C W** with integers. Rounding corrections use ordinary sub-price awards. Each mode's exact adjustment by ID is recorded in [results.json](results.json).

## Weighted results

Hit is any payout. Recovery includes break-even. Profit is strictly above price. Boards include entry boards and refills. SD is expressed in purchase prices.

| Mode | Price | Books | RTP % | Hit % | Recovery % | Profit % | Boards | SD | Cap one in |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| base | 1x | 16,932 | 96.60 | 21.00 | 14.01 | 12.54 | 1.099 | 19.820 | 8,000,000 |
| enhancer | 2x | 16,929 | 96.60 | 21.00 | 10.07 | 9.41 | 1.186 | 15.972 | 4,000,000 |
| feature | 20x | 9,435 | 96.60 | 96.75 | 37.31 | 36.60 | 2.523 | 3.884 | 400,000 |
| regular | 100x | 7,934 | 96.60 | 100.00 | 33.06 | 33.00 | 11.000 | 1.992 | 80,000 |
| super | 250x | 10,930 | 96.60 | 100.00 | 39.89 | 39.88 | 14.514 | 1.587 | 32,000 |
| extreme | 1000x | 7,553 | 96.60 | 93.50 | 39.03 | 38.98 | 1.000 | 1.374 | 8,000 |

## Balance vs v2

Each pair is v2 to v3. Low includes zero and all returns below one tenth of price. Median is gross in base bets. Double means at least twice the entire price. Effective outcomes are the reciprocal of the chance that successive independent draws select the same ID.

| Mode | Low % | Recovery % | Double % | Median | Effective outcomes |
|---|---:|---:|---:|---:|---:|
| base | 79.00 to 79.00 | 14.01 to 14.01 | 6.36 to 6.36 | 0.00 to 0.00 | 6385.49 to 6386.21 |
| enhancer | 79.40 to 79.40 | 10.07 to 10.07 | 5.22 to 5.23 | 0.00 to 0.00 | 6068.15 to 6074.54 |
| feature | 13.66 to 7.06 | 36.48 to 37.31 | 8.28 to 8.28 | 13.50 to 13.50 | 2171.78 to 7326.04 |
| regular | 6.79 to 2.50 | 32.86 to 33.06 | 10.56 to 10.56 | 60.40 to 60.00 | 2566.98 to 6164.89 |
| super | 6.30 to 4.50 | 39.89 to 39.89 | 7.54 to 7.54 | 186.80 to 186.80 | 2815.59 to 5965.61 |
| extreme | 12.45 to 8.82 | 38.58 to 39.03 | 5.80 to 5.80 | 821.20 to 828.40 | 2590.07 to 5816.07 |

**Remaining tradeoffs.** Base and Enhancer still have 79% zero returns. The highest-paying 0.1% of tickets supply 32.38% and 29.23% of their gross return respectively. Both exceed our 25% diagnostic threshold. That threshold is a design preference. The SDK's own risk limits passed. The Regular median fell from 60.4 to 60.0 base bets. Super lasts about 0.28 boards longer on average. On Feature and Extreme most hits still do not cover the full price.

## Opening Wild evidence

The original Regular buy had a pronounced low-payout pattern. The table compares the probability of returning under 10% of the bonus price conditional on the opening Wild reel. For triggered bonuses, the measure uses only the free-spin award against the corresponding purchase price. It is not a loss rate for the triggering Base or Enhancer spin.

| Bonus and build | Reel 2 % | Reel 3 % | Reel 4 % | Reel 5 % | Largest payout CDF gap in pp |
|---|---:|---:|---:|---:|---:|
| regular buy original | 0.92 | 0.96 | 8.27 | 18.55 | 25.43 |
| regular buy v2 | 0.92 | 0.96 | 8.27 | 18.55 | 25.43 |
| regular buy v3 | 2.50 | 2.50 | 2.50 | 2.50 | 2.15 |
| super buy original | 6.79 | 7.32 | 11.69 | 15.67 | 13.61 |
| super buy v2 | 4.28 | 4.57 | 7.25 | 9.95 | 11.31 |
| super buy v3 | 4.49 | 4.50 | 4.50 | 4.51 | 4.08 |
| base / regular original | 0.00 | 2.24 | 7.25 | 19.88 | 34.30 |
| base / regular v2 | 0.00 | 0.86 | 2.92 | 9.49 | 26.43 |
| base / regular v3 | 2.50 | 2.50 | 2.50 | 2.50 | 3.35 |
| base / super original | 29.08 | 9.24 | 37.93 | 31.97 | 35.07 |
| base / super v2 | 12.79 | 3.94 | 20.01 | 16.40 | 21.96 |
| base / super v3 | 4.51 | 4.50 | 4.50 | 4.50 | 2.44 |
| enhancer / regular original | 3.96 | 0.00 | 20.93 | 22.31 | 32.56 |
| enhancer / regular v2 | 1.46 | 0.00 | 8.99 | 10.57 | 22.28 |
| enhancer / regular v3 | 2.50 | 2.50 | 2.50 | 2.50 | 3.06 |
| enhancer / super original | 21.45 | 40.68 | 30.99 | 50.76 | 36.08 |
| enhancer / super v2 | 10.86 | 23.81 | 16.00 | 28.89 | 21.52 |
| enhancer / super v3 | 4.50 | 4.50 | 4.50 | 4.50 | 3.82 |

The last column compares the entire distribution. It measures the largest difference between two reels in the chance of paying at most a given amount across every possible cutoff. Zero would mean the distributions matched at every payout.

The generator expands legal round proposals and scores the actual Wild positions. Additional proposal streams sample smaller awards and winning paths that reach the opening cell. The weighted fit spreads payout bands across the 15 possible cells, accounts for opening hits and misses, and keeps the total weight and weighted gross of each natural bonus route. The project separately checks genuine connected wins, not just where the artwork appears.

The design reduces the signal without making outcomes independent of visible game progress. A fifth-reel Wild still needs a five-reel connection. It contributes to fewer paid spins than an earlier Wild. A second Wild, a merge, the size of the first win and subsequent removals can still affect conditional probabilities. [Diagnostics](diagnostics.json) include second arrivals, opening misses, small and large first wins, all cells and sparse subgroups. Small subgroups can still be uneven.

### Other opening combinations

Feature with starters on reels 4 and 5 now returns zero on 6% of those rounds, down from 31.15% in v2. Its reels 2 and 3 guarantee a paying connection. Feature recovery for that pair declines from 60.78% to 40.48% as recovery for the 4 and 5 pair rises from 23.96% to 36.68%. Extreme is a single reveal. Triples including both reels 2 and 3 cannot pay zero. The other two triples still have a 13% zero rate. These structural differences remain deliberate. Weighted recovery is slightly higher for the naturally connected combinations. Upper ticket weights at five times price and above were retained for these two modes.

### Compare actual v3 replays

Once the local v3 launcher is running, these review links replay existing reel-5 opening rounds without placing a bet. Examples are illustrative. The tables above describe the weighted probabilities.

- Regular — [recovers after miss #3317](http://127.0.0.1:5191/?replay=true&mode=regular&event=3317), [low #6017](http://127.0.0.1:5191/?replay=true&mode=regular&event=6017), [typical #1146](http://127.0.0.1:5191/?replay=true&mode=regular&event=1146), [fivefold #5261](http://127.0.0.1:5191/?replay=true&mode=regular&event=5261)
- Super — [recovers after miss #7985](http://127.0.0.1:5191/?replay=true&mode=super&event=7985), [low #10406](http://127.0.0.1:5191/?replay=true&mode=super&event=10406), [typical #7654](http://127.0.0.1:5191/?replay=true&mode=super&event=7654), [fivefold #22](http://127.0.0.1:5191/?replay=true&mode=super&event=22)

## Sampled checks

Twenty million seeded draws per mode using a multinomial count of independent draws from that mode. Standard error is in percentage points. The approximate normal intervals can be imprecise for very rare caps. The exact tables establish the RTP.

| Mode | Sample RTP % | SE | Approximate 95% interval % | Sample hit % | Sample recovery % | Sample SD |
|---|---:|---:|---:|---:|---:|---:|
| base | 96.830 | 0.443 | 95.961 to 97.699 | 21.010 | 14.013 | 18.624 |
| enhancer | 96.912 | 0.357 | 96.212 to 97.612 | 21.019 | 10.076 | 16.656 |
| feature | 96.571 | 0.087 | 96.401 to 96.741 | 96.752 | 37.303 | 3.902 |
| regular | 96.671 | 0.045 | 96.583 to 96.758 | 100.000 | 33.056 | 2.031 |
| super | 96.592 | 0.035 | 96.522 to 96.661 | 100.000 | 39.902 | 1.573 |
| extreme | 96.565 | 0.031 | 96.505 to 96.625 | 93.492 | 39.040 | 1.371 |

## Verify in the workspace

Run from the project root with Python 3.14, NumPy 2 and zstandard 0.26.0 available for the vendored SDK. The clean rebuild creates a temporary proposal pool from seeds and uses the hash-checked v2 fixture set. It compares the new tables, books and results with the existing v3 snapshot. Stop the v3 server before the browser test. The original launcher is unchanged.

~~~powershell
python -B math/experiments/rebuild_v3.py
python -B math/experiments/integrity_v3.py
python -B math/experiments/wild_diagnostics.py
node tests/balance-v2.mjs v3
python -B math/experiments/release_v3.py
~~~

The two archives serve different purposes. The review archive includes this report and diagnostics. The tables archive contains only index.json and the six referenced CSV and compressed JSONL pairs. The local limits and tests cannot establish live server behavior, external RNG fairness or platform approval.
