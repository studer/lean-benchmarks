'use strict';
const el = id => document.getElementById(id);
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt = n => n == null ? '—' : n.toLocaleString('en-US');
const speed = g => g.speed?.toFixed(1) ?? '—';
function time(s) {
  if (s == null) return '—';
  const n = Math.round(s);
  const h = Math.floor(n / 3600);
  const m = Math.floor(n / 60) % 60;
  return (h ? h + 'h ' : '') + (h || m ? m + 'm ' : '') + n % 60 + 's';
}

for (const s of studies) el('study').add(new Option(s.label, s.id));
for (const engine of [...new Set(catalogue.map(g => g.engine))].sort()) el('engine').add(new Option(engine));
el('files').innerHTML = [...new Set(studies.flatMap(s => s.files))]
  .map(f => `<a href="${f}.csv" download>${f}.csv ↓</a>`).join('');

const selected = new Set();
const fields = ['query','study','engine','problem','sort'];
const filters = () => Object.fromEntries(fields.map(key => [key, el(key).value]));
const descending = key => ['speed','rate'].includes(key);
let visible, reverse;
function render() {
  const state = filters();
  visible = results({...state,reverse});
  const ids = new Set(visible.map(g => g.experiment.id));
  const single = ids.size === 1 ? visible[0].experiment : null;
  el('count').textContent = visible.length + (visible.length === 1 ? ' setup' : ' setups') +
    ' · ' + ids.size + (ids.size === 1 ? ' experiment' : ' experiments');
  el('context').textContent = single ? single.note :
    state.sort === 'default' ? 'Grouped by experiment. Select 2–4 setups to compare, or open a name for individual trials.' :
    'Budgets and trial counts vary. Filter by experiment before interpreting differences.';
  if (single?.id === 'main' && state.sort !== 'default') {
    el('context').textContent = 'Five seeds per problem. Timeouts cost the full hour. Median includes verified proofs only.';
  }
  el('empty').hidden = !!visible.length;
  el('export').disabled = !visible.length;
  const max = Math.max(...visible.map(g => g.total));
  el('rows').innerHTML = visible.map(g => {
    const r = g.runs[0];
    const note = r.n === 151 ? `Size 7 · ${time(r.seven)}` :
      g.experiment.id === 'magnitude' ? g.runs.map(t => '#' + t.n).join(', ') : '';
    const label = esc(g.model);
    return `<tr>
      <td><label><input type="checkbox" value="${g.id}" aria-label="Select ${label} (${g.experiment.label})"></label></td>
      <td><button class="name" data-open="${g.id}">${label}</button><small>${esc(g.engine)}</small></td>
      <td>${g.experiment.label}<small>${g.experiment.budget}</small></td>
      <td class="${g.rate === 1 ? 'pass' : 'warn'}">${g.verified}${note ? `<small>${note}</small>` : ''}</td>
      <td>${time(g.total)}${g.total ? `<div class="track"><i style="width:${100*g.total/max}%"></i></div>` : ''}</td>
      <td>${time(g.median)}</td><td>${speed(g)}</td>
      <td><button class="more" data-open="${g.id}" aria-label="Trials for ${label}">›</button></td>
    </tr>`;
  }).join('');
  for (const btn of document.querySelectorAll('[data-sort]')) {
    const active = btn.dataset.sort === state.sort;
    btn.parentNode.setAttribute('aria-sort',active ? state.sort === 'default' ? 'other' : reverse ? 'descending' : 'ascending' : 'none');
  }
  syncSelection();
  const params = new URLSearchParams();
  for (const key of fields) if (state[key] && state[key] !== 'default') params.set(key,state[key]);
  if (reverse !== descending(state.sort)) params.set('flip','1');
  if (location.protocol !== 'file:') history.replaceState(null,'',location.pathname + (params.size ? '?' + params : '') + location.hash);
}
function syncSelection() {
  for (const box of el('rows').querySelectorAll('input')) {
    box.checked = selected.has(box.value);
    box.disabled = !box.checked && selected.size >= 4;
    box.closest('tr').classList.toggle('checked',box.checked);
  }
  el('number').textContent = selected.size;
  el('compare').disabled = selected.size < 2;
  el('selection').hidden = !selected.size;
  el('selection').querySelector('span').textContent = selected.size === 1 ? 'Select another setup to compare' :
    `${selected.size} of 4 selected${selected.size === 4 ? ' · limit reached' : ''}`;
}
el('rows').onchange = e => {
  const box = e.target;
  if (box.checked) selected.add(box.value);
  else selected.delete(box.value);
  syncSelection();
};
el('clear').onclick = () => { selected.clear(); syncSelection(); };
el('filters').onsubmit = e => e.preventDefault();
el('filters').oninput = e => {
  if (e.target.id === 'sort') reverse = descending(e.target.value);
  if (e.target.id === 'problem') {
    for (const g of catalogue) if (selected.has(g.id) && !summarize(g,e.target.value)) selected.delete(g.id);
  }
  render();
};
el('reset').onclick = el('again').onclick = () => {
  el('filters').reset();
  reverse = false;
  selected.clear();
  render();
};
for (const button of document.querySelectorAll('[data-sort]')) {
  button.onclick = () => {
    const key = button.dataset.sort;
    reverse = el('sort').value === key && key !== 'default' ? !reverse : descending(key);
    el('sort').value = key;
    render();
  };
}

