# Masque of Ink · Free comparison

`python math/lab.py` recreates the five examples in each lane. They play in fixed order, starting with a strong demonstration. Neither their frequency nor their average represents a game distribution. The examples use the existing five reels and paytable. Python individually enumerates every winning path to check the payouts before writing `lab.json`. Only `pay.amount` contributes to the total. Display amounts are hundredths of a base unit.

| Lane | Example 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| Black Rain | 120 | 0.24 | 0 | 0.48 | 4.50 |
| Afterimage | 42.65 | 0.42 | 0 | 0.18 | 9 |
| Overprint | 40 | 0.48 | 0 | 0.80 | 3.30 |

**Black Rain.** Mark the winning cells. One to three distinct marked cells get a 2×, 3× or 5× drop before a single award. A way adds only the boosts it touches above 1×. The opening example has two five-crown ways worth 10 each. One touches all three drops and pays 8× its value. The other bypasses the 5× drop and pays 4× its value. The total is 120.

**Afterimage.** Pay the first board. Select one to three winning cells on different reels 2–5. Leave a 1× mask in each selected cell for one more reveal. Stop even if the follow-up wins. The fourth example shows the follow-up missing. The two boards always use distinct awards.

**Overprint.** One seal marks reel 2, 3 or 4. Copy a paying glyph from the reel immediately to its left into all four marked-reel cells. Exclude setups that would erase a different paying symbol's path through this reel. The Mask substitutes at 1× outside the first and stamped reels. Only the stamped board pays. The opening example bridges a gap on reel 3. The Mask on reel 4 completes four five-crown ways. Each pays 10 units.

## Separate maximum replay

`python math/overprint.py` builds [one fixed bonus](overprint-cap.json). Its four boards carry factors of 1×, 2×, 4× and 8× in order. Each reveal uses one seal and one Mask. No symbols persist across boards. The bonus would end upon reaching the cap or after the fourth reveal, even on a miss.

| Symbol substituted by the Mask | Winning cells on each reel | Ways | Per way | Board factor | Award | Running total |
|---|---|---:|---:|---:|---:|---:|
| Key | 2 · 4 · 3 · 2 · 2 | 96 | 2.5 | 1× | 240 | 240 |
| Chalice | 3 · 4 · 4 · 2 · 2 | 192 | 4 | 2× | 1,536 | 1,776 |
| Moth | 2 · 3 · 3 · 4 · 3 | 216 | 6 | 4× | 5,184 | 6,960 |
| Crown | 3 · 4 · 4 · 3 · 2 | 288 | 10 | 8× | 23,040 | 30,000 |

The four real awards reach 30,000 units exactly without clipping. This is a deliberately constructed demonstration. It has no assigned probability. The first five Overprint examples are still single boards with a 5,760-unit ceiling.

`pay.substitutions` lists zero-based cell and symbol IDs for each Mask substitution. A Mask can participate in multiple winning symbol groups. The bonus adds `factor` to reveal and pay, plus `remaining` for subsequent reveals. The payout already includes the factor. If clipping occurs, `rawAmount` records the unclipped value. Always show the awarded `amount` and the absolute `total`.

Run `python math/overprint_tests.py` to compare both files with their generators, check every path and substitution, detect altered metadata and verify that separate overflow and miss cases stop correctly.

## Risk check

Run `python math/lab.py --probe` with NumPy. The original probe draws two million independent boards from the ordinary eight-symbol mix with seed 5716, without feature weighting or any RTP target. It samples eligible counts, positions, boosts and source cells uniformly. The original Overprint probe has no Masks. The vectorized scores are spot-checked against the existing Python scorer.

| Comparison | Before, units per board | After | Main risk |
|---|---:|---:|---|
| Black Rain | 0.511 | 2.073 | No new hits. Existing wins cost 4.06 times as much overall. |
| Afterimage | 0.511 | 2.002 | 86.68% of follow-ups pay. Holding reels 2 and 3 guarantees a match on 41.23% of follow-ups. |
| Overprint | 0.200 | 1.397 | 22.01% of eligible misses become hits. The before and after figures use only the 1,514,285 eligible sealed setups. |

**Test Overprint first if the goal is to turn misses into hits.** A same-reel copy cannot bridge gaps. A left-neighbor copy can, at substantial extra cost. Before any paid implementation, model the trigger frequency and displaced awards with the complete game, then refit and replay the weighted books.

The original three standalone rules cannot reach 30,000×. With at most 576 paths worth at most 10 units each, one ordinary board pays at most 5,760. A second board bounds Afterimage at 11,520. For Black Rain each marked cell can appear on at most 192 paths. Even three maximum drops add at most 23,040 to the first 5,760. The examples have no stake, wallet connection, random client outcomes or carryover to paid rounds.

## Matched four-board comparison

`python math/overprint_probe.py` uses NumPy with seed 81743. The probe drew 12,230,984 candidate boards with a seal and one Mask. It retained eight million eligible boards, excluding setups that erase existing winning ways. The three variants use the same two million groups of four eligible boards. The control leaves the seal inert. The 100-unit benchmark is illustrative. With no price or ticket weights, actual cost recovery and paid RTP are undefined.

| Variant | Any award | At least 100 units | Mean units | Highest observed |
|---|---:|---:|---:|---:|
| No stamp, flat factors | 85.16% | 0.0004% | 1.70 | 198.2 |
| Stamp, flat factors | 96.41% | 0.2942% | 12.00 | 585.6 |
| Stamp, rising factors | 96.41% | 11.1207% | 45.00 | 4,617.6 |

All sampled rounds lasted four boards. None reached 27,000 units or the cap. The rising factor raises the mean without creating more hits. The fixed example demonstrates arithmetic reachability only. Establish a credible upper payout distribution and a price before considering a paid version.
