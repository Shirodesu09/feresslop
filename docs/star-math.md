> Historical snapshot of the previous release. See [current math and upper payout coverage](../math/pace.md) for the rebuilt tables.

# Masque of Ink · Review and math audit

Checked 27 December 2026. **Keep the current tables in preview.** Their theoretical RTP is on target. The Feature Spin payout gap, small outcome pools and an SDK compatibility issue remain unresolved.

## What Engine scores

[Engine’s current review guide](https://studio.engine.io/docs/approval-guidelines/game-quality-rankings) describes three reviewers, a private total of nine points and a passing total of six. It publishes no conversion from math statistics to stars. [Giro Games](https://girogames.com/blog/stake-engine-new-releases-star-rating-removed/) describes the former three-star system from a publisher’s perspective. The [submission checklist](https://studio.engine.io/docs/approval-guidelines/submission-checklist) separately requires successful critical math checks and a compatible bet-level template. The team-specific checklist requires login.

## Current weighted books

All 31,106 books match the corresponding payout row and settle to the recorded amount. All weights are positive. Every mode has **96.60% weighted RTP**. A hit pays anything. Recovery pays at least the entire mode price. Boards include trigger reveals and Second Chance drops.

| Mode | Price | Books | Hit | Recovery | Mean boards | Highest below 30,000× | Sampled RTP ± 95% margin |
|---|---:|---:|---:|---:|---:|---:|---:|
| Base | 1× | 9,551 | 21.00% | 9.85% | 1.10 | 29,995.04× | 97.24% ± 1.41 pp |
| Enhancer | 3× | 9,551 | 21.00% | 4.42% | 1.28 | 29,073.60× | 95.42% ± 1.10 pp |
| Feature | 80× | 3,001 | 83.86% | 27.20% | 2.63 | 2,686× | 96.57% ± 0.09 pp |
| Regular | 100× | 3,001 | 100% | 19.27% | 12.77 | 28,717.40× | 96.47% ± 0.15 pp |
| Super | 450× | 3,001 | 100% | 23.05% | 13.14 | 27,798.88× | 96.64% ± 0.11 pp |
| Extreme | 1,500× | 3,001 | 57.47% | 31.57% | 1.00 | 27,000× | 96.58% ± 0.07 pp |

Only the last column is sampled. For each mode in [index order](../math/fixtures/index.json), use NumPy `default_rng(63840 + i).multinomial(20_000_000, weights / weights.sum())` with zero-based i. Margins are 1.96 sample standard errors in percentage points. The estimates fluctuate substantially with rare wins. Base and Enhancer sampled just three and four caps respectively. Resampling neither adds unique outcomes nor changes exact table RTP.

## Verification findings

- **Critical checks.** [Engine math verification](https://studio.engine.io/docs/approval-guidelines/math-verification) sets RTP at 96.0–96.7%, the cheapest price at 1×, base standard deviation at least 0.6, maximum cost 50,000× and maximum award 1,000,000×. The tables satisfy these numeric checks. Base standard deviation is 31.425. Studio template eligibility is unverified. The [downloaded community checklist](../skills/Slot-Casino-Game-Developer-Skills-for-Stake-Engine/stake-game-developer/references/game-approval-checklist.md) gives a wider RTP band and a different cap guideline. Use Engine’s current criteria.
- **One noncritical risk class.** Using the [SDK risk definitions](../skills/math-sdk/utils/rgs_verification.py), Extreme pays at least 5,000× base on 7.3016% of tickets and 10,000× on 1.4816%. Both exceed the respective 5% and 1% limits in the same class. Engine’s published schedule implies US$25 million exposure and US$500,000 round cost ceilings. At these prices the cost limit binds first, at roughly US$333.33 base. Studio and operator settings determine the actual template.
- **Compatibility.** [Engine’s format guide](https://studio.engine.io/docs/math/math-file-format) specifies integer hundredths. The [local SDK verifier](../skills/math-sdk/utils/rgs_verification.py#L176) additionally requires multiples of ten hundredths. 10,284 rows violate that increment, including 417 below 0.10×. Resolve this discrepancy with the target SDK and Studio before locking payouts. Rounding only the CSV would break replay agreement.
- **Coverage.** Engine recommends 100,000–1,000,000 slot simulations and calls out missing intermediate payouts. Each mode has one constructed maximum. Base reaches it roughly once per 10 million rounds, at the edge of Engine’s typical guidance. Feature has no outcomes between 2,686× and 30,000×. Generate more independent high-paying paths and refit all affected weights. Keep the [mixed-starter experiment](../math/pace.md) separate until selected.

## Free examples and matched controls

All [15 fixed examples](../math/lab.json) replay correctly. They have no purchase price, RTP or recovery target. A fresh [two-million-board probe](../math/lab.md) compared each modifier with its own opening board. Black Rain increased mean awards from 0.511 to 2.073 units. Afterimage increased them to 2.002 over at most two reveals. Neither converted first-board misses. Overprint raised the mean from 0.200 to 1.397 on 1,514,285 eligible sealed boards, converting 22.01% of their misses. Its control pool differs from the other two. Standalone ceilings are 28,800×, 11,520× and 5,760× respectively. None supports the paid game's maximum alone.

Recheck with `python math/test_math.py`, `python math/test_pace.py`, `python math/tail_audit.py` and `python math/lab.py --probe`. All eleven tests passed. No Studio submission was made.
