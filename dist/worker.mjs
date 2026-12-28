import {auditState,precisionChecks,sweep,convergence} from './audit.mjs';
self.onmessage=({data})=>{try{const {type,p,serial}=data;let result=({state:auditState,checks:precisionChecks,sweep,convergence})[type](p);self.postMessage({type,serial,result});}catch(e){self.postMessage({type:data.type,serial:data.serial,error:String(e.stack||e)});}};
