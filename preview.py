"""Loopback-only demo wallet sampling precomputed integer lookup tables."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock
from pathlib import Path
from compression import zstd
from itertools import accumulate
from bisect import bisect_right
from math import gcd
from secrets import randbelow
from urllib.parse import urlsplit
import json
import sys
from uuid import uuid4

ROOT = Path(__file__).parent
ORIGINAL = ROOT/'math'/'fixtures'
DATA = ROOT/'math'/'main'/'fixtures'
BALANCE_TRIAL = None
if __name__ == '__main__':
    trials = [v for v in ('v1','v2','v3') if '--balance-'+v in sys.argv]
    if len(trials)>1:
        raise SystemExit('Select one balance version per preview')
    BALANCE_TRIAL = trials[0] if trials else None
if BALANCE_TRIAL:
    from hashlib import sha256
    experiments = ROOT/'math'/'experiments'
    trial = experiments/('balance_'+BALANCE_TRIAL)
    report = json.loads((trial/'results.json').read_text())
    reference = {'v1': ORIGINAL, 'v2': experiments/'balance_v1'/'fixtures',
                 'v3': experiments/'balance_v2'/'fixtures'}[BALANCE_TRIAL]
    checks = [(reference,'control_sha256'),(trial/'fixtures','candidate_sha256')]
    if BALANCE_TRIAL!='v1':
        checks.append((ORIGINAL,'original_sha256'))
    for folder, key in checks:
        for filename, expected in report[key].items():
            if sha256((folder/filename).read_bytes()).hexdigest() != expected:
                raise RuntimeError(f'Balance comparison is stale: {folder/filename}')
    DATA = trial/'fixtures'
else:
    from hashlib import sha256
    report = json.loads((DATA.parent/'results.json').read_text())
    for filename, expected in report['candidate_sha256'].items():
        if sha256((DATA/filename).read_bytes()).hexdigest()!=expected:
            raise RuntimeError(f'Main game file has changed: {filename}')
RULES = json.loads((DATA/'rules.json').read_text())
LEVELS = [100,200,500,1000,2000,5000]
DEFAULT_BET = 100
if not LEVELS or LEVELS != sorted(set(LEVELS)) or DEFAULT_BET not in LEVELS or any(
        type(bet) is not int or bet <= 0 for bet in LEVELS):
    raise ValueError('Invalid demo bet levels')
STEP_BET = gcd(*LEVELS)
BOOKS = {}
LIMITS = {}
TUTORIAL = json.loads((DATA/'tutorial.json').read_text())

class EncodedBooks:
    """Keep the expanded trial in JSON lines instead of retaining every event object."""
    def __init__(self, path):
        with zstd.open(path) as stream:
            self.rows = list(stream)

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, index):
        return json.loads(self.rows[index])


for m in json.loads((DATA/'index.json').read_text())['modes']:
    rows = [list(map(int,line.split(','))) for line in (DATA/m['weights']).read_text().splitlines()]
    if BALANCE_TRIAL in (None,'v3'):
        books = EncodedBooks(DATA/m['events'])
    else:
        books = [json.loads(line) for line in zstd.decompress((DATA/m['events']).read_bytes()).splitlines()]
    assert len(rows)==len(books)
    assert all(i==b['id']==n and w>0 and p==b['payoutMultiplier']
               for n,((i,w,p),b) in enumerate(zip(rows,books)))
    # All allowed stakes must settle exactly in the demo wallet's minor units.
    if any(p*STEP_BET % 100 for _,_,p in rows):
        raise ValueError(f"Bet levels lose payout precision for {m['name']}")
    LIMITS[m['name']] = list(accumulate(row[1] for row in rows))
    BOOKS[m['name']] = books
sessions = {}
wallet_lock = Lock()
example_award = next(b['events'][-1] for b in BOOKS['base']
                     if b['events'][-1]['presentation']=='epic')


maximum_award = next(b['events'][-1] for b in BOOKS['base']
                     if b['events'][-1]['presentation']=='maximum')

# Prefer a genuine multi-reveal cap with a late approach and a mask merge.
def replay_priority(book):
    hits = [e['amount'] for e in book['events'] if e['type']=='winInfo']
    # Prefer actual rising awards, a fully charged Wild and a substantial finish.
    rising = sum(a < b for a,b in zip(hits,hits[1:]))
    full = any(e['type']=='wildMerge' and e['value']==16 for e in book['events'])
    return (full, len(hits)>=4 and all(x>=100000 for x in hits),
            rising, min(hits[-1],RULES['cap']//2))

if BALANCE_TRIAL:
    example_feature = max((b for b in BOOKS['feature'] if b['payoutMultiplier']==RULES['cap']),
                          key=replay_priority)
    bonus_examples = {}
else:
    # The same indexed records are eligible for ordinary weighted play.
    def showcase(key):
        ref=report['replays'][key]
        return BOOKS[ref['mode']][ref['id']]
    example_feature=showcase('feature')
    bonus_examples={'six':showcase('six'),'triple':showcase('triple')}


class PreviewServer(ThreadingHTTPServer):
    # Allow simultaneous asset loads when several responsive previews open together.
    request_queue_size = 64


class Handler(SimpleHTTPRequestHandler):
    # JSON null denotes unlimited demo credits. Numeric balances use normal settlement.
    starting_balance = None

    def __init__(self,*args):
        super().__init__(*args,directory=str(ROOT/'dist'))

    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        if BALANCE_TRIAL:
            self.send_header('X-Masque-Trial','balance-'+BALANCE_TRIAL)
        else:
            self.send_header('X-Masque-Build','crown')
        super().end_headers()

    def do_GET(self):
        path = urlsplit(self.path).path
        if not path.startswith('/bet/replay/'):
            return super().do_GET()
        parts = path.split('/')
        if len(parts)!=7 or parts[3:5]!=['masque','1'] or parts[5] not in BOOKS:
            self.send_error(404)
            return
        mode, raw_id = parts[5:]
        pool = BOOKS[mode]
        if (not raw_id.isascii() or not raw_id.isdecimal()
                or len(raw_id)>len(str(len(pool)-1)) or str(int(raw_id))!=raw_id
                or int(raw_id)>=len(pool)):
            self.send_error(404)
            return
        book = pool[int(raw_id)]
        # Replay uses the actual payout ratio. Book events retain SDK hundredths.
        self.send_json(json.dumps(dict(payoutMultiplier=book['payoutMultiplier']/100,
                                       costMultiplier=RULES['costs'][mode],
                                       state=book['events'])).encode())

    def do_POST(self):
        try:
            req = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
            if not isinstance(req,dict):
                raise ValueError
            with wallet_lock:
                data = self.respond(req)
        except (ValueError,KeyError,TypeError):
            self.send_error(400)
            return
        self.send_json(data)

    def send_json(self, data):
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def respond(self, req):
        key = req.get('session')
        config = {}
        if self.path=='/demo/auth':
            if key not in sessions:
                key = uuid4().hex
                sessions[key] = dict(balance=self.starting_balance,active=None)
            config = dict(session=key, currency='CR', decimals=2,levels=LEVELS,
                          defaultBetLevel=DEFAULT_BET,minBet=LEVELS[0],maxBet=LEVELS[-1],
                          stepBet=STEP_BET,bonusExamples=bool(bonus_examples),**RULES)
        wallet = sessions[key]
        if self.path=='/demo/play':
            mode, bet = req['mode'], req['bet']
            if mode not in BOOKS or type(bet) is not int or bet not in LEVELS or wallet['active']:
                raise ValueError
            cost = bet*RULES['costs'][mode]
            if wallet['balance'] is not None and cost>wallet['balance']:
                raise ValueError
            limits = LIMITS[mode]
            book = BOOKS[mode][bisect_right(limits,randbelow(limits[-1]))]
            payout, remainder = divmod(book['payoutMultiplier']*bet,100)
            if remainder:
                raise ValueError
            if wallet['balance'] is not None:
                wallet['balance'] -= cost
            played = dict(**book,mode=mode,bet=bet,payout=payout,active=payout>0)
            # A miss still needs its events for playback, but is already closed.
            wallet['active'] = played if played['active'] else None
            return json.dumps(dict(balance=wallet['balance'],round=played)).encode()
        elif self.path=='/demo/lesson':
            if wallet['active']:
                raise ValueError
            config = dict(lesson=TUTORIAL,exampleAward=example_award,maximumAward=maximum_award,
                          featureReplay=example_feature,bonusExamples=bonus_examples)
        elif self.path=='/demo/end':
            if not wallet['active']:
                raise ValueError
            if wallet['balance'] is not None:
                wallet['balance'] += wallet['active']['payout']
            wallet['active'] = None
        elif self.path!='/demo/auth':
            raise ValueError
        return json.dumps(dict(**config,balance=wallet['balance'],round=wallet['active'])).encode()


if __name__=='__main__':
    import webbrowser
    if '--finite' in sys.argv:
        Handler.starting_balance = 1_000_000
    port = {None:5188,'v1':5189,'v2':5190,'v3':5191}[BALANCE_TRIAL]
    url = f'http://127.0.0.1:{port}'
    try:
        server = PreviewServer(('127.0.0.1',port),Handler)
    except OSError:
        if '--open' not in sys.argv:
            raise
        from urllib.request import urlopen
        with urlopen(url,timeout=3) as response:
            if b'Masque of Blood' not in response.read():
                raise
            if BALANCE_TRIAL and response.headers.get('X-Masque-Trial')!='balance-'+BALANCE_TRIAL:
                raise
            if not BALANCE_TRIAL and response.headers.get('X-Masque-Build')!='crown':
                raise
        webbrowser.open(url)
    else:
        print('Masque of Blood - Balance '+BALANCE_TRIAL if BALANCE_TRIAL else 'Masque of Blood -',url,flush=True)
        if '--open' in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
