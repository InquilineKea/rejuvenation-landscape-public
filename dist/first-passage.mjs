import {defaults,domain,drift} from './engine.mjs';
export const FATE_BUILD='first-passage-grid-v1';
export const region=(x,y)=>x<-.3&&y>.3?1:x>.72?2:0;
export function generator({n=35,noise,eta=0,params=defaults,bounds=domain,field=null,target=region}={}){
 if(!Number.isInteger(n)||n<9||n>61)throw Error('Grid size must be 9–61');
 const D=Number(noise??params.stochasticNoise);if(!Number.isFinite(D)||D<=0||D>.5)throw Error('Positive diffusion ≤ 0.5 required');
 const {xMin,xMax,yMin,yMax}=bounds,dx=(xMax-xMin)/(n-1),dy=(yMax-yMin)/(n-1),N=n*n;
 const mask=new Uint8Array(N),idx=new Int32Array(4*N).fill(-1),rate=new Float64Array(4*N),sum=new Float64Array(N);let max=0;
 let p={...defaults,...params,activeIntervention:0,remodelingMemory:eta};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let k=j*n+i,x=xMin+i*dx,y=yMin+j*dy;mask[k]=target(x,y);if(mask[k])continue;
  let [bx,by]=field?field(x,y):drift(x,y,p);
  if(!Number.isFinite(bx)||!Number.isFinite(by))throw Error('Nonfinite drift');
  const neighbors=[i+1<n?k+1:-1,i>0?k-1:-1,j+1<n?k+n:-1,j>0?k-n:-1];
  const rates=[D/(dx*dx)+Math.max(0,bx)/dx,D/(dx*dx)+Math.max(0,-bx)/dx,D/(dy*dy)+Math.max(0,by)/dy,D/(dy*dy)+Math.max(0,-by)/dy];
  for(let a=0;a<4;a++)if(neighbors[a]>=0){idx[4*k+a]=neighbors[a];rate[4*k+a]=rates[a];sum[k]+=rates[a]}
  max=Math.max(max,sum[k]);
 }
 return {n,N,dx,dy,noise:D,eta,params:p,bounds,mask,idx,rate,sum,max};
}
export function nearest(g,x,y){let i=Math.max(0,Math.min(g.n-1,Math.round((x-g.bounds.xMin)/g.dx))),j=Math.max(0,Math.min(g.n-1,Math.round((y-g.bounds.yMin)/g.dy)));return {k:j*g.n+i,x:g.bounds.xMin+i*g.dx,y:g.bounds.yMin+j*g.dy}}
function timeGrid(g,T){if(!Number.isFinite(T)||T<=0||T>24)throw Error('Horizon must lie in (0,24]');let steps=Math.max(1,Math.ceil(T*g.max/.85));if(steps>45000)throw Error('Requested grid/time exceeds bounded compute');return{steps,dt:T/steps,T}}
export function backward(g,T){
 let {steps,dt}=timeGrid(g,T),{N,mask,idx,rate,sum}=g;
 let A=Float64Array.from(mask,x=>+(x===1)),B=Float64Array.from(mask,x=>+(x===2)),a=new Float64Array(N),b=new Float64Array(N);
 for(let t=0;t<steps;t++){
  for(let k=0;k<N;k++){let stay=1-dt*sum[k],va=stay*A[k],vb=stay*B[k];for(let h=4*k;h<4*k+4;h++){let z=idx[h];if(z>=0){let w=dt*rate[h];va+=w*A[z];vb+=w*B[z]}}a[k]=va;b[k]=vb}
  [a,A]=[A,a];[b,B]=[B,b];
 }
 let remain=Float64Array.from(A,(v,k)=>1-v-B[k]),min=Math.min(...A,...B,...remain),max=Math.max(...A,...B,...remain);
 return{A,B,remain,min,max,steps,dt,T};
}
export function forward(g,T,x,y){
 let {steps,dt}=timeGrid(g,T),{N,mask,idx,rate,sum}=g,{k,...point}=nearest(g,x,y);
 let z=new Float64Array(N),a=new Float64Array(N);z[k]=1;let A=0,B=0,area=0,maxMassErr=0,series=[],stride=Math.max(1,Math.ceil(steps/160));
 for(let t=0;t<=steps;t++){
  A=B=0;let total=0;for(let i=0;i<N;i++){total+=z[i];if(mask[i]===1)A+=z[i];else if(mask[i]===2)B+=z[i]}
  maxMassErr=Math.max(maxMassErr,Math.abs(total-1));let remaining=Math.max(0,total-A-B);
  if(t%stride===0||t===steps)series.push({t:t*dt,A,B,remaining});
  if(t===steps)break;
  area+=remaining*dt;a.fill(0);
  for(let i=0;i<N;i++){let v=z[i];a[i]+=v*(1-dt*sum[i]);for(let h=4*i;h<4*i+4;h++)if(idx[h]>=0)a[idx[h]]+=v*dt*rate[h]}
  [z,a]=[a,z];
 }
 return{A,B,remaining:series.at(-1).remaining,restrictedMeanTime:area,maxMassErr,series,point,k,steps,dt};
}
// Positive rate generator, reflecting outer box by omitting outward hops. First
// entry into either absorbing target counts; returns/recrossings are intentionally excluded.
export function experiment(config){
 const {params,n,T,x,y,eta}=config,g0=generator({params,n,eta:0}),g1=generator({params,n,eta}),base=backward(g0,T),changed=backward(g1,T);
 function probe(g,b){let f=forward(g,T,x,y);return {...f,dualityError:Math.max(Math.abs(b.A[f.k]-f.A),Math.abs(b.B[f.k]-f.B))}}
 return{config,geometry:{n,dx:g0.dx,dy:g0.dy,bounds:g0.bounds,mask:g0.mask},base,changed,baselineProbe:probe(g0,base),changedProbe:probe(g1,changed)};
}
export function refine(config){
 const sizes=[21,31,51],rows=[];
 for(const n of sizes){let ex=experiment({...config,n});rows.push({n,x:ex.baselineProbe.point.x,y:ex.baselineProbe.point.y,baseA:ex.baselineProbe.A,baseB:ex.baselineProbe.B,changedA:ex.changedProbe.A,changedB:ex.changedProbe.B,remaining:ex.changedProbe.remaining,dt:ex.changed.dt,maxMassErr:Math.max(ex.baselineProbe.maxMassErr,ex.changedProbe.maxMassErr),dualityError:Math.max(ex.baselineProbe.dualityError,ex.changedProbe.dualityError)})}
 return rows;
}
