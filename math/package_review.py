"""Export the current demo math. No art, wallet, node_modules or experiments."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT.parent / 'Masque-of-Blood-Math.zip'
FILES = """README.md pace.md generate.py review.py verify.py test_math.py test_pace.py
audit.py pace.py pricing.py stress.py tail_audit.py audit.json pricing.json stress.json
pace.json tail.json anticipation-example.json fixtures/rules.json fixtures/index.json
fixtures/tutorial.json wild_placement.py wild_placement.json""".split()

def package():
    for mode in json.loads((ROOT/'fixtures/index.json').read_text())['modes']:
        for key in ('events','weights'):
            FILES.append('fixtures/'+mode[key])
    report=json.loads((ROOT/'pricing.json').read_text())
    if report['generator_sha256']!=sha256((ROOT/'generate.py').read_bytes()).hexdigest():
        raise SystemExit('Outdated report. Run python math/pricing.py before packaging.')
    manifest=[]
    with ZipFile(OUTPUT.with_suffix('.tmp'), 'w', compression=ZIP_DEFLATED) as archive:
        for name in sorted(FILES):
            data=(ROOT/name).read_bytes()
            manifest.append(sha256(data).hexdigest()+'  '+name)
            archive.writestr('math/'+name,data)
        archive.writestr('math/SHA256SUMS','\n'.join(manifest)+'\n')
    OUTPUT.with_suffix('.tmp').replace(OUTPUT)
    print(OUTPUT, OUTPUT.stat().st_size, 'bytes')

if __name__=='__main__':
    package()
