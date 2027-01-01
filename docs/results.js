// Keep the source files intact. Group runs only within a specific experiment.
const splash = 'Splash 1.9.3';
const shortCap = '15 min for #83, 1 hour for #1 and #30.';
const studies = [];
function study(id, label, budget, note, files, runs) {
  const groups = new Map();
  for (const run of runs) {
    const key = JSON.stringify([run.model, run.engine]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(run);
  }
  const experiment = {id, label, budget, note, files, order: studies.length};
  studies.push({...experiment, groups: [...groups.values()].map((items, i) => ({
    id: id + '-' + i, experiment, model: items[0].model, engine: items[0].engine, items
  }))});
}

study('main', 'Main benchmark', '5 seeds · 1 h/task',
  'Five seeds per problem, one hour per attempt. Ranked by proofs verified, then total time including timeouts.',
  ['trials'], trials);

// The five-seed study supplies the third finalist on the four shared fresh seeds.
const fresh = paired193.map(r => {
  const [name, seed] = r.model.split(' · ');
  const model = name.startsWith('Unsloth') ? 'Mistral UD-IQ3_XXS' : 'Muse EfficientThink Q4';
  return {...r, model, seed: Number(seed), engine: splash};
});
const families = five.map(r => ({...r, model: r.family + ' UD-IQ3_XXS', engine: splash}));
study('matched', 'Shared seeds', '4 seeds · 15–60 min',
  'Three finalists on the same four fresh seeds. Excludes selection seed 110000. ' + shortCap,
  ['matched','five'], fresh.concat(families.filter(r => r.family === 'Muse' && r.seed !== 110000)));
study('five', 'Muse vs Mistral', '5 seeds · 15–60 min',
  'Two Unsloth UD-IQ3_XXS checkpoints. Includes selection seed 110000 and the four shared seeds. ' + shortCap,
  ['five'], families);

function screen(rows, prefix) {
  return rows.map(r => ({...r, engine:splash, seed:110000, model:prefix + r.model}));
}
// Enrich the #83 trials with tool probes without counting them twice.
const nanoRuns = suite.map(r => r.n === 83 ? {...nano.find(x => x.model === r.model), ...r} : r);
for (const r of nano.filter(x => x.status === 'Blocked')) nanoRuns.push({...r, n:83});
study('nano-suite', 'Mistral 5 Nano', '1 seed · 15–60 min',
  'NemoChonk Nano with DFlash2. The #83 probe is included once. A blocked checkpoint failed to load. ' + shortCap,
  ['nano-suite','nano'], screen(nanoRuns, 'Mistral Nano '));
study('muse-suite', 'Muse Glimmer 1.5', '1 seed · 15–60 min',
  'Thirteen GGUF checkpoints with two Maki workers at high effort. ' + shortCap,
  ['muse-suite'], screen(muse193, 'Muse '));
study('thinkingless', 'Muse Thinkingless', '1 seed · 15–60 min',
  'Ash-Eriga’s modified Muse Glimmer 1.5 with DFlash2, two Maki workers and high effort. ' + shortCap,
  ['thinkingless'], screen(think193, 'Muse Thinkingless '));

function unpack(rows, engine, prefix) {
  return rows.map(([name,n,status,sec,tokens,checks]) =>
    ({model:prefix + name, engine, seed:110000, n,status,sec,tokens,checks}));
}
study('pi-comparison', 'Agent comparison', '1 seed · 15–60 min',
  'Maki 0.8.3 and Pi 1.12.0 with pi-lean4 0.1.2. Both use Muse UD-IQ3_XXS and the same Lean judge. ' + shortCap,
  ['pi'], unpack(agentTrials, splash, 'Muse UD-IQ3_XXS · '));
study('magnitude', 'Magnitude', 'Partial · 15–60 min',
  'Only recorded tasks are shown. EQ2 and EQ3 ran #83 only. EQ4 also ran #30. ' + shortCap,
  ['magnitude'], unpack(mag059, 'Magnitude 0.3.59', 'Muse Glimmer 1.5 '));

for (const budget of ['300k','2h']) {
  const capped = budget === '300k';
  study(capped ? 'arms' : 'retries', 'Strategies · ' + budget, capped ? '#151 · 300k tokens' : '#151 · 2 hours',
    'Muse EfficientThink Q4. Size 8 required. Size 7 is a milestone. ' +
    (capped ? '300,000 charged tokens across workers, up to one hour.' : 'Two hours per strategy.'),
    ['strategies'], strategies.filter(r => r.budget === budget).map(r => ({
      ...r, model:'Muse EfficientThink Q4 · ' + r.arm, engine:'Splash 1.9.2', n:151,
      sec:r.seconds, tokens:r.output, status:r.verified ? 'Verified' : 'Unsolved'
    })));
}
study('hybrid151', 'Hybrid 2.1', '#151 · 2 hours',
  'One trial per model. Only size 8 solves the target. Automatic restarts kept the original deadline. Interpret restarted trials cautiously.',
  ['hybrid151'], hybridRows.map(([model,status,sec,six,seven,checks,tokens,,recoveries]) =>
    ({model,status,sec,six,seven,checks,tokens,recoveries,engine:splash,n:151,seed:110000})));
study('repairtable', 'Guided repairs', '#151 · 63 min 18 s',
  'The repair run stopped early. The original run is truncated to the same window. Neither window counts as a full attempt.',
  ['hybrid151-comparison'], repairRows.map(r => ({
    ...r, model:r.model + ' · ' + r.system, engine:splash, n:151, seed:110000,
    status:r.run_status, sec:r.seconds, seven:r.size7_seconds, six:r.size6_seconds
  })));

const catalogue = studies.flatMap(s => s.groups);
function summarize(group, problem) {
  const runs = group.items.filter(r => !problem || r.n === Number(problem));
  if (!runs.length) return null;
  const first = runs[0];
  const blocked = first.status === 'Blocked';
  const partial = !!first.run_status;
  const times = runs.filter(r => r.status === 'Verified').map(r => r.sec).sort((a,b) => a-b);
  const sum = key => blocked ? null : runs.reduce((n,r) => n + r[key], 0);
  const total = sum('sec');
  const tokens = sum('tokens');
  const middle = times.length / 2;
  const median = times.length ? (times[Math.floor(middle)] + times[Math.ceil(middle)-1]) / 2 : null;
  const verified = blocked || partial ? first.status : times.length + ' / ' + runs.length;
  return {...group, runs, verified, total, median, tokens, checks:sum('checks'),
    speed:total ? tokens/total : null, rate:blocked || partial ? null : times.length/runs.length};
}

function orderBy(key, reverse) {
  return (a,b) => {
    if (key === 'default') {
      const studyOrder = a.experiment.order - b.experiment.order;
      if (studyOrder) return studyOrder;
      if (a.runs[0].n === 151) return (a.runs[0].seven ?? Infinity) - (b.runs[0].seven ?? Infinity) || 0;
      if (a.runs.length !== b.runs.length) return b.runs.length - a.runs.length;
      return (b.rate ?? -1) - (a.rate ?? -1) || a.total - b.total;
    }
    if (a[key] == null || b[key] == null) return Number(a[key] == null) - Number(b[key] == null);
    const diff = key === 'model' ? a.model.localeCompare(b.model) : a[key] - b[key];
    return diff * (reverse ? -1 : 1);
  };
}

function results({query, study, engine, problem, sort, reverse}) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return catalogue.filter(g => (!study || g.experiment.id === study) && (!engine || g.engine === engine))
    .map(g => summarize(g, problem)).filter(g => {
      if (!g) return false;
      const text = [g.model, g.engine, g.experiment.label, g.experiment.budget,
        ...g.runs.map(r => '#' + r.n + ' ' + r.status)].join(' ').toLowerCase();
      return words.every(w => text.includes(w));
    }).sort(orderBy(sort, reverse));
}

function chartData(groups) {
  const problems = [...new Set(groups.flatMap(g => g.runs.map(r => r.n)))].sort((a,b) => a-b);
  const bySeed = problems.length === 1;
  const key = r => bySeed ? r.seed : r.n;
  const keys = bySeed ? [...new Set(groups.flatMap(g => g.runs.map(key)))].filter(Boolean).sort((a,b) => a-b) : problems;
  if (keys.length < 2) return [];
  return keys.map(k => ({
    label: bySeed ? 'Seed ' + k : 'Erdős #' + k,
    values: groups.map(g => summarize({...g, items:g.runs.filter(r => key(r) === k)}))
  }));
}
