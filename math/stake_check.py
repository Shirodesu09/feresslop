"""Python 3.14. Read-only audit of Masque fixtures and review archive."""
from collections import Counter
from compression import zstd
from fractions import Fraction as F
from itertools import combinations
from pathlib import Path
from zipfile import ZipFile
import json, re, math
from review import trace, require
import generate as g

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DATA = HERE/'fixtures'
REPORT = HERE/'stake-report.json'
PATTERN = re.compile(r'(base.csv|enhancer.csv|feature.csv|regular.csv|super.csv|extreme.csv|game_config.py|gamestate.py|stats_summary.json|index.json|lookUpTable_.*\.csv|books_.*\.jsonl|.*\.zst[d]?)$', re.I)

def inventory():
    paths = []
    for f in ROOT.rglob('*'):
        if not f.is_file():
            continue
        name = f.relative_to(ROOT).as_posix()
        if PATTERN.fullmatch(f.name):
            paths.append(name)
        if f.suffix.lower()=='.zip':
            with ZipFile(f) as z:
                paths.extend(name+'!/'+p for p in z.namelist() if PATTERN.fullmatch(Path(p).name))
    return sorted(paths)

def check_row(row,b,seen):
    require(re.fullmatch(rb'[0-9]+,[0-9]+,[0-9]+',row),'CSV syntax')
    i,w,p = map(int,row.split(b','))
    require(max(i,w,p)<2**64 and w>0 and p%10==0 and p<=g.CAP,'invalid ticket or payout')
    require(type(b['id']) is int and b['id']==i and i not in seen,'duplicate or unmatched ID')
    seen.add(i)
    boards,_,_,grid = trace(b,p,g.CAP)
    if grid:
        kinds=[e['type'] for e in b['events']]
        j=kinds.index('maxWin')
        require(kinds[j-1]=='winInfo' and kinds[j+1:] in (['finalWin'],['bonusEnd','finalWin'],['respinEnd','finalWin']),'cap termination')
        if len(kinds[j+1:])==2:
            require(b['events'][j+1]['reason']=='maxWin','cap reason')
    return w,p,boards,grid

