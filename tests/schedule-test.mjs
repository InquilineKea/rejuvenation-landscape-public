import assert from 'node:assert/strict';
import {defaults} from '../dist/engine.mjs';
import {plan,memoryStep,compare,runSchedule,schedules} from '../dist/schedule-core.mjs';
for(let W of [8,24,40])for(let dose of [0,W/3,W])for(let pulses of [2,4,8])for(let kind of schedules){let r=plan(kind,W,dose,pulses);assert.equal(r[0].start,0);assert.ok(Math.abs(r.at(-1).end-W)<1e-10);assert.ok(Math.abs(r.reduce((s,x)=>s+(x.end-x.start)*x.u,0)-(kind==='baseline'?0:dose))<1e-10)}
assert.ok(Math.abs(memoryStep(memoryStep(0,2,1,.85,.001,'architectural'),3,1,.85,.001,'architectural')-memoryStep(0,5,1,.85,.001,'architectural'))<1e-13);
let config={W:24,dose:8,washout:20,n:31,step:.5,strength:.85,decay:.000008,mode:'architectural',pulses:4,params:defaults},r=compare(config);
for(let s of r.scenarios){assert.ok(s.diagnostics.maxMassErr<1e-9);assert.ok(s.diagnostics.min>=0);assert.ok(s.diagnostics.nonMonotonic<1e-12);assert.ok(s.final.A+s.final.B<=1+1e-12);assert.ok(s.final.survival>=0&&s.final.survival<=1+1e-12);assert.ok(Math.abs(s.exposure-(s.kind==='baseline'?0:6.8))<1e-10)}
let noDose=compare({...config,W:8,dose:0,washout:3,n:19});for(let s of noDose.scenarios)assert.deepEqual(s.finalMass,noDose.scenarios[0].finalMass);
let bm=runSchedule({...config,W:8,dose:3,washout:3,n:19,mode:'biomarker'},'early');assert.ok(bm.series.every(p=>p.eta===0));
console.log(JSON.stringify({passed:true,metrics:r.scenarios.map(s=>({kind:s.kind,exposure:s.exposure,withdrawalA:s.withdrawal.A,finalA:s.final.A,continuousStay:s.final.survival,finalEta:s.final.eta,diagnostics:s.diagnostics}))},null,2));
