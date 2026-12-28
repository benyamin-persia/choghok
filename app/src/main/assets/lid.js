// TinyLID inference adapted from the upstream TinyASR WebAssembly demo.
function identify(wasm,model,pcm) {
 const x=new WebAssembly.Instance(new WebAssembly.Module(wasm),{env:{now:()=>performance.now()/1000}}).exports;
 const p=x.tinylid_alloc(model.byteLength);
 new Uint8Array(x.memory.buffer,p,model.byteLength).set(new Uint8Array(model));
 const h=x.tinylid_load(p,model.byteLength);
 if(!h)throw Error('TinyLID load failed');
 const n=x.tinylid_num_languages(h);
 const a=x.tinylid_alloc(pcm.length*4),o=x.tinylid_alloc(n*4);
 new Float32Array(x.memory.buffer,a,pcm.length).set(pcm);
 if(x.tinylid_predict(h,a,pcm.length,16000,0,o)!==0)throw Error('Prediction failed');
 const mem=new Uint8Array(x.memory.buffer);
 return Array.from(new Float32Array(x.memory.buffer,o,n),(prob,i)=>{
  const start=x.tinylid_language(h,i);
  const code=new TextDecoder().decode(mem.subarray(start,mem.indexOf(0,start)));
  return {code,prob};
 }).sort((a,b)=>b.prob-a.prob);
}
onmessage=({data})=>{
 try{postMessage({scores:identify(data.wasm,data.model,data.pcm)})}
 catch(e){postMessage({error:String(e)})}
};
