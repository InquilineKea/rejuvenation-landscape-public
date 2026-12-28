import {experiment,refine} from './first-passage.mjs';
self.onmessage=({data})=>{try{self.postMessage({id:data.id,result:data.kind==='refine'?refine(data.config):experiment(data.config),kind:data.kind})}catch(error){self.postMessage({id:data.id,error:String(error.stack||error),kind:data.kind})}};
