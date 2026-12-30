const $=id=>document.getElementById(id)
const fmt=t=>t==null?'—':[Math.floor(Math.round(t)/60),String(Math.round(t)%60).padStart(2,'0')].join(':')
function table(id,heads,rows,times){
 const el=$(id)
 el.replaceChildren()
 const h=el.createTHead().insertRow(), body=el.createTBody()
 function draw(){
  body.replaceChildren()
  rows.forEach(row=>{
   const tr=body.insertRow()
   row.forEach((x,i)=>tr.insertCell().textContent=times.includes(i)?fmt(x):x)
  })
 }
 heads.forEach((name,i)=>{
  const th=document.createElement('th'), b=document.createElement('button')
  b.textContent=name
  b.onclick=()=>{
   const asc=th.getAttribute('aria-sort')!=='ascending'
   for(const t of h.cells){t.removeAttribute('aria-sort');t.firstChild.textContent=heads[t.cellIndex]}
   th.setAttribute('aria-sort',asc?'ascending':'descending')
   b.textContent+=asc?' ↑':' ↓'
   rows.sort((a,c)=>a[i]==null?Number(c[i]!=null):c[i]==null?-1:(asc?1:-1)*(typeof a[i]==='number'?a[i]-c[i]:String(a[i]).localeCompare(String(c[i]),'en',{numeric:true})))
   draw()
  }
  h.append(th);th.append(b)
 })
 draw()
}
for(const e of new Set(trials.map(t=>t.engine)))$('engine').add(new Option(e,e))
function render(){
 const selected=trials.filter(t=>(!$('problem').value||t.n==$('problem').value)&&(!$('engine').value||t.engine==$('engine').value)&&t.model.toLowerCase().includes($('model').value.trim().toLowerCase()))
 const wins=t=>t.status==='Verified'
 $('summary').textContent=selected.filter(wins).length+' verified / '+selected.length+' trials'
 const rows=Array.from(new Set(selected.map(t=>t.model)),m=>{
  const g=selected.filter(t=>t.model===m),t=g[0],sum=k=>g.reduce((s,x)=>s+x[k],0)
  const a=g.filter(wins).map(x=>x.sec).sort((x,y)=>x-y),n=a.length
  return [m,t.engine,n+'/'+g.length,t.effort,t.cc,n?(a[(n-1)>>1]+a[n>>1])/2:null,sum('sec'),Math.round(sum('tokens')/sum('sec')*10)/10]
 }).sort((a,b)=>parseInt(b[2])-parseInt(a[2])||a[6]-b[6])
 table('board',['Model','Engine','Verified','Effort','Workers','Median','Total','Wall tok/s'],rows,[5,6])
 table('detail',['Model','Problem','Result','Seed','Time','Output','Checks'],selected.map(t=>[t.model,t.n,t.status,t.seed,t.sec,t.tokens,t.checks]),[4])
}
for(const id of ['problem','engine','model'])$(id).oninput=render
$('reset').onclick=()=>{for(const id of ['problem','engine','model'])$(id).value='';render()}
render()
table('arms',['Strategy','Budget','Size 8','Size 7','Elapsed','Wall tok/s','Checks'],strategies.map(x=>[x.arm,x.budget,x.verified?'Verified':'Unsolved',x.seven,x.seconds,x.tok_s,x.checks]),[3,4])
function showNano(){
 const rows=nano.filter(r=>r.model.toLowerCase().includes($('quant').value.trim().toLowerCase()))
 table('nanoTable',['Checkpoint','Result','Time','Wall tok/s','Checks','Tool test','Template marker'],rows.map(r=>[r.model,r.status,r.sec,r.sec?Math.round(10*r.tokens/r.sec)/10:null,r.checks,r.tool?'Pass':'—',r.marker==null?'—':r.marker?'Kept':'Dropped']),[2])
}
$('quant').oninput=showNano
showNano()
$('progress').textContent=(suite.length-12)+' of 24 follow-up trials complete on Splash 1.9.3 with Maki.'
function showSuite(){
 const rows=[...new Set(suite.map(r=>r.model))].filter(m=>m.toLowerCase().includes($('findNano').value.trim().toLowerCase())).map(m=>{
  const g=suite.filter(r=>r.model===m),sum=k=>g.reduce((s,r)=>s+r[k],0)
  const one=n=>{const r=g.find(v=>v.n===n);return !r?null:r.status==='Verified'?r.sec:3600}
  return [m,one(83),one(30),one(1),g.filter(r=>r.status==='Verified').length+'/'+g.length,g.length===3?sum('sec'):null,g.length===3?Math.round(10*sum('tokens')/sum('sec'))/10:null]
 }).sort((a,b)=>(a[5]==null)-(b[5]==null)||parseInt(b[4])-parseInt(a[4])||a[5]-b[5])
 table('suite',['Checkpoint','#83','#30','#1','Verified','Total','Wall tok/s'],rows,[1,2,3,5])
}
$('findNano').oninput=showSuite
showSuite()

