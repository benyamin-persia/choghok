const fs=require('node:fs'),z=require('node:zlib'),vm=require('node:vm');
const asset=name=>fs.readFileSync('app/src/main/assets/'+name);
const wasm=asset('tinyasr.wasm'),vad=z.gunzipSync(asset('silero_vad.onnx.pack'));
for(const [lang,name] of Object.entries({fa:'fa',tr:'tr-az',en:'en-ru-uk',ar:'ar'})){
 const model=z.gunzipSync(asset(name+'.tzf.pack'));
 for(const live of [false,true]){
  let done=false,transcript='';
  const ctx={WebAssembly,TextDecoder,TextEncoder,performance,postMessage(m){
   if(m.error)throw Error(m.error);
   if(m.done)done=true;
   for(const e of m.ev||[])if(e.words)transcript+=e.words.map(w=>w.text).join(' ');
  }};
  vm.runInNewContext(asset('engine.js').toString(),ctx);
  ctx.onmessage({data:{wasm,model,vad,lang,live}});
  const pcm=lang==='fa'&&fs.existsSync('bench/0.wav')?fs.readFileSync('bench/0.wav').subarray(44):Buffer.alloc(32000);
  for(let i=0;i<pcm.length;i+=3200)ctx.onmessage({data:{pcm:Uint8Array.from(pcm.subarray(i,i+3200)).buffer}});
  ctx.onmessage({data:{end:true}});
  if(!done)throw Error(lang);
  console.log(lang,live,transcript.slice(0,70));
 }
}
