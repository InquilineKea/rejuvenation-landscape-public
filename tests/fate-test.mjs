import assert from 'node:assert/strict';
import {defaults} from '../dist/engine.mjs';
import {generator,backward,forward,experiment,refine,region} from '../dist/first-passage.mjs';
const config={params:defaults,n:35,T:8,x:0,y:0,eta:.85};
const r=experiment(config);
for(const b of [r.base,r.changed]){
 assert.ok(b.min> -1e-11&&b.max<1+1e-11);
 for(let i=0;i<b.A.length;i++)assert.ok(Math.abs(b.A[i]+b.B[i]+b.remain[i]-1)<1e-12);
 for(let i=0;i<r.geometry.mask.length;i++)if(r.geometry.mask[i]===1){assert.equal(b.A[i],1);assert.equal(b.B[i],0)}else if(r.geometry.mask[i]===2){assert.equal(b.A[i],0);assert.equal(b.B[i],1)}
}
for(const f of [r.baselineProbe,r.changedProbe]){
 assert.ok(f.dualityError<1e-10);assert.ok(f.maxMassErr<1e-10);
 assert.ok(f.restrictedMeanTime<=config.T&&f.restrictedMeanTime>=0);
 for(let i=1;i<f.series.length;i++){
  assert.ok(f.series[i].A>=f.series[i-1].A-1e-12);assert.ok(f.series[i].B>=f.series[i-1].B-1e-12);assert.ok(f.series[i].remaining<=f.series[i-1].remaining+1e-12)
 }
}
const noEffect=experiment({...config,eta:0});assert.deepEqual(noEffect.base.A,noEffect.changed.A);
const symmetric=generator({n:21,noise:.2,bounds:{xMin:-1,xMax:1,yMin:-1,yMax:1},field:()=>[0,0],target:(x,y)=>x<=-.9?1:x>=.9?2:0});
const b=backward(symmetric,10);const f=forward(symmetric,10,0,0);assert.ok(Math.abs(f.A-f.B)<1e-12);assert.ok(Math.abs(b.A[f.k]-f.A)<1e-10);assert.ok(f.remaining>=0&&f.remaining<.02);
for(let j=0;j<21;j++)for(let i=0;i<21;i++)assert.ok(Math.abs(b.A[j*21+i]-b.B[j*21+20-i])<1e-10);
const a=forward(generator({params:defaults,n:35,eta:0}),8,-1,.8);assert.equal(a.A,1);assert.equal(a.restrictedMeanTime,0);
const t1=experiment({...config,T:.5}),t2=experiment({...config,T:4});assert.ok(t2.baselineProbe.A>=t1.baselineProbe.A);assert.ok(t2.baselineProbe.B>=t1.baselineProbe.B);
const rows=refine(config);assert.equal(rows.length,3);assert.ok(rows.every(x=>x.maxMassErr<1e-10&&x.dualityError<1e-10));
const summarize=x=>({A:x.A,B:x.B,remaining:x.remaining,restrictedMeanTime:x.restrictedMeanTime,maxMassErr:x.maxMassErr,dualityError:x.dualityError,point:x.point});
console.log(JSON.stringify({test:'pass: positivity, conservation, boundary absorption, duality, symmetry, no-effect memory, monotone first-passage CDF, refinement',baseline:summarize(r.baselineProbe),retained:summarize(r.changedProbe),refinement:rows},null,2));
