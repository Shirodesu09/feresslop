"""Matched structural stress test for the free Overprint bonus. No wallet or weights."""
import json
import numpy as np

from lab import CAP, EW, REEL, REELS, WS, physical_paths, tally
from overprint import FACTORS


def probe(rounds=2_000_000, seed=81743):
    rng = np.random.default_rng(seed)
    # The same ordinary-symbol frequencies as the existing standalone comparison.
    cut = np.cumsum([5,7,8,10,13,15,18,20])
    edge = np.array([r.start for r in REELS])
    size = np.array([len(r) for r in REELS])
    pair = np.zeros((rounds*4,2), dtype=np.int32)
    accepted = tried = 0
    while accepted < len(pair):
        n = min(50_000, len(pair)-accepted+100)
        row = np.arange(n)
        board = np.searchsorted(cut,rng.integers(cut[-1],size=(n,18)),side='right')
        target = rng.integers(1,4,size=n)
        source = edge[target-1] + rng.integers(0,size[target-1])
        seal = edge[target]+rng.integers(0,4,size=n)
        # Pick a Mask from reels 2–5. Neither the source nor the stamped reel can contain it.
        mask = rng.integers(3,18,size=n)
        while True:
            invalid = (np.array(REEL)[mask] == target) | (mask == source)
            if not invalid.any():
                break
            mask[invalid] = rng.integers(3,18,size=invalid.sum())
        board[row,seal] = WS
        board[row,mask] = EW
        symbol = board[row,source]
        before, lens = tally(board)
        erased = (lens >= 3) & (lens > target[:,None]) & (np.arange(8) != symbol[:,None])
        idx = np.flatnonzero(~erased.any(1))[:len(pair)-accepted]
        tried += idx[-1]+1 if accepted+len(idx)==len(pair) else n
        stamped = board[idx].copy()
        stamped[np.arange(len(idx))[:,None], edge[target[idx],None]+np.arange(4)] = symbol[idx,None]
        after, _ = tally(stamped)
        assert np.all(after >= before[idx])
        for j in range(min(12,len(idx))):
            i = idx[j]
            assert before[i] == physical_paths(board[i].tolist(), {})[0]
            assert after[j] == physical_paths(stamped[j].tolist(), {})[0]
        pair[accepted:accepted+len(idx),0] = before[idx]
        pair[accepted:accepted+len(idx),1] = after
        accepted += len(idx)

    def summarize(awards, factors):
        cumulative = np.cumsum(awards.reshape(rounds,4)*np.array(factors),axis=1)
        total = np.minimum(cumulative[:,-1], CAP)
        return dict(hit_pct=100*np.mean(total>0), at_least_100_units_pct=100*np.mean(total>=10_000),
                    mean_units=total.mean()/100, mean_boards=1+(cumulative[:,:-1]<CAP).sum()/rounds,
                    max_units=int(total.max())/100, near_cap=int(((total>=.9*CAP)&(total<CAP)).sum()),
                    capped=int((total==CAP).sum()))
    return dict(rounds=rounds,seed=seed,proposed_boards=int(tried),accepted_boards=accepted,
                no_stamp_flat=summarize(pair[:,0], [1]*4),
                stamp_flat=summarize(pair[:,1], [1]*4),
                stamp_ladder=summarize(pair[:,1], FACTORS))


if __name__ == '__main__':
    print(json.dumps(probe(), indent=2))
