# Masque of Blood | Balance v1

This trial uses the 29 December 2026 playable books as the control. Start it with **Play Masque of Blood - Balance v1.cmd** from the project root. The trial runs on port 5189 and the control runs on 5188. The two previews use separate demo wallets. Once the trial is running, compare the [Regular cap](http://127.0.0.1:5189/?replay=true&mode=base&event=19) and [Super cap](http://127.0.0.1:5189/?replay=true&mode=base&event=1). IDs belong to their specific version.

## Decision

Keep this build separate for playtesting. All prices, the weighted RTP of each mode, natural bonus trigger rates, mean gross return for each natural bonus type, and the 30,000x cap odds are unchanged. The weight and weighted gross sums match their controls exactly. None of the tested SDK numerical limits fired. No Studio submission was made.

The largest improvement in zero returns comes from Extreme. Full recovery improves by only 0.54 percentage points, so most of the additional hits still lose money. Extreme pays at least twice its price about once every 22 purchases, compared with once every 16 in the control. This is the main tradeoff to judge in playtesting.

## Weighted comparison

Each pair shows control to trial. Hit means any payment. Recovery includes break-even. Profit excludes break-even. The two right columns measure a gross payout of at least two or five times the entire purchase price.

| Mode | Hit % | Recovery % | Profit % | Below 10% of cost, including zero % | Double % | Fivefold % |
|---|---:|---:|---:|---:|---:|---:|
| Base | 21.00 to 21.00 | 14.01 to 14.01 | 12.54 to 12.54 | 79.00 to 79.00 | 6.36 to 6.36 | 1.60 to 1.61 |
| Enhancer | 21.00 to 21.00 | 5.15 to 6.98 | 4.92 to 6.66 | 81.33 to 80.86 | 2.95 to 3.03 | 1.82 to 1.95 |
| Feature | 85.98 to 90.74 | 35.59 to 36.48 | 35.28 to 36.16 | 20.23 to 13.66 | 10.32 to 8.28 | 1.01 to 1.01 |
| Regular | 100.00 to 100.00 | 32.86 to 32.86 | 32.86 to 32.86 | 6.79 to 6.79 | 10.56 to 10.56 | 1.38 to 1.38 |
| Super | 100.00 to 100.00 | 38.50 to 39.89 | 38.47 to 39.85 | 10.08 to 6.30 | 9.11 to 7.54 | 0.54 to 0.54 |
| Extreme | 79.09 to 88.73 | 37.89 to 38.43 | 37.89 to 38.43 | 22.63 to 12.45 | 6.31 to 4.55 | 1.93 to 1.64 |

Median payouts are in base bets. Board counts include purchased entries and refills. The top 0.1% column is the share of all gross return supplied by the highest paying 0.1% of tickets, splitting the boundary payout proportionally. Effective books equal the inverse of the probability of drawing the same book twice in a row.

| Mode | Median | Mean boards | SD in prices | Top 0.1% share % | Effective books |
|---|---:|---:|---:|---:|---:|
| Base | 0.00 to 0.00 | 1.10 to 1.10 | 21.77 to 19.90 | 38.36 to 32.46 | 6385.41 to 6385.49 |
| Enhancer | 0.00 to 0.00 | 1.27 to 1.27 | 15.31 to 13.50 | 34.78 to 25.37 | 6568.58 to 6406.95 |
| Feature | 13.40 to 13.50 | 2.56 to 2.55 | 3.91 to 3.90 | 5.80 to 5.80 | 1824.77 to 2171.78 |
| Regular | 60.40 to 60.40 | 11.00 to 11.00 | 2.01 to 2.01 | 3.52 to 3.52 | 2566.98 to 2566.98 |
| Super | 186.00 to 186.80 | 14.14 to 14.23 | 1.61 to 1.58 | 3.56 to 3.56 | 2752.08 to 2815.59 |
| Extreme | 800.80 to 810.00 | 1.00 to 1.00 | 1.52 to 1.39 | 2.62 to 2.56 | 1797.79 to 2635.66 |

## Independent draws from each table

Each candidate sample uses 20 million seeded NumPy multinomial draws. The 95% intervals use the theoretical standard deviation and a normal approximation. Rare caps make this approximation less reliable for Base and Enhancer. The exact weighted return rounds to 96.60% in each mode. The samples are diagnostics. Full precision, control samples, seeds, route contributions, risk checks and alternative fits are in [results.json](results.json).

| Mode | Sample RTP % | Standard error, pp | Approx. 95% interval % | Sample hit % | Sample recovery % | Sample SD |
|---|---:|---:|---:|---:|---:|---:|
| Base | 96.476 | 0.445 | 95.604 to 97.349 | 21.004 | 14.016 | 17.870 |
| Enhancer | 96.846 | 0.302 | 96.254 to 97.438 | 20.989 | 6.968 | 14.109 |
| Feature | 96.587 | 0.087 | 96.417 to 96.758 | 90.747 | 36.498 | 3.901 |
| Regular | 96.619 | 0.045 | 96.530 to 96.707 | 100.000 | 32.870 | 2.033 |
| Super | 96.605 | 0.035 | 96.535 to 96.674 | 100.000 | 39.871 | 1.591 |
| Extreme | 96.579 | 0.031 | 96.518 to 96.640 | 88.733 | 38.438 | 1.389 |

## What changed

- Base and Enhancer now have three Regular and three Super outcomes per 1,000x band from 2,000x to below 30,000x, plus ten cap grids each for Regular and Super. The Regular and Super routes use different bonus mechanics but share the same underlying symbol and stack proposal logic. The route change alone slightly increased tail concentration. A second fit shifted weight toward moderate natural bonuses while preserving each trigger's total tickets and weighted gross. Base still depends heavily on its tail. No sticky proposal reached 2,000x in 24,000 attempts. That observation does not prove impossibility.
- Enhancer moves four base bets of expected payout per sticky round from sticky respins to ordinary hits. The sticky mean falls from 12x to 8x, transferring 2.13 RTP percentage points. Moving six instead raised recovery to 7.61% but halved the original sticky mean. The 4x transfer keeps more value in respins. Enhancer still loses money on 93.02% of purchases and has slightly more book repetition.
- Feature and Super use smooth weight adjustments below five times cost. The extra partial and profitable outcomes reduce midrange wins. All weights at five times cost or above stay fixed. Feature keeps two 2x starters. The regenerated mixed 8x and 4x starters under the same new fit hit only 63.58%, recover 36.00% and pay a median 8x base bets. Feature retains the original outcomes around 1,000x, so the adjacent 965.3x and 1,022x outcomes are unchanged.
- Extreme keeps the cap weight but scales other payouts of at least five times cost to roughly 85% of their former probability. Protecting those payouts with the same low-end settings reduced full recovery to 36.99%. The milder trial retained 38.31% recovery and 5.30% double-price returns, but still paid zero 16.70% of the time. Consider that alternative if the current trial feels too flat.
- Purchased Regular stays unchanged. All modes keep 20 distinct cap grids and coverage of all 28 upper bands. Every book retains positive integer weight. The project tests independently replay awards. The preview checks the control and trial file hashes before starting.

## Reproduce in the project

Use Python 3.14 and NumPy 2.x from the project root. The first command refreshes the route search. The second recreates the isolated tables and results, checks the integer totals, runs the audit and executes 15 tests against the trial.

~~~powershell
python -B math/experiments/paths_probe.py
python -B math/experiments/balance.py
python -B preview.py --balance-v1 --open
~~~

The normal launcher and original math archive still use the control. Rebuild the report and repeat the comparison after any changes to the control.