function showpaired193(){
 const rows=[...new Set(paired193.map(r=>r.model))].filter(m=>m.toLowerCase().includes($('findpaired193').value.trim().toLowerCase())).map(m=>{
  const g=paired193.filter(r=>r.model===m),sum=k=>g.reduce((s,r)=>s+r[k],0)
  const one=n=>{const r=g.find(v=>v.n===n);return !r?null:r.status==='Verified'?r.sec:3600}
  return [m,one(83),one(30),one(1),g.filter(r=>r.status==='Verified').length+'/'+g.length,g.length===3?sum('sec'):null,g.length===3?Math.round(10*sum('tokens')/sum('sec'))/10:null]
 }).sort((a,b)=>(a[5]==null)-(b[5]==null)||parseInt(b[4])-parseInt(a[4])||a[5]-b[5])
 table('paired193',['Checkpoint','#83','#30','#1','Verified','Total','Wall tok/s'],rows,[1,2,3,5])
}
$('findpaired193').oninput=showpaired193
showpaired193()
$("paired193progress").textContent=paired193.length+" recorded trials"

function showmuse193(){
 const rows=[...new Set(muse193.map(r=>r.model))].filter(m=>m.toLowerCase().includes($('findmuse193').value.trim().toLowerCase())).map(m=>{
  const g=muse193.filter(r=>r.model===m),sum=k=>g.reduce((s,r)=>s+r[k],0)
  const one=n=>{const r=g.find(v=>v.n===n);return !r?null:r.status==='Verified'?r.sec:3600}
  return [m,one(83),one(30),one(1),g.filter(r=>r.status==='Verified').length+'/'+g.length,g.length===3?sum('sec'):null,g.length===3?Math.round(10*sum('tokens')/sum('sec'))/10:null]
 }).sort((a,b)=>(a[5]==null)-(b[5]==null)||parseInt(b[4])-parseInt(a[4])||a[5]-b[5])
 table('muse193',['Checkpoint','#83','#30','#1','Verified','Total','Wall tok/s'],rows,[1,2,3,5])
}
$('findmuse193').oninput=showmuse193
showmuse193()
$("muse193progress").textContent=muse193.length+" recorded trials"

function showthink193(){
 const rows=[...new Set(think193.map(r=>r.model))].filter(m=>m.toLowerCase().includes($('findthink193').value.trim().toLowerCase())).map(m=>{
  const g=think193.filter(r=>r.model===m),sum=k=>g.reduce((s,r)=>s+r[k],0)
  const one=n=>{const r=g.find(v=>v.n===n);return !r?null:r.status==='Verified'?r.sec:(n===83?900:3600)}
  return [m,one(83),one(30),one(1),g.filter(r=>r.status==='Verified').length+'/'+g.length,g.length===3?sum('sec'):null,g.length===3?Math.round(10*sum('tokens')/sum('sec'))/10:null]
 }).sort((a,b)=>(a[5]==null)-(b[5]==null)||parseInt(b[4])-parseInt(a[4])||a[5]-b[5])
 table('think193',['Checkpoint','#83','#30','#1','Verified','Total','Wall tok/s'],rows,[1,2,3,5])
}
$('findthink193').oninput=showthink193
showthink193()
$("think193progress").textContent=think193.length+" of 30 trials completed"

function showMagnitude(){
 const rows=mag059.filter(r=>r[0].toLowerCase().includes($('findmag').value.trim().toLowerCase()))
 table('magtable',['Checkpoint','Erdős #','Result','Time','Tokens','Checks','Wall tok/s'],rows,[3])
}
$('findmag').oninput=showMagnitude
showMagnitude()
$('magprogress').textContent=mag059.filter(r=>r[1]===83).length+' of 3 checkpoints tested on #83. The earlier EQ4 result for #30 is shown separately. The interrupted #1 trial is excluded.'

table('pitable',['Agent','Erdős #','Result','Time','Tokens','Checks','Wall tok/s'],agentTrials,[3])
table('nanodecode',['Requests','Total tok/s','Per request tok/s'],[[1,123.70,123.70],[2,167.90,83.95],[8,222.24,27.78]],[])

table('hybridtable',['Model','Size 8','Elapsed','Size 6','Size 7','Checks','Output tokens','Wall tok/s','Recoveries'],hybridRows,[2,3,4])

table('repairtable',['System','Run status','Size 7','Size 8','Checks','Edits','Full submissions','Wall tok/s','Reviews'],
 repairRows.map(r=>[r[1],r[2],r[5],'Unverified',r[6],r[10],r[11],r[8],r[12]]),[2])
