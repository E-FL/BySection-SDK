import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const rows=readFileSync(new URL('graph-results.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1);
const data=JSON.parse(readFileSync(new URL('graph-results.json',import.meta.url),'utf8'));
const labels={'React Flow':'rf','BySection Standard':'bs','BySection WebGL':'gl'};
let compared=0;
for(const line of rows){
  const [scene,renderer,metric,,median,lo,hi,...raw]=line.split(',');
  const a=raw.map(Number).sort((a,b)=>a-b);
  assert.equal(a.length,6);
  const m=(a[2]+a[3])/2;
  assert.ok(Math.abs(m-Number(median))<0.011,line);
  assert.ok(Math.abs(a[0]-Number(lo))<0.011&&Math.abs(a[5]-Number(hi))<0.011,line);
  if(metric==='Elapsed'){
    assert.ok(Math.abs(m-data[scene][labels[renderer]].total)<0.011,line);
    compared++;
  }
}
assert.equal(compared,18);
console.log('PASS. Recomputed ranges and medians for '+rows.length+' archived measurements including all 18 elapsed times.');