function table(head, body, best = new Map()) {
  return `<div class="scroll" tabindex="0"><table><thead><tr>${head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${body.map(row => '<tr>' + row.map((x,i) => i ? `<td${best.get(row) === i ? ' class="best"' : ''}>${esc(x)}</td>` : `<th scope="row">${esc(x)}</th>`).join('') + '</tr>').join('')}</tbody></table></div>`;
}
const metrics = {
  total: ['Total time', time],
  median: ['Median verified time', time],
  rate: ['Verification rate', n => +(100*n).toFixed(1) + '%'],
  speed: ['Throughput', n => n.toFixed(1) + ' tok/s'],
  checks: ['Lean checks', fmt],
  seven: ['Time to size 7', time]
};
function charts(groups, labels, matched, field) {
  const breakdown = chartData(groups);
  const format = metrics[field][1];
  const value = g => field === 'seven' ? g?.runs[0].seven : g?.[field];
  const scale = list => field === 'rate' ? 1 : Math.max(1,...list.map(g => value(g) ?? 0));
  const fastest = matched && field === 'total' && groups.every(g => g.rate === 1)
    ? Math.min(...groups.map(g => g.total)) : null;
  function bars(list, max, overview) {
    return list.map((g,i) => {
      const n = value(g);
      const letter = String.fromCharCode(65+i);
      const gap = fastest != null && Math.round(n-fastest) > 0 ? `+${time(n-fastest)}` : '';
      const status = !g ? 'No run' : g.rate == null ? g.verified :
        g.verified + ' verified' + (g.runs.some(r => r.status === 'Timeout') ? ' · timeout' : '');
      const note = overview || (g && g.rate !== 1 && field !== 'rate') ? status : '';
      const detail = !overview && g?.runs.length === 1 && g.rate === 0 ? g.runs[0].status : note;
      return `<div class="series">
        <span class="key" aria-hidden="true">${letter}</span>
        <div class="${overview ? 'model' : 'sr'}">${esc(labels[i])}${overview ? `<small>${esc(note)}</small>` : ''}</div>
        <div class="rail" aria-hidden="true">${n == null ? '' : `<i style="width:${100*n/max}%"></i>`}</div>
        <div class="value">${n == null ? (g ? '—' : 'No run') : format(n)}
          ${gap ? `<small>${gap}</small>` : !overview && g && detail ? `<small>${esc(detail)}</small>` : ''}
        </div>
      </div>`;
    }).join('');
  }
  const max = scale(breakdown.flatMap(item => item.values));
  const caption = fastest != null ? 'Gaps are relative to the shortest total.' :
    field === 'median' ? 'Only verified attempts enter the median.' :
    field === 'seven' ? 'Size 7 is an intermediate milestone. A dash means no proof was recorded.' :
    field === 'total' ? 'Totals include elapsed time for unsuccessful attempts.' : '';
  return `<div class="overview">${bars(groups,scale(groups),true)}</div>
    ${caption ? `<small>${caption}</small>` : ''}
    ${breakdown.length ? `<div class="breakdown">${breakdown.map(b =>
      `<section><h3>${b.label}</h3>${bars(b.values,max,false)}</section>`).join('')}</div>` : ''}`;
}
function showComparison(groups) {
  const same = groups.every(g => g.experiment.id === groups[0].experiment.id);
  const keys = g => g.runs.map(r => `#${r.n} · ${r.seed ?? '—'}`);
  const all = [...new Set(groups.flatMap(keys))].sort((a,b) => a.localeCompare(b,'en',{numeric:true}));
  const matched = same && groups.every(g => g.runs.length === all.length && g.rate != null);
  const labels = groups.map(g => g.model + (same ? '' : ' · ' + g.experiment.label));
  const graph = groups.every(g => g.runs[0].n === 151);
  const options = Object.keys(metrics).filter(field => field !== 'seven' || graph);
  const task = el('problem').value ? ' · #' + el('problem').value : '';
  show('Compare setups' + task,`<div class="tools">
    <div role="group" aria-label="Comparison view">
      <button id="plot" aria-pressed="true">Charts</button>
      <button id="data" aria-pressed="false">Table</button>
    </div>
    <select id="metric" aria-label="Chart metric">${options.map(k =>
      `<option value="${k}">${metrics[k][0]}</option>`).join('')}</select>
    </div>
    ${matched ? `<p>${groups[0].experiment.note}</p>` :
      '<p class="warn">Experiments, task coverage or run lengths differ. Check budgets and trial counts before comparing totals. A dash means no measurement.</p>'}
    <div id="plots"></div>
    <div id="numbers" hidden>${comparisonTable(groups,labels,matched,keys,all)}</div>`);
  const metric = el('metric');
  if (graph && groups.some(g => g.runs[0].seven != null)) metric.value = 'seven';
  metric.onchange = () => { el('plots').innerHTML = charts(groups,labels,matched,metric.value); };
  metric.onchange();
  for (const button of [el('plot'),el('data')]) button.onclick = () => {
    const plot = button.id === 'plot';
    el('plot').setAttribute('aria-pressed',plot);
    el('data').setAttribute('aria-pressed',!plot);
    el('plots').hidden = metric.hidden = !plot;
    el('numbers').hidden = plot;
  };
}
function comparisonTable(groups,labels,matched,keys,all) {
  const rows = [];
  const best = new Map();
  const metric = (label,fn) => rows.push([label,...groups.map(fn)]);
  function timing(label, attempts) {
    const times = attempts.map(runs => runs.reduce((sum,r) => sum + r.sec,0));
    const row = [label, ...times.map(time)];
    if (attempts.every(runs => runs.every(r => r.status === 'Verified'))) {
      const min = Math.min(...times.map(Math.round));
      if (times.filter(t => Math.round(t) === min).length === 1) {
        best.set(row,1 + times.findIndex(t => Math.round(t) === min));
      }
    }
    rows.push(row);
  }
  metric('Engine',g => g.engine);
  metric('Budget',g => g.experiment.budget);
  metric('Verified',g => g.verified);
  if (matched) timing('Total time',groups.map(g => g.runs));
  else metric('Total time',g => time(g.total));
  metric('Median verified',g => time(g.median));
  metric('Wall tok/s',speed);
  metric('Output tokens',g => fmt(g.tokens));
  metric('Lean checks',g => fmt(g.checks));
  if (groups.some(g => g.runs[0].n === 151)) {
    metric('Size 7',g => time(g.runs[0].seven));
    metric('Restarts',g => fmt(g.runs[0].recoveries));
  }
  if (groups.some(g => g.runs[0].system)) {
    metric('Edit calls',g => fmt(g.runs[0].edit_calls));
    metric('Full calls',g => fmt(g.runs[0].full_calls));
    metric('Critic reviews',g => fmt(g.runs[0].critic_reviews));
  }
  if (matched) {
    const problems = new Set(groups[0].runs.map(r => r.n));
    const seeds = new Set(groups[0].runs.map(r => r.seed));
    if (problems.size > 1 && seeds.size > 1) {
      for (const n of [...problems].sort((a,b) => a-b)) {
        timing('#' + n + ' total',groups.map(g => g.runs.filter(r => r.n === n)));
      }
      for (const seed of [...seeds].sort()) {
        timing('Seed ' + seed,groups.map(g => g.runs.filter(r => r.seed === seed)));
      }
    }
  }
  for (const key of all) metric(key,g => {
    const r = g.runs[keys(g).indexOf(key)];
    return !r ? '—' : r.status === 'Verified' ? time(r.sec) : r.status + (r.sec ? ' · ' + time(r.sec) : '');
  });
  return (best.size ? '<p>Green marks the shortest total when every attempt was verified.</p>' : '') +
    table(['Metric / task · seed', ...labels],rows,best);
}
function details(g) {
  const r = g.runs[0];
  const data = g.runs.slice().sort((a,b) => a.n-b.n || a.seed-b.seed).map(t =>
    ['#'+t.n, t.seed ?? '—', t.status, time(t.sec), fmt(t.tokens), fmt(t.checks)]);
  const info = [g.experiment.label, g.engine];
  if (r.cc) info.push(`${r.cc} worker${r.cc === 1 ? '' : 's'}`, r.effort + ' effort', fmt(r.limit) + ' token limit');
  if (r.n === 151) info.push('Size 6 ' + time(r.six), 'Size 7 ' + time(r.seven));
  if (g.speed != null) info.push(speed(g) + ' wall tok/s', 'Median ' + time(g.median));
  if (r.recoveries != null) info.push(r.recoveries + ' restarts');
  if (r.charged != null) info.push(fmt(r.charged) + ' charged tokens',fmt(r.uncertain)+' uncertain');
  if (r.system) info.push(r.edit_calls + ' edits',r.full_calls + ' full calls', r.critic_reviews + ' reviews');
  const probe = g.runs.find(t => t.tool != null);
  if (probe) info.push('#83 tool ' + (probe.tool?'passed':'failed'), 'marker ' + (probe.marker?'present':'absent'),
    probe.history_reasoning + ' reasoning fields', probe.history_tools + ' tool results');
  return `<p>${esc(info.join(' · '))}</p><p>${g.experiment.note}</p>` +
    table(['Problem','Seed','Outcome','Time','Tokens','Checks'],data) +
    `<p>${g.experiment.files.map(f => `<a href="${f}.csv" download>${f}.csv ↓</a>`).join(' · ')}</p>`;
}
function show(title,html) {
  el('viewTitle').textContent = title;
  el('content').innerHTML = html;
  el('viewer').showModal();
  el('viewer').scrollTop = 0;
}
el('compare').onclick = () => {
  const groups = [...selected].map(id => summarize(catalogue.find(g => g.id === id),el('problem').value));
  showComparison(groups);
};
el('rows').onclick = e => {
  const g = visible.find(item => item.id === e.target.dataset.open);
  if (g) show(g.model,details(g));
};
el('close').onclick = () => el('viewer').close();
el('export').onclick = () => {
  const rows = [['Model','Engine','Experiment','Budget','Problems','Verified','Total seconds','Median seconds','Wall tok/s','Output tokens','Checks','Size 7 seconds']];
  for (const g of visible) rows.push([g.model,g.engine,g.experiment.label,g.experiment.budget,
    [...new Set(g.runs.map(r => r.n))].join(' '),g.verified,g.total,g.median,g.speed,g.tokens,g.checks,g.runs[0].seven]);
  const csv = rows.map(row => row.map(x => '"' + String(x ?? '').replaceAll('"','""') + '"').join(',')).join('\r\n');
  const link = document.createElement('a');
  link.download = 'lean-results.csv';
  link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
};

// Preserve published links into the old long-form report.
const hash = location.hash.slice(1);
if (['nanoattention','sources','learned'].includes(hash)) el(hash).open = true;
const legacy = {nano:'nano-suite','same-seeds':'matched',hybridtable:'hybrid151'};
const target = legacy[hash] || hash;
const params = new URLSearchParams(location.search);
if (studies.some(s => s.id === target)) {
  el('study').value = target;
  if (hash === 'nano') el('problem').value = '83';
  if (location.protocol !== 'file:') history.replaceState(null,'',location.pathname + '#results');
  el('results').scrollIntoView();
}
for (const key of fields) {
  const field = el(key);
  if (params.has(key) && (!field.options || [...field.options].some(o => o.value === params.get(key)))) field.value = params.get(key);
}
reverse = descending(el('sort').value) !== params.has('flip');
render();
