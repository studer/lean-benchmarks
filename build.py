"""Check trial identity and rebuild the static tables from the CSVs."""
import csv, hashlib, json
from pathlib import Path
d=Path(__file__).resolve().parent/'docs'
tasks=json.loads((d/'tasks.json').read_text())
for name in ['trials','strategies','nano','suite']:
    with (d/('nano-suite.csv' if name=='suite' else name+'.csv')).open() as f:
        rows=list(csv.DictReader(f))
    for row in rows:
        for key in row.keys()-{'model','engine','effort','status','arm','budget','target'}:
            value=row[key]
            row[key]=json.loads(value.lower()) if value else None
    if name=='trials':
        assert len(rows)==len({(r['model'],r['seed'],r['n']) for r in rows})==120
        assert sum(r['status']=='Verified' for r in rows)==118
        assert all(0<r['sec']<=3600 and r['n'] in (1,30,83) for r in rows)
    elif name=='suite':
        assert len(rows)==len({(r['model'],r['n']) for r in rows})<=36
        assert sum(r['n']==83 for r in rows)==12
        for r in rows:
            assert r['n'] in (83,30,1) and r['tokens']>0 and r['checks']>0
            assert 0<r['sec']<=(900 if r['n']==83 else 3600)
            assert r['status']=='Verified' or (r['status']=='Timeout' and r['sec']==3600)
    elif name=='nano':
        assert len(rows)==len({r['model'] for r in rows})==13
        for r in rows:
            assert r['status'] in ('Verified','Timeout','Blocked')
            if r['status']=='Blocked':
                assert r['sec'] is None
            else:
                assert 0<r['sec']<=900 and r['checks']>0 and r['tokens']>0 and r['tool']
    else:
        assert len(rows)==len({(r['budget'],r['arm']) for r in rows})
        for row in rows:
            assert row['target']==hashlib.sha256(tasks['151-restricted'].encode()).hexdigest()
            assert row['seconds']<=dict(zip(['300k','2h'],[3600,7200]))[row['budget']]
    (d/(name+'.js')).write_text('const '+name+'='+json.dumps(rows,indent=1)+';\n')
