"""Exact Wild placement audit of the existing demo. Python 3.14, stdlib only.

Run python math/wild_placement.py. Reads only fixtures, writes wild_placement.json.
Every proportion is an enumeration, not a simulation. All four-element arrays
are ordered by eligible reel (2, 3, 4, 5). See the output notes for denominators.
"""
from collections import Counter
from compression import zstd
from csv import reader
from hashlib import sha256
from pathlib import Path
import json


ROOT = Path(__file__).resolve().parent
DATA = ROOT / "fixtures"
REELS = (range(3, 7), range(7, 11), range(11, 15), range(15, 18))
REEL = {cell: r for r, cells in enumerate(REELS) for cell in cells}
BONUSES = ("regular", "super")


def trajectory(book):
    """Count actual incoming donors, new locks and repeated displays separately."""
    out = Counter(rounds=1)
    held = set()
    for event in book["events"]:
        kind = event["type"]
        if kind == "reveal" and event["phase"] in BONUSES:
            board = event["board"]
            assert set(event["held"]) == held
            out["spins"] += 1
            wilds = {i for i, s in enumerate(board) if s == 8}
            assert held <= wilds and wilds <= REEL.keys()
            for r in {REEL[i] for i in wilds}:
                out["visible", r] += 1
            for r in {REEL[i] for i in held}:
                out["held", r] += 1
            arrived = wilds - held
            assert len(arrived) <= 1
            if not arrived:
                continue
            # Compare the realized distribution with free-cell probabilities
            # conditional on exactly those pre-arrival boards. The second baseline
            # mirrors the adjacency choice in generate.Round.incoming.
            free = REEL.keys() - held
            adjacent = {i for i in free if any(j in held and REEL[j] == REEL[i]
                                                for j in (i - 1, i + 1))}
            for r, cells in enumerate(REELS):
                uniform = len(free.intersection(cells)) / len(free)
                near = len(adjacent.intersection(cells)) / len(adjacent) if adjacent else uniform
                out["uniform", r] += uniform
                out["proposal", r] += .68 * near + .32 * uniform
        elif kind in ("wildLock", "wildMerge"):
            lock = kind == "wildLock"
            pos = event["position" if lock else "source"]
            assert arrived == {pos}
            arrived.clear()
            r = REEL[pos]
            if not out["arrivals"]:
                assert lock and out["spins"] == 1
                out["first", r] = 1
            out["arrivals"] += 1
            out["arrival", r] += 1
            out["ever", r] = 1
            if lock:
                assert pos not in held
                held.add(pos)
                out["locks"] += 1
                out["lock", r] += 1
            else:
                assert event["target"] in held and REEL[event["target"]] == r
                out["merges"] += 1
                out["merge", r] += 1
        elif kind == "bonusEnd":
            assert event["spinsPlayed"] == out["spins"]
            assert out["locks"] and out["arrivals"] == out["locks"] + out["merges"]
            assert sum(out["visible", r] - out["held", r] for r in range(4)) == sum(
                out["ever", r] for r in range(4))
            return out
    raise ValueError("Bonus end missing")


class Distribution:
    def __init__(self):
        self.totals = Counter()

    def add(self, counts, weight):
        for k, v in counts.items():
            self.totals[k] += weight * v

    def report(self):
        c = self.totals

        def pct(num, den):
            return [round(100 * c[num, r] / c[den], 5) if c[den] else None for r in range(4)]

        return dict(
            mean_spins=round(c["spins"] / c["rounds"], 5),
            mean_arrivals=round(c["arrivals"] / c["rounds"], 5),
            mean_new_locks=round(c["locks"] / c["rounds"], 5),
            first_pct=pct("first", "rounds"),
            all_arrivals_pct=pct("arrival", "arrivals"),
            new_locks_pct=pct("lock", "locks"),
            merges_pct=pct("merge", "merges"),
            ever_in_bonus_pct=pct("ever", "rounds"),
            visible_on_spin_pct=pct("visible", "spins"),
            held_from_prior_spin_pct=pct("held", "spins"),
            conditional_free_cell_pct=pct("uniform", "arrivals"),
            conditional_adjacency_pct=pct("proposal", "arrivals"),
        )


