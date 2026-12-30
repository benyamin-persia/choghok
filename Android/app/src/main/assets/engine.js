// Adapted from dkaraush/tinyasr web/index.html (GPL-3.0-or-later).
const SPIN = 2000;  // checks before sleeping (the next step usually comes within microseconds)
function parallel_for(n, task, ctx) {
  ctl[1] = n; ctl[4] = task; ctl[5] = ctx; Atomics.store(ctl, 2, 0); Atomics.store(ctl, 3, 0);
  Atomics.add(ctl, 0, 1); Atomics.notify(ctl, 0);
  for (;;) { const i = Atomics.add(ctl, 2, 1); if (i >= n) break; runTask(task, ctx, i); }
  // every helper reports once per step (all of them started before the first): ctx is not used after this returns
  for (let k = 0, done; (done = Atomics.load(ctl, 3)) < H; k++) {
    if (k > SPIN + 5000) throw Error("Recognition helper stopped responding");
    if (k > SPIN) Atomics.wait(ctl, 3, done, 1);
  }
}
async function instantiate(m, name) {
  const now = () => performance.now() / 1000;
  if (m.mt && m.threads > 1 && self.crossOriginIsolated && typeof SharedArrayBuffer === "function") {
    const helpers = [];
    let src, timeout;
    try {
      MEM = new WebAssembly.Memory({ initial: 1024, maximum: 16384, shared: true });
      ctl = new Int32Array(new SharedArrayBuffer(64));  // step, n, next task, helpers done, task, ctx
      const mod = new WebAssembly.Module(m.mt);
      const ex = new WebAssembly.Instance(mod, { env: { memory: MEM, now, parallel_for } }).exports;
      runTask = ex[name + "_web_task"];
      if (!runTask) throw new Error("not a threaded build");
      const STACK = 1 << 20, alloc = ex[name + "_alloc"];
      src = URL.createObjectURL(new Blob([m.helper], { type: "text/javascript" }));
      await new Promise((resolve, reject) => {
        let up = 0;
        timeout = setTimeout(() => reject(new Error("helper startup timed out")), 3000);
        for (let k = 1; k < m.threads; k++) {
          const w = new Worker(src);
          helpers.push(w);
          w.onerror = w.onmessageerror = e => { e.preventDefault(); reject(e); };
          w.onmessage = () => { if (++up === m.threads - 1) resolve(); };
          w.postMessage({ mod, name, memory: MEM, ctl, top: alloc(STACK) + STACK, tls: alloc(ex.__tls_size.value), spin: SPIN });
        }
      });
      H = helpers.length;
      for (const w of helpers) w.onerror = w.onmessageerror = w.onmessage = null;
      return ex;
    } catch (err) {
      helpers.forEach(w => w.terminate());
      runTask = null;
      console.warn(name + ": using one thread", err);
    } finally {
      clearTimeout(timeout);
      if (src) URL.revokeObjectURL(src);
    }
  }
  const ex = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), { env: { now } }).exports;
  MEM = ex.memory;
  return ex;
}
// TinyASR upstream web worker, GPL-3.0-or-later, adapted for incremental Android PCM.
let MEM, H = 0, ctl, runTask;
const mem = () => new Uint8Array(MEM.buffer);
function str(p) { if (!p) return null; const m = mem(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); }
let x = null;
const models = {};  // file -> tinyasr_models pointer
const BEAM = 4;  // Full-context beam width for file and live recognition.
let S = 0, M = 0;
function put(b) { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return [p, b.length]; }
function cstr(s) { return put(new TextEncoder().encode(s + "\0")); }
function free([p, n]) { x.tinyasr_dealloc(p, n); }
function withPcm(a, f) {
  const p = x.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try { return f(p); } finally { x.tinyasr_dealloc(p, a.length * 4); }
}
let vad = null, para = null;

