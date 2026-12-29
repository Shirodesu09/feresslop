"""Review shipped books without running the generator, game or wallet.

Python 3.14, standard library only. Run python review.py from this folder.
--json emits the full report to stdout. --draws 0 skips the sampling check.
This verifies accounting and distributions. Use test_math.py for a separate
reconstruction of winning paths from the symbols and paytable.
"""
import argparse
import csv
import json
from bisect import bisect_right
from compression import zstd
from hashlib import sha256
from itertools import accumulate
from math import ceil, sqrt
from pathlib import Path
from random import Random


def require(ok, message):
    if not ok:
        raise ValueError(message)


def amount(event):
    value = event["amount"]
    require(type(value) is int and value >= 0, "invalid amount")
    return value


def trace(book, payout, cap):
    """Follow actual board changes through the last scoring step."""
    events = book["events"]
    require(events and events[-1]["type"] == "finalWin", "missing finalWin")
    require(type(book["payoutMultiplier"]) is int and
            book["payoutMultiplier"] == payout, "book / LUT payout mismatch")
    board = None
    boards = total = caps = prior = biggest = 0
    for i, event in enumerate(events):
        kind = event["type"]
        require(event["index"] == i, "non-sequential event index")
        if kind == "bonusTrigger" and "entryBoard" in event:
            boards += 1
        elif kind == "reveal":
            board = list(event["board"])
            require(len(board) == 18, "invalid grid")
            boards += 1
        elif kind == "wildMerge":
            board[event["source"]] = event["replacement"]
        elif kind == "secondChanceDrop":
            previous = board.copy()
            for source, target in event["moves"]:
                board[target] = previous[source]
            for cell, symbol in event["newCells"]:
                board[cell] = symbol
            boards += 1
        elif kind == "winInfo":
            win = amount(event)
            require(board and win > 0 and win == sum(map(amount, event["wins"])),
                    "individual wins do not reconcile")
            prior = total
            total += win
            biggest = max(biggest, win)
            require(type(event["total"]) is int and total == event["total"] <= cap,
                    "running total mismatch or cap exceeded")
        elif kind == "maxWin":
            caps += 1
            require(amount(event) == total == cap, "false maxWin")
        elif kind == "finalWin":
            require(i == len(events) - 1 and amount(event) == total == payout,
                    "duplicate finalWin or settlement mismatch")
        if total == cap:
            require(kind in ("winInfo", "maxWin", "respinEnd", "bonusEnd", "finalWin"),
                    "game continued after cap")
    require(boards and caps == int(payout == cap), "missing board or bad maxWin count")
    return boards, prior, biggest, tuple(board) if payout == cap else None


def sample(rows, price, cap, sd, seed, draws):
    """Independent integer draws with replacement from the actual ticket ranges."""
    cumulative = list(accumulate(weight for weight, _, _ in rows))
    pick = Random(seed).randrange
    gross = hit = recovery = boards = caps = 0
    for _ in range(draws):
        _, p, count = rows[bisect_right(cumulative, pick(cumulative[-1]))]
        gross += p
        hit += p > 0
        recovery += p >= price
        boards += count
        caps += p == cap
    rtp = 100 * gross / (draws * price)
    se = 100 * sd / sqrt(draws)
    return dict(seed=seed, draws=draws, rtp_pct=rtp, se_pp=se,
                approx_95_pct=[rtp - 1.96 * se, rtp + 1.96 * se],
                hit_pct=100 * hit / draws, recovery_pct=100 * recovery / draws,
                mean_boards=boards / draws, cap_hits=caps)


