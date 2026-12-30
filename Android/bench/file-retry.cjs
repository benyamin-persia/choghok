// Exercise the worker protocol without loading a language pack.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../app/src/main/assets/engine.js','utf8');
async function check(seconds,volume,successAt,expected){
 let starts=0,freed=0,pending=false;
 const messages=[],lengths=[];
 const ctx=vm.createContext({performance,postMessage:m=>messages.push(m),
  fake:{
   tinyasr_file_new(){lengths.push(0);return ++starts},
   tinyasr_file_push(handle,samples,n){lengths[handle-1]+=n},
   tinyasr_file_finish(handle){pending=handle===successAt},
   tinyasr_file_next(){if(!pending)return 0;pending=false;return 1},
   tinyasr_file_free(){freed++}
  }});
 vm.runInContext(source+`
  instantiate=async()=>fake;
  load=()=>{};
  create=(fn,lang)=>fn(lang,0,0);
  str=()=>'[{"text":"سلام"}]';
  withPcm=(a,f)=>f(a);
 `,ctx);
 const send=data=>ctx.onmessage({data});
 await send({lang:'fa',live:false});
 for(let i=0;i<seconds;i++)await send({pcm:new Int16Array(16000).fill(volume).buffer});
 await send({end:true});
 assert.equal(messages.some(m=>m.error),false);
 assert.equal(messages.filter(m=>m.done).length,1);
 assert.equal(messages.filter(m=>m.ev).length,successAt&&successAt<=expected?1:0);
 assert.equal(starts,expected);
 assert.equal(freed,starts);
 assert.deepEqual(lengths,Array(expected).fill(seconds*16000));
}
(async()=>{
 await check(4,100,1,1); // No duplicate if the first session succeeded.
 await check(4,100,2,2);
 await check(10,100,0,2); // At most one retry.
 await check(11,100,0,1);
 await check(4,0,0,1);
 console.log('Short file retry, silence, memory limit and single delivery passed');
})().catch(error=>{console.error(error);process.exitCode=1});