function load(file, buf) {
  if (models[file]) return;
  const a = put(new Uint8Array(buf)), v = put(vad), err = x.tinyasr_alloc(256);
  const m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
  free(a); free(v);
  const e = str(err); x.tinyasr_dealloc(err, 256);
  if (!m) throw new Error(e || "could not load " + file);
  if (para) {
    const pb = put(para), pe = x.tinyasr_alloc(256);
    x.tinyasr_set_para(m, pb[0], pb[1], pe, 256);
    free(pb); x.tinyasr_dealloc(pe, 256);
  }
  if (H) x.tinyasr_set_parallel_for(m, x.tinyasr_web_parallel_for(), 0, H + 1);
  models[file] = m;
}
// A session / file takes exactly one language (tinylid picks it, below); without one, or with several, the library
// returns NULL and says why
function create(make, lang) {
  const l = cstr(lang || ""), err = x.tinyasr_alloc(512);
  mem()[err] = 0;
  const p = make(l[0], err, 512), e = str(err);
  free(l); x.tinyasr_dealloc(err, 512);
  if (!p) throw new Error(e || "could not start recognition");
  return p;
}
const newSession = lang => create((l, err, n) => x.tinyasr_session_new(M, l, x.tinyasr_clock(), BEAM, 0, err, n), lang);
function stop() {
  if (!S) return;
  postMessage({ type: "events", ev: JSON.parse(str(x.tinyasr_session_finish(S))) });
  x.tinyasr_session_free(S); S = 0;
}

const newFile = lang => create((l,e,n)=>x.tinyasr_file_new(M,l,BEAM,e,n),lang);
let fileHandle=0, computeMs=0, fileLang;
// On some WebViews the first file session returns nothing for a short clip
// even though a fresh session recognizes the same samples. Keep at most 10 s
// of PCM16 (320 KB) in this worker, only until the first words arrive.
let retryChunks=[], retrySamples=0;
function drain(){
  let p;
  while((p=x.tinyasr_file_next(fileHandle))){
    const words=JSON.parse(str(p));
    if(words.length)retryChunks=null;
    postMessage({ev:[{type:'commit',words}]});
  }
}
function pushFile(samples){
  const a=Float32Array.from(samples,v=>v/32768);
  withPcm(a,p=>x.tinyasr_file_push(fileHandle,p,a.length));
  drain();
}
function finishFile(){
  x.tinyasr_file_finish(fileHandle);
  drain();
  x.tinyasr_file_free(fileHandle);
}
onmessage=async({data:m})=>{
 try{
  const start=performance.now();
  if(m.lang){
    x=await instantiate(m,"tinyasr");
    vad=new Uint8Array(m.vad);
    load(m.lang,m.model);
    M=models[m.lang];
    if(m.live) S=newSession(m.lang);
    else {fileLang=m.lang;fileHandle=newFile(fileLang);}
  }else if(m.restart){
    if(S)throw Error("Session still running");
    S=newSession(m.restart);
    computeMs=0;
  }else if(m.end){
    if(S)stop();
    else {
      finishFile();
      const retry=retryChunks;
      retryChunks=null;
      if(retry?.some(chunk=>chunk.some(v=>Math.abs(v)>40))){
        fileHandle=newFile(fileLang);
        for(const chunk of retry)pushFile(chunk);
        finishFile();
      }
    }
    postMessage({done:true,threads:H+1,beam:BEAM,steps:H?ctl[0]:0,compute:computeMs+performance.now()-start});return;
  }else{
    const samples=new Int16Array(m.pcm);
    if(S){
      const a=Float32Array.from(samples,v=>v/32768);
      postMessage({ev:JSON.parse(str(withPcm(a,p=>x.tinyasr_session_push(S,p,a.length))))});
    }else{
      if(retryChunks){
        retrySamples+=samples.length;
        if(retrySamples<=160000)retryChunks.push(samples);
        else retryChunks=null;
      }
      pushFile(samples);
    }
    computeMs+=performance.now()-start;
  }
  postMessage({next:true});
 }catch(e){postMessage({error:String(e)})}
};