def audit(root, mode, cap, seed, draws):
    price = mode["cost"] * 100  # Book payouts use hundredths of one base bet.
    lut = root / mode["weights"]
    books = root / mode["events"]
    rows, grids = [], set()
    bands = {i: 0 for i in range(2, ceil(cap / 100_000))}
    runup = largest = (-1, None)
    with lut.open(newline="", encoding="utf-8") as tickets, zstd.open(books) as stream:
        pairs = zip(csv.reader(tickets), stream, strict=True)
        for i, (fields, line) in enumerate(pairs):
            try:
                idx, weight, payout = map(int, fields)
                book = json.loads(line)
                require(idx == i == book["id"] and weight > 0, "invalid ID or weight")
                boards, prior, biggest, grid = trace(book, payout, cap)
            except (KeyError, TypeError, ValueError, IndexError) as err:
                raise ValueError(f"{mode['name']} row {i}: {err}") from err
            rows.append((weight, payout, boards))
            if payout == cap:
                grids.add(grid)
                runup = max(runup, (prior, i))
            elif payout // 100_000 in bands:
                bands[payout // 100_000] += 1
            largest = max(largest, (biggest, i))

    mass = sum(w for w, _, _ in rows)
    require(0 < mass < 2**64, "empty LUT or overflowing ticket mass")
    gross = sum(w * p for w, p, _ in rows)
    mean = gross / (mass * price)
    require(abs(mean - .966) < 1e-7, f"{mode['name']} weighted RTP off target: {mean}")
    sd = sqrt(sum(w * (p / price - mean)**2 for w, p, _ in rows) / mass)
    caps = [(w, p) for w, p, _ in rows if p == cap]
    report = dict(
        cost=mode["cost"], books=len(rows), tickets=mass,
        sha256={file.name: sha256(file.read_bytes()).hexdigest() for file in (lut, books)},
        weighted=dict(
            rtp_pct=mean * 100, sd_in_prices=sd,
            hit_pct=100 * sum(w for w, p, _ in rows if p > 0) / mass,
            recovery_pct=100 * sum(w for w, p, _ in rows if p >= price) / mass,
            mean_boards=sum(w * n for w, _, n in rows) / mass,
            cap_probability=sum(w for w, _ in caps) / mass),
        cap_books=len(caps), distinct_cap_grids=len(grids),
        highest_subtotal_before_cap_x=runup[0] / 100 if caps else None,
        runup_book=runup[1], largest_single_award_x=largest[0] / 100,
        largest_award_book=largest[1], books_per_1000x_band=bands)
    if draws:
        report["sample"] = sample(rows, price, cap, sd, seed, draws)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fixtures", type=Path, default=Path(__file__).resolve().parent / "fixtures")
    parser.add_argument("--draws", type=int, default=2_000_000, help="LUT draws per mode")
    parser.add_argument("--json", action="store_true", help="print machine-readable report")
    args = parser.parse_args()
    if args.draws < 0:
        parser.error("--draws cannot be negative")
    root = args.fixtures
    rules = json.loads((root / "rules.json").read_bytes())
    modes = json.loads((root / "index.json").read_bytes())["modes"]
    require(modes and all(type(m["cost"]) is int and m["cost"] > 0 for m in modes)
            and len(modes) == len(rules["costs"]) and
            {m["name"]: m["cost"] for m in modes} == rules["costs"], "mode or price mismatch")
    cap = rules["cap"]
    result = {"cap_x": cap / 100, "modes": {}}
    if not args.json:
        print(f"Weighted ticket results. Cap {cap / 100:g}x. Awards in base bets.")
        print("Cover = return at least the full price. Boards include entry and retry drops.")
        print("Runup = highest subtotal before a cap hit. Biggest = largest single award.")
        print("Bands count occupied 1,000x ranges from 2,000x to below the cap.")
        print("Mode      Price     RTP     Hit   Cover Boards Grids/Caps Bands Runup (ID)   Biggest (ID)")
    for i, mode in enumerate(modes):
        name = mode["name"]
        r = result["modes"][name] = audit(root, mode, cap, 57823 + i, args.draws)
        if args.json:
            continue
        w, bands = r["weighted"], r["books_per_1000x_band"]
        print(f"{name:9} {r['cost']:5} {w['rtp_pct']:7.3f} {w['hit_pct']:7.3f} "
              f"{w['recovery_pct']:7.3f} {w['mean_boards']:5.2f} "
              f"{r['distinct_cap_grids']:5}/{r['cap_books']:<3} "
              f"{sum(bool(n) for n in bands.values()):2}/{len(bands)} "
              f"{r['highest_subtotal_before_cap_x']} ({r['runup_book']}) "
              f"{r['largest_single_award_x']} ({r['largest_award_book']})", flush=True)
        missing = [str(k * 1000) + "x" for k, n in bands.items() if not n]
        if missing:
            print("  Empty bands starting at " + ", ".join(missing))
    if args.json:
        print(json.dumps(result, indent=2))
    elif args.draws:
        print(f"Sampled {args.draws:,} draws per mode. Approximate 95% intervals use weighted SD.")
        for name, r in result["modes"].items():
            s = r["sample"]
            lo, hi = s["approx_95_pct"]
            print(f"{name:9} seed {s['seed']}  RTP {s['rtp_pct']:.3f}% [{lo:.3f}, {hi:.3f}] "
                  f"hit {s['hit_pct']:.3f}%  cover {s['recovery_pct']:.3f}%  "
                  f"boards {s['mean_boards']:.2f}  caps {s['cap_hits']}")


if __name__ == "__main__":
    main()
