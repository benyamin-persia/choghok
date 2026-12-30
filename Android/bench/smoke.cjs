const fs=require('node:fs'),z=require('node:zlib'),vm=require('node:vm');
const asset=name=>fs.readFileSync(['main','english','standard','extended'].map(dir=>'app/src/'+dir+'/assets/'+name).find(file=>fs.existsSync(file)));
const wasm=asset('tinyasr.wasm'),vad=z.gunzipSync(asset('silero_vad.onnx.pack'));
const catalog=require('../app/src/main/assets/languages.json');
(async()=>{
for(const {key:name,hash,languages} of catalog) for(const {code:lang} of languages){
 if(process.argv[2]&&!process.argv.slice(2).includes(lang))continue;
 const file='upstream/models/'+name+'.tzf.gz';
 const pack=fs.existsSync(file)?fs.readFileSync(file):asset(name+'.tzf.pack');
 if(require('crypto').createHash('sha256').update(pack).digest('hex')!==hash)throw Error(name);
 const model=z.gunzipSync(pack);
 for(const live of [false,true]){
  let done=false,transcript='';
  const ctx={WebAssembly,TextDecoder,TextEncoder,performance,postMessage(m){
   if(m.error)throw Error(m.error);
   if(m.done)done=true;
   for(const e of m.ev||[])if(e.words)transcript+=e.words.map(w=>w.text).join(' ');
  }};
  vm.runInNewContext(asset('engine.js').toString(),ctx);
  await ctx.onmessage({data:{wasm,model,vad,lang,live}});
  const file=lang==='fa'?'0.wav':fs.readdirSync('bench').find(x=>x.startsWith(lang+'_')&&x.endsWith('.wav'));
  const pcm=file&&fs.existsSync('bench/'+file)?fs.readFileSync('bench/'+file).subarray(44,44+16000*12):Buffer.alloc(32000);
  for(let i=0;i<pcm.length;i+=3200)await ctx.onmessage({data:{pcm:Uint8Array.from(pcm.subarray(i,i+3200)).buffer}});
  await ctx.onmessage({data:{end:true}});
  if(!done)throw Error(lang);
  console.log(lang,live,transcript.slice(0,70));
 }
}

})().catch(e=>{console.error(e);process.exitCode=1});
