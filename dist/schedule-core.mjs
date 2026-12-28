import {defaults,domain,drift} from './engine.mjs';
import {generator} from './first-passage.mjs';
export const SCHEDULE_BUILD='matched-exposure-schedule-v1';
export const schedules=['baseline','early','late','spaced'];
export function plan(kind,W,d,pulses=4){if(!schedules.includes(kind)||!(W>0&&d>=0&&d<=W)||!Number.isInteger(pulses)||pulses<2||pulses>8)throw Error('Invalid schedule');
 if(kind==='baseline'||d===0)return [{start:0,end:W,u:0}];
 const pieces=kind==='early'?[[d,1],[W-d,0]]:kind==='late'?[[W-d,0],[d,1]]:Array.from({length:2*pulses+1},(_,i)=>i%2?[d/pulses,1]:[(W-d)/(pulses+1),0]);
 let t=0;return pieces.filter(([len])=>len>1e-12).map(([len,u])=>{let start=t;t+=len;return {start,end:t,u}})}
export function memoryStep(eta,dt,u,strength,decay,mode){
 if(mode==='biomarker')return Math.max(0,eta-.12*dt);
 if(u){let target=Math.min(1.15,strength);return target+(eta-target)*Math.exp(-.18*dt)}
 return eta*Math.exp(-decay*dt)
}
export function initial(g){let a=new Float64Array(g.N),sum=0;for(let k=0;k<g.N;k++){let x=g.bounds.xMin+(k%g.n)*g.dx,y=g.bounds.yMin+Math.floor(k/g.n)*g.dy;a[k]=.72*Math.exp(-((x-1.25)**2+(y+.75)**2)/.36)+.28*Math.exp(-((x-.55)**2+(y+.18)**2)/.3);sum+=a[k]}return a.map(x=>x/sum)}
export const isA=(x,y)=>x<-.3&&y>.3;
function stats(g,z,eta,t,u,survival=null){let A=0,B=0,sum=0,min=Infinity,meanX=0,meanY=0;for(let k=0;k<g.N;k++){let x=g.bounds.xMin+(k%g.n)*g.dx,y=g.bounds.yMin+Math.floor(k/g.n)*g.dy,v=z[k];if(isA(x,y))A+=v;if(x>.72)B+=v;sum+=v;min=Math.min(min,v);meanX+=x*v;meanY+=y*v}
 return {t,u,eta,A,B,neither:sum-A-B,sum,min,meanX,meanY,survival}
}
function advance(g,z,T,onStep=null,restrict=null){let steps=Math.max(1,Math.ceil(T*g.max/.85)),dt=T/steps,tmp=new Float64Array(g.N);for(let t=0;t<steps;t++){tmp.fill(0);for(let k=0;k<g.N;k++){let v=z[k];if(restrict&&!restrict[k])continue;
 tmp[k]+=v*(1-dt*g.sum[k]);for(let h=4*k;h<4*k+4;h++){let j=g.idx[h];if(j>=0&&(!restrict||restrict[j]))tmp[j]+=v*dt*g.rate[h]}}
 [z,tmp]=[tmp,z];if(onStep)onStep(z)}
 return {z,steps,dt}
}
export function runSchedule(config,kind){
 let {W=24,dose=8,washout=20,n=31,step=.5,strength=.85,decay=.000008,mode='architectural',params=defaults,pulses=4}=config;
 if(W<8||W>48||dose<0||dose>W||washout<2||washout>64||step<.1||step>1||strength<0||strength>1.15||decay<0||decay>.3||n<19||n>55||!['architectural','biomarker'].includes(mode))throw Error('Parameter outside supported range');
 let g=generator({params,n,target:()=>0}),z=initial(g),eta=0,t=0,series=[stats(g,z,eta,t,0)],onTime=0,updates=0,withdrawal=null,retained=null,retainedMass=0,maxMassErr=0,min=Infinity,minSurvival=Infinity,prevSurvival=1,nonMonotonic=0;
 const A=Uint8Array.from({length:g.N},(_,k)=>+(isA(g.bounds.xMin+(k%g.n)*g.dx,g.bounds.yMin+Math.floor(k/g.n)*g.dy)));
 const pieces=plan(kind,W,dose,pulses);
 for(let p of [...pieces,{start:W,end:W+washout,u:0,post:true}]){
   if(p.post){withdrawal=stats(g,z,eta,t,0);retainedMass=withdrawal.A;retained=Float64Array.from(z,(v,k)=>A[k]?v:0);prevSurvival=1;series.push({...withdrawal,survival:retainedMass>1e-15?1:null})}
   let m=Math.max(1,Math.ceil((p.end-p.start)/step)),dt=(p.end-p.start)/m;
   for(let j=0;j<m;j++){
     let u=p.u,etaMid=memoryStep(eta,dt/2,u,strength,decay,mode),model={...defaults,...params,activeIntervention:u,interventionStrength:strength,interventionMode:mode,remodelingMemory:etaMid};
     g=generator({params,n,target:()=>0,field:(x,y)=>drift(x,y,model)});
     // Same .28 effective flux-time factor as the legacy population dynamics.
     let r=advance(g,z,dt*.28,arr=>{let sum=0;for(let v of arr){sum+=v;min=Math.min(min,v)}maxMassErr=Math.max(maxMassErr,Math.abs(sum-1))});z=r.z;updates+=r.steps;
     let survival=null;
     if(p.post&&retainedMass>1e-15){let result=advance(g,retained,dt*.28,null,A);retained=result.z;survival=retained.reduce((a,b)=>a+b,0)/retainedMass;minSurvival=Math.min(minSurvival,survival);nonMonotonic=Math.max(nonMonotonic,survival-prevSurvival);prevSurvival=survival}
     eta=memoryStep(eta,dt,u,strength,decay,mode);t=p.start+(j+1)*dt;onTime+=u*dt;series.push(stats(g,z,eta,t,u,survival));
   }
 }
 const final=series.at(-1);
 return {kind,config:{W,dose,washout,n,step,strength,decay,mode,pulses,params},pieces,series,withdrawal,final,onTime,exposure:onTime*strength,diagnostics:{maxMassErr,min,nonMonotonic,updates,conditionalDenominator:retainedMass},finalMass:Array.from(z),geometry:{n,bounds:g.bounds,dx:g.dx,dy:g.dy}}
}
export function compare(config){return {config,scenarios:schedules.map(k=>runSchedule(config,k))}}
export function refineSchedules(config){return [25,43].map(n=>{let c={...config,n,step: Math.min(config.step??.5,.25)};return {n,step:c.step,scenarios:schedules.map(k=>{let r=runSchedule(c,k);return {kind:k,finalA:r.final.A,survival:r.final.survival,withdrawalA:r.withdrawal.A,err:r.diagnostics.maxMassErr}})}})}
