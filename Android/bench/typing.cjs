// Exercise the real typing bridge without a microphone or a device.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/../app/src/main/assets/'+file,'utf8');
const script=read('typing.html').match(/<script>([\s\S]*?)<\/script>/)[1];
const sent=[],inserted=[],previews=[],audio=[];
let loaded=0,errors=0;
const worker={postMessage:m=>sent.push(m)};
const ctx=vm.createContext({
 URLSearchParams,atob,location:{search:'?code=fa&model=fa'},
 Panel:{
  loaded:()=>loaded++,error:()=>errors++,next:()=>audio.shift(),
  preview:s=>previews.push(s),insert:s=>inserted.push(s)
 }
});
vm.runInContext(read('live.js'),ctx);
ctx.recognitionAssets=async()=>[];
ctx.makeWorker=()=>worker;
const receive=data=>worker.onmessage({data});
(async()=>{
 await vm.runInContext(script,ctx);
 assert.equal(sent.shift().lang,'fa');
 receive({next:true});
 assert.equal(loaded,1);
 audio.push('AAA=','end');
 ctx.beginDictation();
 assert.equal(sent.shift().pcm.byteLength,2);
 receive({ev:[{type:'partial',open:[{text:'سلام'}]}],next:true});
 assert.equal(sent.shift().end,true);
 receive({ev:[{type:'replace',words:[{text:'سلام دنیا'}]}]});
 receive({done:true});
 // The final text must arrive even if the worker cannot start another session.
 assert.deepEqual(previews,['سلام','سلام دنیا']);
 assert.deepEqual(inserted,['سلام دنیا']);
 assert.equal(sent.length,0);
 audio.push('end');
 ctx.beginDictation();
 assert.equal(sent.shift().restart,'fa');
 assert.equal(audio.length,1);
 receive({next:true});
 assert.equal(sent.shift().end,true);
 receive({done:true});
 assert.deepEqual(inserted,['سلام دنیا','']);
 ctx.beginDictation();
 receive({error:'session failure'});
 assert.equal(errors,1);
 assert.equal(loaded,1);
 assert.equal(inserted.length,2);
 console.log('Voice typing final text, consecutive sessions and restart failure passed');
})().catch(error=>{console.error(error);process.exitCode=1});
