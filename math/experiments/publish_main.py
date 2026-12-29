"""Build the main game from the frozen v3 control, with paired Wilds and new cap paths."""
from compression import zstd
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile, ZIP_DEFLATED
import json
import shutil
import unittest

import crown_rounds as crown
import balance_v3 as build
import integrity_v3
import paired
import wild_combos
import wild_diagnostics
from balance import digests, test_math, test_pace, stake_check
from wild_pool import g, paths

SOURCE=crown.SOURCE
MAIN=SOURCE.parents[2]/'main'
FIX=MAIN/'fixtures'


def replace(m,labels):
    name=m['name']
    src=SOURCE/m['events']
    books={}
    summary={}
    for label in labels:
        mode,i,*_=crown.PLANS[label]
        assert mode==name
        b=crown.generate(label,crown.design(label))
        test_math.Tests().replay(b,mode)
        books[i]=b
        hits=[e for e in b['events'] if e['type']=='winInfo']
        summary[label]=dict(mode=mode,id=i,awards=[h['amount'] for h in hits],
                            last=hits[-1]['wins'],prior=hits[-2]['total'])
    with zstd.open(src) as stream,zstd.open(FIX/m['events'],'wb') as output:
        for i,line in enumerate(stream):
            if i in books:
                old=json.loads(line)
                b=books[i]
                assert old['id']==i and old['payoutMultiplier']==b['payoutMultiplier']==g.CAP
                if name=='feature':
                    assert wild_combos.key(old)==wild_combos.key(b)
                else:
                    assert old['events'][0]==b['events'][0]
                    def position(book):
                        return next(e['position'] for e in book['events'] if e['type']=='wildLock')
                    assert position(old)==position(b)
                line=(json.dumps(b,separators=(',',':'))+'\n').encode()
            elif name!='feature':
                b=json.loads(line)
                if paired.propose(b,102030+i):
                    line=(json.dumps(b,separators=(',',':'))+'\n').encode()
            output.write(line)
    return summary


def main():
    if not __debug__:
        raise RuntimeError('Run with assertions enabled')
    ref=json.loads((SOURCE.parent/'results.json').read_text())
    assert digests(SOURCE)==ref['candidate_sha256']
    assert FIX.resolve()==MAIN.resolve()/'fixtures' and not MAIN.is_symlink()
    shutil.copytree(SOURCE,FIX,dirs_exist_ok=True)
    shutil.copyfile(SOURCE.parent/'anticipation-example.json',MAIN/'anticipation-example.json')
    modes=json.loads((FIX/'index.json').read_text())['modes']
    rules=json.loads((FIX/'rules.json').read_text())
    out=dict(control_sha256=ref['candidate_sha256'],modes={},replays={})
    with patch.dict(g.COSTS,rules['costs']),patch.object(test_math,'OUT',FIX):
        for m in modes:
            name=m['name']
            prior=ref['modes'][name]
            control=prior['candidate']
            labels=[tag for tag,item in crown.PLANS.items() if item[0]==name]
            if labels or name in ('base','enhancer','regular'):
                out['replays'].update(replace(m,labels))
                with patch.object(g,'OUT',FIX):
                    books,w=paths.read(name)
                candidate=build.v2.measure(name,books,w,control['sample']['seed'])
                for k in ('gross','weight','hit_pct','recovery_pct','sd_cost','cap_weight','routes','sample'):
                    assert candidate[k]==control[k],k
                summary={}
                for b,n in zip(books,w):
                    paired.audit(b,summary,n)
                out.setdefault('wilds',{})[name]=summary
                del books,w
                with patch.object(stake_check,'DATA',FIX):
                    audit=stake_check.audit(m)
                assert audit['distinct_cap_grids']==20 and audit['bands_2k_to_30k']==28
            else:
                candidate,audit=control,prior['audit']
            out['modes'][name]=dict(control=control,candidate=candidate,audit=audit)
        suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromModule(mod)
                                 for mod in (test_math,test_pace))
        tests=unittest.TextTestRunner().run(suite)
        assert tests.wasSuccessful()
        out['tests']=tests.testsRun
    out['candidate_sha256']=digests(FIX)
    assert {k for k,v in out['candidate_sha256'].items() if v!=out['control_sha256'][k]}=={
        'feature.jsonl.zst','super.jsonl.zst','base.jsonl.zst','enhancer.jsonl.zst','regular.jsonl.zst'}
    assert digests(SOURCE)==out['control_sha256']
    (MAIN/'results.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
    with patch.multiple(build,FIX=FIX,DEST=MAIN):
        integrity_v3.run()
    data=wild_diagnostics.collect(FIX,'super')
    (MAIN/'super_diagnostics.json').write_text(json.dumps(wild_diagnostics.metrics(data['super']),indent=2))
    export()


def export():
    assert digests(FIX)==json.loads((MAIN/'results.json').read_text())['candidate_sha256']
    files=['index.json']
    for mode in json.loads((FIX/'index.json').read_text())['modes']:
        files.extend([mode['weights'],mode['events']])
    archive=MAIN.parent.parent/'Masque-of-Blood-Main-Tables.zip'
    temp=archive.with_suffix('.tmp')
    with ZipFile(temp,'w',compression=ZIP_DEFLATED) as z:
        for f in files:
            z.write(FIX/f,f)
    with ZipFile(temp) as z:
        assert len(z.namelist())==13 and z.testzip() is None
        assert all(z.read(f)==(FIX/f).read_bytes() for f in files)
    temp.replace(archive)


if __name__=='__main__':
    main()
