"""Negative checks and isolated matched reweighting on existing books only."""
import json, tempfile
from pathlib import Path
from compression import zstd
from copy import deepcopy
from unittest.mock import patch
import stake_check as s
import generate as g

def negative():
    raw=zstd.decompress((s.DATA/'base.jsonl.zst').read_bytes()).splitlines()[0]
    book=json.loads(raw)
    row=(s.DATA/'base.csv').read_bytes().splitlines()[0]
    s.check_row(row,book,set())
    wrong=deepcopy(book)
    wrong['events'].insert(-1,dict(type='reveal',board=[0]*18))
    for i,e in enumerate(wrong['events']):
        e['index']=i
    overflow=deepcopy(book)
    overflow['events'][-4]['total']+=10
    for r,b,seen in [(row,book,{0}),(b'1,1,3000000',book,set()),(b'0,0,3000000',book,set()),
                     (b'0,1,3000000.0',book,set()),(b'0,1,2999990',book,set()),
                     (row,wrong,set()),(row,overflow,set()),(row,dict(book,events=book['events'][:-1]),set())]:
        try:
            s.check_row(r,b,seen)
        except ValueError:
            continue
        raise RuntimeError('missed corrupted book')
    print('8 corruption tests passed')

def trial(m,prior):
    name,c=m['name'],m['cost']
    events=s.DATA/m['events']
    books=list(map(json.loads,zstd.decompress(events.read_bytes()).splitlines()))
    rows=[list(map(int,row.split(','))) for row in (s.DATA/m['weights']).read_text().splitlines()]
    start=g.CAP_PATHS+(30-g.UPPER[name][0])*g.UPPER[name][1]
    mass=g.SCALE-sum(w for _,w,_ in rows[:start])
    target=(c*.966*g.SCALE-sum(w*p/100 for _,w,p in rows[:start]))/mass
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)
        (path/m['events']).write_bytes(events.read_bytes())
        results={}
        for factor in (g.RECOVERY[name],prior):
            weights=g.weight_pool(books[start:],mass,target,c,factor,c if name=='super' else 1)
            if factor==g.RECOVERY[name]:
                s.require(weights==[w for _,w,_ in rows[start:]],'control mismatch')
            for row,w in zip(rows[start:],weights,strict=True):
                row[1]=w
            (path/m['weights']).write_text(''.join(f'{i},{w},{p}\n' for i,w,p in rows))
            with patch.object(s,'DATA',path):
                results[factor]=s.audit(m)
        return results

if __name__=='__main__':
    negative()
    out={}
    for m in json.loads((s.DATA/'index.json').read_text())['modes']:
        if m['name'] in ('feature','extreme','super'):
            out[m['name']]=trial(m,8)
    (s.HERE/'stake-trial.json').write_text(json.dumps(out,indent=2))
    for name,tests in out.items():
        for factor,d in tests.items():
            print(name,factor,*[round(d[k],5) for k in ('rtp_pct','hit_pct','below_10pct_price_pct','recovery_pct','mean_boards','sd_cost','top_point_one_share_pct')])
