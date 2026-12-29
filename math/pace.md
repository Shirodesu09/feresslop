# Masque of Blood | Economics and pacing

29 December 2026 · Offline preview · 35,864 weighted books

## What the tables pay

The exact weighted return rounds to **96.60% of the purchase price in every mode**. Hit counts any positive payout. Recovery includes exact break-even on the whole round price. Median is gross payout in base bets. Boards count reveals, purchased entries and Second Chance refills.

| Mode | Price | Hit | Recovery | Median | Mean boards | Sampled RTP | Approx. 95% interval |
|---|---:|---:|---:|---:|---:|---:|---:|
| Base | 1× | 21.00% | 14.01% | 0× | 1.10 | 96.90% | 95.95–97.85% |
| Enhancer | 3× | 21.00% | 5.15% | 0× | 1.27 | 97.27% | 96.60–97.94% |
| Feature | 20× | 85.98% | 35.59% | 13.4× | 2.56 | 96.54% | 96.37–96.71% |
| Regular | 100× | 100% | 32.86% | 60.4× | 11.00 | 96.58% | 96.49–96.67% |
| Super | 250× | 100% | 38.50% | 186× | 14.14 | 96.61% | 96.54–96.68% |
| Extreme | 1,000× | 79.09% | 37.89% | 800.8× | 1.00 | 96.63% | 96.57–96.70% |

The final columns use [20 million seeded multinomial draws per mode](pricing.json) and ±1.96 weighted standard errors. [Stress](stress.json) repeats the draws with different seeds and [audit](audit.json) uses two million individual integer draws. Enhancer's first interval starts at 96.6029% before rounding, just above the exact return. Its separate stress run measured 96.882% and includes the target within its interval. The separate standard-library review.py sample of two million draws per mode returned 101.186% for Base and 99.591% for Enhancer. Each drew two caps, versus expected counts of 0.25 and 0.75. Those runs miss the target even at the lower end of the normal intervals. Treat normal intervals cautiously for rare, highly skewed awards. Inspect the full integer sums, cap allocation and independent seeds before drawing conclusions. Simulations resample the same finite tables. They are diagnostic, not a release sign-off.

## Weighting and controls

Candidate generation is deliberately stratified. The generator samples special high-payout paths, budgets upper bands separately, fits the remaining mean with an exponential tilt and rounds to positive ticket counts. Its prior favors a broad region around 1.65 times cost. The purchased Super fit uses payouts measured in purchase-price units for the log score. This limits concentration on very small results. The ordinary Super pool contains 6,000 books. No outcome is added during playback.

- Base and Enhancer retain the 21% hit target. Their Regular triggers are 1/300 and 1/60. Super trigger masses are 0.15/250 and 0.9/250. Combined free-spin frequencies are 0.39333% and 2.02667%. Purchased and natural bonuses use the same mechanics with separate weighted pools. Natural bonus targets include any opening awards.
- Feature starts with two sticky 2× masks on different reels. It stops after a reveal without a new Wild or at eight reveals. Against 8× and 4× starters at the same price, hit rises from 56.53% to 85.98%, median from 4.2× to 13.4× and mean boards from 2.29 to 2.56. See [other starter trials](pace.json).
- Regular opens with a Wild, keeps sticky masks, and has ten spins. The former 100× version recovered 29.98%. The selected table recovers 32.86%. Both Regular and Super exclude zero-paying bonus proposals. A positive return can still be a large loss.
- Super removes at least one symbol on 87.65% of purchased rounds and all three on 17.46%. About 22.01% build a 16× mask. The matched control keeps the extra spins and summoned Wilds but leaves all symbols available. Comparing that control to removal, recovery falls from 39.46% to 38.50%, median from 202.5× to 186× and mean boards from 15.27 to 14.14. Removing symbols increases combinations before weighting. Refitting to the same expected return changes which paths carry the most probability.
- Extreme uses a single board with five paying symbols and three 16× masks on separate reels. No bonus-wide multiplier or doubled copies apply. The matched eight-symbol control recovered 28.25%, with an almost 100% positive-return rate and a 679.6× median. The selected table has more zero returns and higher recovery. The control covered only 26 of 28 upper bands and is excluded from play.

Matched trials hold prices, proposal seed streams and fitting parameters fixed. Changes can alter subsequent random draws. Only selected tables are included in the fixtures.

## Cap and open risks

All modes cover each 1,000× band from 2,000× to below 30,000×. Each has 20 distinct cap-ending grids. Cap tickets have an aggregate probability approximately equal to price divided by eight million. That reserves 0.375 percentage points of RTP. The cap is a deliberate ceiling. Candidate capped books must overshoot by at most 10% of cap. Their last award must be at least 40% of cap, or at least 10% with three or more awards each at least 10%. [Tail report](tail.json) contains the grid and payout coverage. Feature book 4 builds through five awards. The full max walkthrough selects book 1, which accumulates 9,400× before a 20,600× award. Extreme book 19 pays the cap on one reveal. Super book 1207 demonstrates all three removals.

The largest Super book accounts for 0.0826% of tickets. The estimated chance of repeating at least one book in 50 independent plays is 36.03% for Super and 48.85% for Feature. Review outcome variety, the proposal weights, risk measures and pricing before any release. These are local demo artifacts.
