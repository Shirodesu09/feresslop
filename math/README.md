# Masque of Blood | Independent math review

This folder stands alone. The supplied books and integer ticket tables are the ones used by the local demo. No game client, images, Node.js, server, player data or network access is needed. Use CPython 3.14 for the standard-library Zstandard reader. Extract the archive before running commands.

## Start here

Open a terminal in the extracted math folder.

```sh
python verify.py
python review.py
python verify.py --rebuild
```

On Windows, `py -3.14` also works in place of `python`. On macOS or Linux use `python3.14` if that is the installed name.

1. **verify.py** checks the packaged SHA-256 digests, runs the independent ledger check without sampling, then runs the event and paytable tests. It requires Python assertions enabled. A mismatch exits with an error.
2. **review.py** reads the shipped files without importing the generator. It prints ticket-weighted statistics and a separate two-million-draw sample per mode. Use `python review.py --draws 0` for exact results only. Use `python review.py --json` for machine-readable details.
3. **verify.py --rebuild** additionally regenerates the tables in temporary storage. It compares decompressed JSONL streams, CSV contents with normalized line endings, and rules and examples with the originals. It leaves the supplied files untouched. Use this as the clean reproducibility check.

Read [pace.md](pace.md) for the selected prices, assumptions, uncertainty and matched comparisons. For an adversarial review, check the weighting choices in `generate.py`, the relative frequency of high stacks, full-price recovery, repeat risk, and the contribution of rare awards. A finite weighted preview has no production certification.

## File and event contract

- `fixtures/index.json` declares each mode, its cost in base stakes, and the paired book and ticket filenames. `rules.json` gives names, the 3/4/5-reel paytable in hundredths, Wild limit, removal order and cap.
- Each line of the decompressed JSONL contains one complete book. Each corresponding CSV row without a header is `id,positive_integer_weight,payoutMultiplier`. Probability is the weight divided by the sum of weights for the same mode. Drawing a uniform book ID would give incorrect results.
- The book amount unit is 0.01 base bets. Weighted RTP as a ratio equals the sum of weight times payoutMultiplier divided by 100 times cost times the sum of weights. A nonzero book can return less than the price of the round.
- The 18 board positions are column-major, top to bottom, with heights 3,4,4,4,3. Paying IDs 0 through 7 follow the names array. ID 8 is a Wild, 9 a Scatter, 10 a Wax Seal. Only consecutive reels from reel one count. Each winning path for the longest match pays its table amount times one plus the sum of each Wild value minus one. There is no global multiplier.
- A `reveal` supplies the board and existing locked masks. Apply `wildLock` and `wildMerge` before scoring. Merging replaces the donor cell and doubles the recipient up to 16×. Beside a capped mask the donor sticks separately. The upper mask has priority when two non-capped neighbors qualify.
- `secondChanceWipe` locks both Scatter reels. Score the opening board and then only fresh paths from `secondChanceDrop`. A purchased `bonusTrigger.entryBoard` is a nonpaying Scatter presentation. Every bonus opens with a sticky Wild on spin one. Regular has ten spins, no seals or retriggers. Super has ten plus at most six extra spins.
- In Super a Wild arrival, including a merge, adds one drop. A seal adds two. On every three drops remove Diamond, Club then Spade from **future** boards and merge replacements. Two spins are added at each removal. The next spin calls a Wild. Excess drops carry until the third removal, then the vial stops. `spinEnd` already contains the updated remaining count and carried blood. `banish` identifies the removed symbol and describes the two spins already credited. Never add them a second time.
- Only `winInfo.amount` contributes to the ledger. It must equal the sum of credited component amounts. The running total, summaries, `maxWin`, and `finalWin` are informational. The sum must equal both the terminal amount and the CSV payout. At the cap, component amounts are prorated to remaining headroom by largest remainder. Stop before issuing more drops or spins.
- `tutorial.json` and `anticipation-example.json` support free examples and have no paid tickets. The replay identifiers in the report are specific to this build.

## Wild placement

Run `python wild_placement.py` to recompute [reel-by-reel counts](wild_placement.json) from the same lookup tables. The four columns cover reels 2–5. For Regular and Super the opening Wild can land on any of 15 cells. Reel 5 has three of those cells. In the weighted model it receives 21.72% of Regular and 19.54% of Super openers. Its share of all incoming Wilds, including merges, is 21.31% and 19.05%. A locked mask stays visible until the bonus ends. Reel 5 shows a Wild on 29.29% and 28.79% of free spins, respectively.

Feature and Extreme draw two and three distinct starting reels. Reel 5 is included on 57.24% and 80.52% of weighted openings. Equal-reel baselines are 50% and 75%. Conditioning on total payout during fitting changes the final layout frequencies. The unweighted retained books include oversampled high outcomes and are supplied for comparison only.

## Further checks

`test_math.py` independently enumerates physical paths and replays the supplied books. `test_pace.py` checks award boundaries and presentation logic. `tail_audit.py` checks coverage and award milestones. The generator uses seeded proposal pools and fits their integer weights. Raw proposal counts cannot substitute for the LUT distribution.

The included JSON reports can be read directly. Optional research scripts `stress.py` and `pricing.py` require NumPy 2.x. The other scripts use only the Python standard library. `generate.py` and report scripts overwrite their own outputs when invoked directly. Run those in a disposable copy for experiments. Keep the original archive unchanged for comparison.
