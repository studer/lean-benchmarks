"""Check trial identity and rebuild the static tables from the CSVs."""
import csv, hashlib, json
from pathlib import Path
d=Path(__file__).resolve().parent/'docs'
tasks=json.loads((d/'tasks.json').read_text())
for name in ['trials','strategies']:
    with (d/(name+'.csv')).open() as f:
        rows=list(csv.DictReader(f))
    for row in rows:
        for key in row.keys()-{'model','engine','effort','status','arm','budget','target'}:
            value=row[key]
            row[key]=json.loads(value.lower()) if value else None
    if name=='trials':
        assert len(rows)==len({(r['model'],r['seed'],r['n']) for r in rows})==120
        assert sum(r['status']=='Verified' for r in rows)==118
        assert all(0<r['sec']<=3600 and r['n'] in (1,30,83) for r in rows)
    else:
        assert len(rows)==len({(r['budget'],r['arm']) for r in rows})
        for row in rows:
            assert row['target']==hashlib.sha256(tasks['151-restricted'].encode()).hexdigest()
            assert row['seconds']<=dict(zip(['300k','2h'],[3600,7200]))[row['budget']]
    (d/(name+'.js')).write_text('const '+name+'='+json.dumps(rows,indent=1)+';\n')
