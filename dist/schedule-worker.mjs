import {compare,refineSchedules} from './schedule-core.mjs';
self.onmessage=({data})=>{try{let result=data.kind==='refine'?refineSchedules(data.config):compare(data.config);self.postMessage({id:data.id,kind:data.kind,result})}catch(e){self.postMessage({id:data.id,error:e.message})}};
