# Masque of Blood | Balance v2

Open **Play Masque of Blood - Balance v2.cmd** in the project root for the trial on port 5190. The normal build and v1 remain separate on ports 5188 and 5189. This archive contains the experimental tables and evidence for review.

## Decision

Choose 2x Enhancer for more frequent full recovery. Keep the 30,000x base-bet cap. Every mode rounds to 96.60% weighted RTP with 20 distinct cap-ending grids and 28 of 28 upper payout bands. No change to the cap was needed. All v1 payouts and game events remain the same except for price-dependent final display fields. The original and v1 fixtures remain untouched.

## Enhancer price trial

Each candidate uses the same boards, a 21% hit rate, the same fit for ordinary and Second Chance payouts, unchanged sticky tickets and unchanged average gross value for each free-spin type. For each additional base bet above Base, the Regular probability increases by 1/150 and the Super probability by 0.0015. This schedule connects Base and v1. Different trigger schedules would give different results.

| Version | Recovery % | Strict profit % | Double price % | Free spin bonus % | One bonus per rounds | Expected bonuses per 100 base bets spent | Mean boards | SD in prices |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| v1 at 3x | 6.984 | 6.659 | 3.029 | 2.0267 | 49.34 | 0.676 | 1.273 | 13.50 |
| v2 at 2x | 10.066 | 9.409 | 5.224 | 1.2100 | 82.64 | 0.605 | 1.184 | 16.07 |
| v2 at 3x | 7.503 | 7.189 | 2.999 | 2.0267 | 49.34 | 0.676 | 1.273 | 13.50 |
| v2 at 5x | 5.029 | 4.986 | 3.649 | 3.6600 | 27.32 | 0.732 | 1.450 | 10.68 |

Reducing the price and rescaling trigger weights alone gets recovery to 9.19%. Refitting ordinary and Second Chance hits brings it to 10.07%. A stronger fit reached 10.67% but reduced double-price wins to 4.84%. The chosen 2x still pays zero 79% of the time. Its top 0.1% of tickets supply 29.53% of total return, up from 25.37% in v1. Regular and Super each account for half the cap tickets. Cap odds move from about 1 in 2.67 million to 1 in 4 million per round, equal per unit spent. Base triggers free spins on 0.3933% of rounds.

## Extreme

Extreme keeps its 1,000x price and one reveal. All awards up to half the purchase price and at least ten times the purchase price retain their exact v1 ticket counts. Smooth changes between those points improve double-price returns from 4.55% to 5.80% and fivefold returns from 1.64% to 1.73%. The cost is fewer payouts between 1.5 and 2 times price. That interval falls from 9.08% to 6.07%. The chance of a zero stays 11.27%. The stronger fit gave 6.15% double-price wins but cut the chance of at least 1.5 times price to 11.51%, versus 11.88% for the selected fit.

## Exact weighted results

Hit means any positive payout. Recovery includes break-even. Multiples below refer to the full purchase price except for the median, which is in base bets. Mean boards include entry and refill boards.

| Mode | Price | RTP % | Hit % | Recovery % | Double % | Median | Mean boards | Cap one in |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| base | 1x | 96.6000 | 21.000 | 14.010 | 6.363 | 0.0 | 1.098 | 8,000,000 |
| enhancer | 2x | 96.6000 | 21.000 | 10.066 | 5.224 | 0.0 | 1.184 | 4,000,000 |
| feature | 20x | 96.6000 | 90.742 | 36.481 | 8.285 | 13.5 | 2.546 | 400,000 |
| regular | 100x | 96.6000 | 100.000 | 32.860 | 10.561 | 60.4 | 11.000 | 80,000 |
| super | 250x | 96.6000 | 100.000 | 39.889 | 7.539 | 186.8 | 14.230 | 32,000 |
| extreme | 1000x | 96.6000 | 88.726 | 38.582 | 5.801 | 821.2 | 1.000 | 8,000 |

## Simulation diagnostic

20 million seeded multinomial draws per table. The approximate 95% intervals use the weighted standard error in percentage points. Rare caps can make the normal approximation imprecise. The integer tables determine RTP. Samples provide a separate check.

| Mode | Sample RTP % | SE | Approx. interval % | Hit % | Recovery % | Weighted SD | Sample SD |
|---|---:|---:|---:|---:|---:|---:|---:|
| base | 96.273 | 0.445 | 95.401 to 97.145 | 21.002 | 14.006 | 19.900 | 18.052 |
| enhancer | 97.018 | 0.359 | 96.313 to 97.722 | 21.003 | 10.072 | 16.069 | 16.421 |
| feature | 96.504 | 0.087 | 96.333 to 96.675 | 90.736 | 36.491 | 3.898 | 3.879 |
| regular | 96.585 | 0.045 | 96.497 to 96.673 | 100.000 | 32.861 | 2.012 | 1.999 |
| super | 96.569 | 0.035 | 96.499 to 96.638 | 100.000 | 39.894 | 1.583 | 1.573 |
| extreme | 96.566 | 0.031 | 96.505 to 96.627 | 88.722 | 38.573 | 1.394 | 1.394 |

## Reproduction

Run from the project root with Python 3.14 and NumPy 2. The builder checks the source hashes, refits the tables and runs 15 tests with independent award replay. The browser test uses a temporary finite-credit demo wallet on port 5190. Stop any other v2 preview before that test.

~~~powershell
python -B math/experiments/balance_v2.py
npm.cmd run check
npm.cmd run build
node tests/balance-v2.mjs
~~~

See [results.json](results.json) for the matched trials, exact totals, risk checks, random seeds, and hashes. Source files in the workspace are math/experiments/price_trials.py and math/experiments/balance_v2.py. This is a local trial without platform approval.
