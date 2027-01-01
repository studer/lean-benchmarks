// Run with Node. Use the same generated data and ordering as the offline site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(__dirname + '/docs/' + path, 'utf8');
const context = vm.createContext({});
for (const [,url] of read('index.html').matchAll(/<script src="([^"]+)"/g)) {
  const src = url.split('?')[0];
  if (src === 'app.js') break;
  vm.runInContext(read(src), context, {filename:src});
}
const {results,studies} = vm.runInContext('({results,studies})', context);
const search = options => results({query:'', sort:'default', ...options});
const main = search({study:'main'});
assert.equal(main.length,8);
assert.equal(main.flatMap(g => g.runs).length,120);
assert.equal(main.flatMap(g => g.runs).filter(r => r.status === 'Verified').length,118);
assert.equal(Math.round(main[0].total),8321);
assert.equal(main[0].verified,'15 / 15');
assert.equal(search({study:'main',problem:'83',query:'KLDQ'})[0].runs.length,5);
assert.equal(search({query:'iq3_xxs',engine:'Splash 1.9.3',problem:'30'}).length,10);
assert.equal(search({query:'no such model'}).length,0);
const shared = search({study:'matched'});
assert.deepEqual(Array.from(shared,g => Math.round(g.total)),[6229,6444,7319]);
assert.ok(shared.every(g => g.verified === '12 / 12' && g.runs.every(r => r.seed !== 110000)));
const screen = search({study:'nano-suite',problem:83});
assert.equal(screen.filter(g => g.runs[0].tool).length,12);
assert.equal(screen.find(g => g.verified === 'Blocked').total,null);
assert.ok(search({problem:'151'}).every(g => g.median === null));
assert.ok(search({study:'repairtable'}).every(g => g.rate === null));
assert.equal(search({study:'arms'}).length,5);
assert.equal(search({study:'retries'}).length,3);
for (const g of search({})) {
  assert.equal(g.runs.length,new Set(g.runs.map(r => [r.n,r.seed].join('/'))).size);
  if (g.total !== null) assert.ok(g.total > 0 && g.speed > 0 && g.checks > 0);
}
for (const field of ['median','total','speed','rate']) {
  const sorted = search({sort:field}).map(g => g[field] ?? Infinity);
  assert.ok(sorted.every((n,i) => !i || n >= sorted[i-1]));
}
console.log('Checked',search({}).length,'setups across',studies.length,'experiments.');

const chartData = vm.runInContext('chartData', context);
const tasks = chartData(main);
assert.deepEqual(Array.from(tasks,t => t.label), ['Erdős #1','Erdős #30','Erdős #83']);
main.forEach((g,i) => assert.ok(Math.abs(g.total - tasks.reduce((sum,t) => sum + t.values[i].total,0)) < 1e-6));
const seeds = chartData(search({study:'main',problem:30}));
assert.equal(seeds.length,5);
assert.ok(seeds.every(s => s.values.every(g => g.runs.length === 1 && g.runs[0].n === 30)));
const sparse = chartData(search({study:'magnitude'}));
assert.equal(sparse[0].values.filter(v => v === null).length,2);
assert.equal(chartData(search({study:'arms'})).length,0);
