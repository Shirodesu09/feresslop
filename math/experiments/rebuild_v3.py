"""Verify deterministic regeneration in a fresh temporary directory."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import json
import balance_v3 as build
import wild_pool
import wild_combos
import wild_fit


def generate(task):
    location,index=task
    wild_pool.CACHE=wild_combos.CACHE=Path(location)
    if isinstance(index,str):
        wild_combos.proposals(index)
    else:
        wild_pool.generate(index)


def main():
    if not __debug__:
        raise RuntimeError('Assertions required')
    published=json.loads((build.DEST/'results.json').read_text())
    with TemporaryDirectory(prefix='masque-verify-') as temp:
        root=Path(temp)
        cache=root/'raw'
        cache.mkdir()
        tasks=[(cache,i) for i in (*range(len(wild_pool.ROUTES)),'feature','extreme')]
        with ProcessPoolExecutor(max_workers=4) as executor:
            list(executor.map(generate,tasks))
        assert build.digests(cache)==published['proposal_sha256']
        print('All eight proposal sets matched',flush=True)
        dest=root/'balance_v3'
        with patch.multiple(build,ROOT=root,DEST=dest,FIX=dest/'fixtures',CACHE=cache), \
             patch.object(wild_fit,'CACHE',cache),patch.object(wild_combos,'CACHE',cache):
            build.main()
        assert build.digests(dest/'fixtures')==published['candidate_sha256']
        assert json.loads((dest/'results.json').read_text())==published
        print('Regenerated all v3 files and the results report exactly',flush=True)


if __name__=='__main__':
    main()
