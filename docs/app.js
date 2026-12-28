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
