"""Validate the benchmark CSVs and rebuild the offline dashboard tables."""
import csv
import hashlib
import json
from pathlib import Path

DOCS = Path(__file__).resolve().parent / 'docs'
TEXT = {'model', 'engine', 'effort', 'status', 'arm', 'budget', 'target',
        'family', 'agent', 'size8', 'system', 'run_status'}


def read(stem):
    with (DOCS / f'{stem}.csv').open(encoding='utf-8', newline='') as f:
        rows = list(csv.DictReader(f))
    for row in rows:
        for key in row.keys() - TEXT:
            value = row[key]
            row[key] = json.loads(value.lower()) if value else None
    return rows


def unique(rows, *keys):
    assert rows and len(rows) == len({tuple(r[k] for k in keys) for r in rows}), keys


def write(name, rows, *, filename=None, indent=None):
    data = json.dumps(rows, indent=indent, allow_nan=False)
    (DOCS / f'{filename or name}.js').write_text(f'const {name}={data};\n', encoding='utf-8')


def check_runs(rows):
    for r in rows:
        assert r['n'] in (83, 30, 1) and r['tokens'] > 0 and r['checks'] > 0
        cap = 900 if r['n'] == 83 else 3600
        assert 0 < r['sec'] <= cap
        assert r['status'] == 'Verified' or (r['status'] == 'Timeout' and r['sec'] == cap)


trials = read('trials')
unique(trials, 'model', 'seed', 'n')
assert len(trials) == 120 and sum(r['status'] == 'Verified' for r in trials) == 118
assert all(0 < r['sec'] <= 3600 and r['n'] in (1, 30, 83) for r in trials)
write('trials', trials, indent=1)

tasks = json.loads((DOCS / 'tasks.json').read_text(encoding='utf-8'))
target = hashlib.sha256(tasks['151-restricted'].encode()).hexdigest()
strategies = read('strategies')
unique(strategies, 'budget', 'arm')
for r in strategies:
    assert r['target'] == target
    assert 0 < r['seconds'] <= {'300k': 3600, '2h': 7200}[r['budget']]
write('strategies', strategies, indent=1)

nano = read('nano')
unique(nano, 'model')
assert len(nano) == 13
for r in nano:
    assert r['status'] in ('Verified', 'Timeout', 'Blocked')
    if r['status'] == 'Blocked':
        assert r['sec'] is None
    else:
        assert 0 < r['sec'] <= 900 and r['checks'] > 0 and r['tokens'] > 0 and r['tool']
write('nano', nano, indent=1)

for source, filename, name in [
    ('nano-suite', 'suite', 'suite'),
    ('matched', 'matched', 'paired193'),
    ('muse-suite', 'muse-suite', 'muse193'),
    ('thinkingless', 'think193', 'think193'),
]:
    rows = read(source)
    unique(rows, 'model', 'n')
    check_runs(rows)
    if name == 'suite':
        assert len(rows) <= 36 and sum(r['n'] == 83 for r in rows) == 12
    write(name, rows, filename=filename, indent=1 if name == 'suite' else None)

five = read('five')
unique(five, 'family', 'seed', 'n')
check_runs(five)
assert len(five) == 30 and len({(r['seed'], r['n']) for r in five}) == 15
assert len({r['family'] for r in five}) == 2
write('five', five)

for stem, name, label in [('magnitude', 'mag059', 'model'), ('pi', 'agentTrials', 'agent')]:
    rows = read(stem)
    unique(rows, label, 'n')
    check_runs(rows)
    fields = [label, 'n', 'status', 'sec', 'tokens', 'checks', 'wall_tok_s']
    write(name, [[r[k] for k in fields] for r in rows], filename=stem)

hybrid = read('hybrid151')
unique(hybrid, 'model')
fields = ['model', 'size8', 'seconds', 'size6_seconds', 'size7_seconds',
          'checks', 'tokens', 'wall_tok_s', 'recoveries']
write('hybridRows', [[r[k] for k in fields] for r in hybrid], filename='hybrid151')

repair = read('hybrid151-comparison')
unique(repair, 'model', 'system')
assert len(repair) == 2 and len({(r['model'], r['seconds']) for r in repair}) == 1
assert all(isinstance(r['size8_verified'], bool) for r in repair)
write('repairRows', repair, filename='hybrid151-comparison')