def audit(mode, cap):
    name = mode["name"]
    books, lut = (DATA / mode[key] for key in ("events", "weights"))
    totals = Counter()
    groups = {}
    openings = Counter()
    cap_grids = set()
    bands = set()
    with zstd.open(books) as stream, lut.open(newline="") as rows:
        for i, (line, row) in enumerate(zip(stream, reader(rows), strict=True)):
            b = json.loads(line)
            idx, w, pay = map(int, row)
            assert i == idx == b["id"] and w > 0 and pay == b["payoutMultiplier"]
            assert b["events"][-1]["type"] == "finalWin" and b["events"][-1]["amount"] == pay
            assert pay == sum(e["amount"] for e in b["events"] if e["type"] == "winInfo")
            assert 0 <= pay <= cap
            reveals = [e for e in b["events"] if e["type"] == "reveal"]
            if pay == cap:
                cap_grids.add(tuple(reveals[-1]["board"]))
            elif pay >= 200_000:
                bands.add(pay // 100_000)
            total_boards = len(reveals) + sum(e["type"] == "secondChanceDrop" or "entryBoard" in e
                                              for e in b["events"])
            totals.update(books=1, tickets=w, hits=w * (pay > 0), gross=w * pay,
                          covered=w * (pay >= mode["cost"] * 100), boards=w * total_boards)
            if name in ("feature", "extreme"):
                active = {REEL[j] for j, s in enumerate(reveals[0]["board"]) if s == 8}
                assert len(active) == (2 if name == "feature" else 3)
                for r in active:
                    openings[r] += w
                    openings["count", r] += 1
                    openings["gross", r] += w * pay
            tier = b["criteria"]
            if tier not in BONUSES:
                continue
            counts = trajectory(b)
            for key in ([tier, "all_natural"] if name in ("base", "enhancer") else [tier]):
                if key not in groups:
                    groups[key] = Distribution(), Distribution()
                weighted, equal = groups[key]
                weighted.add(counts, w)
                equal.add(counts, 1)

    n = totals["tickets"]
    result = dict(
        books_sha256=sha256(books.read_bytes()).hexdigest(),
        lut_sha256=sha256(lut.read_bytes()).hexdigest(),
        mode_totals=dict(
            hit_pct=round(100 * totals["hits"] / n, 5),
            recovery_pct=round(100 * totals["covered"] / n, 5),
            rtp_pct=round(totals["gross"] / (n * mode["cost"]), 7),
            mean_boards=round(totals["boards"] / n, 5),
            distinct_last_reveal_cap_grids=len(cap_grids),
            occupied_1000x_bands_from_2000x=len(bands),
        ))
    if openings:
        result["simultaneous_opening_inclusion_pct"] = [round(100 * openings[r] / n, 5)
                                                        for r in range(4)]
        result["equal_book_opening_inclusion_pct"] = [
            round(100 * openings["count", r] / totals["books"], 5) for r in range(4)]
        result["uniform_distinct_reel_inclusion_pct"] = 50 if name == "feature" else 75
        result["mean_payout_x_with_starter_on_reel"] = [
            round(openings["gross", r] / (100 * openings[r]), 5) for r in range(4)]
        result["mean_payout_x_without_starter_on_reel"] = [
            round((totals["gross"] - openings["gross", r]) / (100 * (n - openings[r])), 5)
            for r in range(4)]
    for key, (weighted, equal) in groups.items():
        weighted_report = weighted.report()
        result[key] = dict(
            books=equal.totals["rounds"],
            mode_pct=round(100 * weighted.totals["rounds"] / n, 7),
            weighted=weighted_report,
            equal_book_control=equal.report())
        print(f"{name:9} {key:11}", " ".join(f"{weighted_report[metric][-1]:6.2f}"
              for metric in ("first_pct", "all_arrivals_pct", "new_locks_pct",
                             "ever_in_bonus_pct", "visible_on_spin_pct", "held_from_prior_spin_pct")))
    return result


if __name__ == "__main__":
    cap = json.loads((DATA / "rules.json").read_text())["cap"]
    index = json.loads((DATA / "index.json").read_text())
    print("Reel 5 in percent     first   all   locks  ever   seen   held")
    report = dict(
        reels=[2, 3, 4, 5],
        opening_cell_baseline_pct=[round(100 * len(r) / 15, 5) for r in REELS],
        notes=[
            "Exact enumeration of delivered books. All reel arrays are ordered 2, 3, 4, 5.",
            "Weighted uses the demo LUT. Equal book control gives one vote per retained book, including deliberately oversampled upper paths. It is not the proposal distribution.",
            "First and ever measure bonuses. Arrivals include merges. New locks include the first Wild. Merge counts the source reel. Each event share has its own denominator.",
            "Visible measures spins containing any Wild. Held from prior spin excludes new arrivals. More than one reel can be present on a spin or in a bonus.",
            "Conditional baselines average over the existing pre-arrival states. Free-cell is uniform over open positions. Adjacency uses 68% neighbor preference when possible. Neither baseline resimulates a changed game.",
            "Natural groups are conditional on entering the specified bonus from the named mode. Feature and Extreme start multiple Wilds on distinct reels. Only their opening placement is tested. Conditional gross payouts are in base bets.",
        ],
        modes={m["name"]: audit(m, cap) for m in index["modes"]})
    (ROOT / "wild_placement.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