def audit(m):
    name,c=m['name'],m['cost']
    require(re.fullmatch('[a-zA-Z0-9_-]{1,32}',name) and c==g.COSTS[name] and 1<=c<=50000,'mode config')
    rows=(DATA/m['weights']).read_bytes().splitlines()
    source=DATA/m['events']
    require(source.name.endswith('.jsonl.zst') and source.stat().st_size<2**32,'event file format or size')
    books=zstd.decompress(source.read_bytes()).splitlines()
    require(max(map(len,books),default=0)<=2**20,'book exceeds 1 MiB')
    require(len(rows)==len(books)>0,'row count')
    seen,grids,routes,bands=set(),set(),set(),set()
    d=Counter()
    boards=caps=0
    for line,(row,raw) in enumerate(zip(rows,books),1):
        try:
            b=json.loads(raw)
            w,p,count,grid=check_row(row,b,seen)
            d[p]+=w
            boards+=w*count
            if grid:
                grids.add(grid)
                caps+=1
            if p>=200000:
                routes.add(b['criteria'])
                if p<g.CAP:
                    bands.add(p//100000)
        except Exception as exc:
            raise ValueError(f'{name} line {line}: {exc}') from exc
    n=sum(d.values())
    require(n<2**64 and max(d)>0,'invalid total weight or all losses')
    price=100*c
    gross=sum(p*w for p,w in d.items())
    r=F(gross,n*price)
    sd=math.sqrt(F(sum(p*p*w for p,w in d.items()),n*price**2)-r*r)
    def mass(t):
        return sum(w for p,w in d.items() if p>=t)
    def ev(t):
        return sum(p*w for p,w in d.items() if p>=t)
    def quantile(q):
        cum=0
        for p in sorted(d):
            cum+=d[p]
            if 1000*cum>=q*n:
                return p
    # Fractionally include the boundary atom for exact top 0.1%. SDK includes all ties.
    t=quantile(999)
    tail=1000*ev(t+1)+(n-1000*mass(t+1))*t
    cv=ev(t)/mass(t)/100
    a,h=ev(40*price)/n/price,ev(1000000)/n/price
    risks={'max':(max(d)/100,100000),'cost':(c,5000),'sd':(sd,60),
           'cvar':(cv/c,700),'abs_cvar':(cv,50000),'etl40':(a,.9),'etl10k':(h,.8),
           'combined':(a+h,1.5),'absolute':((a+h)*c,10000)}
    for x,limit in zip([5000,10000,25000,50000,100000],[.05,.01,.005,.001,.0005]):
        risks[str(x)+'x']=(mass(x*100)/n,limit)
    warnings=[k for k,(v,limit) in risks.items() if v>limit]
    dead=1-mass(price//10)/n
    if c>=20 and dead>.10:
        warnings.append('over 10% return below 10% of price')
    if tail>250*gross:
        warnings.append('top 0.1% supplies over 25% of return')
    require(F(94,100)<=r<=F(98,100) and 9600<=int(r*10000+F(1,2))<=9670,'RTP range')
    require((c!=1 or sd>=.6) and max(d)<=100000000,'submission limit')
    return dict(status='PASS',cost=c,books=len(rows),weight=n,rtp_fraction=str(r),rtp_pct=float(r*100),
                hit_pct=100*mass(1)/n,zero_pct=100*d[0]/n,below_10pct_price_pct=100*dead,
                recovery_pct=100*mass(price)/n,median_base=quantile(500)/100,sd_cost=sd,
                max_base=max(d)/100,max_one_in=n/d[max(d)],cap_rows=caps,distinct_cap_grids=len(grids),
                mean_boards=boards/n,bands_2k_to_30k=len(bands),routes_2k_plus=sorted(routes),
                top_point_one_share_pct=tail/(10*gross),risk_value_limit=risks,warnings=warnings)

def main():
    report=dict(inventory=inventory(),errors=[],modes={},pairs_pp={})
    errors=report['errors']
    try:
        with ZipFile(ROOT/'Masque-of-Blood-Math.zip') as z:
            changes=[p for p in z.namelist() if p!='math/SHA256SUMS' and z.read(p)!=(ROOT/p).read_bytes()]
            require(not changes and all('math/fixtures/'+p.name in z.namelist() for p in DATA.iterdir()),str(changes))
            report['zip_matches']=True
    except Exception as exc:
        errors.append('archive mismatch '+str(exc))
    modes=json.loads((DATA/'index.json').read_text())['modes']
    rules=json.loads((DATA/'rules.json').read_text())
    if not (1<=len(modes)<=20 and len({m['name'].lower() for m in modes})==len(modes)
            and {m['name'] for m in modes}==set(g.COSTS) and rules['costs']==g.COSTS
            and rules['cap']==g.CAP and rules['pays']==g.PAID_PAYS):
        errors.append('manifest / generator mismatch')
    rates={}
    for m in modes:
        key=m['name']
        try:
            out=audit(m)
            rates[key]=F(out['rtp_fraction'])
        except Exception as exc:
            errors.append(f'{key}: {exc}')
            out=dict(status='FAIL',error=str(exc))
        report['modes'][key]=out
    for i,j in combinations(rates,2):
        gap=abs(rates[i]-rates[j])
        report['pairs_pp'][i+'-'+j]=float(100*gap)
        if gap>F(1,20):
            errors.append(f'RTP gap {i}/{j}')
    for path,field,scale in [(HERE/'audit.json','rtp_pct',100),(HERE/'stats_summary.json','rtp',1),
                             (HERE/'library/stats_summary.json','rtp',1),(DATA/'stats_summary.json','rtp',1)]:
        key=path.relative_to(ROOT).as_posix()
        report[key]='missing'
        if path.exists():
            saved=json.loads(path.read_text())
            bad=[k for k,r in rates.items() if k not in saved or field not in saved[k]
                 or abs(F(str(saved[k][field]))/scale-r)>F(1,10**7)]
            report[key]=dict(mismatches=bad)
            if bad: errors.append(key+str(bad))
    report['sdk_summary_checked']=any(v!='missing' for k,v in report.items() if k.endswith('stats_summary.json'))
    report['scope']='Active fixtures only. Archive compared bytewise. SDK examples and historical copies inventoried only.'
    report['checks']='FAIL' if errors else 'PASS'
    REPORT.write_text(json.dumps(report,indent=2))
    print(REPORT,errors)
    return int(bool(errors))

if __name__=='__main__':
    raise SystemExit(main())
