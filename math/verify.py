"""Rebuild the math in a temporary folder and compare it to the review copy."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from compression import zstd

ROOT = Path(__file__).resolve().parent

def check_manifest():
    manifest=ROOT/'SHA256SUMS'
    if not manifest.exists():
        return
    for line in manifest.read_text(encoding='utf-8').splitlines():
        digest,name=line.split('  ',1)
        if hashlib.sha256((ROOT/name).read_bytes()).hexdigest()!=digest:
            raise SystemExit('File changed: '+name)
    print('All packaged file digests match.',flush=True)

def reproduce():
    import generate
    original=generate.OUT
    with TemporaryDirectory(prefix="masque-math-") as scratch:
        build=Path(scratch)
        generate.OUT=build/'fixtures'
        try:
            generate.generate()
        finally:
            generate.OUT=original
        files={p.relative_to(build) for p in build.rglob('*') if p.is_file()}
        expected={Path('fixtures')/p.name for p in original.iterdir() if p.is_file()}
        expected.add(Path('anticipation-example.json'))
        if files!=expected:
            raise SystemExit(f'Different file set: {files ^ expected}')
        for name in sorted(files):
            a,b=ROOT/name,build/name
            if name.suffix=='.zst':
                equal=zstd.decompress(a.read_bytes())==zstd.decompress(b.read_bytes())
            elif name.suffix=='.json':
                equal=json.loads(a.read_text())==json.loads(b.read_text())
            else:
                equal=a.read_text()==b.read_text()
            if not equal:
                raise SystemExit('Rebuild differs: '+str(name))
        print('Regenerated event streams, tickets, rules and examples match.',flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--rebuild',action='store_true',help='also regenerate in temporary storage')
    args=parser.parse_args()
    if sys.version_info[:2]!=(3,14) or not __debug__:
        raise SystemExit('Use Python 3.14 with assertions enabled.')
    check_manifest()
    for command in (['review.py','--draws','0'],['-m','unittest','test_math','test_pace']):
        subprocess.run([sys.executable,'-B',*command],check=True,cwd=ROOT)
    if args.rebuild:
        reproduce()
